"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Download, EyeOff, Link2, Loader2, Lock, Printer, Share2 } from "lucide-react";
import { ApiError, cardApi, overviewApi, type MemberCardData, type MyCard } from "@/lib/api";
import { CardPair, downloadCardPicture, downloadCardPrint, shareCard } from "@/components/card/MemberCard";
import HangingCards from "@/components/card/HangingCards";
import { Mandala } from "@/components/seva/DharmaIcons";
import { siteOrigin } from "@/lib/constants";
import { asWritten, useCopy } from "@/lib/hindi";
import { cn } from "@/lib/utils";

const EN = {
  title: "My Membership Card",
  shared: "Shared: anyone with your link or QR code can see your card.",
  private: "Private: only you can see it. Turn sharing on to get a link and QR code.",
  logo: "Your QR code carries the Shyam Jagat Foundation logo in its centre.",
  makePrivate: "Make it private",
  turnOn: "Turn on sharing",
  lockedTitle: "The QR code and the link do not open yet.",
  lockedText: "Sharing is off, so the QR code shows nothing.",
  fill: "To fill your card, add:",
  photo: "your photo",
  city: "your city",
  address: "your address",
  addThese: "Add these details",
  showContact: "Show my phone, email and address to people I share with",
  showContactText: "Printed cards always show them. Turn on to show them online too.",
  print: "PDF",
  picture: "Picture",
  share: "Share",
  open: "Open my card page",
  nowShared: "Your card can now be shared.",
  nowPrivate: "Your card is private again.",
  contactOn: "Your phone and email now show on your card.",
  contactOff: "Your phone and email are hidden from your card.",
  pdfSaved: "Your card is saved as a PDF (front and back). Attach it in WhatsApp or any app to share.",
  noSave: "Could not save the card. Please try again.",
  noChange: "Could not change this. Please try again.",
  noLoad: "Could not load your card.",
};

const HI: typeof EN = {
  title: "मेरा सदस्यता कार्ड",
  shared: "साझा: आपके लिंक या क्यूआर कोड से कोई भी आपका कार्ड देख सकता है।",
  private: "निजी: केवल आप देख सकते हैं। लिंक और क्यूआर कोड के लिए साझा करना चालू करें।",
  logo: "आपके क्यूआर कोड के बीच में श्याम जगत फाउंडेशन का चिह्न है।",
  makePrivate: "निजी करें",
  turnOn: "साझा करना चालू करें",
  lockedTitle: "क्यूआर कोड और लिंक अभी नहीं खुलते।",
  lockedText: "साझा करना बंद रहने पर इसे स्कैन करने वाले को कुछ नहीं दिखता। चालू करते ही कार्ड उनके लिए खुल जाएगा।",
  fill: "कार्ड पूरा करने के लिए जोड़ें:",
  photo: "आपकी फ़ोटो",
  city: "आपका शहर",
  address: "आपका पता",
  addThese: "ये विवरण जोड़ें",
  showContact: "जिनसे साझा करूँ, उन्हें मेरा फ़ोन, ईमेल और पता दिखाएँ",
  showContactText: "प्रिंट कार्ड पर ये हमेशा रहते हैं। ऑनलाइन भी दिखाने के लिए चालू करें।",
  print: "पीडीएफ़",
  picture: "चित्र",
  share: "साझा करें",
  open: "मेरा कार्ड पेज खोलें",
  nowShared: "अब आपका कार्ड साझा किया जा सकता है।",
  nowPrivate: "आपका कार्ड फिर से निजी है।",
  contactOn: "अब आपका फ़ोन और ईमेल कार्ड पर दिखेंगे।",
  contactOff: "आपका फ़ोन और ईमेल कार्ड से छिपा दिए गए हैं।",
  pdfSaved: "आपका कार्ड पीडीएफ़ (आगे और पीछे) में सहेज लिया गया है। साझा करने के लिए इसे व्हाट्सऐप या किसी भी ऐप में जोड़ें।",
  noSave: "कार्ड सहेजा नहीं जा सका। कृपया फिर प्रयास करें।",
  noChange: "यह बदला नहीं जा सका। कृपया फिर प्रयास करें।",
  noLoad: "आपका कार्ड नहीं खुल सका।",
};

/**
 * The person's own digital card on their profile: the card hangs from a rail by its cords, with its QR code on the back, and the
 * switch that makes it shareable. While sharing is off, the card's link opens nothing for anyone else, and the QR says so. Once
 * on, they can share the link or save the card as a picture.
 *
 * The link is built from the address of the site the person is on, so the QR and the link always open this site's own card page.
 */
