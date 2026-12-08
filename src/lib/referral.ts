/**
 * The referral code a new person arrived with (from a link such as /signup?ref=SJAB12CD) or typed on the signup form. It is
 * kept in the browser for a month, so it is still there if they look around the site first and register later.
 */
const KEY = "ssj-referral";
const KEEP_MS = 30 * 24 * 60 * 60 * 1000;

/** Codes are 4 to 20 letters and numbers (a name, a mobile number...). */
export const tidyCode = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
export const MIN_CODE = 4;


// Also held in memory, for browsers that refuse storage.
let held = "";

export const referralStore = {
  get(): string {
    try {
      const saved = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as { code?: string; at?: number } | null;
      if (saved?.code && Date.now() - (saved.at ?? 0) < KEEP_MS) return saved.code;
    } catch {
      return held;
    }
    return held;
  },
  set(code: string) {
    held = tidyCode(code);
    try {
      if (held) window.localStorage.setItem(KEY, JSON.stringify({ code: held, at: Date.now() }));
      else window.localStorage.removeItem(KEY);
    } catch {
      /* storage blocked: the memory copy serves */
    }
  },
};

/** The code in this page's address (?ref=...), kept for later; "" when there is none. */
export function captureFromUrl(): string {
  if (typeof window === "undefined") return "";
  const code = tidyCode(new URLSearchParams(window.location.search).get("ref") ?? "");
  if (code.length >= MIN_CODE) referralStore.set(code);
  return code.length >= MIN_CODE ? code : "";
}
