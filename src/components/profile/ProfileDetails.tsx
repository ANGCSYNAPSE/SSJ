"use client";

import { BadgeCheck, CircleDashed, Link2, Mail, Phone, Plus, ShieldCheck, Smartphone, UserRound } from "lucide-react";
import { PLATFORMS, handleOf } from "@/components/profile/socialLinks";
import type { Dashboard } from "@/lib/api";
import { displayPersonName, useHindi, useHindiWords } from "@/lib/hindi";

function CardShell({ title, hint, action, children, className = "", compact = false }: { title: string; hint?: string; action?: React.ReactNode; children: React.ReactNode; className?: string; compact?: boolean }) {
  return (
    <section className={`relative flex flex-col overflow-hidden rounded-[24px] border border-[#e0b94f]/40 bg-white shadow-[0_16px_40px_rgba(107,31,31,0.08)] ${compact ? "p-5 sm:p-6" : "p-6 sm:p-8"} ${className}`}>
      <span aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#e47105] via-[#ffd04f] to-[#e47105]" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#6b1f1f]">{title}</h2>
          {hint && <p className="mt-3 text-sm leading-relaxed text-[#6b6b6b]">{hint}</p>}
        </div>
        {action}
      </div>
      <div className="mt-5 flex flex-1 flex-col">{children}</div>
    </section>
  );
}

function EditButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="shrink-0 rounded-full border border-[#e0b94f] px-4 py-2 text-xs font-bold text-[#6b1f1f] transition-all hover:-translate-y-0.5 hover:bg-[#fff4d6]">
      {"Edit"}
    </button>
  );
}

