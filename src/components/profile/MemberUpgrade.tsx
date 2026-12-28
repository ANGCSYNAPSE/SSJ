"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { BadgeCheck, Check, Clock, Crown, Loader2, MapPin, Wallet, X } from "lucide-react";
import PointsRedeemer, { type PointsChoice } from "@/components/payments/PointsRedeemer";
import TeamApplicationForm, { type ApplicantDetails } from "@/components/profile/TeamApplicationForm";
import { ACCOUNT_CHANGED } from "@/components/notifications/NotificationBell";
import { ApiError, upgradesApi, type MyUpgrades, type UpgradeRequest } from "@/lib/api";
import { CheckoutDismissed, openRazorpayCheckout } from "@/lib/razorpay";
import { cn } from "@/lib/utils";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const STATUS: Record<UpgradeRequest["status"], { label: string; style: string }> = {
  requested: { label: "Sent · with the team", style: "bg-blue-50 text-blue-800" },
  pending_payment: { label: "Approved · fee to pay", style: "bg-amber-50 text-amber-800" },
  pending_approval: { label: "Paid · waiting for approval", style: "bg-pf-fff1d8 text-[#b45309]" },
  approved: { label: "Approved", style: "bg-green-50 text-green-800" },
  rejected: { label: "Not approved", style: "bg-red-50 text-red-700" },
  cancelled: { label: "Cancelled", style: "bg-[#f3f1ee] text-[#6b6b6b]" },
};

/** A new request the team has started looking at. */
const REVIEW = { label: "Under review", style: "bg-purple-50 text-purple-800" };

const postOf = (r: { designation: string | null; levelName: string }) => (r.designation && r.designation !== "Member" ? `${r.designation}, ${r.levelName}` : r.levelName);

/**
 * "Apply for Team Membership": everyone starts as a member. Here they ask to join a team (TeamApplicationForm). The team
 * looks at the request, approves it and sets the fee; then they pay (points can pay part of it) and the upgrade is done.
 */
