"use client";

import { useState } from "react";
import { Facebook, Phone, Instagram, Smartphone, Twitter, Youtube } from "lucide-react";
import LanguageMenu from "@/components/i18n/LanguageMenu";
import { useLocale } from "@/lib/useLocale";
import { telHref } from "@/lib/constants";
import { useContact } from "@/lib/useContact";
import { useSiteSettings } from "@/lib/useSiteSettings";
import { APP_PROMO } from "@/lib/appPromo";
import AppComingSoonDialog from "./AppComingSoonDialog";

/** The social icons; each shows once the admin has given its link in Settings → Social media (no dead "#" links). */
const SOCIAL_LINKS = [
  { key: "facebook", label: "Facebook", icon: Facebook },
  { key: "instagram", label: "Instagram", icon: Instagram },
  { key: "youtube", label: "YouTube", icon: Youtube },
  { key: "twitter", label: "X (Twitter)", icon: Twitter },
] as const;

/**
 * Thin utility bar above the main header: language choice, app promo, and
 * support contact. Visible at every screen size.
 *
 * The app link and support number are placeholders until real values are
 * available (no app or support line is live yet).
 */
export default function TopBar() {
  const contact = useContact();
  const settings = useSiteSettings();
  const social = SOCIAL_LINKS.map((s) => ({ ...s, href: settings?.social[s.key] ?? "" })).filter((s) => s.href);
  // The language the visitor reads in (the page itself is translated by GTranslate; see lib/gtranslate.ts).
  const activeLang = useLocale();
  const [appOpen, setAppOpen] = useState(false);

  return (
    <div className="fixed inset-x-0 top-0 z-[60] flex h-10 items-center border-b border-[#d4af37]/30 bg-maroon px-4 text-xs text-white/90 sm:px-6 xl:px-20">
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4">
        <LanguageMenu tone="dark" />

        <div className="flex items-center gap-3 sm:gap-5">
          <button
            type="button"
            onClick={() => setAppOpen(true)}
            className="hidden items-center gap-2 rounded-md bg-[#b34f00] px-3 py-1.5 font-semibold text-white transition-colors hover:bg-[#943f00] sm:flex"
          >
            <Smartphone className="h-3.5 w-3.5" aria-hidden />
            <span className="notranslate whitespace-nowrap" translate="no">{APP_PROMO[activeLang].get}</span>
            <span className="notranslate rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#b34f00]" translate="no">
              {APP_PROMO[activeLang].soon}
            </span>
          </button>

          {/* Tap or click to call: opens the phone app on a mobile, or the default calling app on a computer. */}
          <a
            href={telHref(contact.phone)}
            className="hidden items-center gap-1.5 whitespace-nowrap transition-colors hover:text-white xl:flex"
            aria-label={`Call 24x7 support on ${contact.phone}`}
          >
            <Phone className="h-3.5 w-3.5" aria-hidden />
            {"24x7 Support"} · {contact.phone}
          </a>
          <a href={telHref(contact.phone)} aria-label={`Call support on ${contact.phone}`} className="text-white/80 transition-colors hover:text-white xl:hidden">
            <Phone className="h-4 w-4" aria-hidden />
          </a>

          {social.length > 0 && (
            <div className="flex items-center gap-3">
              {social.map(({ href, label, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="text-white/80 transition-colors hover:text-white"
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
      {appOpen && <AppComingSoonDialog locale={activeLang} onClose={() => setAppOpen(false)} />}
    </div>
  );
}
