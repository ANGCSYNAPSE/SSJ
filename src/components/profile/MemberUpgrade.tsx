"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUpCircle, BadgeCheck, Check, Clock, Crown, Loader2, MapPin, X } from "lucide-react";
import PointsRedeemer, { type PointsChoice } from "@/components/payments/PointsRedeemer";
import PlacePickerDialog from "@/components/profile/PlacePickerDialog";
import { areaText, KIND_LABEL, type Place } from "@/lib/places";
import { ACCOUNT_CHANGED } from "@/components/notifications/NotificationBell";
import { ApiError, upgradesApi, type MemberLevel, type MyUpgrades, type UpgradeRequest } from "@/lib/api";
import { CheckoutDismissed, openRazorpayCheckout } from "@/lib/razorpay";
import { cn } from "@/lib/utils";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const STATUS: Record<UpgradeRequest["status"], { label: string; style: string }> = {
  pending_payment: { label: "Waiting for the fee", style: "bg-amber-50 text-amber-800" },
  pending_approval: { label: "Paid · waiting for approval", style: "bg-[#fff1d8] text-[#b45309]" },
  approved: { label: "Approved", style: "bg-green-50 text-green-800" },
  rejected: { label: "Not approved", style: "bg-red-50 text-red-700" },
  cancelled: { label: "Cancelled", style: "bg-[#f3f1ee] text-[#6b6b6b]" },
};

/**
 * "Upgrade my membership": everyone starts as a member; here they pick a member level (National, State, District, ...
 * Village), pay its fee (points can pay part of it) and the team approves it. Their level changes only once approved; if it
 * is not approved, the money and the points go back.
 */
