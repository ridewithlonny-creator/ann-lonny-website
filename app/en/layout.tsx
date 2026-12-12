import SiteDocument, { siteMetadata } from "../site-document";

export const generateMetadata = () => siteMetadata("en");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SiteDocument locale="en">{children}</SiteDocument>;
}
