"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bell, CheckCircle2, ClipboardList, Clock, HandHeart, MessageCircle } from "lucide-react";
import SevaArt from "@/components/seva/SevaArt";
import { useSevas } from "@/components/seva/SevaCatalogue";
import { SEVA_TYPES } from "@/lib/data/seva";
import { useHindi } from "@/lib/hindi";
import type { Dashboard } from "@/lib/api";

const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const when = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export type OverviewTab = "profile" | "registrations" | "payments" | "messages";

/**
 * The three numbers (seva given, registrations, how full the profile is), as a column of glass on the right of the banner.
 * Each number opens the part of the profile it belongs to.
 */
export function StatCard({ data, onGo }: { data: Dashboard; onGo: (tab: OverviewTab) => void }) {
  const { donations, profiles, completion } = data;
  const items: { label: string; value: string; tab: OverviewTab; icon: typeof Bell }[] = [
    { label: "Given in seva", value: rupees(donations.total), tab: "payments", icon: HandHeart },
    { label: "Registrations", value: String(profiles.length), tab: "registrations", icon: ClipboardList },
    { label: "Profile filled", value: `${completion.percent}%`, tab: "profile", icon: CheckCircle2 },
  ];
  return (
    <div className="flex w-full flex-col gap-2.5 rounded-[22px] border border-white/20 bg-white/10 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_18px_40px_rgba(0,0,0,0.25)] backdrop-blur-xl">
      <p className="px-2 pt-1 text-[10.5px] font-bold uppercase tracking-[0.2em] text-pf-ffd66b/90">{"At a glance"}</p>
      {items.map((it) => (
        <button
          key={it.label}
          type="button"
          onClick={() => onGo(it.tab)}
          className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.07] px-3 py-2.5 text-left transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/15"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-pf-f47700 to-pf-ff9417 text-white shadow-[0_8px_18px_rgb(var(--pf-f47700,244_119_0)/0.4)]">
            <it.icon className="h-5 w-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-serif text-xl font-bold leading-tight text-white">{it.value}</span>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-white/65">{it.label}</span>
            {it.tab === "profile" && (
              <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-white/15">
                <span className="block h-full rounded-full bg-gradient-to-r from-pf-f47700 to-pf-ffd04f transition-all duration-700" style={{ width: `${completion.percent}%` }} />
              </span>
            )}
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-white/40 transition-all group-hover:translate-x-0.5 group-hover:text-pf-ffd66b" aria-hidden />
        </button>
      ))}
    </div>
  );
}

/** Three coloured tiles, each a number and where to go with it. */
export function ReportTiles({ data, onGo }: { data: Dashboard; onGo: (tab: OverviewTab) => void }) {
  const toFill = data.profiles.reduce((n, p) => n + p.missing.length, 0) + data.completion.missingAccount.length;
  const tiles: { label: string; value: string; icon: typeof Bell; tone: string; tab: OverviewTab }[] = [
    { label: "Offerings made", value: String(data.donations.count), icon: HandHeart, tone: "from-pf-f47700 to-pf-c2570c", tab: "payments" },
    { label: "Details to fill", value: String(toFill), icon: ClipboardList, tone: "from-pf-7a1f2f to-[#2d0b3a]", tab: toFill > 0 && data.profiles.some((p) => p.missing.length) ? "registrations" : "profile" },
    { label: "New messages", value: String(data.notifications.unread), icon: Bell, tone: "from-pf-b8860b to-pf-7a4a06", tab: "messages" },
  ];
  return (
    <div className="grid grid-cols-3 gap-3 sm:gap-4">
      {tiles.map((t) => (
        <button key={t.label} type="button" onClick={() => onGo(t.tab)} className={`group flex flex-col items-center gap-2 rounded-2xl bg-gradient-to-br ${t.tone} px-2 py-5 text-white shadow-[0_14px_28px_rgb(var(--pf-3a0f0f,58_15_15)/0.18)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_22px_40px_rgb(var(--pf-3a0f0f,58_15_15)/0.28)] sm:py-6`}>
          <t.icon className="h-6 w-6 transition-transform duration-300 group-hover:scale-125" aria-hidden />
          <span className="font-serif text-3xl font-bold leading-none">{t.value}</span>
          <span className="text-center text-[11px] font-medium leading-tight text-white/90">{t.label}</span>
        </button>
      ))}
    </div>
  );
}

type Activity = { id: string; at: string; title: string; sub: string; kind: "seva" | "message"; cause?: string };

