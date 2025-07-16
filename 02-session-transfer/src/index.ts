import {Context, Hono} from 'hono';
import {auth, OIDCVariables} from "@auth0/auth0-hono";
import * as jose from 'jose';
import {createRemoteJWKSet} from "jose";

interface Env {
  Bindings: {
    AUTH0_DOMAIN: string;
    AUTH0_CLIENT_ID: string;
    AUTH0_CLIENT_SECRET: string;
    BASE_URL: string;
    SESSION_SECRET: string;
  },
  Variables: OIDCVariables;
}

const app = new Hono<Env>();

let JWKS: ReturnType<typeof createRemoteJWKSet> | null = null;

// Configure auth middleware with Auth0 options
app.use('/*', (c, next) => {
  try {
    const authMiddleware = auth({
      domain: c.env.AUTH0_DOMAIN,
      clientID: c.env.AUTH0_CLIENT_ID,
      clientSecret: c.env.AUTH0_CLIENT_SECRET,
      baseURL: c.env.BASE_URL,
      authorizationParams: {
        response_type: 'code id_token',
        scope: "openid profile offline_access",
      },
      session: {
        secret: c.env.SESSION_SECRET,
        cookie: {
          name: "session_transfer",
          sameSite: "strict",
          secure: true,
        },
      },
      debug: (message: string, metadata?: Record<string, unknown>) => {
        console.log(`DEBUG ${message}, metadata: ${JSON.stringify(metadata)}`);
      }
    });

    if(JWKS=== null) {
      // Create a JWKS URL for the Auth0 domain
      const jwksUrl = `https://${c.env.AUTH0_DOMAIN}/.well-known/jwks.json`;

      // Create a JWKS client to fetch the public keys
      JWKS = jose.createRemoteJWKSet(new URL(jwksUrl));
    }

    return authMiddleware(c, next);
  } catch (e) {
    console.log(e);
    throw e;
  }
});

app.get("/", async (c) => {
  const session = await c.var.auth0Client?.getSession(c);
  if (!session) {
    return c.render('<p>You are currently not authenticated. Click <a href="/login">here</a> to login.<br /></p>');
  }

  return c.text(`Current user is ${session?.user?.name}!`);
});

app.get("/transfer", async (c) => {
  try {
    const token : string = await transferSession(c);
    return c.text(`Current token ${token}`);
  } catch (e) {
    return c.text(`error: ${e}`);
  }
});

type TransferSessionPayload = {
  access_token: string;
  expires_in: number
  issued_token_type: string;
  token_type: "N_A";
  id_token: string;
  scope: string;
}

/**
 * Transfers the current session by exchanging the refresh token for a session transfer token
 * @param c The context object containing environment variables and session information
 * @returns The access token from the response if validation passes
 */
export async function transferSession(c: Context<Env>): Promise<string> {
  // Get the current session and extract the refresh token
  const session = await c.var.auth0Client?.getSession(c);
  if (!session) {
    throw new Error('No session available');
  }

  const refreshToken = session?.refreshToken;

  if (!refreshToken) {
    throw new Error('No refresh token available');
  }

  if(JWKS === null) {
    throw new Error('No JWKS available');
  }

  // Prepare the request to the Auth0 token endpoint
  const url = `https://${c.env.AUTH0_DOMAIN}/oauth/token`;
  const payload = {
    client_id: c.env.AUTH0_CLIENT_ID,
    client_secret: c.env.AUTH0_CLIENT_SECRET,
    refresh_token: refreshToken,
    audience: `urn:${c.env.AUTH0_DOMAIN}:session_transfer`,
    grant_type: "refresh_token"
  };

  // Make the POST request
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  // Parse the response
  const data = await response.json() as TransferSessionPayload;

  // Validate the response
  if (data.issued_token_type !== "urn:auth0:params:oauth:token-type:session_transfer_token") {
    throw new Error('Invalid issued_token_type in response');
  }

  // Validate that id_token matches current user's sub
  if (data.id_token && session?.user?.sub) {
    try {
      // Verify the id_token signature and validate claims
      const { payload } = await jose.jwtVerify(data.id_token, JWKS, {
        issuer: `https://${c.env.AUTH0_DOMAIN}/`,  // Verify issuer matches Auth0 domain
        audience: c.env.AUTH0_CLIENT_ID,           // Verify audience matches client ID
      });

      // Extract the `sub` claim from the payload
      const tokenSub = payload.sub as string;

      // Compare the `sub` claim with the current user's sub
      if (tokenSub !== session.user.sub) {
        throw new Error('ID token sub does not match current user sub');
      }
    } catch (error) {
      throw new Error(`ID token validation failed: ${error}`);
    }
  } else {
    throw new Error('Missing id_token or user sub for validation');
  }

  // Return the access token
  return data.access_token;
}

// noinspection JSUnusedGlobalSymbols
export default app;
