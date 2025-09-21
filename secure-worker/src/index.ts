/**
 * Welcome to Cloudflare Workers! This is your first worker.
 *
 * - Run `npm run dev` in your terminal to start a development server
 * - Open a browser tab at http://localhost:8787/ to see your worker in action
 * - Run `npm run deploy` to publish your worker
 *
 * Bind resources to your worker in `wrangler.jsonc`. After adding bindings, a type definition for the
 * `Env` object can be regenerated with `npm run cf-typegen`.
 *
 * Learn more at https://developers.cloudflare.com/workers/
 */

export interface Env {
  FLAG_BUCKET: R2Bucket; // binding to your R2 bucket
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Cloudflare Access injects the authenticated user email into this header
    const email: string = request.headers.get("cf-access-authenticated-user-email") || "unknown@example.com";
    const country: string = (request as any).cf?.country || "UNKNOWN"; 
    const timestamp: string = new Date().toISOString();

    // Route: /secure
    if (url.pathname === "/secure") {
      const html = `
        <html>
          <body>
            <p>${email} authenticated at ${timestamp} from 
              <a href="/secure/${country}">${country}</a>
            </p>
          </body>
        </html>
      `;
      return new Response(html, {
        headers: { "Content-Type": "text/html; charset=UTF-8" },
      });
    }

    // Route: /secure/:country
    if (url.pathname.startsWith("/secure/")) {
      const parts = url.pathname.split("/");
      const countryCode = parts[2]; 

      try {
        const object = await env.FLAG_BUCKET.get(`${countryCode}.png`);
        if (!object) {
          return new Response("Flag not found", { status: 404 });
        }

        return new Response(object.body, {
          headers: { "Content-Type": "image/png" },
        });
      } catch (err) {
        return new Response("Error fetching flag", { status: 500 });
      }
    }

    return new Response("Not Found", { status: 404 });
  },
};