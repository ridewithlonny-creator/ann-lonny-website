import { eventBlobs, previewAnalyticsHost } from "../app/marketing-analytics";

const maxBodyBytes = 256;
type Dataset = { writeDataPoint(point: { indexes: string[]; blobs: string[] }): void };

export async function handleMarketingEvent(request: Request, url: URL, mode?: string, dataset?: Dataset): Promise<Response> {
  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
  const empty = (status: number, extra?: Record<string, string>) => new Response(null, { status, headers: { ...headers, ...extra } });
  if (mode !== "preview" || url.protocol !== "https:" || url.hostname !== previewAnalyticsHost || !dataset) return empty(404);
  if (request.method !== "POST") return empty(405, { Allow: "POST" });
  if (url.search || request.headers.get("Origin") !== url.origin) return empty(403);
  const site = request.headers.get("Sec-Fetch-Site");
  if (site && site !== "same-origin") return empty(403);
  if (request.headers.get("Sec-GPC") === "1" || request.headers.get("DNT") === "1") return empty(204);
  if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") return empty(415);
  if (Number(request.headers.get("Content-Length")) > maxBodyBytes) return empty(413);
  if (!request.body) return empty(400);

  const reader = request.body.getReader();
  const bytes = new Uint8Array(maxBodyBytes);
  let used = 0;
  try {
    for (;;) {
      const item = await reader.read();
      if (item.done) break;
      if (used + item.value.byteLength > maxBodyBytes) {
        void reader.cancel().catch(() => {});
        return empty(413);
      }
      bytes.set(item.value, used);
      used += item.value.byteLength;
    }
  } catch {
    return empty(400);
  }

  let blobs: string[] | null;
  try {
    blobs = eventBlobs(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, used))));
  } catch {
    return empty(400);
  }
  if (!blobs) return empty(400);
  try {
    dataset.writeDataPoint({ indexes: [blobs[0]], blobs });
  } catch {
    return empty(503);
  }
  return empty(204);
}
