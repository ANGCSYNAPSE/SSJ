"use client";

import { useState } from "react";
import { Facebook, Lightbulb, Phone, Instagram, Smartphone, Twitter, Youtube } from "lucide-react";
import LanguageMenu from "@/components/i18n/LanguageMenu";
import { useLocale } from "@/lib/useLocale";
import { telHref } from "@/lib/constants";
import { useContact } from "@/lib/useContact";
import { useSiteSettings } from "@/lib/useSiteSettings";
import { APP_PROMO } from "@/lib/appPromo";
import { useCopy } from "@/lib/hindi";
import AppComingSoonDialog from "./AppComingSoonDialog";
import SuggestionDialog from "./SuggestionDialog";

const NOTICE_EN = { line: "This website is still being built, so some things may not work well yet. Please share your suggestions with us.", cta: "Give a suggestion" };
const NOTICE_HI: typeof NOTICE_EN = { line: "यह वेबसाइट अभी प्रगति पर है, इसमें कुछ कमियाँ हो सकती हैं। कृपया अपने सुझाव हमें ज़रूर दें।", cta: "सुझाव दें" };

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
  const [suggestOpen, setSuggestOpen] = useState(false);
  const { t: notice } = useCopy(NOTICE_EN, NOTICE_HI);

  return (
    <div className="fixed inset-x-0 top-0 z-[60] flex h-10 items-center border-b border-pf-d4af37/30 bg-pf-6b1f1f px-4 text-xs text-white/90 sm:px-6 xl:px-20">
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4">
        <LanguageMenu tone="dark" />

        {/* a slow running line: the site is still being built, with a button to send a suggestion */}
        <button
          type="button"
          onClick={() => setSuggestOpen(true)}
          className="group flex min-w-0 flex-1 items-center gap-2 text-left text-pf-ffe9b0 transition-colors hover:text-white"
          title={notice.cta}
        >
          <span className="topbar-marquee relative min-w-0 flex-1 overflow-hidden whitespace-nowrap">
            <span className="topbar-marquee-track inline-block pl-[100%]">{notice.line}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 rounded-md border border-pf-ffd66b/50 px-2 py-1 font-semibold text-pf-ffd66b group-hover:border-white group-hover:text-white">
            <Lightbulb className="h-3.5 w-3.5" aria-hidden />
            <span className="hidden sm:inline">{notice.cta}</span>
          </span>
        </button>

        <div className="flex items-center gap-3 sm:gap-5">
          <button
            type="button"
            onClick={() => setAppOpen(true)}
            className="hidden items-center gap-2 rounded-md bg-pf-b34f00 px-3 py-1.5 font-semibold text-white transition-colors hover:bg-pf-943f00 sm:flex"
          >
            <Smartphone className="h-3.5 w-3.5" aria-hidden />
            <span className="notranslate whitespace-nowrap" translate="no">{APP_PROMO[activeLang].get}</span>
            <span className="notranslate rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-pf-b34f00" translate="no">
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
      {suggestOpen && <SuggestionDialog onClose={() => setSuggestOpen(false)} />}
    </div>
  );
}
