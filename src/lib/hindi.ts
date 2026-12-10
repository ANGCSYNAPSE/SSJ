"use client";

/**
 * Showing the account, the membership card, the certificate and the referrals fully in Hindi.
 *
 * Their fixed words are written here by hand in both languages and kept out of the automatic translation, so they read well
 * and change the moment the data changes. A person's own words (name, city, address) cannot be written beforehand: their
 * Hindi spelling is borrowed from the page translation, by letting it translate an unseen copy of them.
 */
import { useEffect, useMemo, useState } from "react";
import { useLocale } from "@/lib/useLocale";

/** Whether the visitor is reading the site in Hindi. */
export const useHindi = () => useLocale() === "hi";

/** Put on an element whose words are already in the reader's language, so the translation leaves them alone. */
export const asWritten = (on: boolean, className = "") => (on ? { className: `notranslate ${className}`.trim(), translate: "no" as const } : { className });

/** One block of fixed words in both languages: `t` is the one to show. */
export function useCopy<T>(english: T, hindi: T) {
  const on = useHindi();
  return { t: on ? hindi : english, hindi: on };
}

const KINDS: Record<string, string> = {
  Member: "सदस्य",
  Volunteer: "स्वयंसेवक",
  Devotee: "भक्त",
  Artist: "कलाकार",
  Dancer: "नृत्य कलाकार",
  Musician: "संगीतकार",
  Temple: "मंदिर",
  Dharamshala: "धर्मशाला",
  Mandal: "मंडल",
};

/** What a person is on Shyam Jagat Foundation, in the reader's language. */
export const kindName = (kind: string, hindi: boolean) => (hindi ? (KINDS[kind] ?? kind) : kind);

export const shortDate = (iso: string, hindi: boolean) => new Date(iso).toLocaleDateString(hindi ? "hi-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" });

const LATIN = /[A-Za-z]/;
const DEVANAGARI = /[ऀ-ॿ]/;

/* ───────── Names in Hindi, without the page translation ───────── */

// longest first, so "chh" is read before "ch" and "c"
const CONSONANTS: [string, string][] = (
  [
    ["chh", "छ"], ["ksh", "क्ष"], ["shr", "श्र"], ["kh", "ख"], ["gh", "घ"], ["ch", "च"], ["jh", "झ"], ["th", "थ"], ["dh", "ध"], ["ph", "फ"],
    ["bh", "भ"], ["sh", "श"], ["gy", "ज्ञ"], ["tr", "त्र"], ["k", "क"], ["g", "ग"], ["c", "क"], ["j", "ज"], ["t", "त"], ["d", "द"], ["n", "न"],
    ["p", "प"], ["b", "ब"], ["m", "म"], ["y", "य"], ["r", "र"], ["l", "ल"], ["v", "व"], ["w", "व"], ["s", "स"], ["h", "ह"], ["f", "फ़"],
    ["z", "ज़"], ["q", "क"], ["x", "क्स"],
  ] as [string, string][]
).sort((a, b) => b[0].length - a[0].length);
// common words of names, spelled as people write them
const NAME_WORDS: Record<string, string> = {
  dr: "डॉ", mr: "श्री", shri: "श्री", sri: "श्री", mrs: "श्रीमती", smt: "श्रीमती", ms: "सुश्री", ji: "जी",
  singh: "सिंह", kumar: "कुमार", kumari: "कुमारी", devi: "देवी", lal: "लाल", ram: "राम", shyam: "श्याम", krishna: "कृष्ण",
  puneet: "पुनीत", punit: "पुनीत", aggarwaal: "अग्रवाल", agarwaal: "अग्रवाल",
  radha: "राधा", agarwal: "अग्रवाल", aggarwal: "अग्रवाल", agrawal: "अग्रवाल", gupta: "गुप्ता", verma: "वर्मा", sharma: "शर्मा",
  jain: "जैन", yadav: "यादव", chauhan: "चौहान", thakur: "ठाकुर", mishra: "मिश्रा", pandey: "पांडे", joshi: "जोशी", rawat: "रावत",
  gyan: "ज्ञान", baba: "बाबा", jagat: "जगत", khatu: "खाटू", prakash: "प्रकाश", chand: "चंद", prasad: "प्रसाद", nath: "नाथ", rani: "रानी",
};
// [Latin, letter on its own, sign after a consonant]
const VOWELS: [string, string, string][] = [
  ["aa", "आ", "ा"], ["ai", "ऐ", "ै"], ["au", "औ", "ौ"], ["ee", "ई", "ी"], ["ii", "ई", "ी"], ["oo", "ऊ", "ू"], ["ou", "औ", "ौ"],
  ["a", "अ", ""], ["i", "इ", "ि"], ["u", "उ", "ु"], ["e", "ए", "े"], ["o", "ओ", "ो"],
];

