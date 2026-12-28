"use client";

import { useEffect, useState } from "react";
import PolicyLink from "@/components/legal/PolicyDialog";
import PaymentPausedDialog from "@/components/payments/PaymentPausedDialog";
import PointsRedeemer, { type PointsChoice } from "@/components/payments/PointsRedeemer";
import { ACCOUNT_CHANGED } from "@/components/notifications/NotificationBell";
import { BadgeCheck, CircleAlert, IndianRupee, Loader2, ShieldCheck, X } from "lucide-react";
import { ApiError, paymentsApi, type FeeStatus } from "@/lib/api";
import { CheckoutDismissed, openRazorpayCheckout } from "@/lib/razorpay";
import { cn } from "@/lib/utils";

const rupees = (n: number | null | undefined) => `₹${(n ?? 0).toLocaleString("en-IN")}`;
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/**
 * The registration fee on the dashboard. It is one fee (₹1100) that can be paid in parts: at
 * least ₹501 first and the balance whenever the member likes. The card shows what is paid and
 * what is pending, and lets them pay the minimum, the whole amount, or their own amount in
 * between. Checkout is Razorpay's own window; the server checks the signature.
 */
export default function RegistrationFeeCard({
  onPaid,
  onSkip,
  compact = false,
  pill = false,
}: {
  onPaid?: () => void;
  /** What "Skip for now" leads to, while online payment is paused (nothing: the message just closes). */
  onSkip?: () => void;
  /** A small box (for the side of the membership card): what is paid and pending, and "Pay now" opens the full form. */
  compact?: boolean;
  /** Just a small light note ("Registration fee pending · Pay now") for the top of the page; nothing once paid. */
  pill?: boolean;
}) {
  const [fee, setFee] = useState<FeeStatus | null>(null);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(false);
  const [pointsChoice, setPointsChoice] = useState<PointsChoice>(null);
  const [message, setMessage] = useState<{ kind: "error" | "info"; text: string } | null>(null);

  const apply = (next: FeeStatus) => {
    setFee(next);
    // Suggest paying everything that is due; the member can lower it to the minimum.
    setAmount(String(next.nextMax));
  };

  useEffect(() => {
    const load = () =>
      paymentsApi
        .me()
        .then((d) => {
          // An older backend answers with a different shape; show nothing rather than break the page.
          if (typeof d.fee?.total !== "number" || typeof d.fee?.paid !== "number") return;
          apply(d.fee);
        })
        .catch(() => setMessage({ kind: "error", text: "Could not load your payment status." }));
    void load();
    // A payment or refund message arrived: the amounts change on screen without a reload.
    window.addEventListener(ACCOUNT_CHANGED, load);
    return () => window.removeEventListener(ACCOUNT_CHANGED, load);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!fee) return null;

  const value = Number(amount);
  const valid = Number.isInteger(value) && value >= fee.nextMin && value <= fee.nextMax;
  const mustPayAll = fee.nextMin === fee.nextMax;

  /** Picks an amount; while payment is paused, also says why nothing can be paid. */
  function choose(next: number) {
    setAmount(String(next));
    if (fee?.paused) setNotice(true);
  }

  async function pay() {
    setMessage(null);
    if (fee?.paused) {
      setNotice(true);
      return;
    }
    setBusy(true);
    try {
      // the server works the discount out again from the real balance; this only says how many points to use
      const order = await paymentsApi.createOrder(value, pointsChoice?.points);
      const response = await openRazorpayCheckout(order);
      const result = await paymentsApi.verify(response);
      apply(result.fee);
      if (result.confirming) {
        // Razorpay has not confirmed the money yet: it is not counted until it does, and nothing is charged twice.
        setMessage({ kind: "info", text: "Confirming your payment. Please don't pay again." });
        return;
      }
      setMessage({ kind: "info", text: "Payment received. Thank you!" });
      onPaid?.();
    } catch (err) {
      if (!(err instanceof CheckoutDismissed)) {
        setMessage({
          kind: "error",
          text: err instanceof ApiError ? err.message : err instanceof Error ? err.message : "The payment did not go through. You can try again.",
        });
      }
    } finally {
      setBusy(false);
    }
  }

  if (pill && (fee.status === "paid" || fee.status === "free")) return null;

  if (fee.status === "paid" && compact) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-green-200 bg-green-50/90 px-4 py-3 backdrop-blur">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-600 text-white">
          <BadgeCheck className="h-5 w-5" aria-hidden />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-bold text-green-900">{"Registration fee paid"}</span>
          <span className="block truncate text-[11.5px] text-green-800">
            {rupees(fee.paid)} received{fee.receipt && ` · ${fee.receipt}`}
          </span>
        </span>
      </div>
    );
  }

  if (fee.status === "paid") {
    return (
      <section className="flex items-center gap-4 rounded-2xl border border-green-200 bg-green-50 p-5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-green-600 text-white">
          <BadgeCheck className="h-6 w-6" aria-hidden />
        </span>
        <div>
          <h2 className="font-serif text-lg font-bold text-green-900">Registration fee paid in full</h2>
          <p className="text-sm text-green-800">
            {rupees(fee.paid)} received{fee.lastPaidAt && ` · last payment ${day(fee.lastPaidAt)}`}
            {fee.receipt && ` · Receipt ${fee.receipt}`}
          </p>
        </div>
      </section>
    );
  }

  const partial = fee.status === "partial";
  // A volunteer who has paid nothing: nothing is owed. This is only an offer to become a member, in a calm, optional tone.
  const free = fee.status === "free";

  const full = (
    <section className={cn("rounded-2xl bg-white p-5", compact ? "pr-12 pt-6" : cn("border shadow-sm", free ? "border-pf-d4af37/40" : partial ? "border-amber-300" : "border-red-200"))}>
      <div className="flex items-start gap-3">
        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full", free ? "bg-pf-fff1d8 text-pf-e47105" : partial ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-600")}>
          <CircleAlert className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-lg font-bold text-pf-6b1f1f">
            {free ? "Pay the membership fee (optional)" : partial ? `Balance of ${rupees(fee.balance)} pending` : "Registration fee pending"}
          </h2>
          <p className="text-sm text-[#595656]">
            {free
              ? `Nothing is due. Paid membership is ${rupees(fee.total)}.${fee.minimum < fee.total ? ` You can start with ${rupees(fee.minimum)} and pay the rest later.` : ""}`
              : partial
              ? "Thank you! Pay the rest any time."
              : `The registration fee is ${rupees(fee.total)}.${fee.minimum < fee.total ? ` You can start with just ${rupees(fee.minimum)} and pay the rest later.` : ""}`}
          </p>
        </div>
      </div>

      {/* paid / pending bar (not for a volunteer: there is nothing pending) */}
      {!free && (
      <div className="mt-4">
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-pf-f3e3c3">
          <div className="h-full rounded-full bg-gradient-to-r from-pf-f47700 to-pf-ffb347 transition-all duration-700" style={{ width: `${Math.round((fee.paid / fee.total) * 100)}%` }} />
        </div>
        <div className="mt-1.5 flex justify-between text-xs font-semibold">
          <span className="text-green-700">Paid {rupees(fee.paid)}</span>
          <span className="text-red-600">Pending {rupees(fee.balance)}</span>
        </div>
      </div>
      )}

      {/* what to pay now */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {!mustPayAll && (
          <button
            type="button"
            onClick={() => choose(fee.nextMin)}
            className={cn("rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors", value === fee.nextMin ? "border-pf-e87722 bg-pf-fff1d8 text-pf-6b1f1f" : "border-pf-d4af37/40 text-[#595656] hover:bg-[#fff8ec]")}
          >
            Pay minimum {rupees(fee.nextMin)}
          </button>
        )}
        <button
          type="button"
          onClick={() => choose(fee.nextMax)}
          className={cn("rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors", value === fee.nextMax ? "border-pf-e87722 bg-pf-fff1d8 text-pf-6b1f1f" : "border-pf-d4af37/40 text-[#595656] hover:bg-[#fff8ec]")}
        >
          {partial ? `Pay balance ${rupees(fee.nextMax)}` : `Pay in full ${rupees(fee.nextMax)}`}
        </button>
        {!mustPayAll && (
          <label className="flex items-center gap-1.5 text-sm text-[#595656]">
            or
            <span className="flex items-center rounded-lg border border-pf-d4af37/40 bg-[#fffaf1] px-2">
              ₹
              <input
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
                aria-label="Amount to pay"
                className="w-20 bg-transparent px-1 py-1.5 text-sm font-semibold text-pf-3e1815 outline-none"
              />
            </span>
          </label>
        )}
      </div>
      {!valid && amount !== "" && (
        <p className="mt-2 text-xs text-red-600">
          Enter an amount between {rupees(fee.nextMin)} and {rupees(fee.nextMax)}.
        </p>
      )}

      {!fee.paused && <PointsRedeemer service="registration" price={valid ? value : null} onChange={setPointsChoice} disabled={busy} className="mt-4" />}

      {message && <p className={cn("mt-3 text-sm", message.kind === "error" ? "text-red-600" : "text-green-700")}>{message.text}</p>}
      {fee.paused && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800">{"Online payment is not working just now. Please pay later."}</p>}
      <PaymentPausedDialog
        open={notice}
        onSkip={() => {
          setNotice(false);
          onSkip?.();
        }}
        onClose={() => setNotice(false)}
      />

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={pay}
          disabled={busy || !valid}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-pf-f47700 to-pf-ff9417 px-6 py-2.5 text-sm font-bold text-white shadow-md transition-all hover:-translate-y-0.5 disabled:opacity-60 disabled:hover:translate-y-0"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          Pay {valid ? rupees(pointsChoice ? pointsChoice.payable : value) : ""}
        </button>
        <span className="flex items-center gap-1.5 text-xs text-[#8a8580]">
          <ShieldCheck className="h-4 w-4" aria-hidden /> Payments are processed securely by Razorpay.
        </span>
      </div>
      <p className="mt-3 text-xs text-[#8a8580]">
        {"By paying you agree to our "}
        <PolicyLink doc="terms" with={["refund"]}>{"Terms of Service"}</PolicyLink>
        {" and "}
        <PolicyLink doc="refund" with={["terms"]}>{"Refund Policy"}</PolicyLink>
        {"."}
      </p>
    </section>
  );

  const modal = open && (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/60 backdrop-blur-[2px] sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && !busy && setOpen(false)}>
      <div role="dialog" aria-modal="true" aria-label="Registration fee" className="gs-rise relative max-h-[92dvh] w-full max-w-[520px] overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <button type="button" onClick={() => setOpen(false)} disabled={busy} aria-label="Close" className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-[#f6f1ea] text-pf-6b1f1f hover:bg-[#efe5d8] disabled:opacity-50">
          <X className="h-4 w-4" aria-hidden />
        </button>
        {full}
      </div>
    </div>
  );

  if (pill)
    return (
      <>
        <button type="button" onClick={() => setOpen(true)} className="group flex w-fit max-w-full items-center gap-2 rounded-full border border-[#f3c9bd]/80 bg-[#fff6f1]/90 py-1 pl-2.5 pr-1 text-[12px] text-[#8b3a1f] shadow-sm backdrop-blur transition-all hover:border-[#e8a48f] hover:bg-[#fff1ea]">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-pf-f47700/50" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#e2571b]" />
          </span>
          <span className="truncate font-medium">{partial ? `${rupees(fee.balance)} fee balance pending` : "Registration fee pending"}</span>
          <span className="shrink-0 rounded-full bg-gradient-to-r from-pf-f47700 to-pf-ff9417 px-2.5 py-0.5 text-[11px] font-bold text-white transition-transform group-hover:translate-x-0.5">{partial ? "Pay balance" : "Pay now"}</span>
        </button>
        {modal}
      </>
    );

  if (!compact) return full;

  // the small box at the side of the membership card; "Pay now" opens the whole form over the page
  const percent = free ? 0 : Math.round((fee.paid / fee.total) * 100);
  return (
    <>
      <div className={cn("rounded-2xl border bg-white/85 p-4 shadow-[0_10px_26px_rgb(var(--pf-6b1f1f,107_31_31)/0.08)] backdrop-blur", free ? "border-pf-e0b94f/50" : partial ? "border-amber-200" : "border-[#f3c9bd]")}>
        <div className="flex items-center gap-2.5">
          <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full", free ? "bg-pf-fff1d8 text-pf-e47105" : partial ? "bg-amber-100 text-amber-700" : "bg-[#fde4dc] text-[#b4321f]")}>
            <IndianRupee className="h-4 w-4" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block text-[13.5px] font-bold leading-tight text-pf-6b1f1f">{free ? "Membership fee (optional)" : partial ? "Fee balance pending" : "Registration fee pending"}</span>
            <span className="block text-[11.5px] text-[#8a8580]">{free ? `${rupees(fee.total)} for paid membership` : `${rupees(fee.balance)} of ${rupees(fee.total)} to pay`}</span>
          </span>
        </div>
        {!free && (
          <div className="mt-3">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-pf-f3e3c3">
              <div className="h-full rounded-full bg-gradient-to-r from-pf-f47700 to-pf-ffb347 transition-all duration-700" style={{ width: `${percent}%` }} />
            </div>
            <div className="mt-1 flex justify-between text-[11px] font-semibold">
              <span className="text-green-700">Paid {rupees(fee.paid)}</span>
              <span className="text-[#b4321f]">Pending {rupees(fee.balance)}</span>
            </div>
          </div>
        )}
        <button type="button" onClick={() => setOpen(true)} className="mt-3 w-full rounded-xl bg-gradient-to-r from-pf-f47700 to-pf-ff9417 px-4 py-2 text-[13px] font-bold text-white shadow-[0_8px_18px_rgb(var(--pf-f47700,244_119_0)/0.3)] transition-all hover:-translate-y-0.5">
          {free ? "Become a member" : partial ? "Pay the balance" : "Pay now"}
        </button>
        {fee.minimum < fee.total && !partial && <p className="mt-1.5 text-center text-[10.5px] text-[#8a8580]">{`Start with ${rupees(fee.minimum)} if you like`}</p>}
      </div>
      {modal}
    </>
  );
}
