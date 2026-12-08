"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpDown, CreditCard, Loader2, UserPlus, Users } from "lucide-react";
import { Avatar } from "@/components/team/MemberCard";
import { ApiError, teamApi, type AppointmentStatus, type MyAppointment, type MyTeam as Data, type TeamChange, type TeamColleague, type TeamFeeQuote } from "@/lib/api";
import { CheckoutDismissed, openRazorpayCheckout } from "@/lib/razorpay";
import { useToast } from "@/components/ui/Toast";
import { teamsApi, type OpenDesignation } from "@/lib/teams";
import { asWritten } from "@/lib/events";
import { rupees } from "@/lib/teams";
import { cn } from "@/lib/utils";

const STATUS: Record<AppointmentStatus, { label: string; tone: string }> = {
  pending_payment: { label: "Payment due", tone: "bg-[#fff1e6] text-[#b45309]" },
  pending_approval: { label: "Waiting for approval", tone: "bg-amber-100 text-amber-800" },
  approved: { label: "Active", tone: "bg-emerald-100 text-emerald-800" },
  rejected: { label: "Not approved", tone: "bg-[#f1f1f1] text-[#6b6b6b]" },
  withdrawn: { label: "Withdrawn", tone: "bg-[#f1f1f1] text-[#6b6b6b]" },
  ended: { label: "Ended", tone: "bg-[#f1f1f1] text-[#6b6b6b]" },
};

const METHOD: Record<string, string> = {
  cash: "Cash",
  upi: "UPI",
  bank_transfer: "Bank transfer",
  card: "Card",
  cheque: "Cheque",
  online_gateway: "Online",
  complimentary: "Complimentary",
  other: "Other",
};

const date = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/**
 * "My team": my membership category, every designation I hold or applied for (with what is due), the people I serve with
 * and report to (names and designations only), and the payments the team recorded for me.
 */
/** How an upgrade fee was paid: online, or in person as the team recorded it ("cash", a UPI reference...). */
const upgradeMethod = (u: { method: "online" | "offline"; reference: string | null }) => (u.method === "online" ? "Online" : u.reference ? `Paid to the team (${u.reference})` : "Paid to the team");

