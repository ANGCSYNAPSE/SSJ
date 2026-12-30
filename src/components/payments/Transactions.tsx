"use client";

import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Crown, Download, Eye, FileText, HandHeart, Loader2, ReceiptText } from "lucide-react";
import DocumentPreview from "@/components/payments/DocumentPreview";
import { ACCOUNT_CHANGED } from "@/components/notifications/NotificationBell";
import { ApiError, meApi, paymentsApi, type Transaction, type Transactions as Statement } from "@/lib/api";
import { useSevas } from "@/components/seva/SevaCatalogue";
import { findSeva as usualSeva } from "@/lib/data/seva";
import { asWritten, shortDate, useCopy, useHindiWords } from "@/lib/hindi";
import { cn } from "@/lib/utils";
import { datesLabel, rangeWords } from "@/components/seva/SevaWhen";

/**
 * "My transactions": every payment the person has made, registration fee and seva alike, with what it was for, how it was
 * paid, its reference, and the receipt to view or download. The whole list can also be saved as a spreadsheet.
 */

const EN = {
  title: "My transactions",
  subtitle: "Every payment you have made, with its receipt.",
  all: "Total given",
  seva: "Seva",
  fee: "Registration fee",
  upgrade: "Membership upgrade",
  refunded: "Refunded",
  filterAll: "All",
  statement: "Download statement",
  invoice: "Fee invoice",
  view: "View receipt",
  download: "Download",
  receipt: "Receipt",
  receiptNo: "Receipt no.",
  reference: "Ref.",
  inName: "In the name of",
  noReceipt: "No receipt, as the payment did not go through.",
  empty: "No payments yet. Your registration fee and every seva you give will be listed here.",
  emptyKind: "Nothing of this kind yet.",
  more: "Show more",
  loading: "Loading your transactions…",
  failed: "Could not load your transactions.",
  retry: "Try again",
  downloadFailed: "The receipt could not be downloaded. Please try again.",
  status: { paid: "Received", failed: "Not completed", refunded: "Refunded", "part-refunded": "Partly refunded" },
  method: { online: "Online", cash: "Cash", upi: "UPI", bank: "Bank transfer", cheque: "Cheque", team: "Paid to the team", other: "Paid to the team" } as Record<string, string>,
  back: (amount: string) => `${amount} returned to you`,
};

const HI: typeof EN = {
  title: "मेरे लेन-देन",
  subtitle: "आपका हर भुगतान, रसीद के साथ।",
  all: "कुल अर्पित",
  seva: "सेवा",
  fee: "पंजीकरण शुल्क",
  upgrade: "सदस्यता उन्नयन",
  refunded: "वापस मिली राशि",
  filterAll: "सभी",
  statement: "पूरा विवरण डाउनलोड करें",
  invoice: "शुल्क का बिल",
  view: "रसीद देखें",
  download: "डाउनलोड",
  receipt: "रसीद",
  receiptNo: "रसीद संख्या",
  reference: "संदर्भ",
  inName: "किनके नाम से",
  noReceipt: "भुगतान पूरा नहीं हुआ, इसलिए रसीद नहीं है।",
  empty: "अभी कोई भुगतान नहीं है। आपका पंजीकरण शुल्क और आपकी हर सेवा यहाँ दिखाई देगी।",
  emptyKind: "इस प्रकार का अभी कुछ नहीं है।",
  more: "और दिखाएँ",
  loading: "आपके लेन-देन लाए जा रहे हैं…",
  failed: "आपके लेन-देन नहीं मिल सके।",
  retry: "फिर कोशिश करें",
  downloadFailed: "रसीद डाउनलोड नहीं हो सकी। कृपया फिर कोशिश करें।",
  status: { paid: "प्राप्त", failed: "पूरा नहीं हुआ", refunded: "वापस किया गया", "part-refunded": "आंशिक वापसी" },
  method: { online: "ऑनलाइन", cash: "नकद", upi: "यूपीआई", bank: "बैंक ट्रांसफ़र", cheque: "चेक", team: "टीम को दिया", other: "टीम को दिया" },
  back: (amount) => `${amount} आपको लौटाए गए`,
};

const STATUS_STYLE: Record<Transaction["status"], string> = {
  paid: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-700",
  refunded: "bg-gray-200 text-gray-700",
  "part-refunded": "bg-amber-100 text-amber-800",
};

const PAGE = 8;
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
type Kind = "all" | "seva" | "fee" | "upgrade";

