"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { BadgeCheck, Check, ChevronDown, Clock, Crown, Loader2, MapPin, Send, Wallet, X } from "lucide-react";
import PointsRedeemer, { type PointsChoice } from "@/components/payments/PointsRedeemer";
import { ACCOUNT_CHANGED } from "@/components/notifications/NotificationBell";
import { ApiError, upgradesApi, type MemberLevel, type MyUpgrades, type UpgradeRequest } from "@/lib/api";
import { useDistrictPlaces } from "@/lib/placeData";
import { INDIA, KIND_LABEL, areaText, childrenOf, type Place, type PlaceKind } from "@/lib/places";
import { CheckoutDismissed, openRazorpayCheckout } from "@/lib/razorpay";
import { TEAM_INTRO, type TeamKey } from "@/lib/teams";
import { cn } from "@/lib/utils";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** The same posts at every place for now. The server sends its own list; this is used until it does. */
const DESIGNATIONS = ["President", "Vice President", "General Secretary", "Secretary", "Trustee", "Member"];

/** The member level a place gives (a tehsil is served at the town level). */
const LEVEL_FOR: Record<PlaceKind, string> = {
  country: "national",
  state: "state",
  ut: "state",
  district: "district",
  tehsil: "town",
  town: "town",
  village: "village",
  sector: "sector",
  colony: "colony",
  society: "society",
};

const OTHER = "__other";
const ALL_INDIA = "__india";

const STATUS: Record<UpgradeRequest["status"], { label: string; style: string }> = {
  requested: { label: "Sent · with the team", style: "bg-blue-50 text-blue-800" },
  pending_payment: { label: "Approved · fee to pay", style: "bg-amber-50 text-amber-800" },
  pending_approval: { label: "Paid · waiting for approval", style: "bg-[#fff1d8] text-[#b45309]" },
  approved: { label: "Approved", style: "bg-green-50 text-green-800" },
  rejected: { label: "Not approved", style: "bg-red-50 text-red-700" },
  cancelled: { label: "Cancelled", style: "bg-[#f3f1ee] text-[#6b6b6b]" },
};

const postOf = (r: { designation: string | null; levelName: string }) => (r.designation && r.designation !== "Member" ? `${r.designation}, ${r.levelName}` : r.levelName);

/**
 * "Upgrade my membership": everyone starts as a member. Here they choose where they will serve, step by step (state, then a
 * district in it, then a city, town or tehsil, then a village, or a sector and a colony or society), stopping wherever they
 * like: the last place chosen gives the member level. They choose a designation and send the request. The team approves it
 * and sets the fee; then they pay (points can pay part of it) and the upgrade is done.
 */
