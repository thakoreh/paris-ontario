import localFont from "next/font/local";
import { Newsreader, Libre_Franklin } from "next/font/google";
import Script from "next/script";
import type { Metadata, Viewport } from "next";
import "./design-tokens.css";
import "./globals.css";
import "@/components/local-briefing.css";
import "./resident-edition.css";
import "./design-system.css";
import { Provider } from "@/components/provider";
import { Shell } from "@/components/shell";
import { StructuredData } from "@/components/structured-data";
import { FAVICON_METADATA } from "@/lib/favicon";
import {
  normalizePublicUrl,
  sitePath,
  SITE_DESCRIPTION,
  SITE_NAME,
} from "@/lib/site";
import { SOCIAL_IMAGE_ALT, SOCIAL_IMAGE_PATH } from "@/lib/seo";

const inter = localFont({
  src: "./fonts/inter-latin-variable.woff2",
  weight: "100 900",
  display: "swap",
  fallback: ["system-ui"],
  variable: "--font-inter",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: "variable",
  axes: ["opsz"],
  display: "swap",
  fallback: ["Georgia", "serif"],
  variable: "--font-newsreader",
});

const franklin = Libre_Franklin({
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: "variable",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
  variable: "--font-franklin",
});

const siteUrl = normalizePublicUrl();
const socialImage = sitePath(siteUrl, SOCIAL_IMAGE_PATH) || SOCIAL_IMAGE_PATH;

export const metadata: Metadata = {
  metadataBase: siteUrl || undefined,
  title: {
    default: "Paris Pulse | Local updates for Paris, Ontario",
    template: "%s | Paris Pulse",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  alternates: siteUrl ? { canonical: "/" } : undefined,
  openGraph: {
    title: "Paris Pulse | Local updates for Paris, Ontario",
    description: SITE_DESCRIPTION,
    type: "website",
    locale: "en_CA",
    url: siteUrl ? "/" : undefined,
    siteName: SITE_NAME,
    images: [
      {
        url: socialImage,
        width: 1200,
        height: 630,
        alt: SOCIAL_IMAGE_ALT,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Paris Pulse | Local updates for Paris, Ontario",
    description: SITE_DESCRIPTION,
    images: [socialImage],
  },
  icons: FAVICON_METADATA,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FAF6EC",
};

const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-CA">
      <body className={`${inter.variable} ${newsreader.variable} ${franklin.variable}`}>
        <StructuredData base={siteUrl} />
        <Provider>
          <Shell>{children}</Shell>
        </Provider>
        {gaMeasurementId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${gaMeasurementId}');`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
