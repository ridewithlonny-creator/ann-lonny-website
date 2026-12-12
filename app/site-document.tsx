import type { Metadata } from "next";
import { headers } from "next/headers";
import { type Locale, siteConfig } from "./content";
import "./globals.css";

const officialOrigin = "https://annlonny.com";
const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${officialOrigin}/#organization`,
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

export async function siteMetadata(locale: Locale): Promise<Metadata> {
  const baseUrl = await getOrigin();
  const english = locale === "en";
  const official = baseUrl === officialOrigin;
  const primaryUrl = english ? `${baseUrl}/en/` : official ? `${baseUrl}/` : baseUrl;
  const title = english ? "Private Ski & Snowboard Lessons in Niseko | Ann&Lonny" : "北海道二世谷中文滑雪教練｜Ann&Lonny 雙板・單板私人課程";
  const description = english
    ? "Personalised ski and snowboard lessons in Hokkaido, Japan and Perisher, Australia. Meet your instructors, explore lesson prices and find out how to book."
    : "Ann 與 Lonny 在日本北海道及澳洲 Perisher 提供中英文雙板與單板私人教學。查看課程價格、教練資格、學生評價與訂課方式。";
  const socialTitle = english ? "Private Ski & Snowboard Lessons | Ann&Lonny" : "Ann&Lonny｜專屬雙板與單板課程";
  const socialDescription = english ? "Private ski and snowboard lessons tailored to your ability, goals and confidence." : "根據你的程度、目標與信心，提供安全、專業且有趣的雙板與單板課程。";

  return {
    ...(official ? { metadataBase: new URL(officialOrigin) } : {}),
    title,
    description,
    icons: {
      icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    },
    alternates: {
      canonical: primaryUrl,
      ...(official ? { languages: {
        "zh-Hant": `${officialOrigin}/`,
        en: `${officialOrigin}/en/`,
        "x-default": `${officialOrigin}/`,
      } } : {}),
    },
    openGraph: {
      type: "website",
      url: primaryUrl,
      siteName: "Ann&Lonny",
      title: socialTitle,
      description: socialDescription,
      images: [
        {
          url: `${baseUrl}/og.png`,
          width: 1200,
          height: 630,
          alt: english ? "Ann&Lonny private ski and snowboard lessons" : "Ann&Lonny 專屬雙板與單板課程",
        },
      ],
      locale: english ? "en_AU" : "zh_TW",
      alternateLocale: [english ? "zh_TW" : "en_AU"],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description: socialDescription,
      images: [`${baseUrl}/og.png`],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function SiteDocument({
  children,
  locale,
}: Readonly<{
  children: React.ReactNode;
  locale: Locale;
}>) {
  const isOfficialSite = (await getOrigin()) === officialOrigin;
  return (
    <html lang={locale === "en" ? "en" : "zh-Hant"}>
      <body>
        {isOfficialSite && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: organizationJson }} />
        )}
        {children}
      </body>
    </html>
  );
}
