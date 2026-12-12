import type { Locale } from "./content";
import Home from "./home";

export type SiteSearch = Promise<Record<string, string | string[] | undefined>>;

export async function sitePage(locale: Locale, searchParams: SiteSearch) {
  const query = await searchParams;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    for (const entry of Array.isArray(value) ? value : [value]) {
      if (typeof entry === "string") params.append(key, entry);
    }
  }
  return <Home
    locale={locale}
    initialSearch={params.size ? `?${params}` : ""}
    initialBooking={query.booking === "australia" ? "australia" : "japan"}
    initialPricing={query.pricing === "australia" ? "australia" : "japan"}
  />;
}