export default function MemberUpgrade({ applicant }: { applicant: ApplicantDetails }) {
  const [data, setData] = useState<MyUpgrades | null>(null);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "info"; text: string } | null>(null);

  const load = useCallback(() => {
    upgradesApi
      .me()
      .then((d) => {
        setData(d);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    load();
    window.addEventListener(ACCOUNT_CHANGED, load);
    return () => window.removeEventListener(ACCOUNT_CHANGED, load);
  }, [load]);

  if (failed || !data || data.unavailable) return null;
  const open = data.open;
  const past = data.requests.filter((r) => r.id !== open?.id);

  return (
    <section className="rounded-2xl border border-pf-d4af37/30 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pf-f47700 to-pf-d4af37 text-white">
          <Crown className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-xl font-bold text-pf-6b1f1f">Apply for Team Membership</h2>
          <p className="text-sm text-[#595656]">
            {data.current ? (
              <>
                You are a <b className="text-pf-6b1f1f">{data.current.name}</b>. Apply to serve in a bigger team or in a post: our team will review your request.
              </>
            ) : (
              "Serve Baba Shyam's devotees. Fill this short form and our team will review it."
            )}
          </p>
        </div>
        {data.current && (
          <span className="flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-800">
            <BadgeCheck className="h-4 w-4" aria-hidden /> {data.current.name}
          </span>
        )}
      </div>

      {data.term && !open ? (
        <div className="gs-rise mt-5 flex flex-wrap items-start gap-3 rounded-2xl border border-green-200 bg-green-50/50 p-4 sm:p-5">
          <BadgeCheck className="mt-0.5 h-6 w-6 shrink-0 text-green-700" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-pf-9a7a52">Your post</p>
            <p className="font-serif text-lg font-bold leading-tight text-pf-3e1815">{postOf({ designation: data.term.designation, levelName: data.term.levelName })}</p>
            {data.term.area && (
              <p translate="no" className="notranslate text-[13px] text-pf-6b4f4f">
                {data.term.area}
              </p>
            )}
            <p className="mt-1.5 text-sm text-pf-6b4f4f">{`Your term runs until ${day(data.term.until)}.`}</p>
          </div>
        </div>
      ) : open ? (
        <OpenRequest
          request={open}
          paymentsPaused={data.paymentsPaused}
          onDone={(text) => {
            setMessage(text ? { kind: "info", text } : null);
            load();
          }}
          onError={(text) => setMessage({ kind: "error", text })}
        />
      ) : (
        <TeamApplicationForm
          data={data}
          applicant={applicant}
          onSent={() => {
            setMessage({ kind: "info", text: "Application sent. We'll let you know." });
            load();
          }}
        />
      )}

      {message && <p className={cn("mt-4 text-sm", message.kind === "error" ? "text-red-600" : "text-green-700")}>{message.text}</p>}

      {past.length > 0 && (
        <ul className="mt-5 flex flex-col divide-y divide-pf-f0dcae border-t border-pf-f0dcae">
          {past.slice(0, 5).map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-2 py-2.5 text-sm">
              <span className="font-semibold text-pf-3e1815">{postOf(r)}</span>
              {r.area && <span className="notranslate text-xs text-pf-8a6a4a" translate="no">{r.area}</span>}
              <span className="text-xs text-[#8a8580]">{day(r.createdAt)}</span>
              <span className={cn("ml-auto rounded-md px-2 py-0.5 text-[11px] font-bold", r.status === "requested" && r.underReviewAt ? REVIEW.style : STATUS[r.status].style)}>{r.status === "requested" && r.underReviewAt ? REVIEW.label : STATUS[r.status].label}</span>
              {r.status === "rejected" && r.adminNote && <p className="w-full text-xs text-pf-6b4f4f">{r.adminNote}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ───────── A request that is open ───────── */

function OpenRequest({
  request: r,
  paymentsPaused,
  onDone,
  onError,
}: {
  request: UpgradeRequest;
  paymentsPaused: boolean;
  onDone: (message?: string) => void;
  onError: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const toPay = r.status === "pending_payment" && !!r.acceptedAt;
  // the payment window opens by itself the first time they see an approved request (once per visit)
  const [paying, setPaying] = useState(false);
  useEffect(() => {
    if (!toPay) return;
    const key = `upgrade-pay-shown:${r.id}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    setPaying(true);
  }, [toPay, r.id]);

  async function cancel() {
    if (!window.confirm("Cancel this request?")) return;
    setBusy(true);
    try {
      await upgradesApi.cancel(r.id);
      onDone("Your request was cancelled.");
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not cancel it.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={cn("gs-rise mt-5 flex flex-col gap-4 rounded-2xl border p-4 sm:p-5", toPay ? "border-green-200 bg-green-50/50" : "border-pf-f1d9a8 bg-[#fffaf0]")}>
      <div className="flex flex-wrap items-start gap-3">
        {toPay ? <BadgeCheck className="mt-0.5 h-6 w-6 shrink-0 text-green-700" aria-hidden /> : <Clock className="mt-0.5 h-6 w-6 shrink-0 text-pf-d48a12" aria-hidden />}
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-pf-9a7a52">
            {r.status === "requested" ? (r.underReviewAt ? "Under review" : "Request sent") : toPay ? "Approved by the team" : r.status === "pending_approval" ? "Paid · waiting for approval" : "Waiting for the fee"}
          </p>
          <p className="font-serif text-lg font-bold leading-tight text-pf-3e1815">{postOf(r)}</p>
          {r.area && (
            <p translate="no" className="notranslate text-[13px] text-pf-6b4f4f">
              {r.area}
            </p>
          )}
          <p className="mt-1.5 text-sm text-pf-6b4f4f">
            {r.status === "requested"
              ? r.underReviewAt
                ? `Our team is reviewing it. Nothing to pay yet.`
                : `Sent on ${day(r.createdAt)}. Nothing to pay yet.`
              : toPay
                ? `Your fee is ${inr(r.amount)}. Complete it to start your post.`
                : r.status === "pending_approval"
                  ? `Paid ${inr(r.payable)}${r.points ? ` + ${r.points} points` : ""}${r.paidAt ? ` on ${day(r.paidAt)}` : ""}. The team will approve it soon.`
                  : `The fee of ${inr(r.payable)} is to be paid to the team. They will contact you.`}
          </p>
          {r.adminNote && toPay && <p className="mt-1 text-[13px] italic text-pf-6b4f4f">“{r.adminNote}”</p>}
        </div>
        {(r.status === "requested" || r.status === "pending_payment") && (
          <button type="button" onClick={() => void cancel()} disabled={busy} className="flex items-center gap-1 rounded-lg border border-pf-e0c9a6 px-3 py-1.5 text-xs font-bold text-pf-6b1f1f hover:bg-white disabled:opacity-60">
            <X className="h-3.5 w-3.5" aria-hidden /> Cancel request
          </button>
        )}
      </div>

      {toPay && (
        <button
          type="button"
          onClick={() => setPaying(true)}
          className="flex items-center justify-center gap-2 self-start rounded-xl bg-gradient-to-r from-pf-f47700 to-pf-ff9417 px-6 py-2.5 text-sm font-bold text-white shadow-md transition-all hover:-translate-y-0.5"
        >
          <Wallet className="h-4 w-4" aria-hidden />
          {paymentsPaused ? "Complete my request" : `Pay ${inr(r.amount)}`}
        </button>
      )}

      {paying && toPay && (
        <PayDialog
          request={r}
          paymentsPaused={paymentsPaused}
          onClose={() => setPaying(false)}
          onDone={(text) => {
            setPaying(false);
            onDone(text);
          }}
          onError={onError}
        />
      )}
    </div>
  );
}

/**
 * Opens once the team has approved a request: what was approved, the fee, and paying it (points can pay part of it). While
 * online payment is paused they can go ahead without paying: the post starts now and the team collects the fee later.
 */
function PayDialog({
  request: r,
  paymentsPaused,
  onClose,
  onDone,
  onError,
}: {
  request: UpgradeRequest;
  paymentsPaused: boolean;
  onClose: () => void;
  onDone: (message?: string) => void;
  onError: (message: string) => void;
}) {
  const [points, setPoints] = useState<PointsChoice>(null);
  const [busy, setBusy] = useState<"pay" | "skip" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose, busy]);

  async function pay() {
    setBusy("pay");
    setError(null);
    try {
      const { checkout } = await upgradesApi.pay(r.id, { points: points?.points || undefined });
      if (!checkout) {
        onDone("Online payment is paused. The team will contact you.");
        return;
      }
      const response = await openRazorpayCheckout(checkout);
      const result = await upgradesApi.verify(response);
      onDone(result.confirming ? "Confirming your payment. Please don't pay again." : `Payment received. You are now ${postOf(r)}. Jai Shri Shyam!`);
    } catch (err) {
      if (err instanceof CheckoutDismissed) setError("The payment window was closed. Nothing was charged and your points stay yours.");
      else setError(err instanceof ApiError || err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function skip() {
    setBusy("skip");
    setError(null);
    try {
      await upgradesApi.skipPayment(r.id);
      onDone(`You are now ${postOf(r)}. Jai Shri Shyam!`);
    } catch (err) {
      const text = err instanceof ApiError || err instanceof Error ? err.message : "Could not complete it. Please try again.";
      setError(text);
      onError(text);
    } finally {
      setBusy(null);
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" onClick={() => !busy && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Complete your request"
        onClick={(e) => e.stopPropagation()}
        className="gs-rise flex max-h-[94vh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="relative bg-gradient-to-br from-pf-5a1414 via-pf-7d2412 to-pf-b5470d px-6 pb-6 pt-6 text-white">
          <button type="button" onClick={onClose} disabled={!!busy} aria-label="Close" className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25">
            <X className="h-5 w-5" />
          </button>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-pf-ffd66b">
            <BadgeCheck className="h-4 w-4" aria-hidden /> Approved by the team
          </p>
          <h2 className="mt-1.5 font-serif text-2xl font-bold leading-tight">{postOf(r)}</h2>
          {r.area && (
            <p translate="no" className="notranslate mt-1 flex items-center gap-1 text-[13px] text-white/80">
              <MapPin className="h-3.5 w-3.5" aria-hidden /> {r.area}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-4 overflow-y-auto p-6">
          <div className="flex items-end justify-between gap-3 rounded-2xl border border-pf-f0dcae bg-[#fffaf0] px-4 py-3">
            <span className="text-sm font-semibold text-pf-6b4f4f">Fee set by the team</span>
            <span className="font-serif text-2xl font-bold text-pf-6b1f1f">{inr(r.amount)}</span>
          </div>
          {r.adminNote && <p className="text-[13px] italic text-pf-6b4f4f">“{r.adminNote}”</p>}

          {paymentsPaused ? (
            <>
              <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-[13px] text-amber-900">
                Online payment is paused just now. You can go ahead without paying: your post starts now, and the team will collect the fee from you later.
              </p>
              <button
                type="button"
                onClick={() => void skip()}
                disabled={!!busy}
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pf-f47700 to-pf-ff9417 py-3 text-sm font-bold text-white shadow-md transition hover:brightness-105 disabled:opacity-60"
              >
                {busy === "skip" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}
                Continue without paying now
              </button>
              <button type="button" disabled className="flex cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-pf-e8d7bf py-2.5 text-sm font-bold text-[#b3a99c]">
                <Wallet className="h-4 w-4" aria-hidden /> Pay online (paused)
              </button>
            </>
          ) : (
            <>
              {r.amount > 0 && <PointsRedeemer service="upgrade" price={r.amount} onChange={setPoints} disabled={!!busy} />}
              <button
                type="button"
                onClick={() => void pay()}
                disabled={!!busy}
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pf-f47700 to-pf-ff9417 py-3 text-sm font-bold text-white shadow-md transition hover:brightness-105 disabled:opacity-60"
              >
                {busy === "pay" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Wallet className="h-4 w-4" aria-hidden />}
                {`Pay ${inr(points ? points.payable : r.amount)}`}
              </button>
            </>
          )}
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="button" onClick={onClose} disabled={!!busy} className="text-sm font-semibold text-[#8a8580] hover:text-pf-3e1815">
            Later
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