/**
 * A Latin name written in Devanagari by its sounds ("Gitesh Negi" → "गितेश नेगी", "Shyam" → "श्याम"). It is a good guess,
 * not a dictionary: used where the page translation is not running (a certificate set to Hindi on an English page), and only
 * until the translation's own spelling arrives.
 */
export function namesInHindi(text: string): string {
  return text.replace(/[A-Za-z]+/g, (raw) => {
    const w = raw.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(NAME_WORDS, w)) return NAME_WORDS[w];
    let out = "";
    let i = 0;
    let afterConsonant = false;
    while (i < w.length) {
      const vowel = VOWELS.find(([l]) => w.startsWith(l, i));
      if (vowel) {
        let [latin, alone, sign] = vowel;
        const end = i + latin.length >= w.length;
        // a name that ends in -a, -i or -u is said long: Sharma, Negi, Guru
        if (end && afterConsonant && latin === "a" && w.length > 3) sign = "ा";
        if (end && afterConsonant && latin === "i") sign = "ी";
        if (end && afterConsonant && latin === "u") sign = "ू";
        // after a joined "y" the a is long: Shyam → श्याम, Gyan → ग्यान
        if (afterConsonant && latin === "a" && out.endsWith("्य")) sign = "ा";
        out += afterConsonant ? sign : alone;
        afterConsonant = false;
        i += latin.length;
        continue;
      }
      const consonant = CONSONANTS.find(([l]) => w.startsWith(l, i));
      if (!consonant) {
        out += raw[i];
        afterConsonant = false;
        i += 1;
        continue;
      }
      const [latin, letter] = consonant;
      const next = i + latin.length;
      const nextIsConsonant = next < w.length && !VOWELS.some(([l]) => w.startsWith(l, next)) && /[a-z]/.test(w[next]);
      // n or m before another consonant is a nasal mark: Sanjay → संजय, Shambhu → शंभू
      if ((latin === "n" || latin === "m") && nextIsConsonant && !afterConsonant && out) {
        out += "ं";
        i = next;
        continue;
      }
      if (afterConsonant) out += "्";
      out += letter;
      afterConsonant = true;
      i = next;
    }
    return out;
  });
}
// Remembered for the visit, so a name is only asked for once. Everyone showing words is told when a new spelling arrives,
// whichever of them asked for it (the card is drawn several times over, and each copy must change).
const spelled = new Map<string, string>();
const listeners = new Set<() => void>();

/** The words still waiting for their Hindi, each with the copies of it set out for the translation. */
const waiting = new Map<string, HTMLElement[]>();
const batches = new Set<HTMLElement>();
let observer: MutationObserver | null = null;
let timer = 0;
const RETRY_MS = 3000;
const SLOWEST_MS = 24000;
/** Copies of one word kept in front of the translation at a time: the older ones make way. */
const COPIES = 4;
/** After this many tries the translation is taken to be unavailable, and the words stay as typed. */
const TRIES = 30;
let tries = 0;

/**
 * Sets words out, unseen, for the translation to rewrite. The translation only attends to words that are within the window,
 * so they are laid over the page, fully see-through and behind it, rather than moved off the screen. Made outside React,
 * since the translation rewrites what is inside and nothing else may depend on these elements.
 */
