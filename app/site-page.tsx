import type { Locale } from "./content";
import Home from "./home";

export type SiteSearch = Promise<Record<string, string | string[] | undefined>>;

export async function sitePage(locale: Locale, searchParams: SiteSearch) {
  const query = await searchParams;
  return <Home
    locale={locale}
    initialBooking={query.booking === "australia" ? "australia" : "japan"}
    initialPricing={query.pricing === "australia" ? "australia" : "japan"}
  />;
}
