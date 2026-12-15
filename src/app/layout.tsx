import type { Metadata } from "next";
import "./globals.css";
import AuthProvider from "@/components/auth/AuthProvider";
import NotificationWatcher from "@/components/notifications/NotificationWatcher";
import RankCelebration from "@/components/ranks/RankCelebration";
import { PolicyHost } from "@/components/legal/PolicyHost";
import { ToastProvider } from "@/components/ui/Toast";
import GTranslateWidget from "@/components/i18n/GTranslateWidget";
import ApplyLanguage from "@/components/i18n/ApplyLanguage";
import HindiPolish from "@/components/i18n/HindiPolish";
import TranslateGuard from "@/components/i18n/TranslateGuard";
import { NavigationTracker } from "@/components/ui/BackButton";
import ReferralCapture from "@/components/referral/ReferralCapture";
import { SevaCatalogueProvider } from "@/components/seva/SevaCatalogue";
import { loadSevaChanges } from "@/lib/sevaChanges";
import JsonLd from "@/components/seo/JsonLd";
import { ORGANIZATION_SCHEMA, PUBLIC_URL, SHARE_IMAGE, WEBSITE_SCHEMA } from "@/lib/seo";

const DEFAULT_DESCRIPTION =
  "Shyam Jagat Foundation brings devotees of Baba Shyam (Khatu Shyam Ji) together for seva, bhajan, aarti, temples, events and community work across India.";

export const metadata: Metadata = {
  title: {
    default: "Shyam Jagat Foundation — सहयोग, सेवा और समर्पण",
    template: "%s | Shyam Jagat Foundation",
  },
  description: DEFAULT_DESCRIPTION,
  // every relative address (canonical links, share pictures) is made full with the live domain
  metadataBase: new URL(PUBLIC_URL),
  applicationName: "Shyam Jagat Foundation",
  keywords: ["Shyam Jagat", "Khatu Shyam", "Baba Shyam", "Khatushyamji", "Shyam Baba aarti", "Shyam bhajan", "seva", "Shyam mandir"],
  openGraph: {
    type: "website",
    siteName: "Shyam Jagat Foundation",
    locale: "en_IN",
    title: "Shyam Jagat Foundation — सहयोग, सेवा और समर्पण",
    description: DEFAULT_DESCRIPTION,
    images: [SHARE_IMAGE],
  },
  twitter: { card: "summary_large_image", images: [SHARE_IMAGE.url] },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  // Google Search Console: the code from "HTML tag" verification, set as GOOGLE_SITE_VERIFICATION on Vercel
  ...(process.env.GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } } : {}),
  // the logo on a white rounded square, so it shows on dark browser tabs too
  icons: {
    icon: [
      { url: "/images/brand/favicon.png", type: "image/png", sizes: "192x192" },
      { url: "/favicon.ico", sizes: "48x48" },
    ],
    apple: { url: "/images/brand/apple-icon.png", sizes: "180x180" },
  },
};

/**
 * Owns only the document shell and the session. Page chrome differs per
 * section, so the header and footer are chosen by the route group layouts:
 * (site) gets both, (auth) drops the footer.
 */
export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // the "Give Seva" cards as the team last saved them
  const sevaChanges = await loadSevaChanges();
  return (
    <html lang="en">
      <head>
        {/* Noto Serif Devanagari — loaded from the Google Fonts CDN itself
            (not self-hosted via next/font) per explicit request, since the
            self-hosted static-weight build rendered subtly differently from
            the full variable-weight CDN version used in the reference. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* This is the root layout, so the font reaches every page; the rule below is written for the older pages/_document setup. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Tangerine:wght@700&family=Noto+Serif+Devanagari:wght@100..900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">
        <JsonLd data={[ORGANIZATION_SCHEMA, WEBSITE_SCHEMA]} />
        <TranslateGuard />
        <GTranslateWidget />
        <ApplyLanguage />
        <HindiPolish />
        <NavigationTracker />
        <ReferralCapture />
        <ToastProvider>
          <AuthProvider>
            <NotificationWatcher />
            <RankCelebration />
            <PolicyHost />
            <SevaCatalogueProvider changes={sevaChanges}>{children}</SevaCatalogueProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