export default function MyTeam() {
  const toast = useToast();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [changing, setChanging] = useState<MyAppointment | null>(null);

  const load = useCallback(() => {
    setError(null);
    teamApi
      .mine()
      .then(setData)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load your team."));
  }, []);
  useEffect(load, [load]);

  async function withdraw(a: MyAppointment) {
    if (!window.confirm(`Withdraw your application for ${a.designation}?`)) return;
    setBusy(a.id);
    try {
      await teamApi.withdraw(a.id);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not withdraw it.");
    } finally {
      setBusy(null);
    }
  }

  /** Runs one action and loads the page again; a failure shows as a message. */
  async function act(key: string, work: () => Promise<unknown>, success?: string) {
    setBusy(key);
    try {
      await work();
      if (success) toast.show({ tone: "success", message: success });
      load();
    } catch (err) {
      if (err instanceof CheckoutDismissed) return;
      toast.show({ tone: "error", message: err instanceof ApiError || err instanceof Error ? err.message : "That did not work. Please try again." });
    } finally {
      setBusy(null);
    }
  }

  /** Pays online what is due (the amount is the server's), then has the server confirm it. */
  const payNow = (key: string, what: { appointmentId: string } | { changeId: string }) =>
    act(
      key,
      async () => {
        const order = await teamApi.pay(what);
        const r = await openRazorpayCheckout(order);
        const { status } = await teamApi.verify({ orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature });
        if (status !== "verified") toast.show({ tone: "info", message: "Your payment is being confirmed. It will show here shortly." });
      },
      "Payment received. Thank you!",
    );

  if (error) return <p className="rounded-2xl border border-[#d4af37]/30 bg-white p-6 text-sm text-[#8b1d12]">{error}</p>;
  if (!data)
    return (
      <p role="status" className="flex items-center gap-2 rounded-2xl border border-[#d4af37]/30 bg-white p-6 text-sm text-[#8c8c8c]">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {"Loading your team…"}
      </p>
    );

  return (
    <>
      <section className="flex flex-col gap-4 rounded-2xl border border-[#d4af37]/30 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-bold text-maroon">{"My team"}</h2>
            <p className="text-sm text-[#6b6b6b]">{"Your membership and your place in Shyam Jagat Foundation's teams."}</p>
          </div>
          <Link href="/team/join" className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-white">
            <UserPlus className="h-4 w-4" aria-hidden /> {"Join a team"}
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Membership" value={data.membership?.name ?? data.memberLevel ?? "—"} />
          <Stat label="Paid (verified)" value={rupees(data.paid.total)} />
          <Stat label="Still to pay" value={rupees(data.owed)} warn={data.owed > 0} />
        </div>
        {data.membership && data.membership.benefits.length > 0 && <p className="text-xs text-[#6b4f4f]">{data.membership.benefits.join(" · ")}</p>}
      </section>

      {(data.statement?.changes ?? [])
        .filter((c) => c.status === "offered" || c.status === "awaiting_payment" || c.status === "awaiting_approval")
        .map((c) => (
          <ChangeCard
            key={c.id}
            change={c}
            online={Boolean(data.statement?.onlinePayment)}
            busy={busy === c.id}
            onAccept={() => act(c.id, () => teamApi.acceptChange(c.id), "Accepted.")}
            onDecline={() => window.confirm("Decline this change? Your designation stays as it is.") && act(c.id, () => teamApi.declineChange(c.id), "Declined.")}
            onPay={() => payNow(c.id, { changeId: c.id })}
          />
        ))}

      {data.appointments.length === 0 ? (
        <section className="flex flex-col items-start gap-3 rounded-2xl border border-[#d4af37]/30 bg-white p-6">
          <p className="text-sm text-[#595656]">{"You are not part of a team yet. Join the national, international or management team in your place."}</p>
          <Link href="/team" className="text-sm font-bold text-primary hover:underline">
            {"Explore Our Team →"}
          </Link>
        </section>
      ) : (
        data.appointments.map((a) => (
          <section key={a.id} className="flex flex-col gap-4 rounded-2xl border border-[#d4af37]/30 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wide text-[#9a7a52]">{a.teamName}</p>
                <h3 className="font-serif text-xl font-bold text-[#3e1815]">{a.designation}</h3>
                <p className="text-sm text-[#6b6b6b]">
                  {a.path.map((b, i) => (
                    <span key={b.id}>
                      {i > 0 && " / "}
                      <Link href={`/team/b/${b.id}`} translate={asWritten(b.name).translate} className={cn(asWritten(b.name).className, "hover:text-primary")}>
                        {b.name}
                      </Link>
                    </span>
                  ))}
                </p>
              </div>
              <span className={cn("rounded-full px-3 py-1 text-xs font-bold", STATUS[a.status].tone)}>{STATUS[a.status].label}</span>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-[#595656]">
              {a.planName && <span>{`Membership: ${a.planName}`}</span>}
              {a.upgrade ? (
                a.upgrade.toCollect ? (
                  <span className="font-semibold text-[#b45309]">{`Fee ${rupees(a.upgrade.fee)} · to be paid to the team`}</span>
                ) : (
                  <span className="font-semibold text-[#1e7b3a]">
                    {`Paid ${rupees(a.upgrade.paid)}${a.upgrade.points ? ` + ${a.upgrade.points} points` : ""} · ${upgradeMethod(a.upgrade)}${a.upgrade.paidAt ? ` · ${date(a.upgrade.paidAt)}` : ""}`}
                  </span>
                )
              ) : a.complimentary ? (
                <span className="font-semibold text-[#1e7b3a]">{"Complimentary"}</span>
              ) : (
                <span>{`Fees: ${rupees(a.planFee + a.designationFee)}`}</span>
              )}
              {a.status === "pending_payment" && <span className="font-bold text-[#b45309]">{`Due: ${rupees(a.amountDue)}`}</span>}
              {a.status === "approved" && a.decidedAt && <span>{`Since ${date(a.decidedAt)}`}</span>}
              {a.validUntil && <span>{`Until ${date(a.validUntil)}`}</span>}
              {a.status === "approved" && !a.isPublic && <span>{"Not shown in the directory"}</span>}
            </div>
            {a.status === "pending_payment" &&
              (data.statement?.onlinePayment ? (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => payNow(a.id, { appointmentId: a.id })}
                  className="flex w-fit items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
                >
                  {busy === a.id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <CreditCard className="h-4 w-4" aria-hidden />}
                  {`Pay ${rupees(data.owed)} now`}
                </button>
              ) : (
                <p className="rounded-xl bg-[#fff8e6] px-4 py-3 text-sm text-[#8a6100]">
                  {"Online payment opens soon. The team will contact you to collect this (cash, UPI or bank transfer); your application then goes for approval."}
                </p>
              ))}
            {a.responsibilities && (
              <div>
                <p className="text-xs font-bold uppercase text-[#9a7a52]">{"Responsibilities"}</p>
                <p className="whitespace-pre-line text-sm text-[#595656]">{a.responsibilities}</p>
              </div>
            )}
            {a.benefits.length > 0 && <p className="text-sm text-[#595656]">{a.benefits.join(" · ")}</p>}

            {a.status === "approved" && (a.reportsTo.length > 0 || a.colleagues.length > 0) && (
              <div className="grid gap-4 sm:grid-cols-2">
                {a.reportsTo.length > 0 && <People title="Reports to" people={a.reportsTo} />}
                {a.colleagues.length > 0 && <People title="Serving with you" people={a.colleagues} />}
              </div>
            )}

            {a.status === "approved" && !(data.statement?.changes ?? []).some((c) => c.appointmentId === a.id && ["offered", "awaiting_payment", "awaiting_approval"].includes(c.status)) && (
              <button
                type="button"
                onClick={() => setChanging(a)}
                className="flex w-fit items-center gap-1.5 text-sm font-bold text-primary hover:underline"
              >
                <ArrowUpDown className="h-4 w-4" aria-hidden /> {"Ask to change my designation"}
              </button>
            )}

            {(a.status === "pending_payment" || a.status === "pending_approval") && (
              <button
                type="button"
                disabled={busy === a.id}
                onClick={() => withdraw(a)}
                className="w-fit text-sm font-bold text-[#8b1d12] hover:underline disabled:opacity-60"
              >
                {"Withdraw application"}
              </button>
            )}
          </section>
        ))
      )}

      {data.statement && (data.statement.payments.length > 0 || data.statement.balance.total > 0) && <Account statement={data.statement} />}
      {changing && (
        <ChangeForm
          appointment={changing}
          onClose={() => setChanging(null)}
          onSend={(input) =>
            act(
              "change",
              async () => {
                await teamApi.requestChange(changing.id, input);
                setChanging(null);
              },
              "Request sent.",
            )
          }
          busy={busy === "change"}
        />
      )}
    </>
  );
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="rounded-xl bg-cream px-4 py-3">
      <p className="text-[11px] font-bold uppercase text-[#9a7a52]">{label}</p>
      <p className={cn("text-xl font-extrabold", warn ? "text-[#b45309]" : "text-maroon")}>{value}</p>
    </div>
  );
}

