import { asDesign, drawSheet, type CertificateDesign, type SheetContent } from "@/lib/certificate";
import type { CertificateWords, VerifiedCertificate } from "@/lib/api";

/**
 * A numbered certificate (an event, a team appointment, seva, membership...) turned into what is written on it, in one
 * language. The person's name is never respelled: in another language it is the spelling they saved for that language, and
 * otherwise their name as it is. A language the type has no words for uses English.
 */

/** The fixed words around the type's own, in the languages the site knows; any other language uses English for these. */
const FRAME: Record<string, { chant: string; couplet: string; date: string; number: string; seal: [string, string]; teams: Record<string, string> }> = {
  en: {
    chant: "॥ जय श्री श्याम ॥",
    couplet: "॥ हारे का सहारा, बाबा श्याम हमारा ॥",
    date: "Date of issue",
    number: "Certificate No.",
    seal: ["JAI SHREE", "SHYAM"],
    teams: { management: "Management Team", national: "National Team", international: "International Team" },
  },
  hi: {
    chant: "॥ जय श्री श्याम ॥",
    couplet: "॥ हारे का सहारा, बाबा श्याम हमारा ॥",
    date: "जारी करने की तिथि",
    number: "प्रमाणपत्र क्रमांक",
    seal: ["जय श्री", "श्याम"],
    teams: { management: "प्रबंधन टीम", national: "राष्ट्रीय टीम", international: "अंतरराष्ट्रीय टीम" },
  },
};

/** The languages this certificate can be shown in: English, and those its type has words for. */
export function languagesOf(certificate: VerifiedCertificate) {
  const list = certificate.languages.filter((l) => l.code === "en" || certificate.texts[l.code]?.title);
  return list.length ? list : [{ code: "en", name: "English" }];
}

/** The language to open in: the one asked for if it has words, else the one it was issued in, else English. */
export function startLanguage(certificate: VerifiedCertificate, wanted?: string | null) {
  const codes = languagesOf(certificate).map((l) => l.code);
  if (wanted && codes.includes(wanted)) return wanted;
  return codes.includes(certificate.lang) ? certificate.lang : "en";
}

export const dateFor = (iso: string | null | undefined, lang: string) => {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return date.toLocaleDateString(lang === "en" ? "en-IN" : `${lang}-IN`, { day: "numeric", month: "long", year: "numeric" });
  } catch {
    return date.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  }
};

/** Fills {title}, {date}, {designation}, {place}, {team} and {count}; an unknown {word} is left out. */
function fill(template: string, values: Record<string, string>) {
  return template
    .replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "")
    .replace(/\s+([,.।])/g, "$1")
    .replace(/,(\s*,)+/g, ",")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function nameIn(certificate: Pick<VerifiedCertificate, "holder" | "holderNames">, lang: string) {
  return (lang !== "en" && certificate.holderNames?.[lang]?.trim()) || certificate.holder;
}

export function sheetFor(certificate: VerifiedCertificate, lang: string): SheetContent {
  const frame = FRAME[lang] ?? FRAME.en;
  const words: CertificateWords = certificate.texts[lang]?.title ? certificate.texts[lang] : (certificate.texts.en ?? { title: "CERTIFICATE", subtitle: "", presented: "", body: "{title}" });
  const d = certificate.detail;
  const values: Record<string, string> = {
    title: d.titles?.[lang] || certificate.title,
    date: dateFor(d.date ?? certificate.issuedAt, lang),
    designation: d.designation ?? "",
    place: d.place ?? d.eventPlace ?? "",
    team: d.team ? (d.teamNames?.[lang] ?? d.teamNames?.en ?? frame.teams[d.team] ?? FRAME.en.teams[d.team] ?? d.team) : "",
    count: d.count != null ? String(d.count) : "",
  };
  const look = certificate.template;
  return {
    chant: frame.chant,
    couplet: frame.couplet,
    seal: frame.seal,
    title: fill(words.title, values),
    subtitle: fill(words.subtitle ?? "", values),
    presented: fill(words.presented ?? "", values),
    body: fill(words.body ?? "", values),
    name: nameIn(certificate, lang),
    date: [dateFor(certificate.issuedAt, lang), frame.date],
    number: [certificate.number, frame.number],
    signatories: (look.signatories ?? []).map((s) => ({
      name: s.name[lang] || s.name.en || "",
      title: s.title[lang] || s.title.en || "",
      signatureUrl: s.signatureUrl ?? null,
    })),
    qr: look.showQr ? certificate.verifyUrl : null,
    backgroundUrl: look.backgroundUrl,
    logoUrl: look.logoUrl,
    showLogo: look.showLogo,
    showSeal: look.showSeal,
  };
}

export const designOf = (certificate: VerifiedCertificate): CertificateDesign => asDesign(certificate.template.design);

/** Draws a numbered certificate in a language. At `scale` 1 it is the full printing size. */
export const drawIssued = (certificate: VerifiedCertificate, lang: string, scale = 1) => drawSheet(sheetFor(certificate, lang), designOf(certificate), scale);