export default function MemberUpgrade() {
  const [data, setData] = useState<MyUpgrades | null>(null);
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState<MemberLevel | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [note, setNote] = useState("");
  const [points, setPoints] = useState<PointsChoice>(null);
  const [busy, setBusy] = useState(false);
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
  const choices = data.levels.filter((l) => l.available);

  async function submit() {
    if (!picked) return;
    setMessage(null);
    if (!place) {
      setChoosing(true);
      return;
    }
    const area = areaText(place);
    setBusy(true);
    try {
      const { request, checkout } = await upgradesApi.order({ level: picked.key, area, note: note.trim() || undefined, points: points?.points || undefined });
      if (!checkout) {
        setMessage({
          kind: "info",
          text: request.status === "pending_approval" ? "Your request is with the team for approval." : "Your request is saved. Online payment is paused just now, so the team will contact you to collect the fee.",
        });
      } else {
        const response = await openRazorpayCheckout(checkout);
        const result = await upgradesApi.verify(response);
        setMessage({
          kind: "info",
          text: result.confirming ? "Your payment is being confirmed. It will show here shortly. Please do not pay again." : "Payment received. The team will review your upgrade and let you know.",
        });
      }
      setPicked(null);
      setPlace(null);
      setNote("");
      load();
    } catch (err) {
      if (err instanceof CheckoutDismissed) {
        setMessage({ kind: "info", text: "The payment window was closed. Nothing was charged and your points stay yours. You can pay any time from here." });
        load();
      } else setMessage({ kind: "error", text: err instanceof ApiError || err instanceof Error ? err.message : "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  async function cancelOpen() {
    if (!open) return;
    setBusy(true);
    try {
      await upgradesApi.cancel(open.id);
      load();
    } catch (err) {
      setMessage({ kind: "error", text: err instanceof Error ? err.message : "Could not cancel it." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[#d4af37]/30 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f47700] to-[#d4af37] text-white">
          <Crown className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-xl font-bold text-maroon">Upgrade my membership</h2>
          <p className="text-sm text-[#595656]">
            {data.current ? (
              <>
                You are a <b className="text-maroon">{data.current.name}</b>. Move up to a bigger level: what you paid for your level counts towards it.
              </>
            ) : (
              "You are a member. Serve Baba Shyam's family at a bigger level: choose one, pay its fee, and the team approves it."
            )}
          </p>
        </div>
        {data.current && (
          <span className="flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-800">
            <BadgeCheck className="h-4 w-4" aria-hidden /> {data.current.name}
          </span>
        )}
      </div>

      {open && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#f1d9a8] bg-[#fffaf0] p-4">
          <Clock className="h-5 w-5 shrink-0 text-[#d48a12]" aria-hidden />
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-bold text-[#3e1815]">
              {open.levelName}
              {open.area ? ` · ${open.area}` : ""}
            </p>
            <p className="text-[#6b4f4f]">
              {open.status === "pending_approval"
                ? `Paid ${inr(open.payable)}${open.points ? ` + ${open.points} points` : ""} on ${open.paidAt ? day(open.paidAt) : "—"}. The team will approve it soon; your level changes then.`
                : open.payMethod === "offline"
                  ? `The fee of ${inr(open.payable)} is to be paid to the team. They will contact you.`
                  : `The payment of ${inr(open.payable)} was not finished. Start again below, or cancel it.`}
            </p>
          </div>
          {open.status === "pending_payment" && (
            <button type="button" onClick={cancelOpen} disabled={busy} className="rounded-lg border border-[#e0c9a6] px-3 py-1.5 text-xs font-bold text-[#6b1f1f] hover:bg-white disabled:opacity-60">
              Cancel request
            </button>
          )}
        </div>
      )}

      {open?.status !== "pending_approval" && choices.length > 0 && (
        <button
          type="button"
          onClick={() => {
            setMessage(null);
            setChoosing(true);
          }}
          className="group mt-5 flex w-full items-center gap-4 rounded-2xl border-2 border-dashed border-[#e8b678] bg-gradient-to-r from-[#fff6e8] to-[#fffdf9] p-4 text-left transition hover:border-[#e87722] hover:shadow-md"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#e87722] shadow-sm ring-1 ring-[#f3d9b1]">
            <MapPin className="h-5 w-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold text-[#3e1815]">Choose your team and where you will serve</span>
            <span className="block text-[13px] text-[#6b6b6b]">Pick the National team, then your state, district, town or village, sector, colony or society. Your level follows the place.</span>
          </span>
          <span className="shrink-0 rounded-xl bg-gradient-to-r from-[#f47700] to-[#ff9417] px-4 py-2 text-sm font-bold text-white shadow-md transition group-hover:-translate-y-0.5">Choose</span>
        </button>
      )}

      {open?.status !== "pending_approval" && choices.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {choices.map((l) => {
            const on = picked?.key === l.key;
            return (
              <button
                key={l.key}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setMessage(null);
                  setChoosing(true);
                }}
                className={cn(
                  "relative flex flex-col gap-1 rounded-2xl border-2 p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-md",
                  on ? "border-[#e87722] bg-gradient-to-br from-[#fff3e0] to-[#ffe7c2] shadow-md" : "border-[#eadfd2] bg-[#fffaf3]",
                )}
              >
                {on && <Check className="absolute right-3 top-3 h-4 w-4 text-[#e87722]" aria-hidden />}
                <ArrowUpCircle className={cn("h-5 w-5", l.rank <= 2 ? "text-[#b45309]" : "text-[#d48a12]")} aria-hidden />
                <span className="text-[13.5px] font-bold leading-tight text-[#3e1815]">{l.name}</span>
                {l.hindi && <span className="hindi-sub text-[11px] text-[#8a6a4a]">{l.hindi}</span>}
                <span className="mt-1 font-serif text-lg font-bold text-maroon">{inr(l.amount ?? l.price)}</span>
                {(l.amount ?? l.price) < l.price && <span className="text-[10.5px] text-[#8a8580] line-through">{inr(l.price)}</span>}
              </button>
            );
          })}
        </div>
      )}

      {picked && (
        <div className="gs-rise mt-5 flex flex-col gap-4 rounded-2xl border border-[#eadfd2] bg-[#fffdf9] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="font-serif text-lg font-bold text-maroon">{picked.name}</p>
            <button
              type="button"
              onClick={() => {
                setPicked(null);
                setPlace(null);
              }}
              aria-label="Close" className="text-[#8a8580] hover:text-[#3e1815]">
              <X className="h-4 w-4" />
            </button>
          </div>
          {picked.description && <p className="text-sm text-[#595656]">{picked.description}</p>}
          {place && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#f0dcae] bg-white px-4 py-3">
              <MapPin className="h-5 w-5 shrink-0 text-[#e87722]" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-bold uppercase tracking-wide text-[#9a7a52]">{`${KIND_LABEL[place.kind]} you will serve`}</span>
                <span translate="no" className="notranslate block text-sm font-bold text-[#3e1815]">
                  {place.path.join(" › ")}
                </span>
              </span>
              <button type="button" onClick={() => setChoosing(true)} className="rounded-lg border border-[#e0c9a6] px-3 py-1.5 text-xs font-bold text-[#6b1f1f] hover:bg-[#fffaf0]">
                Change place
              </button>
            </div>
          )}
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-[#444]">
            A line for the team <span className="text-xs font-normal text-[#8c8c8c]">(optional)</span>
            <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 1000))} rows={2} placeholder="How you would like to serve" className="resize-none rounded-xl border border-[#e8ddd0] bg-white p-3 text-sm text-[#3e1815] focus:border-[#e87722] focus:outline-none" />
          </label>
          {!data.paymentsPaused && (picked.amount ?? picked.price) > 0 && <PointsRedeemer service="upgrade" price={picked.amount ?? picked.price} onChange={setPoints} disabled={busy} />}
          {data.paymentsPaused && (picked.amount ?? picked.price) > 0 && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">Online payment is paused just now. Send your request and the team will contact you to collect the fee.</p>
          )}
          <button
            type="button"
            onClick={submit}
            disabled={busy}
            className="flex items-center justify-center gap-2 self-start rounded-xl bg-gradient-to-r from-[#f47700] to-[#ff9417] px-6 py-2.5 text-sm font-bold text-white shadow-md transition-all hover:-translate-y-0.5 disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {data.paymentsPaused || (picked.amount ?? picked.price) === 0 ? "Send request" : `Pay ${inr(points ? points.payable : (picked.amount ?? picked.price))}`}
          </button>
          <p className="text-xs text-[#8a8580]">Your level changes once the team approves it. If it is not approved, the money and any points you used come back to you.</p>
        </div>
      )}

      {message && <p className={cn("mt-4 text-sm", message.kind === "error" ? "text-red-600" : "text-green-700")}>{message.text}</p>}

      {data.requests.filter((r) => r.id !== open?.id).length > 0 && (
        <ul className="mt-5 flex flex-col divide-y divide-[#f0dcae] border-t border-[#f0dcae]">
          {data.requests
            .filter((r) => r.id !== open?.id)
            .slice(0, 5)
            .map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-2 py-2.5 text-sm">
                <span className="font-semibold text-[#3e1815]">{r.levelName}</span>
                <span className="text-xs text-[#8a8580]">{day(r.createdAt)}</span>
                <span className={cn("ml-auto rounded-md px-2 py-0.5 text-[11px] font-bold", STATUS[r.status].style)}>{STATUS[r.status].label}</span>
                {r.status === "rejected" && r.adminNote && <p className="w-full text-xs text-[#6b4f4f]">{r.adminNote}</p>}
              </li>
            ))}
        </ul>
      )}
      {choosing && (
        <PlacePickerDialog
          levels={data.levels}
          onClose={() => setChoosing(false)}
          onPick={(level, where) => {
            setPicked(level);
            setPlace(where);
            setChoosing(false);
          }}
        />
      )}
    </section>
  );
}