/** A small pill saying whether one thing has been checked. */
function Check({ icon: Icon, ok, yes, no, action }: { icon: typeof Mail; ok: boolean; yes: string; no: string; action?: () => void }) {
  return (
    <div className={`flex items-center gap-2.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-colors ${ok ? "border-green-200 bg-green-50 text-green-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}>
      <Icon className="h-4 w-4 shrink-0" aria-hidden />
      <span>{ok ? yes : no}</span>
      {ok ? <BadgeCheck className="h-4 w-4 shrink-0 text-green-600" aria-label="Verified" /> : action ? <button type="button" onClick={action} className="rounded-full bg-[#e87722] px-2.5 py-0.5 text-[11px] font-bold text-white hover:opacity-90">{"Verify now"}</button> : <CircleDashed className="h-4 w-4 shrink-0 text-amber-500" aria-label="Not verified yet" />}
    </div>
  );
}

const fmtDay = (iso?: string | null) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : null);
const GENDER: Record<string, string> = { male: "Male", female: "Female", other: "Other" };
const MARITAL: Record<string, string> = { single: "Single", married: "Married", widowed: "Widowed", other: "Other" };

/** One line of the details: what it is, and the value (or a quiet dash). */
function Row({ label, value, onAdd }: { label: string; value?: string | null; onAdd?: () => void }) {
  return (
    <div className="flex min-w-0 items-baseline justify-between gap-3 border-b border-dashed border-[#f0e3cc] py-2 last:border-0">
      <dt className="shrink-0 text-[12px] font-semibold text-[#a08b76]">{label}</dt>
      <dd className="min-w-0 truncate text-right text-[14px] font-semibold text-[#3e1815]">
        {value ? (
          <span className="notranslate" translate="no">
            {value}
          </span>
        ) : onAdd ? (
          <button type="button" onClick={onAdd} className="text-[13px] font-semibold text-[#e47105] hover:underline">
            {"+ Add"}
          </button>
        ) : (
          <span className="text-[#c9c0b6]">{"—"}</span>
        )}
      </dd>
    </div>
  );
}

function Group({ icon: Icon, title, children }: { icon: typeof Mail; title: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl border border-[#f0e3cc] bg-[#fffdf8] px-4 py-3">
      <p className="mb-1 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#c2570c]">
        <Icon className="h-3.5 w-3.5" aria-hidden />
        {title}
      </p>
      <dl>{children}</dl>
    </div>
  );
}

/**
 * The person's details in a few small groups: basic details, how to reach them, their family, and their links, then three
 * small marks that say how much of the account has been checked. Everything is edited in one place (the Edit button).
 */
export function DetailsCard({ account, onEdit, onVerifyPhone }: { account: Dashboard["account"]; onEdit: () => void; onVerifyPhone?: () => void }) {
  const hindi = useHindi();
  const say = useHindiWords([account.location], hindi);
  const me = account.personal;
  const married = me?.maritalStatus === "married" || me?.maritalStatus === "widowed";
  const links = PLATFORMS.filter((p) => account.socialLinks?.[p.key]);
  return (
    <CardShell title="My details" action={<EditButton onClick={onEdit} />} compact>
      <div className="grid gap-3 md:grid-cols-2">
        <Group icon={UserRound} title="Basic details">
          <Row label="Full name" value={displayPersonName(account.fullName, hindi)} />
          {me && (
            <>
              <Row label="Date of birth" value={fmtDay(me.dateOfBirth)} onAdd={onEdit} />
              <Row label="Gender" value={me.gender ? GENDER[me.gender] : null} onAdd={onEdit} />
              <Row label="Occupation" value={me.occupation} onAdd={onEdit} />
              <Row label="Married" value={me.maritalStatus ? (married ? "Yes" : me.maritalStatus === "single" ? "No" : MARITAL[me.maritalStatus]) : null} onAdd={onEdit} />
              {married && (
                <>
                  <Row label="Anniversary" value={fmtDay(me.anniversary)} onAdd={onEdit} />
                  <Row label={me.gender === "female" ? "Husband" : me.gender === "male" ? "Wife" : "Spouse"} value={me.spouse?.name || null} onAdd={onEdit} />
                  {me.spouse?.name && <Row label={`${me.gender === "female" ? "Husband's" : me.gender === "male" ? "Wife's" : "Their"} birthday`} value={fmtDay(me.spouse.dateOfBirth)} onAdd={onEdit} />}
                </>
              )}
              <Row label="Children" value={me.children.length ? String(me.children.length) : me.maritalStatus ? "None" : null} onAdd={onEdit} />
              {me.children.map((c, i) => (
                <Row key={`${c.name}-${i}`} label={c.gender === "male" ? "Son" : c.gender === "female" ? "Daughter" : `Child ${i + 1}`} value={`${c.name}${c.dateOfBirth ? ` · ${fmtDay(c.dateOfBirth)}` : ""}`} />
              ))}
            </>
          )}
        </Group>
        <div className="flex min-w-0 flex-col gap-3">
          <Group icon={Phone} title="Contact">
            <Row label="Email" value={account.email} />
            <Row label="Mobile" value={account.mobile ? `+91 ${account.mobile}` : null} />
            {me && <Row label="WhatsApp" value={me.whatsappSame ? (account.mobile ? "Same as mobile" : null) : me.whatsapp ? `+91 ${me.whatsapp}` : null} onAdd={onEdit} />}
            <Row label="City" value={account.location ? say(account.location) : null} onAdd={onEdit} />
            {account.address !== undefined && <Row label="Address" value={account.address} onAdd={onEdit} />}
          </Group>
        <Group icon={Link2} title="Links">
          {links.length === 0 ? (
            <Row label="YouTube, Instagram…" value={null} onAdd={onEdit} />
          ) : (
            <ul className="flex flex-wrap gap-x-4 gap-y-2 py-2">
              {links.map((p) => (
                <li key={p.key}>
                  <a href={account.socialLinks![p.key]!} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#3e1815] hover:text-[#e47105]">
                    <p.icon size={16} color={p.colour} />
                    <span className="notranslate" translate="no">{handleOf(p, account.socialLinks![p.key]) || p.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Group>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Check icon={Mail} ok={Boolean(account.emailVerified)} yes="Email verified" no="Email not verified" />
        {(account.mobileVerified || onVerifyPhone) && <Check icon={Smartphone} ok={Boolean(account.mobileVerified)} yes="Phone verified" no="Phone not verified" action={onVerifyPhone} />}
        <Check icon={ShieldCheck} ok={Boolean(account.isVerified)} yes="Verified by the team" no="Awaiting team verification" />
      </div>
    </CardShell>
  );
}

/**
 * The places a person can be found. With none yet, a lively invitation: the six round logos float, and one button opens the
 * editor. With some, one tile per link (filled ones open the link; empty ones invite the person to add it).
 */
export function LinksCard({ account, onEdit }: { account: Dashboard["account"]; onEdit: () => void }) {
  const links = account.socialLinks ?? {};
  const filled = PLATFORMS.filter((p) => links[p.key]).length;

  if (filled === 0) {
    return (
      <CardShell title="Links" action={<EditButton onClick={onEdit} />}>
        <div className="flex flex-1 flex-col items-center justify-center gap-5 rounded-2xl border border-dashed border-[#e0b94f]/70 bg-gradient-to-b from-[#fffdf8] to-[#fff4dc] px-5 py-8 text-center">
          <div className="flex flex-wrap items-center justify-center gap-3" aria-hidden>
            {PLATFORMS.map((p, i) => (
              <span key={p.key} className="gs-float flex h-12 w-12 items-center justify-center rounded-full text-white shadow-lg" style={{ background: p.colour, animationDelay: `${i * 0.35}s` }}>
                <p.icon size={22} />
              </span>
            ))}
          </div>
          <div>
            <p className="font-serif text-xl font-bold text-[#6b1f1f]">{"Let people find you"}</p>
            <p className="mx-auto mt-1.5 max-w-[320px] text-sm leading-relaxed text-[#6b6b6b]">{"Add your YouTube channel, Instagram or website. They appear on your profile and on your digital card."}</p>
          </div>
          <button type="button" onClick={onEdit} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#f47700] to-[#ff9417] px-6 py-3 text-sm font-bold text-white shadow-[0_10px_24px_rgba(244,119,0,0.35)] transition-transform hover:-translate-y-0.5">
            <Plus className="h-4 w-4" aria-hidden />
            {"Add my links"}
          </button>
        </div>
      </CardShell>
    );
  }

  return (
    <CardShell title="Links" hint="These show on your profile and on your digital card." action={<EditButton onClick={onEdit} />}>
      <ul className="grid gap-3 sm:grid-cols-2">
        {PLATFORMS.map((p) => {
          const href = links[p.key];
          const inner = (
            <>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:rotate-[-6deg]" style={{ background: href ? p.colour : "#d8cfc4" }}>
                <p.icon size={20} />
              </span>
              <span className="min-w-0 flex-1 text-left">
                <span className="block text-sm font-bold text-[#3e1815]">{p.label}</span>
                <span className={`notranslate block truncate text-xs ${href ? "text-[#6b6b6b]" : "text-[#a39a92]"}`} translate="no">
                  {href ? href.replace(/^https?:\/\/(www\.)?/, "") : "Not added yet"}
                </span>
              </span>
              {href ? <Link2 className="h-4 w-4 shrink-0 text-[#e47105]" aria-hidden /> : <Plus className="h-4 w-4 shrink-0 text-[#a39a92]" aria-hidden />}
            </>
          );
          return (
            <li key={p.key}>
              {href ? (
                <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="group flex items-center gap-3 rounded-2xl border border-[#eadfd2] bg-[#fffaf3] p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#e0b94f] hover:shadow-md">
                  {inner}
                </a>
              ) : (
                <button type="button" onClick={onEdit} className="group flex w-full items-center gap-3 rounded-2xl border border-dashed border-[#d8cfc4] p-3 transition-colors hover:border-[#e47105] hover:bg-[#fffaf3]">
                  {inner}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </CardShell>
  );
}
