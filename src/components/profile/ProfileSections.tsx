"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Award, BadgeCheck, CalendarCheck, CircleAlert, Gift, HandHeart, KeyRound, Loader2, LogOut, Pencil, Phone, Star } from "lucide-react";
import { overviewApi, type MyReview, type ProfileOverview } from "@/lib/api";
import { eventDate } from "@/lib/events";
import { PointsHistory } from "@/components/profile/ReferralNetwork";
import NameOnCertificates from "@/components/profile/NameOnCertificates";
import { cn } from "@/lib/utils";

const TEAM: Record<string, string> = { management: "Management Team", national: "National Team", international: "International Team" };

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
export function OverviewFacts({ syncKey, onGo }: { syncKey?: string; onGo: (tab: "membership" | "team" | "points" | "referrals" | "seva" | "events" | "certificates" | "settings") => void }) {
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
  const verified = data.verification.account || (data.verification.email && data.verification.mobile);

  return (
    <section className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map((t) => (
          <button key={t.key} type="button" onClick={() => onGo(t.key)} className="flex flex-col items-start gap-1 rounded-2xl border border-[#d4af37]/30 bg-white p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
            <t.icon className="h-5 w-5 text-primary" aria-hidden />
            <span className="text-2xl font-extrabold text-[#3e1815]">{t.value}</span>
            <span className="text-[11px] font-semibold text-[#8a8580]">{t.label}</span>
          </button>
        ))}
      </div>

      <dl className="grid gap-x-6 gap-y-3 rounded-2xl border border-[#d4af37]/30 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-3">
        {[
          ["Membership ID", data.memberId ?? "–", true],
          ["User ID", data.userId.slice(0, 8).toUpperCase(), true],
          ["Membership category", data.category?.name ?? "Not chosen yet", false],
          [
            "Membership validity",
            data.membership ? `${data.membership.active ? "Valid until" : "Ended on"} ${eventDate(data.membership.validUntil)}` : "No paid membership yet",
            false,
          ],
          ["Team and designation", live.length ? live.map((t) => `${t.designation}, ${t.body} (${TEAM[t.team] ?? t.team})`).join(" · ") : data.team.length ? "Application in progress" : "Not in a team yet", false],
          ["Location", data.location || "–", false],
          ["Mobile", data.mobile || "–", true],
          ["Email", data.email || "–", true],
          ["Member since", eventDate(data.joinedAt), false],
        ].map(([label, value, raw]) => (
          <div key={label as string} className="min-w-0">
            <dt className="text-[11px] font-bold uppercase tracking-wide text-[#8a8580]">{label}</dt>
            <dd translate={raw ? "no" : undefined} className={cn("mt-0.5 break-words text-sm font-semibold text-[#3e1815]", raw && "notranslate")}>
              {value}
            </dd>
          </div>
        ))}
        <div className="min-w-0">
          <dt className="text-[11px] font-bold uppercase tracking-wide text-[#8a8580]">{"Verification"}</dt>
          <dd className={cn("mt-0.5 flex items-center gap-1.5 text-sm font-semibold", verified ? "text-[#1e7b3a]" : "text-[#8a5a00]")}>
            {verified ? <BadgeCheck className="h-4 w-4" aria-hidden /> : <CircleAlert className="h-4 w-4" aria-hidden />}
            {verified ? "Verified" : `Email ${data.verification.email ? "verified" : "not verified"}, mobile ${data.verification.mobile ? "verified" : "not verified"}`}
          </dd>
        </div>
      </dl>
    </section>
  );
}

/** "Points & rewards": every point earned (joining, referrals, milestones, seva, the team's adjustments), with the total. */
export function PointsRewards({ onReferrals, onSeva }: { onReferrals: () => void; onSeva: () => void }) {
  const { data } = useOverview();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-serif text-2xl font-bold text-maroon">{"Points & rewards"}</h2>
        <p className="mt-1 text-sm text-[#595656]">{"Points come from joining, bringing others in, reaching milestones and verified seva."}</p>
      </div>
      <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-gradient-to-r from-[#6b1f1f] to-[#3d0a0a] p-5 text-white shadow">
        <Star className="h-10 w-10 text-[#ffd66b]" aria-hidden />
        <div className="flex-1">
          {/* made afresh when the number arrives: the page translation would otherwise keep showing the old text */}
          <p key={String(data?.points)} translate="no" className="notranslate text-3xl font-extrabold">
            {data?.points ?? "…"}
          </p>
          <p className="text-xs text-white/80">{"Total points"}</p>
        </div>
        <button type="button" onClick={onReferrals} className="rounded-lg bg-white/15 px-4 py-2 text-sm font-bold hover:bg-white/25">
          {"Earn by referring"}
        </button>
        <button type="button" onClick={onSeva} className="rounded-lg bg-[#ffd66b] px-4 py-2 text-sm font-bold text-[#3d0a0a]">
          {"Earn by seva"}
        </button>
      </div>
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

/** "Account settings": the account's details, verification, the name on certificates, the password and signing out. */
export function AccountSettings({ onEdit, onVerifyPhone, onSignOut, phoneVerified }: { onEdit: () => void; onVerifyPhone: () => void; onSignOut: () => void; phoneVerified: boolean }) {
  const row = "flex w-full items-center gap-4 rounded-2xl border border-[#d4af37]/30 bg-white px-5 py-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md";
  const icon = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#fff1d8] text-primary";
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="font-serif text-2xl font-bold text-maroon">{"Account settings"}</h2>
        <p className="mt-1 text-sm text-[#595656]">{"Your details, sign-in and how your name appears."}</p>
      </div>
      <button type="button" onClick={onEdit} className={row}>
        <span className={icon}>
          <Pencil className="h-5 w-5" aria-hidden />
        </span>
        <span className="flex-1">
          <span className="block font-bold text-[#3e1815]">{"Edit my details"}</span>
          <span className="block text-xs text-[#6b6b6b]">{"Name, photo, location, address, about me and links."}</span>
        </span>
      </button>
      {!phoneVerified && (
        <button type="button" onClick={onVerifyPhone} className={row}>
          <span className={icon}>
            <Phone className="h-5 w-5" aria-hidden />
          </span>
          <span className="flex-1">
            <span className="block font-bold text-[#3e1815]">{"Verify my mobile number"}</span>
            <span className="block text-xs text-[#6b6b6b]">{"A code is sent by SMS."}</span>
          </span>
        </button>
      )}
      <Link href="/forgot-password" className={row}>
        <span className={icon}>
          <KeyRound className="h-5 w-5" aria-hidden />
        </span>
        <span className="flex-1">
          <span className="block font-bold text-[#3e1815]">{"Change my password"}</span>
          <span className="block text-xs text-[#6b6b6b]">{"A code is emailed to you to set a new one."}</span>
        </span>
      </Link>
      <NameOnCertificates />
      <button type="button" onClick={onSignOut} className={cn(row, "border-[#8b1d12]/30")}>
        <span className={cn(icon, "bg-[#fdf0ef] text-[#8b1d12]")}>
          <LogOut className="h-5 w-5" aria-hidden />
        </span>
        <span className="flex-1 font-bold text-[#8b1d12]">{"Sign out"}</span>
      </button>
    </div>
  );
}
