"use client";

import Image from "next/image";
import Link from "next/link";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Home, LogOut, UserRound } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import NotificationBell from "@/components/notifications/NotificationBell";
import RegistrationGate from "@/components/payments/RegistrationGate";
import TopBar from "@/components/layout/TopBar";
import { SITE } from "@/lib/constants";
import { metalOf, rankLook, useMyRank } from "@/lib/ranks";
import { roleProfileLook } from "@/lib/roleLook";
import { useColourChoice } from "@/lib/profileColours";

const ProfileAvatarContext = createContext<(url: string | null) => void>(() => {});
const ProfileRoleThemeContext = createContext<(theme: string | null) => void>(() => {});

/** The profile page says which role theme the person has (their approved role's), so the whole profile takes its colours. */
export function useProfileRoleTheme(theme: string | null) {
  const set = useContext(ProfileRoleThemeContext);
  useEffect(() => {
    set(theme);
    return () => set(null);
  }, [theme, set]);
}

export function useProfileHeaderAvatar(url: string | null) {
  const setAvatar = useContext(ProfileAvatarContext);
  useEffect(() => {
    setAvatar(url);
    return () => setAvatar(null);
  }, [url, setAvatar]);
}

export default function ProfileShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [accountOpen, setAccountOpen] = useState(false);
  const [avatar, setAvatar] = useState<string | null>(null);
  const [failedAvatar, setFailedAvatar] = useState<string | null>(null);
  const accountButton = useRef<HTMLButtonElement>(null);
  // the rank's colours for the whole profile (every pf-… colour below it); none for a volunteer or no rank: the saffron look
  const rank = useMyRank(!!user && user.access !== "volunteer")?.rank;
  // an approved role's colours come first, unless the person chose their rank's
  const [roleTheme, setRoleTheme] = useState<string | null>(null);
  const choice = useColourChoice(user?.id);
  const look = (choice === "role" ? roleProfileLook(roleTheme) : undefined) ?? rankLook(metalOf(rank?.tier), rank?.tier);
  // set on the page itself, so the dialogs (drawn outside this frame) take the colours too; taken off when leaving the profile
  useEffect(() => {
    if (!look) return;
    const root = document.documentElement.style;
    Object.entries(look).forEach(([name, value]) => root.setProperty(name, value));
    return () => Object.keys(look).forEach((name) => root.removeProperty(name));
  }, [look]);

  return (
    <div
      className="relative flex min-h-screen flex-col bg-gradient-to-br from-pf-fff4e4 via-[#fffaf1] to-pf-fdecd8"
    >
      {/* soft light behind the glass (saffron, maroon and gold, or the rank's own), kept still while the page scrolls */}
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 top-10 h-[520px] w-[520px] rounded-full bg-pf-f47700/20 blur-[120px] transition-colors duration-700" />
        <div className="absolute -right-32 top-[28%] h-[560px] w-[560px] rounded-full bg-pf-6b1f1f/[0.14] blur-[130px] transition-colors duration-700" />
        <div className="absolute -bottom-40 left-[30%] h-[480px] w-[480px] rounded-full bg-pf-e0b94f/25 blur-[120px] transition-colors duration-700" />
      </div>
      <TopBar />
      <header className="fixed inset-x-0 top-10 z-50 border-b border-white/60 bg-white/80 shadow-[0_6px_24px_rgb(var(--pf-6b1f1f,107_31_31)/0.06)] backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-3 px-3 sm:px-6 xl:px-20">
          <Link href="/" className="relative block h-[72px] w-[72px] shrink-0" aria-label="Shyam Jagat home">
            <Image src="/images/brand/logo.svg" alt="" fill unoptimized className="object-cover" />
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            {user && user.access !== "volunteer" && <NotificationBell />}
            {user && (
              <div
                className="relative"
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setAccountOpen(false);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape" && accountOpen) {
                    setAccountOpen(false);
                    accountButton.current?.focus();
                  }
                }}
              >
                <button
                  ref={accountButton}
                  type="button"
                  aria-label="Profile options"
                  aria-expanded={accountOpen}
                  onClick={() => setAccountOpen((open) => !open)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-pf-d4af37/30 bg-[#fff8ec] text-pf-6b1f1f hover:bg-pf-fde9c8"
                >
                  {avatar && avatar !== failedAvatar ? (
                    <Image src={avatar} alt="" width={32} height={32} unoptimized onError={() => setFailedAvatar(avatar)} className="h-8 w-8 rounded-full object-cover" />
                  ) : (
                    <UserRound className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden />
                  )}
                </button>
                {accountOpen && (
                  // z-20: above the gold line along the header's foot, which was drawn over the menu
                  <div className="absolute right-0 top-full z-20 mt-3 w-64 overflow-hidden rounded-2xl border border-pf-d4af37/30 bg-white shadow-[0_16px_40px_rgb(var(--pf-6b1f1f,107_31_31)/0.16)]">
                    <div className="flex items-center gap-3 border-b border-pf-d4af37/20 bg-[#fff8ec] px-3.5 py-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-pf-d4af37/40 bg-white text-pf-6b1f1f">
                        {avatar && avatar !== failedAvatar ? <Image src={avatar} alt="" width={40} height={40} unoptimized className="h-10 w-10 object-cover" /> : <UserRound className="h-5 w-5" aria-hidden />}
                      </span>
                      <span className="min-w-0 leading-tight">
                        <span className="notranslate block truncate text-sm font-bold text-pf-6b1f1f" translate="no">
                          {user.fullName}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-pf-8a7560">{user.email || user.mobile}</span>
                      </span>
                    </div>
                    <div className="p-1.5">
                      <Link href="/" onClick={() => setAccountOpen(false)} className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 text-sm font-semibold text-pf-6b1f1f hover:bg-pf-fff1d8">
                        <Home className="h-4 w-4 shrink-0 text-pf-e87722" aria-hidden />
                        {"Back to the website"}
                      </Link>
                      <button type="button" onClick={() => { setAccountOpen(false); void logout(); }} className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 text-sm font-semibold text-pf-6b1f1f hover:bg-pf-fff1d8">
                        <LogOut className="h-4 w-4 shrink-0 text-pf-e87722" aria-hidden />
                        {"Sign out"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-pf-e0b94f via-pf-ffe08a to-pf-e0b94f" />
      </header>

      <main className="relative flex-1 pt-[112px]">
        <ProfileAvatarContext.Provider value={setAvatar}>
          <ProfileRoleThemeContext.Provider value={setRoleTheme}>
            <RegistrationGate>{children}</RegistrationGate>
          </ProfileRoleThemeContext.Provider>
        </ProfileAvatarContext.Provider>
      </main>

      <footer className="relative border-t border-white/60 bg-white/50 px-4 py-5 backdrop-blur-xl text-center text-xs text-[#8a8580]">
        &copy; {new Date().getFullYear()} {SITE.name} · {"सहयोग, सेवा और समर्पण"}
      </footer>
    </div>
  );
}
