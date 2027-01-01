"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Award, CheckCircle2, Crown, Loader2, PenLine, CircleArrowUp, Users, X, type LucideIcon } from "lucide-react";
import { CATEGORIES } from "@/components/auth/signup/categories";
import { request, ApiError, roleRequestsApi, type DashboardProfile } from "@/lib/api";
import { roleIcon, roleTheme, type RoleForm, type RoleGroup } from "@/lib/roleLook";
import { cn } from "@/lib/utils";

type ProfileForm = RoleForm;
const groupOf = (f: ProfileForm): RoleGroup => f.role_group ?? (f.artist_group === false ? "places" : "artists");
const GROUP_TITLES: Record<RoleGroup, string> = { artists: "Artists", services: "Event services", places: "Places", organisations: "Organisations" };

/** Honorary posts: the team appoints them, so a card here sends a request for the post instead of opening a form. */
const LEADERSHIP: { name: string; blurb: string; icon: LucideIcon; from: string; to: string; accent: string }[] = [
  { name: "Chief Patron", blurb: "Guide and support the Foundation at the highest level.", icon: Crown, from: "#5b1414", to: "#8a2424", accent: "#ffd66b" },
  { name: "Patron", blurb: "Stand with the Foundation and support its seva.", icon: Award, from: "#6b3a0c", to: "#a8560d", accent: "#ffe0a3" },
  { name: "Advisory Board", blurb: "Share your experience and advise our team.", icon: Users, from: "#1e3a5f", to: "#2f5d8a", accent: "#cfe4ff" },
];

