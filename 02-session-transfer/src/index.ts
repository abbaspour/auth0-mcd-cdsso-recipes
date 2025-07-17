import { Context, Hono } from 'hono';
import { setCookie, getCookie } from 'hono/cookie'
import * as client from 'openid-client'

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const ALLOWED_LIST = [
  {
    from: "id.abbaspour.net",
    to: {
      auth0_domain: "id.abbaspour.authlab.work",
      client_id: "VJIEWAptlFWokl2pRC2ptswic1jCGoEC",
      landing_url: "https://jwt.io",
    },
  }
]

interface Env {
  Bindings: {
    AUTH0_DOMAIN: string;
    AUTH0_CLIENT_ID: string;
    AUTH0_CLIENT_SECRET: string;
  },
  Variables: {
    config: client.Configuration;
  };
}

const app = new Hono<Env>();

app.onError((err, c) => {
  console.log(`stack trace: ${err.stack}`);
  return c.text(`Internal Server Error: ${err.message}`, 500);
});

app.use(async (c, next) => {
  if (!c.var.config) {
    const config: client.Configuration = await client.discovery(
        new URL(`https://${c.env.AUTH0_DOMAIN}`),
        c.env.AUTH0_CLIENT_ID,
        c.env.AUTH0_CLIENT_SECRET,
    )

    c.set('config', config);
  }
  await next();
});

app.get("/", async (c) => {
  return c.text(`session transfer service`);
});

// Login endpoint - starts authorization code flow
app.get("/transfer", async (c) => {

  const current_url = new URL(c.req.url);

  // Extract from and to query parameters
  const fromDomain = current_url.searchParams.get('from');
  const toDomain = current_url.searchParams.get('to');

  // Validate from and to parameters
  if (!fromDomain || !toDomain) {
    return c.text('Missing from or to parameters', 400);
  }

  // Find matching entry in ALLOWED_LIST
  const allowedEntry = ALLOWED_LIST.find(
    entry => entry.from === fromDomain && entry.to.auth0_domain === toDomain
  );

  if (!allowedEntry) {
    return c.text('Invalid from or to domains', 400);
  }

  const redirect_uri: string = `https://${current_url.hostname}/callback`;
  const scope: string = 'openid profile offline_access';

  const code_verifier: string = client.randomPKCECodeVerifier();
  const code_challenge: string =
      await client.calculatePKCECodeChallenge(code_verifier);

  // Create a state object with additional information
  const stateObj = {
    random: client.randomState(),
    client_id: allowedEntry.to.client_id,
    auth0_domain: allowedEntry.to.auth0_domain,
    landing_url: allowedEntry.to.landing_url
  };

  // Stringify and encode state object
  const state: string = Buffer.from(JSON.stringify(stateObj)).toString('base64');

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
app.get("/callback", async (c) => {

  // Get the state and code verifier from cookies
  const state = getCookie(c, 'auth_state');
  const code_verifier = getCookie(c, 'auth_code_verifier');

  if (!state || !code_verifier) {
    return c.text('Missing state or code verifier', 400);
  }

  //console.log('performing exchange with following params', c.var.config, state, code_verifier, c.req.url);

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

  const session_transfer_token = await getTransferSessionToken(c, tokens.refresh_token);

    // Get the state from the URL parameter
    const url = new URL(c.req.url);
    const stateParam = url.searchParams.get('state');

    if (!stateParam) {
      return c.text('Missing state parameter in URL', 400);
    }

    // Decode the state parameter to extract stored values
    const decodedState = JSON.parse(Buffer.from(stateParam, 'base64').toString());

    // Extract the required values
    const { auth0_domain, client_id, landing_url } = decodedState;

    // Construct the redirect URL
    const redirectUrl = `https://${auth0_domain}/authorize?client_id=${client_id}&redirect_uri=${landing_url}&response_type=code&session_transfer_token=${session_transfer_token}`;

    // Redirect to the target URL
    return c.redirect(redirectUrl);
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
