// The JSON payload contains only fixed categories, never URLs. Keep
// production off until separately approved.
export const previewAnalyticsHost = "annlonny-website-migration-preview.ridewithlonny.workers.dev";
export const marketingPath = "/api/marketing-event";
const sources = ["instagram", "google", "referral", "snow-journey", "direct", "unknown", "other"] as const;
type Source = (typeof sources)[number];
export type ContactPerson = "ann" | "lonny" | "brand";
export type ContactPlatform = "line" | "whatsapp" | "wechat" | "instagram";
export type ContactAction = "open_link" | "view_qr" | "copy_id";
export type MarketingEvent =
  | { event: "page_view" }
  | { event: "contact_click"; person: ContactPerson; platform: ContactPlatform; action: ContactAction }
  | { event: "region_select"; value: "japan" | "australia" }
  | { event: "language_change"; value: "zh-Hant" | "en" };

function isSource(value: unknown): value is Source {
  return sources.some((source) => source === value);
}

export function classifySource(search: string, referrer: string, ownHost: string): Source {
  const tags = new URLSearchParams(search);
  const values = tags.getAll("utm_source");
  if (values.length) return values.length === 1 && isSource(values[0]) ? values[0] : "other";
  if (!referrer) return "unknown"; // A visit with no referrer is not necessarily direct.
  try {
    const url = new URL(referrer);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "unknown";
    const host = url.hostname;
    if (host === ownHost) return "unknown";
    if (host === "instagram.com" || host.endsWith(".instagram.com")) return "instagram";
    if (["google.com", "google.com.au", "google.co.jp", "google.com.tw"].some((domain) => host === domain || host.endsWith("." + domain))) return "google";
    if (host === "journey.annlonny.com") return "snow-journey";
    return "other";
  } catch {
    return "unknown";
  }
}

export function eventBlobs(input: unknown): string[] | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const { event, source, person, platform, action, value } = input as Record<string, unknown>;
  const fields = Object.keys(input).length;
  if (!isSource(source)) return null;
  if (event === "page_view" && fields === 2) return [event, source];
  if (event === "region_select" && fields === 3 && (value === "japan" || value === "australia")) return [event, source, "", "", "", value];
  if (event === "language_change" && fields === 3 && (value === "zh-Hant" || value === "en")) return [event, source, "", "", "", value];
  if (event !== "contact_click" || fields !== 5 || (person !== "ann" && person !== "lonny" && person !== "brand")) return null;
  if (person === "brand" && platform !== "instagram") return null;
  const valid =
    (platform === "instagram" || platform === "whatsapp") && action === "open_link" ||
    platform === "line" && (action === "open_link" || action === "view_qr") ||
    platform === "wechat" && (action === "view_qr" || action === "copy_id");
  return valid ? [event, source, person, platform as string, action as string] : null;
}

export function createMarketingRecorder() {
  let sourceForPage: Source | undefined;
  let pageViewSent = false;
  return (event: MarketingEvent, location: { hostname: string; search: string }, referrer: string, optedOut: boolean, send: typeof fetch) => {
    if (location.hostname !== previewAnalyticsHost || optedOut) return;
    if (event.event === "page_view") {
      if (pageViewSent) return;
      pageViewSent = true;
    }
    try {
      sourceForPage ??= classifySource(location.search, referrer, location.hostname);
      // Keepalive supports navigation without awaiting or retrying the request.
      void send(marketingPath, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...event, source: sourceForPage }),
        credentials: "omit",
        // Keep the POST Origin usable while omitting the current path/query.
        referrerPolicy: "origin",
        redirect: "error",
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Blocked analytics must never interrupt a contact or booking action.
    }
  };
}

const record = createMarketingRecorder();
export function recordMarketingEvent(event: MarketingEvent): void {
  if (typeof window === "undefined" || window.location.hostname !== previewAnalyticsHost) return;
  const optedOut = navigator.doNotTrack === "1" || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
  record(event, window.location, document.referrer, optedOut, (path, options) => window.fetch(path, options));
}

export function recordContact(person: ContactPerson, platform: ContactPlatform, action: ContactAction): void {
  recordMarketingEvent({ event: "contact_click", person, platform, action });
}
