import { siteOrigin } from "@/lib/constants";

/**
 * The referral code a new person arrived with (from a link such as shyamjagat.com/sjab12cd, which opens /signup?ref=SJAB12CD) or typed on the signup form. It is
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

/**
 * The website's own pages that a code could be spelt like. Such a code would open the page instead, so its link keeps the
 * long form. (Pages with a hyphen or a longer address can never be a code.) Add a new one-word page here.
 */
const PAGES = new Set(["aarti", "about", "admin", "api", "artists", "blog", "card", "certificate", "certificates", "contact", "dharamshala", "donation", "events", "initiatives", "login", "mandir", "notifications", "organisations", "privacy", "profile", "register", "services", "seva", "signup", "team", "terms"]);

/** A code as it stands in a short link: "DRPUNEETAGGARWAL" -> "/drpuneetaggarwal" (app/[code] opens the sign-up page with it). */
export const referralPath = (code: string) => {
  const short = tidyCode(code).toLowerCase();
  return short.length < MIN_CODE || PAGES.has(short) ? `/signup?ref=${code}` : `/${short}`;
};

/** The whole link to share: https://shyamjagat.com/drpuneetaggarwal. The plain domain leads to the www one by itself. */
export const referralLink = (code: string) => `${siteOrigin().replace(/^(https?:\/\/)www\./i, "$1")}${referralPath(code)}`;

/** The same link as it is shown: shyamjagat.com/drpuneetaggarwal. */
export const referralLinkText = (code: string) => referralLink(code).replace(/^https?:\/\//i, "");

/** The code in this page's address (?ref=...), kept for later; "" when there is none. */
export function captureFromUrl(): string {
  if (typeof window === "undefined") return "";
  const code = tidyCode(new URLSearchParams(window.location.search).get("ref") ?? "");
  if (code.length >= MIN_CODE) referralStore.set(code);
  return code.length >= MIN_CODE ? code : "";
}