/** "My Activities": what the person has done lately (their seva) and what the team has told them, newest first. */
export function ActivityList({ data }: { data: Dashboard }) {
  const [expanded, setExpanded] = useState(false);
  const previewSize = 3;
  const listId = useId();
  const { sevas } = useSevas();
  const items = useMemo<Activity[]>(() => {
    const seva: Activity[] = data.donations.recent.map((d) => ({ id: `d-${d.id}`, at: d.createdAt, title: d.cause, sub: `An offering of ${rupees(d.amount)}`, kind: "seva", cause: d.cause }));
    const messages: Activity[] = data.notifications.recent.map((n) => ({ id: `n-${n.id}`, at: n.createdAt, title: n.title || "A message from the team", sub: n.message, kind: "message" }));
    return [...seva, ...messages].sort((a, b) => +new Date(b.at) - +new Date(a.at));
  }, [data]);

  return (
    <section className="rounded-3xl border border-pf-e0b94f/40 bg-white p-5 shadow-[0_16px_40px_rgb(var(--pf-6b1f1f,107_31_31)/0.08)] sm:p-7">
      <h2 className="font-serif text-2xl font-bold text-pf-6b1f1f">{"My Activities"}</h2>

      {items.length === 0 ? (
        <div className="mt-5 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-pf-e0b94f/70 bg-[#fffaf1] px-5 py-9 text-center">
          <HandHeart className="h-7 w-7 text-pf-e47105" aria-hidden />
          <p className="max-w-[300px] text-sm text-[#6b6b6b]">{"Nothing here yet."}</p>
          <Link href="/seva#give-seva" className="rounded-full bg-gradient-to-r from-pf-f47700 to-pf-ff9417 px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgb(var(--pf-f47700,244_119_0)/0.3)] transition-transform hover:-translate-y-0.5">
            {"Give seva"}
          </Link>
        </div>
      ) : (
        <ul id={listId} className="mt-5 flex flex-col gap-3">
          {(expanded ? items : items.slice(0, previewSize)).map((a) => {
            // a seva given before a card was renamed still carries its earlier name
            const seva = a.cause ? [...sevas, ...SEVA_TYPES].find((s) => s.title === a.cause || (s.slug === "your-choice" && a.cause === "Seva of My Choice")) : undefined;
            return (
              <li key={a.id} className="group flex items-center gap-4 rounded-2xl border border-pf-f0e3cc bg-[#fffdf8] p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-pf-e0b94f hover:shadow-[0_10px_24px_rgb(var(--pf-c2570c,194_87_12)/0.12)]">
                {a.kind === "seva" ? (
                  seva ? (
                    <SevaArt seva={seva} float={false} className="h-[60px] w-[60px] shrink-0 rounded-xl" />
                  ) : (
                    <span className="flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-pf-f47700 to-pf-ffb347 text-white shadow-[0_6px_14px_rgb(var(--pf-f47700,244_119_0)/0.3)]">
                      <HandHeart className="h-6 w-6" aria-hidden />
                    </span>
                  )
                ) : (
                  <span className="flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-pf-7a1f1f via-pf-5a1616 to-pf-3a0f0f text-pf-ffd66b shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_6px_14px_rgb(var(--pf-3a0f0f,58_15_15)/0.25)]">
                    <MessageCircle className="h-6 w-6" aria-hidden />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-bold text-pf-3e1815">{a.title}</p>
                  <p className="truncate text-xs text-[#6b6b6b]">{a.sub}</p>
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#a39a92]">
                    <Clock className="h-3 w-3" aria-hidden /> {when(a.at)}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {items.length > previewSize && (
        <button type="button" aria-expanded={expanded} aria-controls={listId} onClick={() => setExpanded((open) => !open)} className="mt-4 min-h-10 rounded-xl border border-pf-e0b94f/60 px-4 text-sm font-semibold text-pf-6b1f1f hover:bg-pf-fff1d8">
          {expanded ? "Show less" : "Show more"}
        </button>
      )}
    </section>
  );
}

const monthName = (key: string, hindi: boolean) => new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1).toLocaleDateString(hindi ? "hi-IN" : "en-IN", { month: "short" });
/** A tidy top for the chart: 1, 2, 5 times a power of ten. */
const niceMax = (n: number) => {
  if (n <= 0) return 100;
  const p = Math.pow(10, Math.floor(Math.log10(n)));
  const f = n / p;
  return ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((step) => f <= step) ?? 10) * p;
};

/**
 * "My seva": what the person gave in each of the last six months, as a smooth area chart with a bubble over the month being
 * looked at (the highest to begin with; move over the chart, or touch it, to look at another).
 */
export function SevaChart({ monthly }: { monthly: { month: string; total: number }[] }) {
  const [W, setWidth] = useState(320);
  const H = W < 360 ? 192 : 232;
  const P = { l: W < 360 ? 32 : 42, r: 24, t: 36, b: 28 };
  const hindi = useHindi();
  const fillId = useId();
  const chart = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = chart.current;
    if (!container) return;
    const measure = () => {
      if (container.clientWidth > 0) setWidth(container.clientWidth);
    };
    const observer = new ResizeObserver(measure);
    measure();
    observer.observe(container);
    return () => observer.disconnect();
  }, []);
  const totals = monthly.map((m) => m.total);
  const top = niceMax(Math.max(...totals, 0));
  const peak = totals.indexOf(Math.max(...totals));
  const [picked, setPicked] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const empty = totals.every((total) => total === 0);
  const active = empty ? -1 : (picked !== null && picked < totals.length ? picked : peak);

  const x = (i: number) => P.l + (i * (W - P.l - P.r)) / Math.max(1, monthly.length - 1);
  const y = (v: number) => P.t + (1 - v / top) * (H - P.t - P.b);
  const pts = monthly.map((m, i) => [x(i), y(m.total)] as const);
  // a smooth line through the points
  const line = pts.reduce((d, [px, py], i) => {
    if (i === 0) return `M ${px} ${py}`;
    const [qx, qy] = pts[i - 1];
    const mx = (qx + px) / 2;
    return `${d} C ${mx} ${qy}, ${mx} ${py}, ${px} ${py}`;
  }, "");
  const area = `${line} L ${x(monthly.length - 1)} ${H - P.b} L ${x(0)} ${H - P.b} Z`;
  const average = totals.reduce((a, b) => a + b, 0) / Math.max(1, totals.length);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * top);
  const last = monthly.length - 1;
  const labelStride = Math.max(1, Math.ceil(last / Math.max(1, Math.floor((W - P.l - P.r) / 42))));

  function pointer(e: React.PointerEvent) {
    const box = svg.current?.getBoundingClientRect();
    if (!box?.width || !pts.length || empty) return;
    const px = ((e.clientX - box.left) / box.width) * W;
    let best = 0;
    for (let i = 1; i < pts.length; i += 1) if (Math.abs(pts[i][0] - px) < Math.abs(pts[best][0] - px)) best = i;
    setPicked(best);
  }

  return (
    <section className="min-w-0 rounded-3xl border border-pf-e0b94f/40 bg-white p-4 shadow-[0_16px_40px_rgb(var(--pf-6b1f1f,107_31_31)/0.08)] sm:p-7">
      <h2 className="font-serif text-2xl font-bold text-pf-6b1f1f">{"My Seva"}</h2>
      <p className="mt-1 flex flex-wrap gap-x-5 text-xs text-[#6b6b6b]">
        <span>{"Average "}<strong className="text-[#2f8f4e]">{rupees(average)}</strong></span>
        <span>{"This month "}<strong className="text-pf-e47105">{rupees(totals[totals.length - 1] ?? 0)}</strong></span>
      </p>

      <div ref={chart} className="relative mt-3 min-w-0">
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full touch-pan-y select-none" onPointerDown={pointer} onPointerMove={pointer} onPointerLeave={() => setPicked(null)} role="img" aria-label="What you gave in seva in each of the last six months">
          <defs>
            <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f47700" stopOpacity="0.5" />
              <stop offset="1" stopColor="#ffb347" stopOpacity="0.03" />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="#f0e3cc" strokeDasharray={t === 0 ? undefined : "3 5"} />
              <text x={P.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#a39a92">{t >= 1000 ? `${t / 1000}k` : Math.round(t)}</text>
            </g>
          ))}
          {pts.length > 0 && <path d={area} fill={`url(#${fillId})`} />}
          <path d={line} fill="none" stroke="#e47105" strokeWidth="3" strokeLinecap="round" />
          {monthly.map((m, i) => (i === last || (i % labelStride === 0 && last - i >= labelStride)) && (
            <text key={m.month} className="notranslate" x={x(i)} y={H - 10} textAnchor="middle" fontSize="11" fill={i === active ? "#6b1f1f" : "#a39a92"} fontWeight={i === active ? 700 : 400}>{monthName(m.month, hindi)}</text>
          ))}
          {active >= 0 && !empty && (
            <g>
              <line x1={x(active)} x2={x(active)} y1={y(totals[active])} y2={H - P.b} stroke="#e47105" strokeOpacity="0.35" strokeDasharray="3 4" />
              <circle cx={x(active)} cy={y(totals[active])} r="6" fill="#fff" stroke="#e47105" strokeWidth="3" />
              <g transform={`translate(${Math.min(Math.max(x(active), 46), W - 46)} ${Math.max(y(totals[active]) - 18, 24)})`}>
                <rect x="-46" y="-22" width="92" height="26" rx="8" fill="#3a0f0f" />
                <path d="M -6 4 L 0 10 L 6 4 Z" fill="#3a0f0f" />
                <text x="0" y="-5" textAnchor="middle" fontSize="12" fontWeight="700" fill="#ffe08a">{rupees(totals[active])}</text>
              </g>
            </g>
          )}
        </svg>
        {empty && (
          <div className="pointer-events-none absolute inset-x-2 top-[32%] flex flex-col items-center gap-2 text-center">
            <p className="rounded-full bg-white/90 px-4 py-1.5 text-xs font-semibold text-pf-6b1f1f shadow">{"Your seva will rise here, month by month"}</p>
          </div>
        )}
      </div>
    </section>
  );
}

const ACCOUNT_ITEM: Record<string, string> = {
  avatarUrl: "Profile photo",
  location: "City",
  address: "Address",
  mobileVerified: "Phone verified",
  dateOfBirth: "Date of birth",
  gender: "Gender",
  maritalStatus: "Marital status",
  anniversary: "Anniversary",
  spouse: "Husband / wife",
};

/**
 * How full the profile is: the bar, and under it each thing it counts, ticked when done, so the person sees what the
 * percentage is made of and what is left. Registrations (artist, temple…) count too, by their own required details.
 */
export function CompleteNudge({ data, onEdit, onVerifyPhone }: { data: Dashboard; onEdit: () => void; onVerifyPhone?: () => void }) {
  const items = (data.completion.account ?? data.completion.missingAccount.map((key) => ({ key, filled: false }))).filter((c) => ACCOUNT_ITEM[c.key]);
  const registrations = data.profiles.filter((p) => p.requiredCount > 0);
  const percent = data.completion.percent;
  const left = items.filter((c) => !c.filled).length + registrations.reduce((n, p) => n + p.missing.length, 0);
  return (
    <section className={`rounded-2xl border px-4 py-4 sm:px-5 ${left === 0 ? "border-green-200 bg-green-50/70" : "border-pf-f1d9a8 bg-[#fffaf0]"}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className={`text-sm font-bold ${left === 0 ? "text-green-800" : "text-pf-7a3d0a"}`}>
            {left === 0 ? "Your profile is complete. Thank you." : `Your profile is ${percent}% filled`}
          </p>
          {left > 0 && <p className="text-xs text-pf-8a6a4a">{left === 1 ? "One thing is left." : `${left} things are left.`}</p>}
        </div>
        {left > 0 && (
          <button type="button" onClick={onEdit} className="rounded-full bg-pf-e87722 px-4 py-2 text-xs font-bold text-white transition-transform hover:-translate-y-0.5">
            {"Fill my details"}
          </button>
        )}
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-pf-f3e3c3">
        <div className="h-full rounded-full bg-gradient-to-r from-pf-f47700 to-pf-ffb347 transition-all duration-700" style={{ width: `${percent}%` }} />
      </div>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {items.map((c) => (
          <li key={c.key}>
            <button
              type="button"
              disabled={c.filled}
              onClick={c.key === "mobileVerified" && onVerifyPhone ? onVerifyPhone : onEdit}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${c.filled ? "bg-green-100 text-green-800" : "bg-white text-pf-9a4b06 ring-1 ring-pf-f1d9a8 hover:bg-pf-fff1d8"}`}
            >
              {c.filled ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> : <span aria-hidden>{"+"}</span>}
              {ACCOUNT_ITEM[c.key]}
            </button>
          </li>
        ))}
        {registrations.map((p) => (
          <li key={p.category}>
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${p.missing.length === 0 ? "bg-green-100 text-green-800" : "bg-white text-pf-9a4b06 ring-1 ring-pf-f1d9a8"}`}>
              {p.missing.length === 0 ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> : null}
              {`${p.category[0].toUpperCase()}${p.category.slice(1)} details ${p.completion}%`}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
