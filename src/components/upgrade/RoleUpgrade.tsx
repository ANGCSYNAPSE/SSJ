"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, BadgeCheck, Check, CircleCheck, Clock3, Loader2, PenLine, Send, ShieldCheck, UserRoundCheck } from "lucide-react";
import { ApiError, meApi, request, uploadsApi } from "@/lib/api";
import { roleIcon, roleTheme, showcaseOf, type RoleForm } from "@/lib/roleLook";
import { RoleQuestion, type Answer, type Booking } from "./RoleFields";
import { accountPatch, factsOf, knownAnswer, type AccountFacts } from "./knownAnswers";
import { AwardsStep, EventsStep, GalleryStep, KindsStep, LinksStep, emptyShowcase, showcaseBody, showcaseProblem, type ShowcaseDraft } from "./ShowcaseSteps";

type Step = { key: "kinds" | "form" | "media" | "extras" | "review"; title: string; hint: string };

const MB = 1024 * 1024;

/**
 * Upgrade profile, for one role: a page in the role's own colours. First the kinds (Bhajan singer, Kirtan singer …), then
 * the role's questions step by step, then what their profile will show (events, gallery, links, achievements), and last a
 * look over it all before it goes to the team. Nothing shows on the website until the team approves it.
 */
export default function RoleUpgrade({ roleId, from }: { roleId: string; from?: string | null }) {
  const router = useRouter();
  const [role, setRole] = useState<RoleForm | null>(null);
  const [missing, setMissing] = useState<string | null>(null);
  const [avatar, setAvatar] = useState<string | null>(null);
  // what the account already knows (asked once, when they made it): filled in, and not asked again
  const [facts, setFacts] = useState<AccountFacts | null>(null);
  const [showKnown, setShowKnown] = useState(false);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [show, setShow] = useState<ShowcaseDraft>(emptyShowcase);
  const [shareMedia, setShareMedia] = useState(true);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    request<RoleForm[]>("/me/role-requests/forms", { method: "GET", auth: true })
      .then((rows) => {
        if (!live) return;
        const found = rows.find((r) => r.id === roleId);
        if (!found) return setMissing("This role is not open right now.");
        if (!found.fields.length) return setMissing("This role has no form yet. Please try again later.");
        setRole(found);
        setAnswers(found.fields.map(() => null));
      })
      .catch((e) => live && setMissing(e instanceof ApiError ? e.message : "Could not load the form."));
    // their account photo and links, to offer and fill in
    meApi
      .dashboard()
      .then((d) => {
        if (!live) return;
        setAvatar(d.account.avatarUrl ?? null);
        setFacts(factsOf(d));
        const links = d.account.socialLinks ?? {};
        setShow((s) => ({ ...s, socials: { youtube: links.youtube, instagram: links.instagram, facebook: links.facebook, website: links.website, ...s.socials } }));
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [roleId]);

  const parts = useMemo(() => (role ? showcaseOf(role) : null), [role]);
  const covered = useMemo(() => new Set(parts ? ([parts.events && "events", parts.gallery && "photos", parts.videos && "videos"].filter(Boolean) as string[]) : []), [parts]);
  // the questions the account answers already, by their place in the form
  const known = useMemo(() => {
    const map = new Map<number, Answer>();
    if (!role || !facts) return map;
    role.fields.forEach((f, i) => {
      const v = knownAnswer(f, facts);
      if (v !== undefined) map.set(i, v);
    });
    return map;
  }, [role, facts]);
  useEffect(() => {
    if (known.size) setAnswers((a) => a.map((x, i) => (x == null || x === "" || (Array.isArray(x) && !x.length) ? (known.get(i) ?? x) : x)));
  }, [known]);
  const asked = (i: number) => {
    const f = role?.fields[i];
    return Boolean(f && f.type !== "section" && !covered.has(f.type) && (showKnown || !known.has(i)));
  };

  // At most five steps: the kinds, the role's own questions (all on one step, under their headings), events and gallery,
  // links and achievements, and a last look before it is sent.
  const steps = useMemo<Step[]>(() => {
    if (!role || !parts) return [];
    const list: Step[] = [];
    if (role.subtypes?.length) list.push({ key: "kinds", title: "Your kinds", hint: `Which ${role.name.toLowerCase()} are you?` });
    const ownQuestions = role.fields.some((f, i) => f.type !== "section" && !covered.has(f.type) && !known.has(i));
    if (ownQuestions || known.size) list.push({ key: "form", title: "About your work", hint: "Your details for this role" });
    const media = parts.events || (parts.gallery && parts.photos > 0) || (parts.videos && parts.clips > 0);
    if (media) list.push({ key: "media", title: parts.events ? "Events & gallery" : "Gallery", hint: [parts.events && "Past and upcoming", (parts.gallery || parts.videos) && "photos and videos"].filter(Boolean).join(", ") });
    if (parts.socials || parts.playlist || parts.achievements)
      list.push({ key: "extras", title: [parts.socials ? "Links" : parts.playlist ? "Songs" : "", parts.achievements ? "achievements" : ""].filter(Boolean).join(" & ").replace(/^./, (c) => c.toUpperCase()), hint: "Optional" });
    list.push({ key: "review", title: "Send for review", hint: "Check and send" });
    return list;
  }, [role, parts, covered, known]);

  const theme = roleTheme(role?.theme);
  const Icon = roleIcon(role?.icon, role?.name);
  const vars = {
    "--ra": theme.accent,
    "--ras": `${theme.accent}22`,
    "--ram": `${theme.accent}77`,
    "--rad": theme.deep,
    "--ron": theme.on,
  } as React.CSSProperties;

  function back() {
    // to where they came from: their profile's Upgrade profile, or the page before
    if (from && from.startsWith("/")) router.push(from);
    else if (typeof window !== "undefined" && window.history.length > 1 && document.referrer.startsWith(window.location.origin)) router.back();
    else router.push("/profile");
  }

  function go(n: number) {
    setError("");
    setStep(n);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function uploadFile(file: File, max: number) {
    if (file.size > max * MB) throw new Error(`Choose a file up to ${max} MB.`);
    return (await uploadsApi.upload(file, "registrations")).url;
  }

  async function uploadAnswer(i: number, files: File[]) {
    if (!role || !files.length) return;
    const kind = role.fields[i].type;
    const one = kind === "photo" || kind === "document";
    const limit = kind === "work" ? 5 : one ? 1 : 8;
    const current = one ? [] : ((answers[i] as string[]) ?? []);
    if (current.length + files.length > limit) return setError(`Up to ${limit} file${limit > 1 ? "s" : ""} here.`);
    setUploading(`q${i}`);
    setError("");
    try {
      const urls = [...current];
      for (const file of files) urls.push(await uploadFile(file, kind === "work" || kind === "videos" ? 8 : 4));
      setAnswers((a) => a.map((x, j) => (j === i ? urls : x)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "The upload did not work. Please try again.");
    } finally {
      setUploading(null);
    }
  }

  async function uploadShow(kind: "photo" | "video", file: File) {
    setUploading(kind);
    setError("");
    try {
      const url = await uploadFile(file, kind === "photo" ? 4 : 8);
      setShow((s) => (kind === "photo" ? { ...s, photos: [...s.photos, { url }] } : { ...s, videos: [...s.videos, { url }] }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "The upload did not work. Please try again.");
    } finally {
      setUploading(null);
    }
  }

  async function uploadPoster(index: number, file: File) {
    setUploading(`poster${index}`);
    setError("");
    try {
      const url = await uploadFile(file, 4);
      setShow((s) => ({ ...s, events: s.events.map((e, j) => (j === index ? { ...e, poster: url } : e)) }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "The upload did not work. Please try again.");
    } finally {
      setUploading(null);
    }
  }

  /** The first problem on this step, in words, or null. */
  function problem(s: Step): string | null {
    if (!role) return null;
    if (s.key === "kinds" && !show.kinds.length) return `Choose at least one kind of ${role.name.toLowerCase()}.`;
    if (s.key === "form") {
      for (let i = 0; i < role.fields.length; i++) {
        const f = role.fields[i];
        const a = answers[i];
        if (f.type === "section" || covered.has(f.type)) continue;
        if (f.type === "bookings" && (a as Booking[] | null)?.some((b) => !b.date || !b.start || !b.end || b.start >= b.end)) return "Each booked time needs a date, and must end after it starts.";
        if (f.required && (a == null || a === "" || a === false || (Array.isArray(a) && !a.length))) {
          // a detail from their account that is empty after all: show it, so it can be filled in
          if (known.has(i)) setShowKnown(true);
          return `Please fill in “${f.label}”.`;
        }
        if (f.type === "url" && typeof a === "string" && a && !/^https?:\/\//i.test(a)) return `“${f.label}” must be a link starting with https://`;
      }
    }
    if (s.key !== "kinds" && s.key !== "form") return showcaseProblem(show);
    return null;
  }

  async function next() {
    const s = steps[step];
    const p = problem(s);
    if (p) return setError(p);
    if (s.key !== "review") return go(step + 1);
    if (!role) return;
    setBusy(true);
    setError("");
    try {
      await request(`/me/role-requests/forms/${role.id}`, { auth: true, body: { revision: role.revision, answers, shareMedia, showcase: showcaseBody(show) } });
      if (facts) {
        const patch = accountPatch(role.fields, answers, facts);
        if (Object.keys(patch).length) await meApi.update(patch).catch(() => {});
      }
      setSent(true);
      top.current?.scrollIntoView({ behavior: "smooth" });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not send it. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const stateAt = role ? role.fields.findIndex((f) => f.type === "state") : -1;
  const current = steps[step];

  return (
    <div ref={top} style={vars} className="relative min-h-screen overflow-hidden" data-theme={role?.theme}>
      {/* the role's colours, with slow light behind the glass */}
      <div aria-hidden className="absolute inset-0" style={{ background: `linear-gradient(145deg, ${theme.from} 0%, ${theme.to} 100%)` }} />
      <div aria-hidden className="ru-drift absolute -left-40 -top-40 h-[34rem] w-[34rem] rounded-full opacity-40 blur-[110px]" style={{ background: theme.accent }} />
      <div aria-hidden className="ru-drift-slow absolute -bottom-52 right-[-10rem] h-[38rem] w-[38rem] rounded-full opacity-30 blur-[130px]" style={{ background: theme.accent }} />
      <div aria-hidden className="absolute inset-0 opacity-[0.07] [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:22px_22px]" style={{ color: theme.ink }} />

      <div className="relative mx-auto flex max-w-[1180px] flex-col gap-6 px-4 pb-16 pt-5 sm:px-6 lg:min-h-screen lg:flex-row lg:items-center lg:gap-10 lg:py-10">
        {/* who they are becoming */}
        <aside className="flex flex-col gap-5 lg:sticky lg:top-8 lg:h-fit lg:w-[340px] lg:shrink-0" style={{ color: theme.ink }}>
          <button type="button" onClick={back} className="flex w-fit items-center gap-2 rounded-full border border-white/25 bg-white/15 px-4 py-2 text-sm font-semibold shadow-sm backdrop-blur-md transition hover:bg-white/25" style={{ color: theme.ink }}>
            <ArrowLeft className="h-4 w-4" aria-hidden /> {"Back"}
          </button>

          <div className="gs-rise relative overflow-hidden rounded-[28px] border border-white/20 bg-white/10 p-6 shadow-2xl backdrop-blur-xl">
            <span aria-hidden className="ru-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/15 to-transparent" />
            <span className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-white/30 shadow-lg" style={{ background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent}99)`, color: theme.on }}>
              <Icon className="h-8 w-8" aria-hidden />
            </span>
            <p className="relative mt-4 text-[11px] font-bold uppercase tracking-[0.2em] opacity-75">{"Upgrade your profile"}</p>
            <h1 className="relative font-serif text-4xl font-bold leading-tight">{role?.name ?? "…"}</h1>
            {role?.name_hi && <p className="notranslate relative text-lg opacity-80" translate="no">{role.name_hi}</p>}
            {role?.description && <p className="relative mt-2 text-sm leading-relaxed opacity-85">{role.description}</p>}
            {show.kinds.length > 0 && (
              <div className="relative mt-3 flex flex-wrap gap-1.5">
                {show.kinds.map((k) => (
                  <span key={k} className="gs-pop rounded-full border border-white/25 bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur">
                    {k}
                  </span>
                ))}
              </div>
            )}
          </div>

          {steps.length > 0 && !sent && (
            <ol className="hidden flex-col gap-1 rounded-[24px] border border-white/15 bg-white/10 p-3 backdrop-blur-xl lg:flex" aria-label="Steps">
              {steps.map((s, i) => {
                const done = i < step;
                const on = i === step;
                return (
                  <li key={`${s.key}${i}`}>
                    <button type="button" disabled={i > step} onClick={() => go(i)} className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition ${on ? "bg-white/20 shadow" : "hover:bg-white/10 disabled:hover:bg-transparent"}`}>
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${done || on ? "border-transparent" : "border-white/35"}`} style={done || on ? { background: theme.accent, color: theme.on } : undefined}>
                        {done ? <Check className="h-3.5 w-3.5" aria-hidden /> : i + 1}
                      </span>
                      <span className="min-w-0">
                        <span className={`block truncate text-[13px] font-semibold ${on ? "" : "opacity-80"}`}>{s.title}</span>
                        {s.hint && <span className="block truncate text-[11px] opacity-60">{s.hint}</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}

          <p className="hidden items-start gap-2 text-[12px] leading-relaxed opacity-75 lg:flex">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {"The team checks everything you send. Only what they approve shows on the website, and never your phone or address."}
          </p>
        </aside>

        {/* the step */}
        <main className="min-w-0 flex-1">
          <div className="overflow-hidden rounded-[28px] border border-white/40 bg-white/[0.94] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.45)] backdrop-blur-xl">
            {missing ? (
              <div className="flex flex-col items-center gap-3 p-12 text-center">
                <p className="text-base font-semibold text-[#3a2416]">{missing}</p>
                <Link href="/profile" className="rounded-full px-5 py-2.5 text-sm font-bold" style={{ background: theme.accent, color: theme.on }}>
                  {"Back to my profile"}
                </Link>
              </div>
            ) : !role ? (
              <div className="flex items-center justify-center gap-2 p-16 text-sm text-[#7a6a5c]">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {"Loading the form…"}
              </div>
            ) : role.status ? (
              <Already status={role.status} name={role.name} accent={theme.accent} on={theme.on} />
            ) : sent ? (
              <Sent name={role.name} kinds={show.kinds} accent={theme.accent} on={theme.on} Icon={Icon} />
            ) : (
              <>
                {/* the progress, drawn in the role's accent */}
                <div className="h-1.5 w-full bg-[var(--ras)]">
                  <div className="h-full rounded-r-full transition-all duration-500" style={{ width: `${((step + 1) / steps.length) * 100}%`, background: theme.accent }} />
                </div>
                <div key={step} className="gs-slide flex flex-col gap-6 p-5 sm:p-8">
                  <header>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[color:var(--rad)]">{`Step ${step + 1} of ${steps.length}`}</p>
                    <h2 className="mt-1 font-serif text-[28px] font-bold leading-tight text-[#2c1a10]">{current.title}</h2>
                    {current.hint && current.key !== "review" && <p className="mt-1 text-sm text-[#7a6a5c]">{current.hint}</p>}
                  </header>

                  {current.key === "kinds" && <KindsStep kinds={role.subtypes ?? []} chosen={show.kinds} onChange={(kinds) => setShow((s) => ({ ...s, kinds }))} Icon={Icon} role={role.name} />}

                  {current.key === "form" && (
                    <div className="flex flex-col gap-5">
                      {known.size > 0 && (
                        <div className="flex flex-col gap-2 rounded-2xl border border-[color:var(--ram)] bg-[var(--ras)] p-4">
                          <p className="flex items-center gap-2 text-[13px] font-bold text-[#3a2416]">
                            <UserRoundCheck className="h-4 w-4 text-[color:var(--rad)]" aria-hidden /> {"Filled in from your profile"}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {[...known.keys()].map((i) => (
                              <span key={i} className="rounded-full bg-white px-3 py-1 text-[12px] font-semibold text-[#4a3424]">
                                {role.fields[i].label}
                              </span>
                            ))}
                          </div>
                          <button type="button" onClick={() => setShowKnown((v) => !v)} className="flex w-fit items-center gap-1.5 text-[12px] font-bold text-[color:var(--rad)] hover:underline">
                            <PenLine className="h-3.5 w-3.5" aria-hidden /> {showKnown ? "Hide these" : "Change any of these"}
                          </button>
                        </div>
                      )}
                      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
                        {role.fields.map((f, i) => {
                          if (f.type === "section") {
                            const next = role.fields.findIndex((g, j) => j > i && g.type === "section");
                            const anyAsked = role.fields.slice(i + 1, next < 0 ? undefined : next).some((_, k) => asked(i + 1 + k));
                            return anyAsked && i > 0 ? (
                              <h3 key={i} className="border-t border-[#efe6dc] pt-4 font-serif text-lg font-bold text-[#2c1a10] sm:col-span-2">
                                {f.label}
                              </h3>
                            ) : null;
                          }
                          if (!asked(i)) return null;
                          return (
                            <RoleQuestion
                              key={i}
                              field={f}
                              answer={answers[i]}
                              state={stateAt >= 0 ? String(answers[stateAt] ?? "") : ""}
                              hasState={stateAt >= 0}
                              avatar={avatar}
                              uploading={uploading === `q${i}`}
                              onChange={(v) => setAnswers((a) => a.map((x, j) => (j === i ? v : x)))}
                              onStateChange={() => setAnswers((a) => a.map((x, j) => (role.fields[j].type === "city" ? null : x)))}
                              onUpload={(files) => void uploadAnswer(i, files)}
                            />
                          );
                        })}
                      </div>
                      {!role.fields.some((_, i) => asked(i)) && <p className="text-sm text-[#7a6a5c]">{"Nothing more to ask here: your profile has it all. Press Next."}</p>}
                    </div>
                  )}

                  {current.key === "media" && parts?.events && <EventsStep events={show.events} onChange={(events) => setShow((s) => ({ ...s, events }))} onPoster={(i, f) => void uploadPoster(i, f)} uploading={uploading?.startsWith("poster") ? Number(uploading.slice(6)) : null} />}

                  {current.key === "media" && parts && (parts.gallery || parts.videos) && (
                    <h3 className="border-t border-[#efe6dc] pt-4 font-serif text-lg font-bold text-[#2c1a10]">{"Photos & videos"}</h3>
                  )}
                  {current.key === "media" && parts && (parts.gallery || parts.videos) && (
                    <GalleryStep
                      photos={show.photos}
                      videos={show.videos}
                      maxPhotos={parts.gallery ? parts.photos : 0}
                      maxVideos={parts.videos ? parts.clips : 0}
                      onPhotos={(photos) => setShow((s) => ({ ...s, photos }))}
                      onVideos={(videos) => setShow((s) => ({ ...s, videos }))}
                      onUpload={(kind, file) => void uploadShow(kind, file)}
                      uploading={uploading === "photo" || uploading === "video" ? uploading : null}
                    />
                  )}

                  {current.key === "extras" && parts && (parts.socials || parts.playlist) && (
                    <LinksStep socials={show.socials} playlist={show.playlist} showSocials={parts.socials} showPlaylist={parts.playlist} onSocials={(socials) => setShow((s) => ({ ...s, socials }))} onPlaylist={(playlist) => setShow((s) => ({ ...s, playlist }))} />
                  )}

                  {current.key === "extras" && parts?.achievements && (parts.socials || parts.playlist) && (
                    <h3 className="border-t border-[#efe6dc] pt-4 font-serif text-lg font-bold text-[#2c1a10]">{"Achievements"}</h3>
                  )}
                  {current.key === "extras" && parts?.achievements && <AwardsStep achievements={show.achievements} onChange={(achievements) => setShow((s) => ({ ...s, achievements }))} />}

                  {current.key === "review" && (
                    <Review role={role} show={show} answers={answers} shareMedia={shareMedia} onShare={setShareMedia} onEdit={(key) => go(Math.max(0, steps.findIndex((s) => s.key === key)))} />
                  )}

                  {error && (
                    <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-800">
                      {error}
                    </p>
                  )}

                  <footer className="flex items-center gap-3 border-t border-[#efe6dc] pt-5">
                    <button type="button" onClick={() => (step ? go(step - 1) : back())} className="flex items-center gap-1.5 rounded-full border border-[#e5d9cc] bg-white px-5 py-2.5 text-sm font-bold text-[#4a3424] transition hover:border-[color:var(--ra)]">
                      <ArrowLeft className="h-4 w-4" aria-hidden /> {"Back"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void next()}
                      disabled={busy || uploading !== null}
                      className="ml-auto flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl disabled:translate-y-0 disabled:opacity-60"
                      style={{ background: theme.on === "#ffffff" ? `linear-gradient(135deg, ${theme.accent}, ${theme.deep})` : theme.accent, color: theme.on }}
                    >
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : current.key === "review" ? <Send className="h-4 w-4" aria-hidden /> : null}
                      {current.key === "review" ? "Send for review" : "Next"}
                      {current.key !== "review" && <ArrowRight className="h-4 w-4" aria-hidden />}
                    </button>
                  </footer>
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

/** A look over everything before it is sent. */
function Review({ role, show, answers, shareMedia, onShare, onEdit }: { role: RoleForm; show: ShowcaseDraft; answers: Answer[]; shareMedia: boolean; onShare: (v: boolean) => void; onEdit: (key: string) => void }) {
  const answered = role.fields.filter((f, i) => f.type !== "section" && answers[i] != null && answers[i] !== "" && !(Array.isArray(answers[i]) && !(answers[i] as unknown[]).length)).length;
  const asked = role.fields.filter((f) => f.type !== "section").length;
  const socials = Object.values(show.socials).filter((v) => v && v.trim()).length;
  const rows: [string, string, string][] = [
    ...(role.subtypes?.length ? [["kinds", "Kinds", show.kinds.join(", ")] as [string, string, string]] : []),
    ["form", "Your answers", `${answered} of ${asked} answered`],
    ["media", "Events", `${show.events.filter((e) => e.when === "upcoming").length} upcoming · ${show.events.filter((e) => e.when === "past").length} past`],
    ["media", "Gallery", `${show.photos.length} photo${show.photos.length === 1 ? "" : "s"} · ${show.videos.length} video${show.videos.length === 1 ? "" : "s"}`],
    ["extras", "Links", `${socials} link${socials === 1 ? "" : "s"} · ${show.playlist.length} song${show.playlist.length === 1 ? "" : "s"}`],
    ["extras", "Achievements", `${show.achievements.length}`],
  ];
  const parts = showcaseOf(role);
  const shown = rows.filter(([key, label]) => key === "kinds" || key === "form" || (label === "Events" && parts.events) || (label === "Gallery" && (parts.gallery || parts.videos)) || (label === "Links" && (parts.socials || parts.playlist)) || (label === "Achievements" && parts.achievements));
  const media = show.photos.length + show.videos.length > 0;
  return (
    <div className="flex flex-col gap-4">
      <ul className="divide-y divide-[#f0e7dd] overflow-hidden rounded-2xl border border-[#efe6dc] bg-white">
        {shown.map(([key, label, value]) => (
          <li key={label} className="flex items-center gap-3 px-4 py-3">
            <CircleCheck className="h-5 w-5 shrink-0 text-[color:var(--rad)]" aria-hidden />
            <span className="w-32 shrink-0 text-[13px] font-semibold text-[#3a2416]">{label}</span>
            <span className="min-w-0 flex-1 truncate text-[13px] text-[#6b5b4d]">{value || "—"}</span>
            <button type="button" onClick={() => onEdit(key)} className="text-xs font-bold text-[color:var(--rad)] hover:underline">
              {"Change"}
            </button>
          </li>
        ))}
      </ul>
      {media && (
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[color:var(--ram)] bg-[var(--ras)] p-4 text-[13px] leading-relaxed text-[#3a2416]">
          <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[color:var(--ra)]" checked={shareMedia} onChange={(e) => onShare(e.target.checked)} />
          <span>
            <b>{"Show my photos and videos on the website"}</b>
            <span className="block text-[12px] text-[#6b5b4d]">{"After the team approves them. Untick to keep them for the team only."}</span>
          </span>
        </label>
      )}
      <p className="flex items-start gap-2 text-[12.5px] leading-relaxed text-[#6b5b4d]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--rad)]" aria-hidden />
        {"The team usually replies within 24–48 hours. You will get a notification when your profile is approved."}
      </p>
    </div>
  );
}

function Sent({ name, kinds, accent, on, Icon }: { name: string; kinds: string[]; accent: string; on: string; Icon: React.ComponentType<{ className?: string }> }) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-14 text-center">
      <span className="gs-pop relative flex h-24 w-24 items-center justify-center rounded-full shadow-2xl" style={{ background: accent, color: on }}>
        <Icon className="h-11 w-11" />
        <span className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border-4 border-white bg-green-600 text-white">
          <Check className="h-4 w-4" aria-hidden />
        </span>
      </span>
      <h2 className="gs-rise font-serif text-3xl font-bold text-[#2c1a10]">{"Sent to the team 🙏"}</h2>
      <p className="gs-rise max-w-md text-sm leading-relaxed text-[#6b5b4d]">
        {`Your ${name} profile${kinds.length ? ` (${kinds.join(", ")})` : ""} is with the team. Once approved, your profile takes on its new look and your page appears on the website.`}
      </p>
      <ol className="gs-rise mt-2 grid w-full max-w-lg gap-2 text-left sm:grid-cols-3">
        {[
          ["Sent", "Today"],
          ["Checked by the team", "24–48 hours"],
          ["Live on the website", "After approval"],
        ].map(([t, s], i) => (
          <li key={t} className="rounded-2xl border border-[#efe6dc] bg-white p-3">
            <span className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold" style={i === 0 ? { background: accent, color: on } : { background: "#f3ece4", color: "#7a6a5c" }}>
              {i === 0 ? <Check className="h-3.5 w-3.5" aria-hidden /> : i + 1}
            </span>
            <span className="mt-2 block text-[13px] font-bold text-[#2c1a10]">{t}</span>
            <span className="block text-[11.5px] text-[#8a7b6d]">{s}</span>
          </li>
        ))}
      </ol>
      <Link href="/profile#requests" className="mt-3 rounded-full px-6 py-3 text-sm font-bold shadow-lg" style={{ background: accent, color: on }}>
        {"See my requests"}
      </Link>
    </div>
  );
}

function Already({ status, name, accent, on }: { status: "pending" | "approved"; name: string; accent: string; on: string }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: accent, color: on }}>
        {status === "approved" ? <BadgeCheck className="h-8 w-8" aria-hidden /> : <Clock3 className="h-8 w-8" aria-hidden />}
      </span>
      <h2 className="font-serif text-2xl font-bold text-[#2c1a10]">{status === "approved" ? `You are registered as ${name}` : "Already sent · waiting for the team"}</h2>
      <p className="max-w-md text-sm text-[#6b5b4d]">{status === "approved" ? "Your profile is approved. You can see it in your profile." : "The team is looking at your request. You will get a notification once it is decided."}</p>
      <Link href="/profile#requests" className="mt-2 rounded-full px-5 py-2.5 text-sm font-bold" style={{ background: accent, color: on }}>
        {"Open my profile"}
      </Link>
    </div>
  );
}