/**
 * "Upgrade profile": every role a person can register in (artist, musician, dancer, temple, dharamshala, mandal). A new
 * one opens its sign-up form; one they already have is marked "Already registered" and does not open again. Leadership posts (Chief
 * Patron, Patron, Advisory Board) are appointed by the team: their card sends a request. A role not in the list is asked for in the
 * last box: they name it, say what they do, and the team decides. It fills the screen, with each group as a column, so on a computer
 * every role is seen at once.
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
  const list: ProfileForm[] = failed
    ? CATEGORIES.map((c) => ({ id: c.key, category: c.key, name: c.label, description: c.blurb, fields: [], revision: 0 }) as ProfileForm)
    : forms ?? [];
  // places and organisations share a column, so the groups fit side by side
  const columns: { title: string; forms: ProfileForm[] }[] = [
    { title: GROUP_TITLES.artists, forms: list.filter((f) => groupOf(f) === "artists") },
    { title: GROUP_TITLES.services, forms: list.filter((f) => groupOf(f) === "services") },
    { title: "Places & organisations", forms: list.filter((f) => groupOf(f) === "places" || groupOf(f) === "organisations") },
  ].filter((c) => c.forms.length);
  const card = "flex h-full w-full items-center gap-3 rounded-2xl border border-pf-f0e3cc bg-[#fffdf8] px-3 py-2 text-left transition-colors hover:border-orange-400";
  const iconBox = "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-md";
  const ask = (name: string) => {
    setRole(name);
    setAbout("");
    setProblem(null);
    setCustom(true);
  };

  function formCard(f: ProfileForm) {
    const category = CATEGORIES.find((c) => c.key === f.category);
    const theme = roleTheme(f.theme);
    const RoleIcon = f.icon ? roleIcon(f.icon, f.name) : (category?.icon ?? roleIcon(null, f.name));
    const blurb = f.description || category?.blurb;
    const have = f.status ? { status: f.status } : category && mine.get(category.key);
    const icon = (
      <span
        className={cn(iconBox, have && "bg-gradient-to-br from-green-600 to-green-700 text-white")}
        style={have ? undefined : { background: `linear-gradient(135deg, ${theme.from}, ${theme.to})`, color: theme.accent }}
      >
        <RoleIcon className="h-5 w-5" aria-hidden />
      </span>
    );
    // a role they already have is only marked: its form is not opened again from here
    if (have) {
      const waiting = have.status !== "approved";
      return (
        <li key={f.id}>
          <div aria-disabled className="flex h-full cursor-default items-center gap-3 rounded-2xl border border-green-200 bg-green-50/60 px-3 py-2">
            {icon}
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-pf-3e1815">{f.name}</span>
              <span className={cn("mt-0.5 flex items-center gap-1 text-[11px] font-semibold", waiting ? "text-amber-700" : "text-green-800")}>
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                {waiting ? "Already registered · waiting for approval" : "Already registered"}
              </span>
            </span>
          </div>
        </li>
      );
    }
    const content = (
      <>
        {icon}
        <span className="min-w-0 flex-1 break-words">
          <span className="block text-sm font-bold text-pf-3e1815">{f.name}</span>
          {blurb && <span className="line-clamp-1 block text-xs leading-4 text-[#756d66]">{blurb}</span>}
          {f.subtypes && f.subtypes.length > 0 && (
            <span className="block truncate text-[11px] font-semibold leading-4" style={{ color: theme.deep }}>
              {f.subtypes.slice(0, 3).join(" · ")}
              {f.subtypes.length > 3 ? " …" : ""}
            </span>
          )}
        </span>
        <ArrowRight className="h-4 w-4 shrink-0 text-pf-e47105" aria-hidden />
      </>
    );
    if (f.fields.length) return <li key={f.id}><Link href={pageOf(f)} className={card}>{content}</Link></li>;
    if (category) return <li key={f.id}><Link href={`/add-role?category=${category.key}`} className={card}>{content}</Link></li>;
    return null;
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-stretch justify-center bg-black/60 backdrop-blur-[2px] sm:p-4 lg:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="upgrade-profile-title" className="gs-rise flex h-full w-full max-w-[1280px] flex-col overflow-hidden bg-white shadow-2xl sm:rounded-3xl">
        <header className="relative flex shrink-0 items-center justify-between gap-4 overflow-hidden bg-gradient-to-br from-pf-4d1313 via-pf-3a0f0f to-pf-240707 px-6 py-4 text-white">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-pf-ffd66b">
              <CircleArrowUp className="h-3.5 w-3.5" aria-hidden /> {"Upgrade profile"}
            </p>
            <h2 id="upgrade-profile-title" className="font-serif text-2xl font-bold leading-8">
              {"Add a role"}
            </h2>
            <p className="text-sm text-white/75">{"Pick a role and fill its form. Reviewed in 24–48 hours."}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          {initialFormId && problem && !custom && <p className="mb-4 text-sm text-red-700">{problem}</p>}
          {!forms && !failed && <p className="mb-4 flex items-center gap-2 text-sm text-[#756d66]"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading roles…</p>}
          {failed && <p className="mb-4 text-sm text-[#756d66]">Additional roles could not load. Reopen to retry.</p>}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {columns.map((c) => (
              <section key={c.title} className="flex flex-col gap-2">
                <h3 className="font-serif text-lg font-bold leading-6 text-pf-6b1f1f">{c.title}</h3>
                <ul className="flex flex-col gap-2">{c.forms.map(formCard)}</ul>
              </section>
            ))}

            <section className="flex flex-col gap-2">
              <h3 className="font-serif text-lg font-bold leading-6 text-pf-6b1f1f">{"Leadership"}</h3>
              <ul className="flex flex-col gap-2">
                {LEADERSHIP.map((l) => (
                  <li key={l.name}>
                    <button type="button" onClick={() => ask(l.name)} className={card}>
                      <span className={iconBox} style={{ background: `linear-gradient(135deg, ${l.from}, ${l.to})`, color: l.accent }}>
                        <l.icon className="h-5 w-5" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold text-pf-3e1815">{l.name}</span>
                        <span className="line-clamp-1 block text-xs leading-4 text-[#756d66]">{l.blurb}</span>
                        <span className="block text-[11px] font-semibold leading-4 text-pf-6b1f1f">{"Appointed by the team · send a request"}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-pf-e47105" aria-hidden />
                    </button>
                  </li>
                ))}
                {/* a role not in the list, or a request for a leadership post */}
                <li>
                  {custom ? (
                    <form onSubmit={send} className="flex flex-col gap-2 rounded-2xl border border-pf-e0b94f bg-[#fffdf8] p-3">
                      <p className="flex items-center gap-2 text-sm font-bold text-pf-3e1815">
                        <PenLine className="h-4 w-4 text-pf-e47105" aria-hidden /> {LEADERSHIP.some((l) => l.name === role) ? `Request: ${role}` : "Custom role"}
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
                        rows={2}
                        placeholder="What you do (optional)"
                        aria-label="What you do"
                        className="resize-none rounded-xl border border-pf-f0e3cc bg-white px-3 py-2 text-sm outline-none focus:border-pf-e0b94f"
                      />
                      {problem && <p className="text-xs font-semibold text-[#b91c1c]">{problem}</p>}
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setCustom(false)} className="min-h-8 rounded-full px-4 text-xs font-bold text-[#595656] hover:bg-pf-fff1d8">
                          {"Cancel"}
                        </button>
                        <button type="submit" disabled={sending} className="flex min-h-8 items-center gap-2 rounded-full bg-gradient-to-r from-pf-f47700 to-pf-ff9417 px-4 text-xs font-bold text-white disabled:opacity-60">
                          {sending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />} {"Send request"}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => ask("")}
                      className="group flex h-full w-full items-center gap-3 rounded-2xl border border-dashed border-pf-e0b94f bg-[#fffdf8] px-3 py-2 text-left transition-colors hover:border-pf-e47105"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-pf-e0b94f text-pf-e47105">
                        <PenLine className="h-5 w-5" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold text-pf-3e1815">{"Custom role"}</span>
                        <span className="block text-xs leading-4 text-[#8a8580]">{"Your role is not listed? Name it and tell us what you do."}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-pf-e47105 transition-transform group-hover:translate-x-1" aria-hidden />
                    </button>
                  )}
                </li>
              </ul>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