export default function DigitalCardSection({ syncKey, onEdit, aside }: { syncKey?: string; onEdit?: () => void; /** a small box beside the heading, in the same frame (the registration fee) */ aside?: ReactNode }) {
  const [data, setData] = useState<MyCard | null>(null);
  const [postUntil, setPostUntil] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [busy, setBusy] = useState(false);
  // Messages are kept as keys, so they follow the language; a sentence from the server is shown as it came.
  const [message, setMessage] = useState<{ kind: "error" | "info"; key?: keyof typeof EN; text?: string } | null>(null);
  const { t, hindi } = useCopy(EN, HI);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOrigin(siteOrigin());
    cardApi
      .me()
      .then(setData)
      .catch(() => setMessage({ kind: "error", key: "noLoad" }));
    // the card's "Valid up to" also counts the term of a post in a team
    overviewApi
      .get()
      .then((o) => setPostUntil(o.team.filter((a) => a.status === "approved" && a.validUntil).map((a) => a.validUntil as string).sort().at(-1) ?? null))
      .catch(() => undefined);
  }, []);

  // The page says something on the card changed (name, photo, links...): fetch the card again so it matches at once.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    cardApi
      .me()
      .then(setData)
      .catch(() => undefined);
  }, [syncKey]);

  async function setSharing(enabled: boolean) {
    setBusy(true);
    setMessage(null);
    try {
      setData(await cardApi.update({ enabled }));
      setMessage({ kind: "info", key: enabled ? "nowShared" : "nowPrivate" });
    } catch (err) {
      setMessage(err instanceof ApiError && !hindi ? { kind: "error", text: err.message } : { kind: "error", key: "noChange" });
    } finally {
      setBusy(false);
    }
  }

  async function setShowContact(showContact: boolean) {
    setBusy(true);
    setMessage(null);
    try {
      setData(await cardApi.update({ showContact }));
      setMessage({ kind: "info", key: showContact ? "contactOn" : "contactOff" });
    } catch (err) {
      setMessage(err instanceof ApiError && !hindi ? { kind: "error", text: err.message } : { kind: "error", key: "noChange" });
    } finally {
      setBusy(false);
    }
  }

  const said = message ? (message.key ? t[message.key] : message.text) : null;
  if (!data) return message ? <p key={said} {...asWritten(hindi, "text-sm text-red-600")}>{said}</p> : null;

  const card: MemberCardData = { ...data.card, postUntil };
  const link = `${origin || new URL(data.url).origin}/card/${data.card.code}`;
  // What the card could still show, if the person added it.
  const missing = [
    !data.card.photoUrl && t.photo,
    !data.card.location && t.city,
    data.card.devoteeId && !data.card.address && t.address,
  ].filter(Boolean) as string[];

  async function share() {
    setBusy(true);
    try {
      const result = await shareCard(exportRef.current, data!.card.name);
      if (result === "saved") setMessage({ kind: "info", key: "pdfSaved" });
      else if (result === "failed") setMessage({ kind: "error", key: "noSave" });
    } finally {
      setBusy(false);
    }
  }

  async function save(as: "picture" | "print") {
    if (!exportRef.current) return;
    setBusy(true);
    try {
      await (as === "print" ? downloadCardPrint : downloadCardPicture)(exportRef.current, data!.card.name);
    } catch {
      setMessage({ kind: "error", key: "noSave" });
    } finally {
      setBusy(false);
    }
  }

  const small = (tone: string) => cn("flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-all hover:-translate-y-0.5 disabled:opacity-60", tone);

  const shareButton = (
    <button
      type="button"
      onClick={() => setSharing(!data.enabled)}
      disabled={busy}
      className={cn("flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-all hover:-translate-y-0.5 disabled:opacity-60", data.enabled ? "border border-pf-d4af37/60 bg-white text-pf-6b1f1f hover:bg-[#fff8ec]" : "bg-gradient-to-r from-pf-f47700 to-pf-ff9417 text-white shadow-[0_6px_14px_rgb(var(--pf-f47700,244_119_0)/0.3)]")}
    >
      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : data.enabled ? <EyeOff className="h-3.5 w-3.5" aria-hidden /> : <Share2 className="h-3.5 w-3.5" aria-hidden />}
      <span>{data.enabled ? t.makePrivate : t.turnOn}</span>
    </button>
  );

  return (
    <section key={`${hindi}-${data.enabled}-${missing.join()}`} {...asWritten(hindi, "relative isolate overflow-hidden rounded-[28px] border border-pf-e0b94f/40 bg-gradient-to-br from-[#fffdf8] via-pf-fff7e6 to-pf-fdecc8 p-4 shadow-[0_16px_40px_rgb(var(--pf-6b1f1f,107_31_31)/0.08)] sm:p-5")}>
      <span aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-pf-e47105 via-pf-ffd04f to-pf-e47105" />
      <Mandala className="gs-spin-slow pointer-events-none absolute -right-24 -top-24 -z-10 h-[360px] w-[360px] text-pf-e47105/15" />
      <Mandala petals={12} className="hl-spin-rev pointer-events-none absolute -bottom-28 -left-24 -z-10 h-[300px] w-[300px] text-pf-c2570c/10" />

      {/* the top: the title and what sharing means on the left, the small actions on the right */}
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h2 className="font-serif text-xl font-bold text-pf-6b1f1f sm:text-2xl">{t.title}</h2>
          <p className="mt-0.5 flex items-start gap-1.5 text-[13px] leading-snug text-[#595656]">
            {!data.enabled && <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden />}
            {data.enabled ? t.shared : t.private}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => save("print")} disabled={busy} className={small("bg-pf-6b1f1f text-white shadow-sm")}>
            <Printer className="h-3.5 w-3.5" aria-hidden />
            {t.print}
          </button>
          <button type="button" onClick={() => save("picture")} disabled={busy} className={small("border border-pf-e47105/70 bg-white text-pf-e47105 hover:bg-[#fff3e6]")}>
            <Download className="h-3.5 w-3.5" aria-hidden />
            {t.picture}
          </button>
          <button type="button" onClick={share} disabled={busy} className={small("bg-pf-e47105 text-white shadow-sm")}>
            <Share2 className="h-3.5 w-3.5" aria-hidden />
            {t.share}
          </button>
          {data.enabled && (
            <>
              <a href={link} target="_blank" rel="noopener noreferrer" title={t.open} aria-label={t.open} className={small("border border-pf-e0b94f/60 bg-white text-pf-e47105 hover:bg-[#fff8ec]")}>
                <Link2 className="h-3.5 w-3.5" aria-hidden />
              </a>
            </>
          )}
          {shareButton}
        </div>
      </div>
      {aside && <div className="mt-3">{aside}</div>}
      {message && <p key={said} className={cn("mt-2 text-[13px]", message.kind === "error" ? "text-red-600" : "text-green-700")}>{said}</p>}

      {missing.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-pf-e0b94f/50 bg-white/80 px-3 py-1.5 text-[13px] text-pf-3e1815">
          <p>
            {`${t.fill} `}
            <strong>{missing.join(", ")}</strong>
            {"."}
          </p>
          {onEdit && (
            <button type="button" onClick={onEdit} className="rounded-lg bg-pf-e47105 px-3 py-1.5 text-xs font-bold text-white transition-opacity hover:opacity-90">
              {t.addThese}
            </button>
          )}
        </div>
      )}

      {data.showContact !== undefined && (
        <label className="mt-2.5 flex w-fit cursor-pointer items-center gap-2 px-1 text-[12.5px] text-pf-3e1815" title={t.showContactText}>
          <input type="checkbox" checked={data.showContact} disabled={busy} onChange={(e) => setShowContact(e.target.checked)} className="h-4 w-4 shrink-0 accent-pf-e47105" />
          <strong className="font-semibold">{t.showContact}</strong>
        </label>
      )}

      {/* the card, hanging from its rail */}
      <div className="mt-3 rounded-3xl bg-gradient-to-b from-pf-f7e7c6/70 to-pf-fbf1da/60 -mx-3 px-2 pb-5 pt-3 shadow-[inset_0_2px_16px_rgb(var(--pf-6b1f1f,107_31_31)/0.08)] sm:mx-0 sm:px-5">
        <HangingCards card={card} url={link} locked={!data.enabled} />
      </div>


      {/* Kept off-screen: the picture that "Save as picture" downloads. */}
      <div aria-hidden style={{ position: "fixed", left: -10000, top: 0 }}>
        <div ref={exportRef}>
          <CardPair card={card} url={link} />
        </div>
      </div>
    </section>
  );
}
