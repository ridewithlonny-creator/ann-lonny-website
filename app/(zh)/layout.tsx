import SiteDocument, { siteMetadata } from "../site-document";

export const generateMetadata = () => siteMetadata("zh");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SiteDocument locale="zh">{children}</SiteDocument>;
}