function People({ title, people }: { title: string; people: TeamColleague[] }) {
  return (
    <div>
      <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase text-[#9a7a52]">
        <Users className="h-3.5 w-3.5" aria-hidden /> {title}
      </p>
      <ul className="flex flex-col gap-2">
        {people.map((p) => (
          <li key={p.userId} className="flex items-center gap-3">
            <Avatar name={p.name} photoUrl={p.photoUrl} size={36} />
            <span className="min-w-0">
              <span translate="no" className="notranslate block truncate text-sm font-bold text-[#3e1815]">
                {p.name}
              </span>
              <span className="text-xs text-[#6b6b6b]">{p.designation}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const CHANGE_STATUS: Record<TeamChange["status"], string> = {
  offered: "Offered to you",
  awaiting_payment: "Payment due",
  awaiting_approval: "Waiting for approval",
  completed: "Done",
  declined: "Declined",
  cancelled: "Withdrawn",
};

function Lines({ quote }: { quote: TeamFeeQuote }) {
  return (
    <div className="rounded-xl border border-[#f0e2cc] p-3 text-sm">
      {quote.lines.map((l) => (
        <p key={l.key} className="flex justify-between gap-3 py-0.5 text-[#595656]">
          <span>{l.label}</span>
          <span className={l.amount < 0 ? "font-semibold text-[#1e7b3a]" : ""}>{l.amount < 0 ? `−${rupees(-l.amount)}` : rupees(l.amount)}</span>
        </p>
      ))}
      <p className="mt-1 flex justify-between border-t border-[#f0e2cc] pt-1 font-bold text-[#3e1815]">
        <span>{"To pay"}</span>
        <span>{rupees(quote.due)}</span>
      </p>
    </div>
  );
}

/** A designation change: offered by the team (accept or decline), or asked for (pay, or wait for approval). */
function ChangeCard({ change, online, busy, onAccept, onDecline, onPay }: { change: TeamChange; online: boolean; busy: boolean; onAccept: () => void; onDecline: () => void; onPay: () => void }) {
  const due = change.quote?.due ?? 0;
  return (
    <section className="flex flex-col gap-3 rounded-2xl border-2 border-primary/40 bg-[#fffaf3] p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-primary">{change.initiatedBy === "admin" ? "Designation change offered" : "Your change request"}</p>
          <h3 className="font-serif text-xl font-bold text-[#3e1815]">{`${change.fromDesignation} → ${change.toDesignation}`}</h3>
          <p className="text-sm text-[#6b6b6b]">{change.fromBody === change.toBody ? change.toBody : `${change.fromBody} → ${change.toBody}`}</p>
        </div>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">{CHANGE_STATUS[change.status]}</span>
      </div>
      {change.reason && <p className="text-sm text-[#595656]">{change.reason}</p>}
      {change.quote && <Lines quote={change.quote} />}
      <p className="text-xs text-[#8c8c8c]">{"Your designation changes only after this is paid and approved. Until then you keep your current one."}</p>
      <div className="flex flex-wrap gap-3">
        {change.status === "offered" && (
          <button type="button" disabled={busy} onClick={onAccept} className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {due > 0 ? "Accept" : "Accept the change"}
          </button>
        )}
        {change.status === "awaiting_payment" && due > 0 &&
          (online ? (
            <button type="button" disabled={busy} onClick={onPay} className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <CreditCard className="h-4 w-4" aria-hidden />}
              {`Pay ${rupees(due)} now`}
            </button>
          ) : (
            <p className="rounded-xl bg-[#fff8e6] px-4 py-2.5 text-sm text-[#8a6100]">{`Online payment opens soon. The team will contact you to collect ${rupees(due)}.`}</p>
          ))}
        {(change.status === "offered" || change.status === "awaiting_payment") && (
          <button type="button" disabled={busy} onClick={onDecline} className="rounded-lg border border-[#c0392b] px-5 py-2.5 text-sm font-bold text-[#c0392b] disabled:opacity-60">
            {"Decline"}
          </button>
        )}
      </div>
    </section>
  );
}

/** Ask for another designation, in the same body. The price, less what is already paid, is shown once it is sent. */
function ChangeForm({ appointment, onClose, onSend, busy }: { appointment: MyAppointment; onClose: () => void; onSend: (input: { toDesignationId: string; reason?: string }) => void; busy: boolean }) {
  const [options, setOptions] = useState<OpenDesignation[] | null>(null);
  const [choice, setChoice] = useState("");
  const [reason, setReason] = useState("");
  useEffect(() => {
    teamsApi
      .designations(appointment.bodyId)
      .then((rows) => setOptions(rows.filter((d) => d.name !== appointment.designation)))
      .catch(() => setOptions([]));
  }, [appointment.bodyId, appointment.designation]);
  const chosen = options?.find((d) => d.id === choice);
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Change my designation" onClick={(e) => e.stopPropagation()} className="flex w-full max-w-md flex-col gap-4 rounded-3xl bg-white p-6 shadow-2xl">
        <h3 className="font-serif text-2xl font-bold text-[#3e1815]">{"Change my designation"}</h3>
        <p className="text-sm text-[#6b6b6b]">{`Now: ${appointment.designation}, ${appointment.path.map((b) => b.name).join(" / ")}`}</p>
        {!options ? (
          <p className="flex items-center gap-2 text-sm text-[#8c8c8c]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {"Loading…"}
          </p>
        ) : options.length === 0 ? (
          <p className="text-sm text-[#595656]">{"No other designation is open here at the moment."}</p>
        ) : (
          <div className="flex max-h-[300px] flex-col gap-2 overflow-y-auto">
            {options.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setChoice(d.id)}
                className={cn("flex justify-between rounded-xl border px-4 py-2.5 text-left text-sm", choice === d.id ? "border-primary bg-cream" : "border-[#e8d7bf]")}
              >
                <span className="font-bold text-[#3e1815]">{d.name}</span>
                <span className="font-semibold text-primary">{d.fee ? rupees(d.fee) : "No fee"}</span>
              </button>
            ))}
          </div>
        )}
        {chosen && <p className="text-xs text-[#8c8c8c]">{"What you have already paid is taken off. The exact amount is shown after you send this; you can still decline then."}</p>}
        <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value.slice(0, 1000))} placeholder="Why (optional)" className="resize-none rounded-xl border border-[#e8d7bf] px-4 py-3 text-sm focus:border-primary focus:outline-none" />
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-lg px-5 py-2.5 text-sm font-bold text-[#6b6b6b]">
            {"Cancel"}
          </button>
          <button
            type="button"
            disabled={!choice || busy}
            onClick={() => onSend({ toDesignationId: choice, ...(reason.trim() ? { reason: reason.trim() } : {}) })}
            className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {"Send request"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** My account: what everything comes to, what I paid (and got back), and what each payment paid for. */
function Account({ statement }: { statement: NonNullable<Data["statement"]> }) {
  const b = statement.balance;
  const CHARGE = { membership: "Membership", designation: "Designation", credit: "Credit on your account" };
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-[#d4af37]/30 bg-white p-5 shadow-sm sm:p-6">
      <h3 className="font-serif text-xl font-bold text-maroon">{"My payment breakdown"}</h3>
      <div className="rounded-xl border border-[#f0e2cc] p-3 text-sm">
        <p className="flex justify-between py-0.5 text-[#595656]">
          <span>{"Total of my fees"}</span>
          <span>{rupees(b.total)}</span>
        </p>
        <p className="flex justify-between py-0.5 text-[#595656]">
          <span>{"Paid (verified)"}</span>
          <span className="font-semibold text-[#1e7b3a]">{`−${rupees(b.paid)}`}</span>
        </p>
        <p className="mt-1 flex justify-between border-t border-[#f0e2cc] pt-1 font-bold text-[#3e1815]">
          <span>{b.due > 0 ? "Still to pay" : b.spare > 0 ? "Credit on my account" : "Balance"}</span>
          <span>{rupees(b.due > 0 ? b.due : b.spare)}</span>
        </p>
      </div>
      {statement.payments.length > 0 && (
        <ul className="flex flex-col divide-y divide-[#f0dcae]">
          {statement.payments.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <span>
                <span className="font-semibold text-[#3e1815]">{p.label}</span>
                <span className="text-[#8c8c8c]">{` · ${METHOD[p.method] ?? p.method} · ${date(p.at)}${p.reference ? ` · ${p.reference}` : ""}`}</span>
                {p.refunded > 0 && <span className="block text-xs text-[#8b1d12]">{`${rupees(p.refunded)} refunded`}</span>}
                {p.status === "pending" && <span className="block text-xs text-[#8c8c8c]">{"Being confirmed"}</span>}
              </span>
              <span className={cn("font-bold", p.status === "verified" || p.status === "refunded" ? "text-[#1e7b3a]" : "text-[#8c8c8c]")}>
                {p.method === "complimentary" ? "—" : rupees(p.amount)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {statement.allocations.length > 0 && (
        <div>
          <p className="mb-1 text-xs font-bold uppercase text-[#9a7a52]">{"What my payments paid for"}</p>
          <ul className="flex flex-col gap-1 text-sm">
            {statement.allocations.map((a, i) => (
              <li key={i} className="flex justify-between gap-3 text-[#595656]">
                <span>{a.charge === "credit" ? CHARGE.credit : `${CHARGE[a.charge]}: ${a.label}`}</span>
                <span>{rupees(a.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
