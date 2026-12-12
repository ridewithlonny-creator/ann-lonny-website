import { sitePage, type SiteSearch } from "../site-page";

export default function Page({ searchParams }: { searchParams: SiteSearch }) {
  return sitePage("zh", searchParams);
}
