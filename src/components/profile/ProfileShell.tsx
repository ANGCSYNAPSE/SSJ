"use client";

import Image from "next/image";
import Link from "next/link";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { LogOut, UserRound } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import NotificationBell from "@/components/notifications/NotificationBell";
import RegistrationGate from "@/components/payments/RegistrationGate";
import TopBar from "@/components/layout/TopBar";
import { SITE } from "@/lib/constants";

const ProfileAvatarContext = createContext<(url: string | null) => void>(() => {});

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

  return (
    <div className="relative flex min-h-screen flex-col bg-gradient-to-br from-[#fff4e4] via-[#fffaf1] to-[#fdecd8]">
      {/* soft light behind the glass: saffron, maroon and gold, kept still while the page scrolls */}
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 top-10 h-[520px] w-[520px] rounded-full bg-[#f47700]/20 blur-[120px]" />
        <div className="absolute -right-32 top-[28%] h-[560px] w-[560px] rounded-full bg-[#6b1f1f]/[0.14] blur-[130px]" />
        <div className="absolute -bottom-40 left-[30%] h-[480px] w-[480px] rounded-full bg-[#e0b94f]/25 blur-[120px]" />
      </div>
      <TopBar />
      <header className="fixed inset-x-0 top-10 z-50 border-b border-white/60 bg-white/80 shadow-[0_6px_24px_rgba(107,31,31,0.06)] backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 xl:px-20">
          <Link href="/" className="relative block h-10 w-10 shrink-0 sm:h-12 sm:w-12" aria-label="Shyam Jagat home">
            <Image src="/images/brand/logo.svg" alt="" fill unoptimized className="object-contain" />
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
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d4af37]/30 bg-[#fff8ec] text-maroon hover:bg-[#fde9c8]"
                >
                  {avatar && avatar !== failedAvatar ? (
                    <Image src={avatar} alt="" width={32} height={32} unoptimized onError={() => setFailedAvatar(avatar)} className="h-8 w-8 rounded-full object-cover" />
                  ) : (
                    <UserRound className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden />
                  )}
                </button>
                {accountOpen && (
                  <div className="absolute right-0 top-full mt-2 w-40 rounded-xl border border-[#d4af37]/30 bg-white p-1 shadow-lg">
                    <button type="button" onClick={() => { setAccountOpen(false); void logout(); }} className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-sm font-semibold text-maroon hover:bg-[#fff1d8]">
                      <LogOut className="h-4 w-4 shrink-0 text-[#e87722]" aria-hidden />
                      {"Sign out"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-[#e0b94f] via-[#ffe08a] to-[#e0b94f]" />
      </header>

      <main className="relative flex-1 pt-24 sm:pt-[104px]">
        <ProfileAvatarContext.Provider value={setAvatar}>
          <RegistrationGate>{children}</RegistrationGate>
        </ProfileAvatarContext.Provider>
      </main>

      <footer className="relative border-t border-white/60 bg-white/50 px-4 py-5 backdrop-blur-xl text-center text-xs text-[#8a8580]">
        &copy; {new Date().getFullYear()} {SITE.name} · {"सहयोग, सेवा और समर्पण"}
      </footer>
    </div>
  );
}