function setOut(texts: string[]) {
  const batch = document.createElement("div");
  batch.setAttribute("aria-hidden", "true");
  batch.style.cssText = "position:fixed;left:0;top:0;width:100%;max-height:100%;overflow:hidden;opacity:0;pointer-events:none;z-index:-1";
  for (const text of texts) {
    const line = batch.appendChild(document.createElement("div"));
    line.appendChild(document.createElement("span")).textContent = text;
    waiting.set(text, [...(waiting.get(text) ?? []), line]);
  }
  observer ??= new MutationObserver(collect);
  observer.observe(batch, { childList: true, subtree: true, characterData: true });
  batches.add(batch);
  document.body.appendChild(batch);
}

function collect() {
  let news = false;
  waiting.forEach((lines, text) => {
    const hindi = lines.map((line) => line.textContent?.trim() ?? "").find((now) => now && now !== text && DEVANAGARI.test(now));
    if (!hindi) return;
    spelled.set(text, hindi);
    lines.forEach((line) => line.remove());
    waiting.delete(text);
    news = true;
  });
  batches.forEach((batch) => {
    if (batch.childElementCount > 0) return;
    batch.remove();
    batches.delete(batch);
  });
  if (waiting.size === 0) {
    window.clearTimeout(timer);
    observer?.disconnect();
    observer = null;
  }
  if (news) listeners.forEach((tell) => tell());
}

/**
 * The translation passes over words that appear while it is busy or resting (it rests while the page is not being drawn),
 * so a new copy is set out, less often as time goes on. Recent copies stay: one of them may only be taking long.
 */
function again() {
  collect();
  if (waiting.size === 0 || tries >= TRIES) return;
  if (!document.hidden) {
    tries += 1;
    waiting.forEach((lines) => {
      while (lines.length >= COPIES) lines.shift()?.remove();
    });
    setOut([...waiting.keys()]);
    collect(); // also clears away sets that are now empty
  }
  timer = window.setTimeout(again, Math.min(SLOWEST_MS, RETRY_MS * Math.max(1, tries - 3)));
}

function askFor(texts: string[]) {
  const unknown = texts.filter((t) => !spelled.has(t) && !waiting.has(t));
  if (unknown.length === 0) return;
  setOut(unknown);
  tries = 0;
  window.clearTimeout(timer);
  timer = window.setTimeout(again, RETRY_MS);
}

/** Personal names follow their written sounds and never go through sentence translation. */
export function displayPersonName(name: string, hindi: boolean): string {
  return hindi ? namesInHindi(name) : name;
}

function hasKnownSpelling(text: string) {
  const words = text.match(/[A-Za-z]+/g);
  return Boolean(words?.length && words.every((word) => Object.prototype.hasOwnProperty.call(NAME_WORDS, word.toLowerCase())));
}

/**
 * Use the known Hindi spelling when available. For other names, use the page translation with a phonetic fallback.
 */
export function useHindiWords(texts: readonly (string | null | undefined)[], on: boolean) {
  const [found, setFound] = useState(0);
  const wanted = JSON.stringify([...new Set(texts.filter((t): t is string => Boolean(t) && LATIN.test(t as string) && !hasKnownSpelling(t as string)))]);

  useEffect(() => {
    if (!on) return;
    const update = () => setFound((n) => n + 1);
    listeners.add(update);
    askFor(JSON.parse(wanted) as string[]);
    update(); // some may be known already
    return () => void listeners.delete(update);
  }, [wanted, on]);

  return useMemo(
    () => (text: string) => {
      if (!on || !LATIN.test(text)) return text;
      if (hasKnownSpelling(text)) return namesInHindi(text);
      return spelled.get(text) ?? namesInHindi(text);
    },
    // `found` makes a new function (and so a new picture of the card or certificate) when more spellings arrive.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [on, found],
  );
}