/** What a person gave before the full list is available from the server: fee payments with receipts, and recent sevas. */
async function fromOlderServer(recent: RecentSeva[], sevaTotal: number): Promise<Statement> {
  const { history } = await paymentsApi.me();
  const fees: Transaction[] = (history ?? [])
    .filter((p) => p.status === "paid" || p.status === "failed")
    .map((p) => ({
      id: p.id,
      type: "fee",
      title: "Registration fee",
      sevaType: null,
      dedicatedTo: null,
      amount: p.amount,
      refunded: p.refunded,
      status: p.status !== "paid" ? "failed" : p.refunded <= 0 ? "paid" : p.refunded >= p.amount ? "refunded" : "part-refunded",
      method: "online",
      reference: null,
      receiptNo: p.status === "paid" ? p.receipt : null,
      date: p.paidAt ?? p.createdAt,
    }));
  const sevas: Transaction[] = recent.map((d) => ({ id: d.id, type: "seva", title: d.cause, sevaType: null, dedicatedTo: null, amount: d.amount, refunded: 0, status: "paid", method: "online", reference: null, receiptNo: null, date: d.createdAt }));
  const fee = fees.filter((p) => p.status !== "failed").reduce((sum, p) => sum + p.amount - p.refunded, 0);
  return {
    items: [...fees, ...sevas].sort((a, b) => b.date.localeCompare(a.date)),
    totals: { all: fee + sevaTotal, fee, seva: sevaTotal, refunded: fees.reduce((sum, p) => sum + p.refunded, 0) },
  };
}

