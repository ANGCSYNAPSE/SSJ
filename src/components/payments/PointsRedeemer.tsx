"use client";

import { useEffect, useRef, useState } from "react";
import { Coins, Loader2 } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { walletApi, type PointsQuote, type Wallet, type WalletService } from "@/lib/api";
import { cn } from "@/lib/utils";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** What the person chose: the points to spend and what is left to pay. Null = no points (the full price). */
export type PointsChoice = { points: number; discount: number; payable: number } | null;

/**
 * "Use my points" on a payment. Optional, and only for someone signed in who has points. The discount shown is worked out on
 * the server from the real balance; the payment endpoint works it out again itself, so nothing typed here is trusted. Points
 * are only held while the payment is open and are spent only if it succeeds.
 */
export default function PointsRedeemer({
  service,
  price,
  onChange,
  disabled,
  className,
}: {
  service: WalletService;
  /** The price before points; null while no amount is chosen. */
  price: number | null;
  onChange: (choice: PointsChoice) => void;
  disabled?: boolean;
  className?: string;
}) {
  const { user } = useAuth();
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [on, setOn] = useState(false);
  const [wanted, setWanted] = useState<number | null>(null); // null = as many as allowed
  const [quote, setQuote] = useState<PointsQuote | null>(null);
  const [loading, setLoading] = useState(false);
  const report = useRef(onChange);
  report.current = onChange;

  useEffect(() => {
    if (!user) return;
    walletApi.get().then(setWallet).catch(() => setWallet(null));
  }, [user]);

  // Ask the server what the points are worth on this price (after a short pause while the amount is being typed).
  useEffect(() => {
    if (!on || !price || price <= 0) {
      setQuote(null);
      report.current(null);
      return;
    }
    let live = true;
    setLoading(true);
    const timer = window.setTimeout(() => {
      walletApi
        .quote(service, price, wanted ?? undefined)
        .then((q) => {
          if (!live) return;
          setQuote(q);
          report.current(q.allowed && !q.error && q.points > 0 ? { points: q.points, discount: q.discount, payable: q.payable } : null);
        })
        .catch(() => {
          if (!live) return;
          setQuote(null);
          report.current(null);
        })
        .finally(() => live && setLoading(false));
    }, 300);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [on, price, wanted, service]);

  if (!user || !wallet) return null;
  const rules = wallet.services[service];
  if (!rules?.enabled || wallet.available <= 0) return null;
  const tooFew = wallet.available < wallet.minPoints;
  const step = wallet.pointsPerRupee;
  const max = quote?.maxPoints ?? 0;
  const chosen = quote?.points ?? 0;

  return (
    <div className={cn("rounded-2xl border border-[#f1d9a8] bg-gradient-to-br from-[#fffaf0] to-[#fff3dc] p-4", className)}>
      <label className={cn("flex items-start gap-3", tooFew || disabled ? "cursor-default" : "cursor-pointer")}>
        <input
          type="checkbox"
          checked={on}
          disabled={tooFew || disabled}
          onChange={(e) => {
            setOn(e.target.checked);
            setWanted(null);
          }}
          className="mt-1 h-4 w-4 shrink-0 accent-[#e87722]"
        />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-center gap-1.5 text-sm font-bold text-[#6b1f1f]">
            <Coins className="h-4 w-4 text-[#d48a12]" aria-hidden />
            Use my points
          </span>
          <span className="text-[12.5px] leading-relaxed text-[#7a5a3a]">
            {tooFew
              ? `You have ${wallet.available.toLocaleString("en-IN")} points. At least ${wallet.minPoints} are needed to use them.`
              : `You have ${wallet.available.toLocaleString("en-IN")} points, worth ${inr(wallet.availableValue)} (${step === 1 ? "1 point" : `${step} points`} = ₹1). Up to ${rules.maxPercent}% of this payment.`}
          </span>
        </span>
      </label>

      {on && (
        <div className="mt-3 flex flex-col gap-3 border-t border-[#f1d9a8] pt-3">
          {quote && !quote.allowed ? (
            <p className="text-[12.5px] font-medium text-[#9a5a12]">{quote.reason ?? "Points cannot be used on this amount."}</p>
          ) : (
            max > 0 && (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[12px] font-semibold text-[#7a5a3a]">
                  <span>Points to use</span>
                  <span className="flex items-center gap-1.5">
                    <input
                      inputMode="numeric"
                      aria-label="Points to use"
                      value={wanted ?? chosen}
                      disabled={disabled}
                      onChange={(e) => {
                        const n = Number(e.target.value.replace(/\D/g, "").slice(0, 9));
                        setWanted(Math.min(n, max));
                      }}
                      className="w-20 rounded-lg border border-[#ead2a4] bg-white px-2 py-1 text-right text-[13px] font-bold text-[#3e1815] outline-none focus:border-[#e87722]"
                    />
                    <span>of {max.toLocaleString("en-IN")}</span>
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={max}
                  step={step}
                  value={Math.min(wanted ?? chosen, max)}
                  disabled={disabled}
                  onChange={(e) => setWanted(Number(e.target.value))}
                  aria-label="Points to use"
                  className="w-full accent-[#e87722]"
                />
              </div>
            )
          )}
          {quote?.error && quote.reason && <p className="text-[12.5px] font-medium text-red-600">{quote.reason}</p>}

          {price !== null && price > 0 && (
            <dl className="flex flex-col gap-1 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-[#7a5a3a]">Price</dt>
                <dd className="font-semibold text-[#3e1815]">{inr(price)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#7a5a3a]">Points discount{chosen > 0 ? ` (${chosen.toLocaleString("en-IN")} points)` : ""}</dt>
                <dd className="font-semibold text-green-700">{loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-label="Working it out" /> : `− ${inr(quote?.discount ?? 0)}`}</dd>
              </div>
              <div className="mt-1 flex justify-between border-t border-dashed border-[#ead2a4] pt-1.5">
                <dt className="font-bold text-[#6b1f1f]">You pay</dt>
                <dd className="font-serif text-lg font-bold text-[#6b1f1f]">{inr(quote?.payable ?? price)}</dd>
              </div>
            </dl>
          )}
          <p className="text-[11.5px] leading-relaxed text-[#8c7a66]">Your points are only used if the payment goes through. If it fails or you close the window, they stay yours.</p>
        </div>
      )}
    </div>
  );
}
