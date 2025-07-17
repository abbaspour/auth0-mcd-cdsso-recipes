import { Context, Hono } from 'hono';
import { setCookie, getCookie } from 'hono/cookie'
import * as client from 'openid-client'

interface Env {
  Bindings: {
    AUTH0_DOMAIN: string;
    AUTH0_CLIENT_ID: string;
    AUTH0_CLIENT_SECRET: string;
    BASE_URL: string;
    SESSION_SECRET: string;
  },
  Variables: {
    config: client.Configuration;
  };
}

const app = new Hono<Env>();

//let JWKS: ReturnType<typeof createRemoteJWKSet> | null = null;

app.use('*', async (c, next) => {
  try {
    // Initialize JWKS if not already done
/*
    if (JWKS === null) {
      // Create a JWKS URL for the Auth0 domain
      const jwksUrl = `https://${c.env.AUTH0_DOMAIN}/.well-known/jwks.json`;

      // Create a JWKS client to fetch the public keys
      JWKS = jose.createRemoteJWKSet(new URL(jwksUrl));
    }
*/

    // Initialize OIDC client if not already done
    if (!c.var.config) {
      const config: client.Configuration = await client.discovery(
          new URL(`https://${c.env.AUTH0_DOMAIN}`),
          c.env.AUTH0_CLIENT_ID,
          c.env.AUTH0_CLIENT_SECRET,
      )

      c.set('config', config);
    }

    await next();
  } catch (e) {
    console.log(e);
    throw e;
  }
});

app.onError((err, c) => {
  console.log(`stack trace: ${err.stack}`);

  return c.text(`Internal Server Error: ${err.message}`, 500);
});

app.get("/", async (c) => {
  return c.text(`Current user is 'unknown'!`);
});

// Login endpoint - starts authorization code flow
app.get("/login", async (c) => {

  const redirect_uri: string = `${c.env.BASE_URL}/auth/callback`;
  const scope: string = 'openid profile offline_access';

  const code_verifier: string = client.randomPKCECodeVerifier();
  const code_challenge: string =
      await client.calculatePKCECodeChallenge(code_verifier);
  const state: string = client.randomState();

  const parameters: Record<string, string> = {
    redirect_uri,
    scope,
    code_challenge,
    code_challenge_method: 'S256',
    state
  }

  const redirectTo: URL = client.buildAuthorizationUrl(c.var.config, parameters)

  // Store these in cookies for the callback
  setCookie(c, 'auth_state', state, {
    httpOnly: true, 
    secure: true,
    sameSite: 'strict',
    path: '/'
  });

  setCookie(c, 'auth_code_verifier', code_verifier, {
    httpOnly: true, 
    secure: true,
    sameSite: 'strict',
    path: '/'
  });

  // now redirect the user to redirectTo.href
  console.log('redirecting to', redirectTo.href)

  return c.redirect(redirectTo);
});

// Callback endpoint - handles the authorization code callback
app.get("/auth/callback", async (c) => {

  // Get the state and code verifier from cookies
  const state = getCookie(c, 'auth_state');
  const code_verifier = getCookie(c, 'auth_code_verifier');

  if (!state || !code_verifier) {
    return c.text('Missing state or code verifier', 400);
  }

  console.log('performing exchange with following params', c.var.config, state, code_verifier, c.req.url);

  const tokens: client.TokenEndpointResponse = await client.authorizationCodeGrant(
      c.var.config,
      new URL(c.req.url),
      {
        pkceCodeVerifier: code_verifier,
        expectedState: state,
      },
  );

  if(!tokens.refresh_token) {
    throw new Error('Unable to refresh token');
  }

  const transferSessionToken = await getTransferSessionToken(c, tokens.refresh_token);

  return c.text(`transfer token: ${transferSessionToken}`);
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
 * @param refreshToken refresh token
 * @returns The access token from the response if validation passes
 */
async function getTransferSessionToken(c: Context<Env>, refreshToken: string): Promise<string> {
  if (!refreshToken) {
    throw new Error('No refresh token available');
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
    throw new Error(`Invalid issued_token_type in response: ${data.issued_token_type}`);
  }

  // Return the access token
  return data.access_token;
}

// noinspection JSUnusedGlobalSymbols
export default app;
