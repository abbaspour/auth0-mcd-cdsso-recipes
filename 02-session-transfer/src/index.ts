import { Hono } from 'hono';
import {auth, OIDCVariables} from "@auth0/auth0-hono";

interface Env {
  Bindings: {
    AUTH0_DOMAIN: string;
    AUTH0_CLIENT_ID: string;
    AUTH0_CLIENT_SECRET: string;
    BASE_URL: string;
  },
  Variables: OIDCVariables;
}

const app = new Hono<Env>();

// Configure auth middleware with Auth0 options
app.use('/*', (c, next) => {
  try {
    const authMiddleware = auth({
      domain: c.env.AUTH0_DOMAIN,
      clientID: c.env.AUTH0_CLIENT_ID,
      clientSecret: c.env.AUTH0_CLIENT_SECRET,
      baseURL: c.env.BASE_URL,
      session: {
        secret: "password_at_least_32_characters_long",
      },
    });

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

  return c.text(`Hello ${session?.user?.name}!`);
});

/*
app.get('/', (c) => {
  const { AUTH0_DOMAIN, AUTH0_CLIENT_ID, AUTH0_CLIENT_SECRET } = c.env;

  return c.html(html`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <title>Session Transfer Worker</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            margin: 40px;
            line-height: 1.6;
          }
          h1 {
            color: #333;
          }
          .env-var {
            background-color: #f4f4f4;
            padding: 10px;
            border-radius: 5px;
            margin-bottom: 10px;
          }
        </style>
      </head>
      <body>
        <h1>Session Transfer Worker</h1>
        <h2>Environment Variables:</h2>
        <div class="env-var">
          <strong>AUTH0_DOMAIN:</strong> ${AUTH0_DOMAIN}
        </div>
        <div class="env-var">
          <strong>AUTH0_CLIENT_ID:</strong> ${AUTH0_CLIENT_ID}
        </div>
        <div class="env-var">
          <strong>AUTH0_CLIENT_SECRET:</strong> ${AUTH0_CLIENT_SECRET.substring(0, 3)}...${AUTH0_CLIENT_SECRET.substring(AUTH0_CLIENT_SECRET.length - 3)}
        </div>
      </body>
    </html>
  `);
});
*/

// noinspection JSUnusedGlobalSymbols
export default app;
