export default {
  async fetch(request: Request, env: any, ctx: any): Promise<Response> {
    return new Response("hello world", {
      headers: { "content-type": "text/plain" },
    });
  },
};