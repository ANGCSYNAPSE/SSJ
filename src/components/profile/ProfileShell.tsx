"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowLeft, Award, LogOut, Menu, Settings, Wallet, X } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import NotificationBell from "@/components/notifications/NotificationBell";
import RegistrationGate from "@/components/payments/RegistrationGate";
import LanguageMenu from "@/components/i18n/LanguageMenu";
import { SITE } from "@/lib/constants";

/**
 * The frame around the profile page: a slim header with the logo, a way back to the website, the notification bell and sign out,
 * and nothing else. None of the website's menu is here, so the profile feels like a place of its own, as if the person has
 * stepped out of the site into their own account.
 */
/** The sections a phone reaches from the menu at the top, not the bottom bar. */
const PHONE_MENU = [
  { hash: "certificates", label: "My certificates", icon: Award },
  { hash: "payments", label: "Payment history", icon: Wallet },
  { hash: "settings", label: "Settings", icon: Settings },
];

/** On a phone: the menu button and its list. Each item is a link to its section of the profile (#certificates ...). */
function PhoneMenu() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  return (
    <div ref={box} className="relative lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e0b94f] text-maroon transition-colors hover:bg-[#fff4d6]"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>
      {open && (
        <div className="absolute right-0 top-11 z-50 w-56 overflow-hidden rounded-2xl border border-[#e8d7bf] bg-white p-1.5 shadow-[0_18px_40px_rgba(62,24,21,0.18)] animate-[rankRise_160ms_ease-out]">
          {PHONE_MENU.map(({ hash, label, icon: Icon }) => (
            // a plain link: on the profile it only changes the #section, which the page follows
            <a key={hash} href={`/profile#${hash}`} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#3e1815] hover:bg-[#fff4e4]">
              <Icon className="h-4 w-4 text-[#e87722]" aria-hidden />
              {label}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProfileShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  return (
    <div className="relative flex min-h-screen flex-col bg-gradient-to-br from-[#fff4e4] via-[#fffaf1] to-[#fdecd8]">
      {/* soft light behind the glass: saffron, maroon and gold, kept still while the page scrolls */}
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 top-10 h-[520px] w-[520px] rounded-full bg-[#f47700]/20 blur-[120px]" />
        <div className="absolute -right-32 top-[28%] h-[560px] w-[560px] rounded-full bg-[#6b1f1f]/[0.14] blur-[130px]" />
        <div className="absolute -bottom-40 left-[30%] h-[480px] w-[480px] rounded-full bg-[#e0b94f]/25 blur-[120px]" />
      </div>
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/60 bg-white/65 shadow-[0_6px_24px_rgba(107,31,31,0.06)] backdrop-blur-xl">
        <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#e47105] via-[#ffd04f] to-[#e47105]" />
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-8 lg:px-[88px]">
          <Link href="/profile" className="flex min-w-0 items-center gap-3" aria-label="My profile">
            <span className="relative block h-11 w-11 shrink-0">
              <Image src="/images/brand/logo.svg" alt="" fill unoptimized className="object-contain" />
            </span>
            <span className="hidden min-w-0 leading-tight sm:block">
              <span className="notranslate block max-w-[38vw] truncate font-serif text-lg font-bold text-maroon" translate="no">
                {user?.fullName ?? "My profile"}
              </span>
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <LanguageMenu />
            <Link href="/" aria-label="Back to website" className="flex items-center gap-1.5 rounded-full border border-[#e0b94f] px-3 py-2 text-xs font-bold text-maroon transition-all hover:-translate-y-0.5 hover:bg-[#fff4d6] sm:px-4">
              <ArrowLeft className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">{"Back to website"}</span>
            </Link>
            {user && user.access !== "volunteer" && <NotificationBell />}
            {user && (
              <button type="button" onClick={() => void logout()} className="flex items-center gap-1.5 rounded-full bg-[#fff1d8] px-3 py-2 text-xs font-bold text-maroon transition-colors hover:bg-[#fde0b0] sm:px-4">
                <LogOut className="h-4 w-4 text-[#e87722]" aria-hidden />
                <span className="hidden sm:inline">{"Sign out"}</span>
              </button>
            )}
            {user && user.access !== "volunteer" && <PhoneMenu />}
          </div>
        </div>
      </header>

      <main className="relative flex-1 pt-16">
        <RegistrationGate>{children}</RegistrationGate>
      </main>

      <footer className="relative border-t border-white/60 bg-white/50 px-4 py-5 backdrop-blur-xl text-center text-xs text-[#8a8580]">
        &copy; {new Date().getFullYear()} {SITE.name} · {"Faith, Service, Humanity"}
      </footer>
    </div>
  );
}