export default function MemberUpgrade() {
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
                You are a <b className="text-maroon">{data.current.name}</b>. Ask to serve at a bigger place or in a post: the team approves it and tells you the fee.
              </>
            ) : (
              "Serve Baba Shyam's family in your area. Choose where you will serve and your post, and send the request. The team approves it and tells you the fee."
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
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#9a7a52]">Your post</p>
            <p className="font-serif text-lg font-bold leading-tight text-[#3e1815]">{postOf({ designation: data.term.designation, levelName: data.term.levelName })}</p>
            {data.term.area && (
              <p translate="no" className="notranslate text-[13px] text-[#6b4f4f]">
                {data.term.area}
              </p>
            )}
            <p className="mt-1.5 text-sm text-[#6b4f4f]">{`Your term runs until ${day(data.term.until)}. You can ask for another upgrade after that.`}</p>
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
        <RequestForm
          levels={data.levels}
          designations={data.designations?.length ? data.designations : DESIGNATIONS}
          onSent={() => {
            setMessage({ kind: "info", text: "Your request is sent. The team will look at it and tell you the fee. You will see it here and in your notifications." });
            load();
          }}
        />
      )}

      {message && <p className={cn("mt-4 text-sm", message.kind === "error" ? "text-red-600" : "text-green-700")}>{message.text}</p>}

      {past.length > 0 && (
        <ul className="mt-5 flex flex-col divide-y divide-[#f0dcae] border-t border-[#f0dcae]">
          {past.slice(0, 5).map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-2 py-2.5 text-sm">
              <span className="font-semibold text-[#3e1815]">{postOf(r)}</span>
              {r.area && <span className="notranslate text-xs text-[#8a6a4a]" translate="no">{r.area}</span>}
              <span className="text-xs text-[#8a8580]">{day(r.createdAt)}</span>
              <span className={cn("ml-auto rounded-md px-2 py-0.5 text-[11px] font-bold", STATUS[r.status].style)}>{STATUS[r.status].label}</span>
              {r.status === "rejected" && r.adminNote && <p className="w-full text-xs text-[#6b4f4f]">{r.adminNote}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ───────── The request form ───────── */

function RequestForm({ levels, designations, onSent }: { levels: MemberLevel[]; designations: string[]; onSent: () => void }) {
  const [team, setTeam] = useState<TeamKey>("national");
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [local, setLocal] = useState(""); // a town or a tehsil: "town:Name" | "tehsil:Name" | OTHER
  const [localTyped, setLocalTyped] = useState("");
  const [village, setVillage] = useState("");
  const [villageTyped, setVillageTyped] = useState("");
  const [sector, setSector] = useState("");
  const [smallKind, setSmallKind] = useState<"colony" | "society">("colony");
  const [small, setSmall] = useState("");
  const [designation, setDesignation] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tried, setTried] = useState(false);

  const india = INDIA;
  const states = useMemo(() => childrenOf(india), [india]);
  const statePlace = states.find((s) => s.name === state) ?? null;
  const districts = useMemo(() => (statePlace ? childrenOf(statePlace) : []), [statePlace]);
  const districtPlace = districts.find((d) => d.name === district) ?? null;
  const places = useDistrictPlaces(districtPlace ? statePlace?.name : null, districtPlace?.name);
  const locals = useMemo(() => (districtPlace ? childrenOf(districtPlace, places) : []), [districtPlace, places]);
  const towns = locals.filter((p) => p.kind === "town");
  const tehsils = locals.filter((p) => p.kind === "tehsil");

  const localPlace: Place | null = useMemo(() => {
    if (!districtPlace || !local) return null;
    if (local === OTHER) {
      const name = localTyped.trim().replace(/\s+/g, " ").slice(0, 60);
      return name.length >= 2 ? { path: [...districtPlace.path, name], name, kind: "town", custom: true } : null;
    }
    const [kind, ...rest] = local.split(":");
    const name = rest.join(":");
    return locals.find((p) => p.kind === kind && p.name === name) ?? null;
  }, [districtPlace, local, localTyped, locals]);

  const villages = useMemo(() => (localPlace?.kind === "tehsil" ? childrenOf(localPlace, places) : []), [localPlace, places]);
  const villagePlace: Place | null = useMemo(() => {
    if (localPlace?.kind !== "tehsil" || !village) return null;
    if (village === OTHER) {
      const name = villageTyped.trim().replace(/\s+/g, " ").slice(0, 60);
      return name.length >= 2 ? { path: [...localPlace.path, name], name, kind: "village", custom: true } : null;
    }
    return villages.find((v) => v.name === village) ?? null;
  }, [localPlace, village, villageTyped, villages]);

  const sectorPlace: Place | null = useMemo(() => {
    const name = sector.trim().replace(/\s+/g, " ").slice(0, 60);
    return localPlace?.kind === "town" && name.length >= 1 ? { path: [...localPlace.path, name], name, kind: "sector", custom: true } : null;
  }, [localPlace, sector]);
  const smallPlace: Place | null = useMemo(() => {
    const name = small.trim().replace(/\s+/g, " ").slice(0, 60);
    return sectorPlace && name.length >= 2 ? { path: [...sectorPlace.path, name], name, kind: smallKind, custom: true } : null;
  }, [sectorPlace, small, smallKind]);

  // the place they will serve: the last one chosen
  const place: Place | null = state === ALL_INDIA ? india : (smallPlace ?? villagePlace ?? sectorPlace ?? localPlace ?? districtPlace ?? statePlace);
  const level = place ? levels.find((l) => l.key === LEVEL_FOR[place.kind]) : undefined;
  const levelOpen = !!level && level.enabled !== false;

  // choosing a bigger place clears what was chosen inside it
  const pickState = (v: string) => {
    setState(v);
    setDistrict("");
    pickLocal("");
  };
  const pickDistrict = (v: string) => {
    setDistrict(v);
    pickLocal("");
  };
  function pickLocal(v: string) {
    setLocal(v);
    setLocalTyped("");
    setVillage("");
    setVillageTyped("");
    setSector("");
    setSmall("");
  }

  async function send() {
    setTried(true);
    setError(null);
    if (!place || !level || !levelOpen || !designation) return;
    setBusy(true);
    try {
      await upgradesApi.request({ level: level.key, area: areaText(place), designation, note: note.trim() || undefined });
      onSent();
    } catch (err) {
      setError(err instanceof ApiError || err instanceof Error ? err.message : "Could not send the request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-5 flex flex-col gap-5">
      {/* the team */}
      <div role="radiogroup" aria-label="Team" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {(["national", "management", "international"] as TeamKey[]).map((t) => {
          const on = team === t;
          return (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setTeam(t)}
              className={cn(
                "flex items-center gap-3 rounded-xl border-2 px-3.5 py-2.5 text-left transition",
                on ? "border-[#e87722] bg-gradient-to-br from-[#fff3e0] to-[#ffe7c2] shadow-sm" : "border-[#eadfd2] bg-white hover:border-[#e8b678]",
              )}
            >
              <span className="text-2xl" aria-hidden>
                {TEAM_INTRO[t].icon}
              </span>
              <span className="min-w-0 flex-1 text-[13.5px] font-bold leading-tight text-[#3e1815]">{TEAM_INTRO[t].title}</span>
              {on && <Check className="h-4 w-4 shrink-0 text-[#e87722]" aria-hidden />}
            </button>
          );
        })}
      </div>

      {team !== "national" ? (
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-[#eadfd2] bg-[#fffaf3] p-5">
          <p className="text-sm text-[#595656]">
            {team === "management"
              ? "The Management team serves through its departments. Choose a department and a designation, and the team approves it."
              : "The International team serves Baba's devotees outside India. Choose your country and a designation, and the team approves it."}
          </p>
          <Link href={`/team/join?team=${team}`} className="rounded-xl bg-gradient-to-r from-[#f47700] to-[#ff9417] px-5 py-2.5 text-sm font-bold text-white shadow-md">
            {team === "management" ? "Choose a department" : "Choose a country"}
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-5 rounded-2xl border border-[#eadfd2] bg-[#fffdf9] p-4 sm:p-5">
          <div>
            <p className="font-serif text-lg font-bold text-maroon">Where will you serve?</p>
            <p className="text-[13px] text-[#6b6b6b]">Choose your state, then go as far down as you like. Stop at any step to serve that whole place.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="State / Union Territory" step={1}>
              <Select value={state} onChange={pickState} invalid={tried && !state}>
                <option value="">Choose your state</option>
                <option value={ALL_INDIA}>All of India (National level)</option>
                <optgroup label="States">
                  {states.filter((s) => s.kind === "state").map((s) => (
                    <option key={s.name} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Union Territories">
                  {states.filter((s) => s.kind === "ut").map((s) => (
                    <option key={s.name} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </optgroup>
              </Select>
              {tried && !state && <Hint error>Choose a state, or All of India.</Hint>}
            </Field>

            {statePlace && (
              <Field label="District" step={2} optional>
                <Select value={district} onChange={pickDistrict}>
                  <option value="">{`Whole of ${statePlace.name}`}</option>
                  {districts.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </Select>
              </Field>
            )}

            {districtPlace && (
              <Field label="City, town or tehsil" step={3} optional>
                <Select value={local} onChange={pickLocal}>
                  <option value="">{`Whole of ${districtPlace.name} district`}</option>
                  {towns.length > 0 && (
                    <optgroup label="Cities & towns (urban)">
                      {towns.map((t) => (
                        <option key={t.name} value={`town:${t.name}`}>
                          {t.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {tehsils.length > 0 && (
                    <optgroup label="Tehsils (rural)">
                      {tehsils.map((t) => (
                        <option key={t.name} value={`tehsil:${t.name}`}>
                          {t.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <option value={OTHER}>Not listed: type the name</option>
                </Select>
                {places === undefined && (
                  <Hint>
                    <Loader2 className="mr-1 inline h-3 w-3 animate-spin" aria-hidden />
                    Loading tehsils and villages…
                  </Hint>
                )}
                {local === OTHER && <TextInput value={localTyped} onChange={setLocalTyped} placeholder="Your city or town" />}
              </Field>
            )}

            {localPlace?.kind === "tehsil" && (
              <Field label="Village" step={4} optional>
                <Select value={village} onChange={(v) => (setVillage(v), setVillageTyped(""))}>
                  <option value="">{`Whole of ${localPlace.name} tehsil`}</option>
                  {villages.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name}
                    </option>
                  ))}
                  <option value={OTHER}>Not listed: type the name</option>
                </Select>
                {village === OTHER && <TextInput value={villageTyped} onChange={setVillageTyped} placeholder="Your village" />}
              </Field>
            )}

            {localPlace?.kind === "town" && (
              <Field label="Sector or ward" step={4} optional>
                <TextInput value={sector} onChange={(v) => (setSector(v), !v.trim() && setSmall(""))} placeholder={`e.g. Sector 21 or Ward 7 (leave empty for all of ${localPlace.name})`} />
              </Field>
            )}

            {sectorPlace && (
              <Field label="Colony or society" step={5} optional>
                <div className="flex gap-2">
                  <div className="w-[130px] shrink-0">
                    <Select value={smallKind} onChange={(v) => setSmallKind(v as "colony" | "society")}>
                      <option value="colony">Colony</option>
                      <option value="society">Society</option>
                    </Select>
                  </div>
                  <TextInput value={small} onChange={setSmall} placeholder={`Name (leave empty for all of ${sectorPlace.name})`} />
                </div>
              </Field>
            )}
          </div>

          <div className="grid gap-4 border-t border-[#f0e2cc] pt-5 sm:grid-cols-2">
            <Field label="Designation">
              <Select value={designation} onChange={setDesignation} invalid={tried && !designation}>
                <option value="">Choose a designation</option>
                {designations.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Select>
              {tried && !designation && <Hint error>Choose the post you are asking for.</Hint>}
            </Field>
            <Field label="A line for the team" optional>
              <TextInput value={note} onChange={(v) => setNote(v.slice(0, 1000))} placeholder="How you would like to serve" />
            </Field>
          </div>

          {place && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-gradient-to-br from-[#7a1414] to-[#4a0b0b] px-4 py-3.5 text-white shadow-md">
              <MapPin className="h-5 w-5 shrink-0 text-[#f6d48a]" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-[#f6d48a]">You are asking to serve as</span>
                <span className="block font-serif text-lg font-bold leading-tight">
                  {designation && designation !== "Member" ? `${designation}, ` : ""}
                  {level?.name ?? "—"}
                </span>
                <span translate="no" className="notranslate block text-[12.5px] text-white/80">
                  {place.kind === "country" ? "All of India" : place.path.slice(1).join(" › ")}
                  <span className="text-white/55">{` · ${KIND_LABEL[place.kind]}`}</span>
                </span>
              </span>
            </div>
          )}
          {place && !levelOpen && <Hint error>{`${level?.name ?? "This level"} is not open just now. Choose a bigger or smaller place.`}</Hint>}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void send()}
              disabled={busy || (!!place && !levelOpen)}
              className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f47700] to-[#ff9417] px-6 py-2.5 text-sm font-bold text-white shadow-md transition-all hover:-translate-y-0.5 disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
              Send request
            </button>
            <p className="text-xs text-[#8a8580]">Nothing to pay now. The team approves your request and tells you the fee.</p>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
      )}
    </div>
  );
}

function Field({ label, step, optional, children }: { label: string; step?: number; optional?: boolean; children: ReactNode }) {
  return (
    <div className="gs-rise flex flex-col gap-1.5">
      <span className="flex items-center gap-2 text-[13px] font-semibold text-[#3e1815]">
        {step && <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#e87722] text-[11px] font-bold text-white">{step}</span>}
        {label}
        {optional && <span className="text-xs font-normal text-[#8c8c8c]">(optional)</span>}
      </span>
      {children}
    </div>
  );
}

function Select({ value, onChange, invalid, children }: { value: string; onChange: (v: string) => void; invalid?: boolean; children: ReactNode }) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid || undefined}
        className={cn(
          "notranslate w-full appearance-none rounded-xl border bg-white py-2.5 pl-3.5 pr-10 text-sm text-[#3e1815] shadow-sm transition focus:border-[#e87722] focus:outline-none focus:ring-2 focus:ring-[#e87722]/20",
          invalid ? "border-red-400" : "border-[#e8d7bf]",
          !value && "text-[#8a8580]",
        )}
        translate="no"
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9a7a52]" aria-hidden />
    </div>
  );
}

function TextInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      maxLength={200}
      className="w-full rounded-xl border border-[#e8d7bf] bg-white px-3.5 py-2.5 text-sm text-[#3e1815] shadow-sm transition focus:border-[#e87722] focus:outline-none focus:ring-2 focus:ring-[#e87722]/20"
    />
  );
}

function Hint({ children, error }: { children: ReactNode; error?: boolean }) {
  return <p className={cn("text-xs", error ? "text-red-600" : "text-[#8a8580]")}>{children}</p>;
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
    <div className={cn("gs-rise mt-5 flex flex-col gap-4 rounded-2xl border p-4 sm:p-5", toPay ? "border-green-200 bg-green-50/50" : "border-[#f1d9a8] bg-[#fffaf0]")}>
      <div className="flex flex-wrap items-start gap-3">
        {toPay ? <BadgeCheck className="mt-0.5 h-6 w-6 shrink-0 text-green-700" aria-hidden /> : <Clock className="mt-0.5 h-6 w-6 shrink-0 text-[#d48a12]" aria-hidden />}
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#9a7a52]">
            {r.status === "requested" ? "Request sent" : toPay ? "Approved by the team" : r.status === "pending_approval" ? "Paid · waiting for approval" : "Waiting for the fee"}
          </p>
          <p className="font-serif text-lg font-bold leading-tight text-[#3e1815]">{postOf(r)}</p>
          {r.area && (
            <p translate="no" className="notranslate text-[13px] text-[#6b4f4f]">
              {r.area}
            </p>
          )}
          <p className="mt-1.5 text-sm text-[#6b4f4f]">
            {r.status === "requested"
              ? `Sent on ${day(r.createdAt)}. The team will look at it and tell you the fee. Nothing to pay until then.`
              : toPay
                ? `Your fee is ${inr(r.amount)}. Complete it to start your post.`
                : r.status === "pending_approval"
                  ? `Paid ${inr(r.payable)}${r.points ? ` + ${r.points} points` : ""}${r.paidAt ? ` on ${day(r.paidAt)}` : ""}. The team will approve it soon.`
                  : `The fee of ${inr(r.payable)} is to be paid to the team. They will contact you.`}
          </p>
          {r.adminNote && toPay && <p className="mt-1 text-[13px] italic text-[#6b4f4f]">“{r.adminNote}”</p>}
        </div>
        {(r.status === "requested" || r.status === "pending_payment") && (
          <button type="button" onClick={() => void cancel()} disabled={busy} className="flex items-center gap-1 rounded-lg border border-[#e0c9a6] px-3 py-1.5 text-xs font-bold text-[#6b1f1f] hover:bg-white disabled:opacity-60">
            <X className="h-3.5 w-3.5" aria-hidden /> Cancel request
          </button>
        )}
      </div>

      {toPay && (
        <button
          type="button"
          onClick={() => setPaying(true)}
          className="flex items-center justify-center gap-2 self-start rounded-xl bg-gradient-to-r from-[#f47700] to-[#ff9417] px-6 py-2.5 text-sm font-bold text-white shadow-md transition-all hover:-translate-y-0.5"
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
        onDone("Online payment is paused just now. The team will contact you to collect the fee.");
        return;
      }
      const response = await openRazorpayCheckout(checkout);
      const result = await upgradesApi.verify(response);
      onDone(result.confirming ? "Your payment is being confirmed. It will show here shortly. Please do not pay again." : `Payment received. You are now ${postOf(r)}. Jai Shri Shyam!`);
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
      onDone(`Done. You are now ${postOf(r)}. Your post shows in the team, on your profile and on your card. The team will collect the fee later. Jai Shri Shyam!`);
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
        <div className="relative bg-gradient-to-br from-[#5a1414] via-[#7d2412] to-[#b5470d] px-6 pb-6 pt-6 text-white">
          <button type="button" onClick={onClose} disabled={!!busy} aria-label="Close" className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25">
            <X className="h-5 w-5" />
          </button>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#ffd66b]">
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
          <div className="flex items-end justify-between gap-3 rounded-2xl border border-[#f0dcae] bg-[#fffaf0] px-4 py-3">
            <span className="text-sm font-semibold text-[#6b4f4f]">Fee set by the team</span>
            <span className="font-serif text-2xl font-bold text-maroon">{inr(r.amount)}</span>
          </div>
          {r.adminNote && <p className="text-[13px] italic text-[#6b4f4f]">“{r.adminNote}”</p>}

          {paymentsPaused ? (
            <>
              <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-[13px] text-amber-900">
                Online payment is paused just now. You can go ahead without paying: your post starts now, and the team will collect the fee from you later.
              </p>
              <button
                type="button"
                onClick={() => void skip()}
                disabled={!!busy}
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f47700] to-[#ff9417] py-3 text-sm font-bold text-white shadow-md transition hover:brightness-105 disabled:opacity-60"
              >
                {busy === "skip" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}
                Continue without paying now
              </button>
              <button type="button" disabled className="flex cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-[#e8d7bf] py-2.5 text-sm font-bold text-[#b3a99c]">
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
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f47700] to-[#ff9417] py-3 text-sm font-bold text-white shadow-md transition hover:brightness-105 disabled:opacity-60"
              >
                {busy === "pay" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Wallet className="h-4 w-4" aria-hidden />}
                {`Pay ${inr(points ? points.payable : r.amount)}`}
              </button>
            </>
          )}
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="button" onClick={onClose} disabled={!!busy} className="text-sm font-semibold text-[#8a8580] hover:text-[#3e1815]">
            Later
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
