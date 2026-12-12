import type { Metadata } from "next";
import "./globals.css";
import AuthProvider from "@/components/auth/AuthProvider";
import NotificationWatcher from "@/components/notifications/NotificationWatcher";
import RankCelebration from "@/components/ranks/RankCelebration";
import { PolicyHost } from "@/components/legal/PolicyDialog";
import { ToastProvider } from "@/components/ui/Toast";
import GTranslateWidget from "@/components/i18n/GTranslateWidget";
import ApplyLanguage from "@/components/i18n/ApplyLanguage";
import HindiPolish from "@/components/i18n/HindiPolish";
import TranslateGuard from "@/components/i18n/TranslateGuard";
import { NavigationTracker } from "@/components/ui/BackButton";
import ReferralCapture from "@/components/referral/ReferralCapture";
import { SevaCatalogueProvider } from "@/components/seva/SevaCatalogue";
import { loadSevaChanges } from "@/lib/sevaChanges";

export const metadata: Metadata = {
  title: {
    default: "Shyam Jagat Foundation — सहयोग, सेवा और समर्पण",
    template: "%s | Shyam Jagat Foundation",
  },
  description:
    "Shyam Jagat Foundation is a platform dedicated to spreading devotion and serving humanity.",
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
        <link
          href="https://fonts.googleapis.com/css2?family=Tangerine:wght@700&family=Noto+Serif+Devanagari:wght@100..900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">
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
