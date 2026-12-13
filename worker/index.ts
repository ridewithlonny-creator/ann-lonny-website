/** Cloudflare Worker entry point for the vinext-starter template. */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  ANNLONNY_WEBSITE_MODE?: "preview" | "production";
  IMAGES?: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

// Image security config. SVG sources with .svg extension auto-skip the
// optimization endpoint on the client side (served directly, no proxy).
// To route SVGs through the optimizer (with security headers), set
// dangerouslyAllowSVG: true in next.config.js and uncomment below:
// const imageConfig: ImageConfig = { dangerouslyAllowSVG: true };

interface Snapshots {
  mode: "production" | "preview";
  origin: string;
  pages: Record<string, string>;
  headers: Record<string, string>;
}

// Only ordinary document navigations with an exact, built URL can use HTML.
// Framework requests, extra parameters and duplicate keys stay on vinext.
function snapshot(request: Request, url: URL, pages?: Snapshots) {
  if (!pages || url.origin !== pages.origin || !request.headers.get("accept")?.includes("text/html")) return;
  const html = pages.pages[url.pathname + url.search];
  if (!html) return;
  for (const key of request.headers.keys()) {
    if (key === "rsc" || key.startsWith("next-") || key.startsWith("x-vinext-")) return;
  }
  if (request.headers.get("accept")?.includes("text/x-component")) return;
  return new Response(request.method === "HEAD" ? null : html, { headers: pages.headers });
}

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext, pages?: Snapshots): Promise<Response> {
    const url = new URL(request.url);
    const mode = env.ANNLONNY_WEBSITE_MODE;
    const noIndex = mode === "preview" || (mode === "production" && url.origin !== "https://annlonny.com");
    const seoHeaders = new Headers();
    if (noIndex) seoHeaders.set("X-Robots-Tag", "noindex, nofollow");
    // This release has no Server Actions, forms or event endpoint.
    if (mode && request.method !== "GET" && request.method !== "HEAD") {
      seoHeaders.set("Allow", "GET, HEAD");
      seoHeaders.set("Cache-Control", "no-store");
      return new Response(null, { status: 405, headers: seoHeaders });
    }

    if (url.pathname === "/en") {
      url.pathname = "/en/";
      seoHeaders.set("Location", url.pathname + url.search);
      return new Response(null, { status: 308, headers: seoHeaders });
    }

    if (mode && (url.pathname === "/robots.txt" || url.pathname === "/sitemap.xml")) {
      const origin = mode === "production" ? "https://annlonny.com" : url.origin;
      if (url.pathname === "/robots.txt") {
        // Leave the preview crawlable so crawlers can observe the noindex header.
        seoHeaders.set("Content-Type", "text/plain; charset=utf-8");
        return new Response(`User-agent: *\nAllow: /\n${mode === "production" && !noIndex ? `Sitemap: ${origin}/sitemap.xml\n` : ""}`, { headers: seoHeaders });
      }
      seoHeaders.set("Content-Type", "application/xml; charset=utf-8");
      if (noIndex || mode !== "production") return new Response(null, { status: 404, headers: seoHeaders });
      return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc></url><url><loc>${origin}/en/</loc></url></urlset>\n`, { headers: seoHeaders });
    }

    if (url.pathname === "/_vinext/image") {
      const images = env.IMAGES;
      if (!images) return new Response("Not Found", { status: 404, headers: seoHeaders });
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      return handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => {
          const result = await images.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          return result.response();
        },
      }, allowedWidths);
    }

    // Use the actual Worker URL, not user-supplied forwarded headers, for metadata.
    const headers = new Headers(request.headers);
    if (mode) {
      headers.set("host", url.host);
      headers.set("x-forwarded-proto", url.protocol.slice(0, -1));
      // An empty agent bypasses vinext's blocking metadata rule, even with /.*/.
      if (!headers.get("user-agent")) headers.set("user-agent", "AnnLonnyDocument/1.0");
    }
    const response = (mode && pages?.mode === mode && snapshot(request, url, pages))
      || await handler.fetch(mode ? new Request(request, { headers }) : request, env, ctx);
    if (!mode) return response;
    const result = new Response(response.body, response);
    if (noIndex) result.headers.set("X-Robots-Tag", "noindex, nofollow");
    if (result.headers.get("Content-Type")?.startsWith("text/html")) {
      result.headers.append("Content-Security-Policy", "frame-ancestors 'none'; base-uri 'self'; object-src 'none'");
      result.headers.set("X-Content-Type-Options", "nosniff");
      result.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
      result.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    }
    return result;
  },
};

export default worker;
