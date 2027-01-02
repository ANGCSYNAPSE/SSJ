import type { Dashboard } from "@/lib/api";
import type { RoleField } from "@/lib/roleLook";
import type { Answer } from "./RoleFields";

/** What the account already knows about them, so a role's form does not ask it again. */
export type AccountFacts = {
  fullName: string;
  email: string;
  mobile: string;
  city: string | null;
  state: string | null;
  avatar: string | null;
  dateOfBirth: string | null;
  gender: string | null;
};

export function factsOf(d: Dashboard): AccountFacts {
  const a = d.account;
  const parts = (a.location ?? "").split(",").map((p) => p.trim()).filter(Boolean);
  // an older registration may have the city and state when the account has none
  const older = d.profiles.map((p) => p.data ?? {});
  const details = older.find((x) => typeof x.city === "string" && x.city) ?? {};
  const fromOlder = (key: string) => {
    const v = older.map((x) => x[key]).find((x) => typeof x === "string" && x);
    return typeof v === "string" ? v : null;
  };
  return {
    fullName: a.fullName,
    email: a.email,
    mobile: a.mobile,
    city: parts[0] ?? (typeof details.city === "string" ? details.city : null),
    state: parts.length > 1 ? parts[parts.length - 1] : typeof details.state === "string" ? details.state : null,
    avatar: a.avatarUrl && /^(https:\/\/|\/uploads\/)/.test(a.avatarUrl) ? a.avatarUrl : null,
    dateOfBirth: a.personal?.dateOfBirth ?? fromOlder("dateOfBirth"),
    gender: a.personal?.gender ?? fromOlder("gender"),
  };
}

/**
 * The answer the account already gives to a question of a role's form, or undefined when it must be asked: their name,
 * email, mobile, city, state, profile photo, date of birth and gender were all given once, when the account was made.
 */
export function knownAnswer(f: RoleField, a: AccountFacts): Answer | undefined {
  const label = f.label.toLowerCase();
  const pick = (v: string | null | undefined) => (v && v.trim() ? v.trim() : undefined);
  switch (f.type) {
    case "state":
      return pick(a.state);
    case "city":
      return pick(a.city);
    case "email":
      return pick(a.email);
    case "tel":
      return /whatsapp|alternate|other|emergency|manager|office/.test(label) ? undefined : pick(a.mobile);
    case "photo":
      // their own photo, not an ID or a document
      return a.avatar && /photo|picture|selfie/.test(label) && !/\bid\b|proof|document|aadhaar|certificate|poster|logo/.test(label) ? [a.avatar] : undefined;
    case "date":
      return /birth|\bdob\b/.test(label) ? pick(a.dateOfBirth) : undefined;
    case "choice": {
      if (!/gender/.test(label) || !a.gender) return undefined;
      return f.options?.find((o) => o.toLowerCase() === a.gender!.toLowerCase());
    }
    case "text":
      return /^(your |full )?name$|full name|your name/.test(label) && !/business|display|stage|group|team|org/.test(label) ? pick(a.fullName) : undefined;
    default:
      return undefined;
  }
}

/** What they answered that the account did not have yet, to keep on the account so it is never asked again. */
export function accountPatch(fields: RoleField[], answers: Answer[], a: AccountFacts) {
  const patch: { dateOfBirth?: string; gender?: "male" | "female" | "other"; location?: string } = {};
  let city = a.city;
  let state = a.state;
  fields.forEach((f, i) => {
    const v = answers[i];
    if (typeof v !== "string" || !v.trim()) return;
    const label = f.label.toLowerCase();
    if (f.type === "date" && /birth|\bdob\b/.test(label) && !a.dateOfBirth) patch.dateOfBirth = v;
    if (f.type === "choice" && /gender/.test(label) && !a.gender && ["male", "female", "other"].includes(v.toLowerCase())) patch.gender = v.toLowerCase() as "male" | "female" | "other";
    if (f.type === "city" && !a.city) city = v.trim();
    if (f.type === "state" && !a.state) state = v.trim();
  });
  if ((city !== a.city || state !== a.state) && city) patch.location = [city, state].filter(Boolean).join(", ");
  return patch;
}
