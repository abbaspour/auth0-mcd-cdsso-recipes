interface Env {
  ORIGIN_DOMAIN: string;
  TARGET_DOMAIN: string;
}

// noinspection JSUnusedGlobalSymbols
export default {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async fetch(_request: Request, _env: Env, _ctx: ExecutionContext): Promise<Response> {
    return new Response("hello world", {
      headers: { "content-type": "text/plain" },
    });
  },
};