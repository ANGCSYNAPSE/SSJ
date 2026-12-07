"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, CheckCircle2, FileUp, Loader2, Search } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Avatar } from "@/components/team/MemberCard";
import { ApiError, teamApi, uploadsApi, type TeamFeeQuote } from "@/lib/api";
import { asWritten } from "@/lib/events";
import { TEAM_INTRO, rupees, teamsApi, useTeamDirectory, type OpenDesignation, type TeamKey } from "@/lib/teams";
import { cn } from "@/lib/utils";

const STEPS = ["Team & place", "Designation", "About you", "Review & submit", "Done"];
const field = "w-full rounded-xl border border-[#e8d7bf] bg-white px-4 py-3 text-[15px] text-[#3e1815] focus:border-primary focus:outline-none";

export default function JoinTeamPage() {
  return (
    <Suspense fallback={null}>
      <JoinTeam />
    </Suspense>
  );
}

/**
 * Joining a team: choose the team and the place (body), a designation open there and a membership category, say a little
 * about yourself, see what it costs (worked out by the server, counting what you already paid), and send it.
 */
function JoinTeam() {
  const params = useSearchParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const dir = useTeamDirectory();

  const [step, setStep] = useState(0);
  const [team, setTeam] = useState<TeamKey>((params.get("team") as TeamKey) || "national");
  const [bodyId, setBodyId] = useState(params.get("body") ?? "");
  const [find, setFind] = useState("");
  const [designations, setDesignations] = useState<OpenDesignation[] | null>(null);
  const [designationId, setDesignationId] = useState(params.get("designation") ?? "");
  const [planId, setPlanId] = useState(params.get("plan") ?? "");
  const [quote, setQuote] = useState<TeamFeeQuote | null>(null);
  const [bio, setBio] = useState("");
  const [tags, setTags] = useState("");
  const [note, setNote] = useState("");
  const [documents, setDocuments] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState<string | null>(null);
  const [referral, setReferral] = useState(params.get("ref") ?? "");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ status: string; due: number } | null>(null);

  const body = bodyId ? dir.get(bodyId) : undefined;
  const designation = designations?.find((d) => d.id === designationId);
  const plan = dir.data?.plans.find((p) => p.id === planId);

  // a body given in the link sets its team, and opens on the designation step
  useEffect(() => {
    if (body && body.team !== team) setTeam(body.team);
    if (body && params.get("body") && step === 0) setStep(params.get("designation") ? 2 : 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [body?.id]);

  useEffect(() => {
    if (!bodyId) return;
    let cancelled = false;
    setDesignations(null);
    teamsApi
      .designations(bodyId)
      .then((rows) => !cancelled && setDesignations(rows))
      .catch(() => !cancelled && setDesignations([]));
    return () => {
      cancelled = true;
    };
  }, [bodyId]);

  useEffect(() => {
    if (!bodyId || !designationId) return setQuote(null);
    let cancelled = false;
    teamApi
      .quote({ bodyId, designationId, planId: planId || null })
      .then((q) => !cancelled && setQuote(q))
      .catch(() => !cancelled && setQuote(null));
    return () => {
      cancelled = true;
    };
  }, [bodyId, designationId, planId, user?.id]);

  const places = useMemo(() => {
    if (!dir.data) return [];
    const q = find.trim().toLowerCase();
    return dir.data.bodies
      .filter((b) => b.team === team && (!q || b.name.toLowerCase().includes(q)))
      .map((b) => ({ body: b, path: dir.path(b.id).map((x) => x.name).join(" / ") }))
      .sort((a, b) => a.path.localeCompare(b.path))
      .slice(0, q ? 40 : 400);
  }, [dir, team, find]);

  const here = `/team/join?${new URLSearchParams({ ...(bodyId ? { body: bodyId } : {}), ...(designationId ? { designation: designationId } : {}), ...(planId ? { plan: planId } : {}) })}`;

  function next() {
    setError(null);
    if (step === 0 && !body) return setError("Choose the place you will serve in.");
    if (step === 1 && !designation) return setError("Choose a designation.");
    if (step === 1 && designation?.eligiblePlans.length && !designation.eligiblePlans.includes(planId)) {
      return setError(`${designation.name} needs one of these memberships: ${dir.data?.plans.filter((p) => designation.eligiblePlans.includes(p.id)).map((p) => p.name).join(", ")}.`);
    }
    if (step === 2) {
      const missing = designation?.requiredDocuments.find((d) => !documents[d]);
      if (missing) return setError(`Please upload: ${missing}.`);
    }
    setStep(step + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function upload(label: string, file: File) {
    setUploading(label);
    try {
      const { url } = await uploadsApi.upload(file);
      setDocuments((d) => ({ ...d, [label]: url }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "The file could not be uploaded.");
    } finally {
      setUploading(null);
    }
  }

  async function submit() {
    if (!consent) return setError("Please agree to your details being shown in the team directory.");
    setBusy(true);
    setError(null);
    try {
      const { appointment, quote: q } = await teamApi.apply({
        bodyId,
        designationId,
        planId: planId || null,
        bio: bio.trim() || null,
        tags: tags.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 10),
        note: note.trim() || null,
        documents: Object.entries(documents).map(([label, url]) => ({ label, url })),
        ...(referral.trim() ? { referralCode: referral.trim() } : {}),
        consent: true,
      });
      setResult({ status: appointment.status, due: q.due });
      setStep(4);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Your application could not be sent. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!dir.data) {
    return (
      <p role="status" className="flex h-[400px] items-center justify-center gap-2 text-[#8c8c8c]">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {"Loading…"}
      </p>
    );
  }

  const needsSignIn = step >= 2 && step < 4 && !authLoading && !user;

  return (
    <section className="bg-cream px-4 py-10 sm:px-6 lg:py-14">
      <div className="mx-auto flex max-w-[860px] flex-col gap-6">
        <div className="text-center">
          <h1 className="font-serif text-3xl font-bold text-[#3e1815] sm:text-4xl">{"Join Shyam Jagat Foundation's team"}</h1>
          <p className="mt-2 text-[15px] text-[#6b6b6b]">{"Serve Baba Shyam's devotees in your place, in the role that suits you."}</p>
        </div>

        <ol className="flex flex-wrap justify-center gap-2">
          {STEPS.map((s, i) => (
            <li
              key={s}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold",
                i === step ? "border-primary bg-primary text-white" : i < step ? "border-primary/40 bg-white text-primary" : "border-[#e8d7bf] bg-white text-[#9a7a52]",
              )}
            >
              {i < step ? <Check className="h-3 w-3" aria-hidden /> : <span>{i + 1}</span>}
              {s}
            </li>
          ))}
        </ol>

        <div className="flex flex-col gap-5 rounded-3xl border border-[rgba(212,175,55,0.35)] bg-white p-5 shadow-[0_12px_28px_rgba(139,0,0,0.06)] sm:p-8">
          {error && <p className="rounded-xl bg-[#fdf0ef] px-4 py-3 text-sm font-semibold text-[#8b1d12]">{error}</p>}

          {step === 0 && (
            <>
              <h2 className="font-serif text-2xl font-bold text-[#3e1815]">{"Choose your team and place"}</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {dir.data.teams.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => {
                      setTeam(t.key);
                      setBodyId("");
                      setDesignationId("");
                    }}
                    className={cn("flex flex-col items-start gap-1 rounded-2xl border px-4 py-3 text-left", team === t.key ? "border-primary bg-cream" : "border-[#e8d7bf]")}
                  >
                    <span className="text-2xl" aria-hidden>
                      {TEAM_INTRO[t.key].icon}
                    </span>
                    <span className="font-bold text-[#3e1815]">{TEAM_INTRO[t.key].title}</span>
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 rounded-xl border border-[#e8d7bf] px-4 py-2.5">
                <Search className="h-4 w-4 text-[#9a7a52]" aria-hidden />
                <input value={find} onChange={(e) => setFind(e.target.value)} placeholder={team === "management" ? "Find a department" : "Find your state, district or city"} className="w-full bg-transparent text-sm focus:outline-none" />
              </label>
              <ul className="max-h-[340px] overflow-y-auto rounded-xl border border-[#f0e2cc]">
                {places.map(({ body: b, path }) => (
                  <li key={b.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setBodyId(b.id);
                        setDesignationId("");
                      }}
                      className={cn("flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm", b.id === bodyId ? "bg-[#f8e5d2] font-bold text-primary" : "hover:bg-cream")}
                    >
                      <span translate={asWritten(path).translate} className={asWritten(path).className}>
                        {path}
                      </span>
                      <span className="shrink-0 text-[11px] text-[#9a7a52]">{b.type}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-[#8c8c8c]">{"Your place is not listed? Choose the nearest one above it; the team can add it."}</p>
            </>
          )}

          {step === 1 && body && (
            <>
              <h2 className="font-serif text-2xl font-bold text-[#3e1815]">{"Choose your designation"}</h2>
              <p className="text-sm text-[#6b6b6b]">{dir.path(body.id).map((b) => b.name).join(" → ")}</p>
              {!designations ? (
                <p className="flex items-center gap-2 text-sm text-[#8c8c8c]">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {"Loading…"}
                </p>
              ) : designations.length === 0 ? (
                <p className="rounded-xl bg-cream px-4 py-4 text-sm text-[#595656]">{"No designation is open here at the moment. Choose another place, or ask the team."}</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {designations.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDesignationId(d.id)}
                      className={cn("flex flex-col items-start gap-1 rounded-2xl border px-4 py-3 text-left", designationId === d.id ? "border-primary bg-cream" : "border-[#e8d7bf]")}
                    >
                      <span className="font-bold text-[#3e1815]">{d.name}</span>
                      <span className="text-sm font-semibold text-primary">{d.fee ? rupees(d.fee) : "No fee"}</span>
                      <span className="text-xs text-[#8c8c8c]">
                        {d.requiresApproval ? "Approved by the team" : "Confirmed at once"}
                        {d.seatsLeft !== null ? ` · ${d.seatsLeft} ${d.seatsLeft === 1 ? "place" : "places"} left` : ""}
                        {d.validityMonths ? ` · for ${d.validityMonths} months` : ""}
                      </span>
                      {d.responsibilities && <span className="line-clamp-3 text-xs text-[#595656]">{d.responsibilities}</span>}
                    </button>
                  ))}
                </div>
              )}

              <h3 className="mt-2 font-serif text-xl font-bold text-[#3e1815]">{"Membership category"}</h3>
              <p className="-mt-3 text-sm text-[#6b6b6b]">{"Separate from your designation. Keep your current one, or choose another."}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setPlanId("")}
                  className={cn("rounded-2xl border px-4 py-3 text-left", !planId ? "border-primary bg-cream" : "border-[#e8d7bf]")}
                >
                  <span className="font-bold text-[#3e1815]">{"Keep my membership as it is"}</span>
                </button>
                {dir.data.plans.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPlanId(p.id)}
                    className={cn("flex flex-col items-start gap-1 rounded-2xl border px-4 py-3 text-left", planId === p.id ? "border-primary bg-cream" : "border-[#e8d7bf]")}
                  >
                    <span className="font-bold text-[#3e1815]">{p.name}</span>
                    <span className="text-sm font-semibold text-primary">{p.fee ? rupees(p.fee) : "Free"}</span>
                    {p.description && <span className="text-xs text-[#595656]">{p.description}</span>}
                    {p.benefits.length > 0 && <span className="text-xs text-[#595656]">{p.benefits.slice(0, 3).join(" · ")}</span>}
                  </button>
                ))}
              </div>
              {quote && <Breakdown quote={quote} signedIn={Boolean(user)} />}
            </>
          )}

          {needsSignIn && (
            <div className="flex flex-col items-center gap-3 rounded-2xl bg-cream px-6 py-8 text-center">
              <h2 className="font-serif text-2xl font-bold text-[#3e1815]">{"Sign in to continue"}</h2>
              <p className="text-sm text-[#595656]">{"Your application is made from your Shyam Jagat Foundation account. New here? Create one first; your choices are kept."}</p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link href={`/login?next=${encodeURIComponent(here)}`} className="rounded-lg bg-primary px-6 py-3 text-sm font-bold text-white">
                  {"Sign in"}
                </Link>
                <Link href={`/signup?next=${encodeURIComponent(here)}`} className="rounded-lg border border-primary px-6 py-3 text-sm font-bold text-primary">
                  {"Create an account"}
                </Link>
              </div>
            </div>
          )}

          {step === 2 && user && (
            <>
              <h2 className="font-serif text-2xl font-bold text-[#3e1815]">{"About you"}</h2>
              <div className="flex items-center gap-4 rounded-2xl bg-cream px-4 py-3">
                <Avatar name={user.fullName} photoUrl={null} size={56} />
                <div className="min-w-0">
                  <p translate="no" className="notranslate font-bold text-[#3e1815]">
                    {user.fullName}
                  </p>
                  <p className="text-xs text-[#8c8c8c]">{"Your name and profile photo come from your account. Change them in your profile."}</p>
                </div>
              </div>
              <label className="flex flex-col gap-1.5 text-sm font-semibold text-[#3e1815]">
                {"A few lines about you (shown on your team card)"}
                <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value.slice(0, 1000))} className={`${field} resize-none`} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold text-[#3e1815]">
                {"Your areas of seva (comma separated)"}
                <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="e.g. Bhajan, Annadan, Events" className={field} />
              </label>
              {designation?.requiredDocuments.map((label) => (
                <label key={label} className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-[#d4af37]/60 px-4 py-3 text-sm">
                  <span className="font-semibold text-[#3e1815]">{label}</span>
                  <span className="flex items-center gap-2 font-bold text-primary">
                    {uploading === label ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : documents[label] ? <CheckCircle2 className="h-4 w-4 text-[#1e7b3a]" aria-hidden /> : <FileUp className="h-4 w-4" aria-hidden />}
                    {documents[label] ? "Uploaded" : "Upload"}
                  </span>
                  <input type="file" accept="image/*,application/pdf" className="sr-only" onChange={(e) => e.target.files?.[0] && upload(label, e.target.files[0])} />
                </label>
              ))}
              <label className="flex flex-col gap-1.5 text-sm font-semibold text-[#3e1815]">
                {"A note for the team (optional)"}
                <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value.slice(0, 1000))} className={`${field} resize-none`} />
              </label>
            </>
          )}

          {step === 3 && user && body && designation && (
            <>
              <h2 className="font-serif text-2xl font-bold text-[#3e1815]">{"Review and submit"}</h2>
              <dl className="grid gap-3 rounded-2xl bg-cream p-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-bold uppercase text-[#9a7a52]">{"Team"}</dt>
                  <dd className="font-semibold text-[#3e1815]">{TEAM_INTRO[body.team].title}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase text-[#9a7a52]">{"Place"}</dt>
                  <dd className="font-semibold text-[#3e1815]">{dir.path(body.id).map((b) => b.name).join(" / ")}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase text-[#9a7a52]">{"Designation"}</dt>
                  <dd className="font-semibold text-[#3e1815]">{designation.name}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase text-[#9a7a52]">{"Membership"}</dt>
                  <dd className="font-semibold text-[#3e1815]">{plan?.name ?? "Unchanged"}</dd>
                </div>
              </dl>
              {quote && <Breakdown quote={quote} signedIn />}
              {quote && quote.due > 0 && (
                <p className="rounded-xl bg-[#fff8e6] px-4 py-3 text-sm text-[#8a6100]">
                  {`Online payment opens soon. After you submit, the team will contact you to collect ${rupees(quote.due)} (cash, UPI or bank transfer). Your application waits until then.`}
                </p>
              )}
              <label className="flex flex-col gap-1.5 text-sm font-semibold text-[#3e1815]">
                {"Referral code (optional)"}
                <input value={referral} onChange={(e) => setReferral(e.target.value.toUpperCase().slice(0, 20))} placeholder="SJ…" className={`${field} max-w-[240px] uppercase tracking-widest`} />
              </label>
              <label className="flex items-start gap-3 text-sm text-[#3e1815]">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-4 w-4 accent-[#a43c12]" />
                <span>{"I agree to my name, photo, designation and place being shown in the public team directory. My phone number and email are never shown."}</span>
              </label>
              {designation.requiresApproval && <p className="text-xs text-[#8c8c8c]">{"Paying does not by itself make an appointment: the team approves each one."}</p>}
            </>
          )}

          {step === 4 && result && (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <CheckCircle2 className="h-14 w-14 text-[#1e7b3a]" aria-hidden />
              <h2 className="font-serif text-3xl font-bold text-[#3e1815]">
                {result.status === "approved" ? "Welcome to the team!" : "Application received"}
              </h2>
              <p className="max-w-[520px] text-[15px] text-[#595656]">
                {result.status === "approved"
                  ? "Your appointment is confirmed and you now appear in the team directory. Jai Shri Shyam!"
                  : result.status === "pending_payment"
                    ? `${rupees(result.due)} is to be paid. The team will contact you; once it is received, your application goes for approval.`
                    : "The team will review your application. You will get a message here when it is decided."}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link href="/profile#team" className="rounded-lg bg-primary px-6 py-3 text-sm font-bold text-white">
                  {"See it in my profile"}
                </Link>
                {body && (
                  <Link href={`/team/b/${body.id}`} className="rounded-lg border border-primary px-6 py-3 text-sm font-bold text-primary">
                    {"View the team"}
                  </Link>
                )}
              </div>
            </div>
          )}

          {step < 4 && !needsSignIn && (
            <div className="flex flex-wrap justify-between gap-3 border-t border-[#f0e2cc] pt-4">
              <button
                type="button"
                onClick={() => (step === 0 ? router.push("/team") : setStep(step - 1))}
                className="rounded-lg px-5 py-3 text-sm font-bold text-[#6b6b6b] hover:bg-cream"
              >
                {step === 0 ? "Cancel" : "Back"}
              </button>
              {step < 3 ? (
                <button type="button" onClick={next} className="rounded-lg bg-primary px-6 py-3 text-sm font-bold text-white">
                  {"Continue"}
                </button>
              ) : (
                <button type="button" onClick={submit} disabled={busy} className="flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-bold text-white disabled:opacity-60">
                  {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                  {"Submit application"}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/** The fee breakdown the server worked out. */
function Breakdown({ quote, signedIn }: { quote: TeamFeeQuote; signedIn: boolean }) {
  return (
    <div className="rounded-2xl border border-[#f0e2cc] p-4 text-sm">
      {quote.lines.map((l) => (
        <p key={l.key} className="flex justify-between gap-3 py-1 text-[#595656]">
          <span>
            {l.label}
            {l.note ? <span className="ml-1 text-xs text-[#1e7b3a]">({l.note})</span> : null}
          </span>
          <span className={l.amount < 0 ? "font-semibold text-[#1e7b3a]" : ""}>{l.amount < 0 ? `−${rupees(-l.amount)}` : rupees(l.amount)}</span>
        </p>
      ))}
      <p className="mt-2 flex justify-between border-t border-[#f0e2cc] pt-2 text-base font-bold text-[#3e1815]">
        <span>{"To pay"}</span>
        <span>{rupees(quote.due)}</span>
      </p>
      {!signedIn && <p className="mt-1 text-xs text-[#8c8c8c]">{"Signed in, what you have already paid (such as your joining fee) is taken off."}</p>}
    </div>
  );
}
