/** Cloudflare Worker entry point for the vinext-starter template. */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";
import { marketingPath } from "../app/marketing-analytics";
import { handleMarketingEvent } from "./marketing-events";

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  ANNLONNY_WEBSITE_MODE?: "preview" | "production";
  MARKETING_EVENTS?: Parameters<typeof handleMarketingEvent>[3];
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

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const mode = env.ANNLONNY_WEBSITE_MODE;
    if (url.pathname === marketingPath) return handleMarketingEvent(request, url, mode, env.MARKETING_EVENTS);
    const noIndex = mode === "preview" || (mode === "production" && url.origin !== "https://annlonny.com");
    const seoHeaders = new Headers();
    if (noIndex) seoHeaders.set("X-Robots-Tag", "noindex, nofollow");
    // This site has no Server Actions or form submissions. The event route
    // above is the sole POST consumer; never pass other bodies to the renderer.
    if (mode && request.method !== "GET" && request.method !== "HEAD") {
      seoHeaders.set("Allow", "GET, HEAD");
      seoHeaders.set("Cache-Control", "no-store");
      return new Response(null, { status: 405, headers: seoHeaders });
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
      return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc></url></urlset>\n`, { headers: seoHeaders });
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
    }
    const response = await handler.fetch(mode ? new Request(request, { headers }) : request, env, ctx);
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
