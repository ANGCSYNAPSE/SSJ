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

/**
 * Hindi spellings of `texts`. Returns a function giving the Hindi for a text, or the text itself while it is not known yet
 * (or when Hindi is off, or the translation is blocked).
 */
export function useHindiWords(texts: readonly (string | null | undefined)[], on: boolean) {
  const [found, setFound] = useState(0);
  const wanted = JSON.stringify([...new Set(texts.filter((t): t is string => Boolean(t) && LATIN.test(t as string)))]);

  useEffect(() => {
    if (!on) return;
    const update = () => setFound((n) => n + 1);
    listeners.add(update);
    askFor(JSON.parse(wanted) as string[]);
    update(); // some may be known already
    return () => void listeners.delete(update);
  }, [wanted, on]);

  return useMemo(
    () => (text: string) => (on ? (spelled.get(text) ?? text) : text),
    // `found` makes a new function (and so a new picture of the card or certificate) when more spellings arrive.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [on, found],
  );
}
