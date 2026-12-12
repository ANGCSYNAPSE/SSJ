"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ChangePasswordDialog from "@/components/profile/ChangePasswordDialog";
import { Award, BadgeCheck, CalendarCheck, CalendarDays, ChevronRight, CircleAlert, CreditCard, Crown, Gift, HandHeart, Hash, KeyRound, Loader2, Mail, MapPin, Network, Phone, ShieldCheck, Star, UserRound } from "lucide-react";
import { overviewApi, walletApi, type MyReview, type ProfileOverview, type Wallet } from "@/lib/api";
import { eventDate } from "@/lib/events";
import { PointsHistory } from "@/components/profile/ReferralNetwork";
import { cn } from "@/lib/utils";

/** The team a post is in ("State Team"). An older server cannot say which team of India it is, so then it is left out. */
const TEAM: Record<string, string> = { management: "Management Team", international: "International Team" };
const postLine = (t: ProfileOverview["team"][number]) => {
  const team = t.teamName ?? TEAM[t.team];
  return `${t.designation}, ${t.body}${team ? ` (${team})` : ""}`;
};

function useOverview(syncKey?: string) {
  const [data, setData] = useState<ProfileOverview | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    overviewApi
      .get()
      .then((d) => !cancelled && setData(d))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [syncKey]);
  return { data, failed };
}

/**
 * The profile overview's facts, each from its own records: who they are (IDs, membership, team), what they have done (points,
 * referrals, seva, events, certificates) and how far the account is verified. Each tile opens its section.
 */
