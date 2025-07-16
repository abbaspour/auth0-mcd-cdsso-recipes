import { Hono } from 'hono';
import { html } from 'hono/html';

interface Env {
  Bindings: {
    AUTH0_DOMAIN: string;
    AUTH0_CLIENT_ID: string;
    AUTH0_CLIENT_SECRET: string;
  }
}


const app = new Hono<Env>();

app.get('/', (c) => {
  const { AUTH0_DOMAIN, AUTH0_CLIENT_ID, AUTH0_CLIENT_SECRET } = c.env;

  // Set variables in the context
/*
  c.set('auth0Domain', AUTH0_DOMAIN);
  c.set('auth0ClientId', AUTH0_CLIENT_ID);
  c.set('auth0ClientSecret', AUTH0_CLIENT_SECRET);
*/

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

// noinspection JSUnusedGlobalSymbols
export default app;
