import type { Metadata } from "next";
import { headers } from "next/headers";
import { siteConfig } from "./content";
import "./globals.css";

const officialOrigin = "https://annlonny.com";
const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: siteConfig.brandName,
  url: `${officialOrigin}/`,
  sameAs: [siteConfig.sharedInstagramUrl],
};
const organizationJson = JSON.stringify(organization).replace(/</g, "\\u003c");

async function getOrigin() {
  const requestHeaders = await headers();
  const host = requestHeaders.get("host") ?? "localhost:3000";
  const forwardedProtocol = requestHeaders.get("x-forwarded-proto");
  const protocol = forwardedProtocol ?? (host.startsWith("localhost") ? "http" : "https");
  return `${protocol}://${host}`;
}

export async function generateMetadata(): Promise<Metadata> {
  const baseUrl = await getOrigin();
  const primaryUrl = baseUrl === officialOrigin ? `${baseUrl}/` : baseUrl;

  return {
    ...(baseUrl === officialOrigin ? { metadataBase: new URL(primaryUrl) } : {}),
    title: "北海道二世谷中文滑雪教練｜Ann&Lonny 雙板・單板私人課程",
    description:
      "Ann 與 Lonny 在日本北海道及澳洲 Perisher 提供中英文雙板與單板私人教學。查看課程價格、教練資格、學生評價與訂課方式。",
    icons: {
      icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    },
    alternates: {
      canonical: primaryUrl,
    },
    openGraph: {
      type: "website",
      url: primaryUrl,
      siteName: "Ann&Lonny",
      title: "Ann&Lonny｜專屬雙板與單板課程",
      description:
        "根據你的程度、目標與信心，提供安全、專業且有趣的雙板與單板課程。",
      images: [
        {
          url: `${baseUrl}/og.png`,
          width: 1200,
          height: 630,
          alt: "Ann&Lonny 專屬雙板與單板課程",
        },
      ],
      locale: "zh_TW",
      alternateLocale: ["en_AU"],
    },
    twitter: {
      card: "summary_large_image",
      title: "Ann&Lonny｜專屬雙板與單板課程",
      description:
        "根據你的程度、目標與信心，提供安全、專業且有趣的雙板與單板課程。",
      images: [`${baseUrl}/og.png`],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const isOfficialSite = (await getOrigin()) === officialOrigin;
  return (
    <html lang="zh-Hant">
      <body>
        {isOfficialSite && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: organizationJson }} />
        )}
        {children}
      </body>
    </html>
  );
}