/** The list as a spreadsheet. A value that a spreadsheet would run as a formula is written as plain text. */
function saveStatement(items: Transaction[]) {
  const cell = (v: unknown) => {
    const s = String(v ?? "");
    return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
  };
  const rows = [
    ["Date", "Type", "Details", "Amount (INR)", "Refunded (INR)", "Status", "Paid by", "Reference", "Receipt no"],
    ...items.map((i) => [new Date(i.date).toLocaleDateString("en-CA"), i.type === "fee" ? "Registration fee" : i.type === "upgrade" ? "Membership upgrade" : "Seva", i.title, i.amount, i.refunded, EN.status[i.status], EN.method[i.method] ?? i.method, i.reference, i.receiptNo]),
  ];
  save(new Blob([`﻿${rows.map((r) => r.map(cell).join(",")).join("\r\n")}`], { type: "text/csv;charset=utf-8" }), `Shyam-Jagat-Statement-${new Date().toLocaleDateString("en-CA")}.csv`);
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

type RecentSeva = { id: string; amount: number; cause: string; createdAt: string };
type Doc = { title: string; fileName: string; load: () => Promise<Blob> };

export default function Transactions({ recent, sevaTotal }: { recent: RecentSeva[]; sevaTotal: number }) {
  const { t, hindi } = useCopy(EN, HI);
  const { find } = useSevas();
  const [data, setData] = useState<Statement | null>(null);
  const [error, setError] = useState(false);
  const [kind, setKind] = useState<Kind>("all");
  const [count, setCount] = useState(PAGE);
  const [open, setOpen] = useState<Doc | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState(false);

  const load = useCallback(() => {
    setError(false);
    meApi
      .transactions()
      .catch((err) => {
        if (err instanceof ApiError && err.status === 404) return fromOlderServer(recent, sevaTotal);
        throw err;
      })
      .then((d) => {
        // An answer of another shape is shown as "could not load", never as a broken page.
        if (!Array.isArray(d?.items) || !d.totals) throw new Error("Unexpected answer");
        setData(d);
      })
      .catch(() => setError(true));
    // the older figures are only a stand-in, read once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load();
    // A payment or refund message arrived: the list changes on screen without a reload.
    window.addEventListener(ACCOUNT_CHANGED, load);
    return () => window.removeEventListener(ACCOUNT_CHANGED, load);
  }, [load]);

  const say = useHindiWords(data?.items.flatMap((i) => [i.type === "seva" && !find(i.sevaType) ? i.title : null, i.dedicatedTo]) ?? [], hindi);

  const titleOf = (i: Transaction) => {
    if (i.type === "fee") return t.fee;
    if (i.type === "upgrade") return `${t.upgrade}: ${i.title}`;
    const seva = find(i.sevaType);
    // the title as recorded; the seva's Hindi name when the title is just the card's own name (now or before a renaming)
    if (hindi && seva && (i.title === seva.title || i.title === usualSeva(i.sevaType)?.title)) return seva.hindi;
    return say(i.title);
  };

  const receiptOf = (i: Transaction): Doc => ({
    title: `${t.receipt} ${i.receiptNo}`,
    fileName: `Shyam-Jagat-Receipt-${i.receiptNo}`,
    load: () => (i.type === "fee" ? paymentsApi.document(i.id, "receipt") : paymentsApi.sevaReceipt(i.id)),
  });

  async function download(doc: Doc, id: string) {
    setBusy(id);
    setDownloadError(false);
    try {
      save(await doc.load(), `${doc.fileName}.pdf`);
    } catch {
      setDownloadError(true);
    } finally {
      setBusy(null);
    }
  }

  const items = data?.items.filter((i) => kind === "all" || i.type === kind) ?? [];
  const feePaid = data?.items.find((i) => i.type === "fee" && i.receiptNo);
  const button = "inline-flex items-center gap-1.5 rounded-lg border border-pf-d4af37/50 bg-white px-3 py-1.5 text-xs font-semibold text-pf-6b1f1f transition-colors hover:bg-pf-fff1d8 disabled:opacity-60";

  return (
    <section aria-label={t.title} className="rounded-2xl border border-pf-d4af37/30 bg-white shadow-sm">
      <div key={String(hindi)} {...asWritten(hindi, "p-4 sm:p-5")}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ReceiptText className="h-6 w-6 shrink-0 text-pf-e87722" aria-hidden />
            <div>
              <h3 className="font-serif text-lg font-bold text-pf-6b1f1f">{t.title}</h3>
              <p className="text-xs text-[#595656]">{t.subtitle}</p>
            </div>
          </div>
          {data && data.items.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {feePaid && (
                <button type="button" className={button} onClick={() => setOpen({ title: t.invoice, fileName: "Shyam-Jagat-Invoice", load: () => paymentsApi.document(feePaid.id, "invoice") })}>
                  <FileText className="h-3.5 w-3.5" aria-hidden /> {t.invoice}
                </button>
              )}
              <button type="button" className={button} onClick={() => saveStatement(data.items)}>
                <Download className="h-3.5 w-3.5" aria-hidden /> {t.statement}
              </button>
            </div>
          )}
        </div>

        {!data && !error && (
          <p className="mt-4 flex items-center gap-2 text-sm text-[#595656]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {t.loading}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-4 flex flex-wrap items-center gap-3 text-sm text-red-700">
            {t.failed}
            <button type="button" className={button} onClick={load}>
              {t.retry}
            </button>
          </p>
        )}

        {data && (
          <>
            {/* what has been given; the figures are keyed so that a new amount is drawn afresh */}
            <dl className={cn("mt-4 grid gap-2 sm:gap-3", data.totals.upgrade ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3")}>
              {(
                [
                  [t.all, data.totals.all],
                  [t.seva, data.totals.seva],
                  [t.fee, data.totals.fee],
                  ...(data.totals.upgrade ? ([[t.upgrade, data.totals.upgrade]] as const) : []),
                ] as const
              ).map(([label, value], i) => (
                <div key={label} className={cn("flex flex-col rounded-xl px-3 py-2.5", i === 0 ? "bg-gradient-to-br from-pf-6b1f1f to-pf-4a0e0e text-white" : "bg-[#fff8ec]")}>
                  <dt className={cn("text-[11px] leading-tight", i === 0 ? "text-pf-f9e29c" : "text-[#8a8580]")}>{label}</dt>
                  <dd key={value} className={cn("mt-auto text-base font-extrabold sm:text-xl", i > 0 && "text-pf-6b1f1f")}>
                    {rupees(value)}
                  </dd>
                </div>
              ))}
            </dl>
            {data.totals.refunded > 0 && (
              <p key={data.totals.refunded} className="mt-2 text-xs text-[#8a8580]">
                {t.refunded}: {rupees(data.totals.refunded)}
              </p>
            )}

            {data.items.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-pf-d4af37/50 px-4 py-6 text-center text-sm text-[#595656]">{t.empty}</p>
            ) : (
              <>
                <div role="group" className="mt-4 flex flex-wrap gap-2">
                  {(
                    [
                      ["all", t.filterAll],
                      ["seva", t.seva],
                      ["fee", t.fee],
                      ...(data.items.some((i) => i.type === "upgrade") ? ([["upgrade", t.upgrade]] as const) : []),
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={kind === key}
                      onClick={() => {
                        setKind(key);
                        setCount(PAGE);
                      }}
                      className={cn("rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors", kind === key ? "border-pf-e47105 bg-pf-e47105 text-white" : "border-pf-e0b94f/60 text-pf-6b1f1f hover:bg-pf-fff1d8")}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {downloadError && (
                  <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                    {t.downloadFailed}
                  </p>
                )}
                {items.length === 0 ? (
                  <p className="mt-4 text-sm text-[#8a8580]">{t.emptyKind}</p>
                ) : (
                  <ul key={kind} className="mt-2 divide-y divide-pf-d4af37/20">
                    {items.slice(0, count).map((i) => {
                      const Icon = i.type === "fee" ? BadgeCheck : i.type === "upgrade" ? Crown : HandHeart;
                      return (
                        <li key={`${i.type}-${i.id}`} className="py-3.5">
                          <div className="flex items-start gap-3">
                            <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full", i.type === "fee" ? "bg-[#fdecec] text-pf-6b1f1f" : "bg-pf-fff1d8 text-pf-e47105")}>
                              <Icon className="h-5 w-5" aria-hidden />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-3">
                                <p key={titleOf(i)} className="min-w-0 break-words text-sm font-bold text-pf-3e1815">
                                  {titleOf(i)}
                                </p>
                                <p key={i.amount} className={cn("shrink-0 text-base font-extrabold", i.status === "failed" ? "text-[#a8a29c] line-through" : "text-pf-6b1f1f")}>
                                  {rupees(i.amount)}
                                </p>
                              </div>
                              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#7a746e]">
                                <span>{shortDate(i.date, hindi)}</span>
                                <span aria-hidden>·</span>
                                <span>{t.method[i.method] ?? t.method.other}</span>
                                <span key={i.status} className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", STATUS_STYLE[i.status])}>
                                  {t.status[i.status]}
                                </span>
                              </p>
                              {i.sevaDay && (
                                <p className={cn("mt-1.5 inline-flex flex-wrap items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold", i.sevaDay.scheduled ? "bg-[#eaf7ee] text-[#1e7b3a]" : "bg-[#fff4dc] text-[#8a5a00]")}>
                                  {`${i.sevaDay.scheduled ? "Scheduled" : "Asked for"}: ${datesLabel(i.sevaDay.dates?.length ? i.sevaDay.dates : [i.sevaDay.date])}, ${rangeWords(i.sevaDay.time).toLowerCase()}${i.sevaDay.time !== "any" ? " IST" : ""}`}
                                  {!i.sevaDay.scheduled && <span className="font-normal">{"· the team will confirm"}</span>}
                                </p>
                              )}
                              {i.sevaDay?.note && <p className="mt-1 text-xs text-[#5c5650]">{i.sevaDay.note}</p>}
                              {i.dedicatedTo && (
                                <p key={say(i.dedicatedTo)} className="mt-1 text-xs text-[#7a746e]">
                                  {t.inName}: {say(i.dedicatedTo)}
                                </p>
                              )}
                              {i.receiptNo && (
                                <p className="mt-1 break-all text-[11px] text-[#9a948e]">
                                  {t.receiptNo} {i.receiptNo}
                                  {i.reference ? ` · ${t.reference} ${i.reference}` : ""}
                                </p>
                              )}
                              {i.refunded > 0 && <p className="mt-1 text-xs font-semibold text-amber-700">{t.back(rupees(i.refunded))}</p>}
                              {i.status === "failed" && <p className="mt-1 text-[11px] text-[#9a948e]">{t.noReceipt}</p>}
                              {i.receiptNo && (
                                <div className="mt-2 flex flex-wrap gap-2">
                                  <button type="button" className={button} onClick={() => setOpen(receiptOf(i))}>
                                    <Eye className="h-3.5 w-3.5" aria-hidden /> {t.view}
                                  </button>
                                  <button type="button" className={button} disabled={busy === i.id} onClick={() => download(receiptOf(i), i.id)} aria-label={`${t.download} ${i.receiptNo}`}>
                                    {busy === i.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Download className="h-3.5 w-3.5" aria-hidden />}
                                    {t.download}
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {items.length > count && (
                  <button type="button" onClick={() => setCount((n) => n + PAGE)} className={cn(button, "mt-2 w-full justify-center py-2")}>
                    {t.more}
                  </button>
                )}
              </>
            )}
          </>
        )}
      </div>

      {open && <DocumentPreview title={open.title} fileName={open.fileName} load={open.load} onClose={() => setOpen(null)} />}
    </section>
  );
}
