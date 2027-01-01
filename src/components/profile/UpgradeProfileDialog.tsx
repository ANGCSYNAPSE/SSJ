"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Loader2, PenLine, Sparkles, X } from "lucide-react";
import { CATEGORIES } from "@/components/auth/signup/categories";
import { request, ApiError, roleRequestsApi, type DashboardProfile } from "@/lib/api";
import { ROLE_GROUPS, roleIcon, roleTheme, type RoleForm, type RoleGroup } from "@/lib/roleLook";
import { cn } from "@/lib/utils";

type ProfileForm = RoleForm;
const groupOf = (f: ProfileForm): RoleGroup => f.role_group ?? (f.artist_group === false ? "places" : "artists");
const GROUP_TITLES: Record<RoleGroup, string> = { artists: "Artists", services: "Event services", places: "Places", organisations: "Organisations" };

/**
 * "Upgrade profile": every role a person can register in (artist, musician, dancer, temple, dharamshala, mandal). A new
 * one opens its sign-up form; one they already have is marked "Already registered" and does not open again. A role not in the list is asked
 * for in the last box: they name it, say what they do, and the team decides.
 */
export default function UpgradeProfileDialog({
  initialFormId,
  profiles,
  onClose,
  onSent,
}: {
  initialFormId?: string;
  profiles: Pick<DashboardProfile, "category" | "missing" | "status">[];
  onClose: () => void;
  onSent?: () => void;
}) {
  const router = useRouter();
  const [forms, setForms] = useState<ProfileForm[]>();
  const [failed, setFailed] = useState(false);
  // each role's form opens on a page of its own, in the role's colours; Back there returns to the profile
  const pageOf = (f: ProfileForm) => `/upgrade/${f.id}?from=${encodeURIComponent("/profile")}`;
  useEffect(() => {
    request<ProfileForm[]>("/me/role-requests/forms", { method: "GET", auth: true })
      .then(rows => {
        setForms(rows);
        if (initialFormId) {
          const assigned = rows.find(row => row.id === initialFormId);
          if (assigned) router.push(pageOf(assigned));
          else setProblem("Your assigned form is currently unavailable. Please contact the team.");
        }
      }).catch(() => setFailed(true));
  }, [initialFormId, router]);
  const [custom, setCustom] = useState(false);
  const [role, setRole] = useState("");
  const [about, setAbout] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const name = role.trim();
    if (name.length < 2) return setProblem("Name the role (at least 2 letters).");
    setSending(true);
    setProblem(null);
    try {
      await roleRequestsApi.send({ role: name, about: about.trim() || undefined });
      onSent?.();
    } catch (err) {
      setProblem(err instanceof ApiError ? err.message : "Could not send it. Please try again.");
    } finally {
      setSending(false);
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  const mine = new Map(profiles.map((p) => [p.category, p]));
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/60 backdrop-blur-[2px] sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="upgrade-profile-title" className="gs-rise flex max-h-[92dvh] w-full max-w-[560px] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <header className="relative flex items-start justify-between gap-3 overflow-hidden bg-gradient-to-br from-pf-4d1313 via-pf-3a0f0f to-pf-240707 px-6 py-5 text-white">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-pf-ffd66b">
              <Sparkles className="h-3.5 w-3.5" aria-hidden /> {"Upgrade profile"}
            </p>
            <h2 id="upgrade-profile-title" className="mt-1 font-serif text-2xl font-bold leading-tight">
              {"Add a role"}
            </h2>
            <p className="mt-1 text-sm text-white/75">{"Pick a role and fill its form. Reviewed in 24–48 hours."}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </header>

        {(
        <ul className="grid gap-2.5 overflow-y-auto p-4 sm:grid-cols-2 sm:p-5">
          {initialFormId && problem && <li className="sm:col-span-2 text-red-700">{problem}</li>}
          {!forms && !failed && <li>Loading roles…</li>}
          {failed && <li className="sm:col-span-2">Additional roles could not load. Reopen to retry.</li>}
          {(failed ? CATEGORIES.map(c => ({ id: c.key, category: c.key, name: c.label, description: c.blurb, fields: [], revision: 0 } as ProfileForm)) : [...(forms ?? [])].sort((a,b) => ROLE_GROUPS.findIndex(g => g.key === groupOf(a)) - ROLE_GROUPS.findIndex(g => g.key === groupOf(b)))).map((f,index,list) => {
            const group = forms && (!index || groupOf(f) !== groupOf(list[index-1])) ?
              <li className="sm:col-span-2 mt-1 font-serif text-lg font-bold text-pf-6b1f1f">{GROUP_TITLES[groupOf(f)]}</li> : null;
            const category = CATEGORIES.find(c => c.key === f.category);
            const theme = roleTheme(f.theme);
            const RoleIcon = f.icon ? roleIcon(f.icon) : (category?.icon ?? Sparkles);
            const c = { key: f.id, label: f.name, blurb: f.description || category?.blurb, icon: RoleIcon };
            const have = f.status ? { status: f.status } : category && mine.get(category.key);
            const icon = (
              <span
                className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-md", have && "bg-gradient-to-br from-green-600 to-green-700 text-white")}
                style={have ? undefined : { background: `linear-gradient(135deg, ${theme.from}, ${theme.to})`, color: theme.accent }}
              >
                <c.icon className="h-5 w-5" aria-hidden />
              </span>
            );
            // a role they already have is only marked: its form is not opened again from here
            if (have) {
              const waiting = have.status !== "approved";
              return (
                <Fragment key={c.key}>{group}<li>
                  <div aria-disabled className="flex h-full cursor-default items-center gap-3 rounded-2xl border border-green-200 bg-green-50/60 px-3.5 py-3">
                    {icon}
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-bold text-pf-3e1815">{c.label}</span>
                      <span className={cn("mt-0.5 flex items-center gap-1 text-[11.5px] font-semibold", waiting ? "text-amber-700" : "text-green-800")}>
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                        {waiting ? "Already registered · waiting for approval" : "Already registered"}
                      </span>
                    </span>
                  </div>
                </li></Fragment>
              );
            }
            const content = (
              <>
                {icon}
                <span className="min-w-0 flex-1 break-words">
                  <span className="block text-[15px] font-bold text-pf-3e1815">{c.label}</span>
                  <span className="block text-xs leading-snug text-[#756d66]">{c.blurb}</span>
                  {f.subtypes && f.subtypes.length > 0 && <span className="mt-1 block truncate text-[11px] font-semibold" style={{ color: theme.deep }}>{f.subtypes.slice(0, 3).join(" · ")}{f.subtypes.length > 3 ? " …" : ""}</span>}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-pf-e47105" aria-hidden />
              </>
            );
            const card = "flex h-full w-full items-center gap-3 rounded-2xl border border-pf-f0e3cc bg-[#fffdf8] px-3.5 py-3 text-left hover:border-orange-400";
            return (
              <Fragment key={f.id}>{group}<li>
                {f.fields.length ? (
                  <Link href={pageOf(f)} className={card}>{content}</Link>
                ) : category ? (
                  <Link href={`/add-role?category=${category.key}`} className={card}>{content}</Link>
                ) : null}
              </li></Fragment>
            );
          })}
          {/* a role not in the list */}
          <li className={cn(custom && "sm:col-span-2")}>
            {custom ? (
              <form onSubmit={send} className="flex flex-col gap-2.5 rounded-2xl border border-pf-e0b94f bg-[#fffdf8] p-3.5">
                <p className="flex items-center gap-2 text-[15px] font-bold text-pf-3e1815">
                  <PenLine className="h-4 w-4 text-pf-e47105" aria-hidden /> {"Custom role"}
                </p>
                <p className="text-xs text-stone-600">Your account name and contact details go to the team. When your form is ready, open Profile → Requests to complete it.</p>
                <input
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  maxLength={80}
                  autoFocus
                  placeholder="Role name, e.g. Kirtan organiser"
                  aria-label="Role name"
                  className="h-10 rounded-xl border border-pf-f0e3cc bg-white px-3 text-sm outline-none focus:border-pf-e0b94f"
                />
                <textarea
                  value={about}
                  onChange={(e) => setAbout(e.target.value)}
                  maxLength={1000}
                  rows={3}
                  placeholder="What you do (optional)"
                  aria-label="What you do"
                  className="resize-none rounded-xl border border-pf-f0e3cc bg-white px-3 py-2 text-sm outline-none focus:border-pf-e0b94f"
                />
                {problem && <p className="text-xs font-semibold text-[#b91c1c]">{problem}</p>}
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setCustom(false)} className="min-h-9 rounded-full px-4 text-xs font-bold text-[#595656] hover:bg-pf-fff1d8">
                    {"Cancel"}
                  </button>
                  <button type="submit" disabled={sending} className="flex min-h-9 items-center gap-1.5 rounded-full bg-gradient-to-r from-pf-f47700 to-pf-ff9417 px-5 text-xs font-bold text-white disabled:opacity-60">
                    {sending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />} {"Send request"}
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setCustom(true)}
                className="group flex h-full w-full items-center gap-3 rounded-2xl border border-dashed border-pf-e0b94f bg-[#fffdf8] px-3.5 py-3 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-pf-e47105"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-pf-e0b94f text-pf-e47105">
                  <PenLine className="h-5 w-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold text-pf-3e1815">{"Custom role"}</span>
                  <span className="block text-[11.5px] leading-snug text-[#8a8580]">{"Your role is not listed? Name it and tell us what you do."}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-pf-e47105 transition-transform group-hover:translate-x-1" aria-hidden />
              </button>
            )}
          </li>
        </ul>)}
      </div>
    </div>
  );
}