export function OverviewFacts({
  syncKey,
  showPoints = true,
  onGo,
  whatsapp,
  onVerify,
  noPhoneCheck,
  upgradedUntil,
}: {
  syncKey?: string;
  showPoints?: boolean;
  /** When the level they upgraded to runs out (the dashboard's upgrade term): no "Upgrade membership" until then. */
  upgradedUntil?: string | null;
  onGo: (tab: "membership" | "upgrade" | "team" | "points" | "referrals" | "seva" | "events" | "certificates" | "settings" | "personal") => void;
  /** Where their WhatsApp is: on the mobile number (verified with it) or on another number. Left out by an older server. */
  whatsapp?: { same: boolean; number: string | null };
  /** Opens the code check for the mobile or WhatsApp number. */
  onVerify?: (channel: "mobile" | "whatsapp") => void;
  /** Phone numbers cannot be verified just now: the rows say so and offer no button. */
  noPhoneCheck?: boolean;
}) {
  const { data, failed } = useOverview(syncKey);
  if (failed) return null;
  if (!data)
    return (
      <div className="flex justify-center py-6">
        <Loader2 className="h-5 w-5 animate-spin text-primary" aria-label="Loading" />
      </div>
    );

  const live = data.team.filter((t) => t.status === "approved");
  const tiles: { key: Parameters<typeof onGo>[0]; label: string; value: string | number; icon: typeof Star }[] = [
    { key: "points", label: "Total points", value: data.points ?? "–", icon: Star },
    { key: "referrals", label: "People I referred", value: data.referrals, icon: Gift },
    { key: "seva", label: "Seva verified", value: data.seva?.verified ?? 0, icon: HandHeart },
    { key: "events", label: "Events joined", value: data.events?.joined ?? 0, icon: CalendarCheck },
    { key: "certificates", label: "Certificates", value: data.certificates?.issued ?? 0, icon: Award },
  ];
  // the level they hold runs until its year ends (an upgrade's own year, else the paid membership's)
  const heldUntil = upgradedUntil ?? data.upgrade?.until ?? (data.category && data.membership?.active ? data.membership.validUntil : null);
  const locked = Boolean(heldUntil && new Date(heldUntil) > new Date());
  const verified = data.verification.account || (data.verification.email && data.verification.mobile);

  return (
    <section className="flex flex-col gap-4">
      <div className={cn("grid grid-cols-2 gap-2 sm:gap-3", showPoints ? "sm:grid-cols-3 xl:grid-cols-5" : "md:grid-cols-4")}>
        {tiles.filter((tile) => showPoints || tile.key !== "points").map((t) => (
          <button key={t.key} type="button" onClick={() => onGo(t.key)} className="flex flex-col items-start gap-1 rounded-2xl border border-[#d4af37]/30 bg-white p-3 text-left shadow-sm sm:p-4 transition-all hover:-translate-y-0.5 hover:shadow-md">
            <t.icon className="h-5 w-5 text-primary" aria-hidden />
            <span className="text-2xl font-extrabold text-[#3e1815]">{t.value}</span>
            <span className="text-[11px] font-semibold text-[#8a8580]">{t.label}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {/* membership, as a card: the ID large, category and validity, and the way to a bigger level */}
        <div className="relative flex min-w-0 flex-col items-start overflow-hidden rounded-3xl bg-gradient-to-br md:col-span-2 2xl:col-span-1 from-[#6b1f1f] via-[#7e2617] to-[#a8410d] p-4 text-white sm:p-5 shadow-[0_16px_36px_rgba(107,31,31,0.25)]">
          <span aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full border-[18px] border-[#ffd66b]/10" />
          <span aria-hidden className="pointer-events-none absolute -bottom-14 -left-8 h-32 w-32 rounded-full bg-[#ffd66b]/10 blur-2xl" />
          <div className="relative flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#ffd66b]">
            <CreditCard className="h-4 w-4" aria-hidden />
            {"Membership"}
          </div>
          <p className="relative mt-3 text-[11px] font-semibold text-white/60">{"Devotee ID"}</p>
          <p translate="no" className="notranslate relative max-w-full [overflow-wrap:anywhere] font-mono text-xl sm:text-2xl font-extrabold tracking-wider text-[#ffe08f]">{data.devoteeId ?? "–"}</p>
          <div className="relative mt-4 flex flex-wrap gap-2">
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">{data.upgrade ? [data.upgrade.designation, data.upgrade.level].filter(Boolean).join(" · ") : (data.category?.name ?? "No category yet")}</span>
            <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", data.membership?.active ? "bg-[#1e7b3a]/80" : "bg-white/15")}>
              {data.membership ? `${data.membership.active ? "Valid until" : "Ended on"} ${eventDate(data.membership.validUntil)}` : "No paid membership yet"}
            </span>
          </div>
          {/* a member who holds a level does not upgrade again until it runs out: the button comes back once it has */}
          <div className={cn("relative mt-auto grid w-full gap-2 pt-5", !locked && "grid-cols-2")}>
            {!locked && (
              <button type="button" onClick={() => onGo("upgrade")} className="flex min-w-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#ffe08a] to-[#e0b94f] px-3 py-2.5 text-xs font-bold text-[#6b1f1f] shadow transition-transform hover:-translate-y-0.5">
                <Crown className="h-4 w-4 shrink-0" aria-hidden />
                <span className="truncate">{"Upgrade membership"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onGo("membership")}
              className={cn(
                "group flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition-all hover:-translate-y-0.5",
                locked ? "bg-gradient-to-r from-[#ffe08a] to-[#e0b94f] text-[#6b1f1f] shadow" : "border border-white/40 text-white hover:bg-white/10",
              )}
            >
              <CreditCard className="h-4 w-4 shrink-0" aria-hidden />
              <span className="truncate">{locked ? "View my card" : "My card"}</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </button>
          </div>
        </div>

        {/* who they are and how to reach them */}
        <FactCard title="Account & contact" icon={UserRound}>
          <Fact icon={Hash} label="User ID" value={data.userId.slice(0, 8).toUpperCase()} raw />
          <Fact icon={Phone} label="Mobile" value={data.mobile || "–"} raw />
          <Fact icon={Mail} label="Email" value={data.email || "–"} raw />
          <Fact icon={MapPin} label="Location" value={data.location || "–"} />
          <Fact icon={CalendarDays} label="Devotee since" value={eventDate(data.joinedAt)} />
        </FactCard>

        {/* their team, and how far the account is verified */}
        <FactCard title="Team & verification" icon={ShieldCheck}>
          <button type="button" onClick={() => onGo("team")} className="group flex items-start gap-3 rounded-2xl text-left">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#fdf1dc] text-[#b45309]">
              <Network className="h-4 w-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-semibold text-[#8a8580]">{"Team and designation"}</span>
              <span className="block break-words text-sm font-bold text-[#3e1815] group-hover:text-primary">
                {live.length ? live.map(postLine).join(" · ") : data.team.length ? "Application in progress" : "Not in a team yet"}
              </span>
            </span>
          </button>
          <div className="flex flex-col gap-2 rounded-2xl bg-[#fbf6ee] p-3">
            {verified ? (
              <span className="flex items-center gap-2 text-sm font-bold text-[#1e7b3a]">
                <BadgeCheck className="h-5 w-5" aria-hidden />
                {"Account verified"}
              </span>
            ) : (
              [
                { label: "Email", ok: data.verification.email },
                { label: "Mobile", ok: data.verification.mobile, verify: "mobile" as const },
                // WhatsApp on the mobile number is verified with it; another number has its own code check
                ...(whatsapp
                  ? [
                      whatsapp.same
                        ? { label: "WhatsApp", ok: data.verification.mobile, verify: "mobile" as const }
                        : whatsapp.number
                          ? { label: "WhatsApp", ok: Boolean(data.verification.whatsapp), verify: "whatsapp" as const }
                          : { label: "WhatsApp", ok: false, go: "personal" as const, action: "Add number" },
                    ]
                  : []),
              ]
                .map((v) => ("verify" in v && noPhoneCheck && !v.ok ? { label: v.label, ok: false, note: "Not available yet" } : v))
                .map((v: { label: string; ok: boolean; note?: string; go?: "personal"; action?: string; verify?: "mobile" | "whatsapp" }) => (
                <div key={v.label} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-semibold text-[#3e1815]">
                    {v.ok ? <BadgeCheck className="h-4 w-4 text-[#1e7b3a]" aria-hidden /> : <CircleAlert className="h-4 w-4 text-[#b45309]" aria-hidden />}
                    {v.label}
                  </span>
                  {v.ok ? (
                    <span className="rounded-full bg-[#e8f7ee] px-2.5 py-0.5 text-[11px] font-bold text-[#1e7b3a]">{"Verified"}</span>
                  ) : v.note ? (
                    <span className="rounded-full bg-[#f1ece5] px-2.5 py-0.5 text-[11px] font-bold text-[#6b6b6b]">{v.note}</span>
                  ) : (
                    <button type="button" onClick={() => (v.verify && onVerify ? onVerify(v.verify) : onGo(v.go ?? "personal"))} className="whitespace-nowrap rounded-full bg-[#fff1d8] px-2.5 py-0.5 text-[11px] font-bold text-[#b45309] hover:bg-[#ffe6b8]">
                      {v.action ?? "Verify now"}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </FactCard>
      </div>
    </section>
  );
}

/** A white card of facts with a heading. */
function FactCard({ title, icon: Icon, children }: { title: string; icon: typeof Star; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3.5 rounded-3xl border border-[#d4af37]/30 bg-white/90 p-5 shadow-[0_10px_28px_rgba(107,31,31,0.07)] backdrop-blur">
      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#8a5a00]">
        <Icon className="h-4 w-4" aria-hidden />
        {title}
      </div>
      {children}
    </div>
  );
}

/** One fact: an icon, a small label and the value. `raw` values (IDs, numbers, addresses) are never translated. */
function Fact({ icon: Icon, label, value, raw = false }: { icon: typeof Star; label: string; value: string; raw?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#fdf1dc] text-[#b45309]">
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-semibold text-[#8a8580]">{label}</span>
        <span translate={raw ? "no" : undefined} className={cn("block break-words text-sm font-bold text-[#3e1815]", raw && "notranslate")}>
          {value}
        </span>
      </span>
    </div>
  );
}

/** "Points & rewards": the points wallet (free to spend, earned, used, held), and every point earned and spent. */
export function PointsRewards({ onReferrals, onSeva }: { onReferrals: () => void; onSeva: () => void }) {
  const { data } = useOverview();
  const [wallet, setWallet] = useState<Wallet | null>(null);
  useEffect(() => {
    let live = true;
    const load = () => walletApi.get().then((w) => live && setWallet(w)).catch(() => {});
    void load();
    window.addEventListener("focus", load);
    return () => {
      live = false;
      window.removeEventListener("focus", load);
    };
  }, []);
  const n = (v: number) => v.toLocaleString("en-IN");
  const stats = wallet
    ? [
        { label: "Earned", value: n(wallet.earned), hint: "all points received" },
        { label: "Used", value: n(wallet.redeemed), hint: "spent on discounts" },
        { label: "Held", value: n(wallet.reserved), hint: "for a payment in progress" },
        { label: "Saved", value: `₹${n(wallet.saved)}`, hint: "with your points" },
      ]
    : [];
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-serif text-2xl font-bold text-maroon">{"Points & rewards"}</h2>
        <p className="mt-1 text-sm text-[#595656]">
          {wallet
            ? `Earn points by joining, bringing others in, reaching milestones and verified seva. Use them for a discount on seva and the registration fee: ${wallet.pointsPerRupee === 1 ? "1 point" : `${wallet.pointsPerRupee} points`} = ₹1.`
            : "Points come from joining, bringing others in, reaching milestones and verified seva."}
        </p>
      </div>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-4 rounded-2xl bg-gradient-to-r from-[#6b1f1f] to-[#3d0a0a] p-4 text-white shadow sm:flex sm:flex-wrap sm:gap-4 sm:p-5">
        <Star className="h-8 w-8 shrink-0 text-[#ffd66b] sm:h-10 sm:w-10" aria-hidden />
        <div className="min-w-0 flex-1">
          {/* made afresh when the number arrives: the page translation would otherwise keep showing the old text */}
          <p key={String(wallet?.available ?? data?.points)} translate="no" className="notranslate text-3xl font-extrabold">
            {wallet ? n(wallet.available) : (data?.points ?? "…")}
          </p>
          <p className="text-xs text-white/80">{wallet ? `Points to spend · worth ₹${n(wallet.availableValue)}` : "Total points"}</p>
        </div>
        <div className="col-span-2 flex flex-wrap gap-2">
          <button type="button" onClick={onReferrals} className="min-h-10 flex-1 rounded-lg bg-white/15 px-3 py-2 text-xs font-bold hover:bg-white/25 sm:text-sm">
            {"Earn by referring"}
          </button>
          <button type="button" onClick={onSeva} className="min-h-10 flex-1 rounded-lg bg-[#ffd66b] px-3 py-2 text-xs font-bold text-[#3d0a0a] sm:text-sm">
            {"Earn by seva"}
          </button>
        </div>
      </div>
      {wallet && (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-[#d4af37]/30 bg-white p-4 shadow-sm">
              <dt className="text-xs font-semibold text-[#8a8580]">{s.label}</dt>
              <dd translate="no" className="notranslate mt-1 [overflow-wrap:anywhere] text-lg font-extrabold sm:text-2xl text-[#3e1815]">{s.value}</dd>
              <p className="text-[11px] text-[#a39a92]">{s.hint}</p>
            </div>
          ))}
        </dl>
      )}
      <PointsHistory />
    </div>
  );
}

const REVIEW_STATUS: Record<MyReview["status"], { label: string; style: string }> = {
  pending: { label: "Waiting to be published", style: "bg-[#fff6e0] text-[#8a5a00]" },
  published: { label: "Published", style: "bg-[#eaf7ee] text-[#1e7b3a]" },
  hidden: { label: "Not shown", style: "bg-[#eef0f3] text-[#6b6b6b]" },
};

/** "Reviews & feedback": the reviews the person wrote of events they took part in. */
export function MyReviews({ onEvents }: { onEvents: () => void }) {
  const [rows, setRows] = useState<MyReview[] | null>(null);
  useEffect(() => {
    let cancelled = false;
    overviewApi
      .reviews()
      .then((r) => !cancelled && setRows(r))
      .catch(() => !cancelled && setRows([]));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-[#d4af37]/30 bg-white p-5 shadow-sm sm:p-6">
      <div>
        <h2 className="font-serif text-2xl font-bold text-maroon">{"Reviews & feedback"}</h2>
        <p className="mt-1 text-sm text-[#595656]">{"Your reviews of the events you took part in."}</p>
      </div>
      {!rows ? (
        <Loader2 className="h-5 w-5 animate-spin text-primary" aria-label="Loading" />
      ) : rows.length === 0 ? (
        <p className="rounded-xl bg-[#fffbf3] px-4 py-5 text-center text-sm text-[#6b4f4f]">
          {"No reviews yet. After an event you joined has ended, you can review it from "}
          <button type="button" onClick={onEvents} className="font-bold text-primary underline">
            {"My events"}
          </button>
          {"."}
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-[#d4af37]/20">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-col gap-1.5 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <Link href={`/events/${r.eventSlug}`} className="font-bold text-[#3e1815] hover:text-primary">
                  {r.eventTitle}
                </Link>
                <span className="text-xs text-[#8a8580]">{eventDate(r.eventDate)}</span>
                <span className={cn("ml-auto rounded-md px-2 py-0.5 text-[11px] font-bold", REVIEW_STATUS[r.status].style)}>{REVIEW_STATUS[r.status].label}</span>
              </div>
              <p className="flex gap-0.5" aria-label={`${r.rating} of 5`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className={cn("h-4 w-4", n <= r.rating ? "fill-[#f5a623] text-[#f5a623]" : "text-[#d9d2c5]")} aria-hidden />
                ))}
              </p>
              {r.body && <p className="text-sm text-[#595656]">{r.body}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** "Account settings": the password. (Mobile and WhatsApp are verified from the overview, in their own dialog.) */
export function AccountSettings() {
  const [changing, setChanging] = useState(false);
  const row = "flex w-full items-center gap-4 rounded-2xl border border-[#d4af37]/30 bg-white px-5 py-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md";
  const icon = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#fff1d8] text-primary";
  return (
    <div className="flex flex-col gap-4">
      {changing && <ChangePasswordDialog onClose={() => setChanging(false)} />}
      <div>
        <h2 className="font-serif text-2xl font-bold text-maroon">{"Settings"}</h2>
        <p className="mt-1 text-sm text-[#595656]">{"Your sign-in and password."}</p>
      </div>
      <button type="button" onClick={() => setChanging(true)} className={row}>
        <span className={icon}>
          <KeyRound className="h-5 w-5" aria-hidden />
        </span>
        <span className="flex-1">
          <span className="block font-bold text-[#3e1815]">{"Change my password"}</span>
          <span className="block text-xs text-[#6b6b6b]">{"Your current password, then the new one twice. You stay signed in."}</span>
        </span>
      </button>
    </div>
  );
}
