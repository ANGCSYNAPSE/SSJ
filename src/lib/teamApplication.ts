/**
 * The team membership application ("Apply for Team Membership"): the teams, the posts, and the questions asked. Change the
 * words, order or choices here. The posts are also checked by the server (upgrades.service.js), so a new one goes there too.
 */
import { Briefcase, Building2, Flag, Globe, Home, Landmark, Map as MapIcon, Trees, type LucideIcon } from "lucide-react";
import { CITIES_BY_STATE } from "@/lib/data/indiaCities";
import type { DistrictPlaces } from "@/lib/placeData";
import { INDIA, childrenOf, type Place } from "@/lib/places";

export type TeamLevelKey = "national" | "state" | "district" | "town" | "sector" | "village" | "management" | "international";
export type LocationField = "country" | "state" | "district" | "town" | "sector" | "village";

export interface TeamLevel {
  /** the member level the server knows it by */
  key: TeamLevelKey;
  name: string;
  description: string;
  icon: LucideIcon;
  /** one of the two teams that are not part of India's tree: shown apart, on a darker card */
  apart?: boolean;
  /** what the review says for the place, when there is none to choose */
  wherever?: string;
  /** the places to choose, biggest first */
  fields: LocationField[];
}

export const TEAM_LEVELS: TeamLevel[] = [
  { key: "national", name: "National Team", description: "Guide Shyam Jagat's work across all of India.", icon: Flag, fields: [], wherever: "All of India" },
  { key: "state", name: "State Team", description: "Lead and support the teams in your whole state.", icon: Landmark, fields: ["state"] },
  { key: "district", name: "District Team", description: "Bring together devotees across your district.", icon: MapIcon, fields: ["state", "district"] },
  { key: "town", name: "City / Town Team", description: "Organise seva and events in your city or town.", icon: Building2, fields: ["state", "district", "town"] },
  { key: "sector", name: "Sector / Colony Team", description: "Serve the families in your own neighbourhood.", icon: Home, fields: ["state", "district", "town", "sector"] },
  { key: "village", name: "Village Team", description: "Serve Baba Shyam's devotees in your village.", icon: Trees, fields: ["state", "district", "village"] },
  { key: "management", name: "Management Team", description: "Help run Shyam Jagat's central work and planning.", icon: Briefcase, fields: [], apart: true, wherever: "Central team" },
  { key: "international", name: "International Team", description: "Serve Baba Shyam's devotees outside India.", icon: Globe, fields: ["country"], apart: true },
];

export const OTHER = "Other";

const DESIGNATIONS = ["President", "Vice President", "General Secretary", "Secretary", "Treasurer", "Member"];
/** A team with its own list of posts goes here, e.g. { village: ["President", "Secretary", "Member"] }. */
const DESIGNATIONS_BY_LEVEL: Partial<Record<TeamLevelKey, string[]>> = {};

/**
 * The posts to offer for a team: the server's own list for that level if it has one, otherwise ours less any the server would
 * refuse. "Other" needs a server that keeps the application form.
 */
export function designationsFor(level: TeamLevelKey, server: { designations?: string[]; designationsByLevel?: Record<string, string[]>; applicationForm?: boolean }) {
  const ours = DESIGNATIONS_BY_LEVEL[level] ?? DESIGNATIONS;
  const accepted = server.designations;
  const list = server.designationsByLevel?.[level] ?? (accepted?.length ? ours.filter((d) => accepted.includes(d)) : ours);
  return server.applicationForm ? [...list, OTHER] : list;
}

export const OCCUPATIONS = ["Student", "Business Owner", "Private Job", "Government Employee", "Social Worker", "Self Employed", OTHER];

/** How long each answer may be. An older server keeps the answers in its 1,000 character note, so there they are shorter. */
export const LIMITS = {
  full: { organisation: 120, experience: 1000, about: 1000, why: 1000 },
  short: { organisation: 80, experience: 150, about: 300, why: 300 },
};

export interface Answers {
  occupation: string;
  organisation?: string;
  experience?: string;
  about: string;
  why: string;
}

/** The answers as one note, for a server that has no place for them yet. */
export const answersAsNote = (a: Answers) =>
  [
    `Occupation: ${a.occupation}`,
    a.organisation && `Organisation: ${a.organisation}`,
    a.experience && `Social work: ${a.experience}`,
    `About: ${a.about}`,
    `Why: ${a.why}`,
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, 1000);

/** The occupation on their profile is free text: one of our choices, or "Other" with their own words. */
export function matchOccupation(text?: string | null): { occupation: string; other: string } {
  const words = text?.trim() ?? "";
  if (!words) return { occupation: "", other: "" };
  const same = OCCUPATIONS.find((o) => o !== OTHER && o.toLowerCase() === words.toLowerCase());
  return same ? { occupation: same, other: "" } : { occupation: OTHER, other: words.slice(0, 80) };
}

/* ───────── Places ───────── */

export interface PlaceOption {
  value: string;
  label: string;
  hint?: string;
}

/** Every country but India (ISO 3166). */
const COUNTRY_CODES =
  "AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS ID IR IQ IE IL IT JM JP JO KZ KE KI KW KG LA LV LB LS LR LY LI LT LU MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG KP MK NO OM PK PW PS PA PG PY PE PH PL PT QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW";

let countries: PlaceOption[] | null = null;
export function countryOptions(): PlaceOption[] {
  if (!countries) {
    const names = new Intl.DisplayNames(["en"], { type: "region" });
    countries = COUNTRY_CODES.split(" ")
      .map((code) => names.of(code) ?? code)
      .map((name) => ({ value: name, label: name }))
      .sort(byName);
  }
  return countries;
}

const byName = (a: PlaceOption, b: PlaceOption) => a.label.localeCompare(b.label);
/** The government's list marks a village that is really a town: "Bay (Ct)" is a census town. */
const CENSUS_TOWN = /\s*\(\s*ct\s*\)\s*$/i;

export const stateOptions = (): PlaceOption[] => childrenOf(INDIA).map((p) => ({ value: p.name, label: p.name, hint: p.kind === "ut" ? "Union Territory" : undefined }));

const statePlace = (state: string) => childrenOf(INDIA).find((s) => s.name === state);
const districtPlace = (state: string, district: string): Place | undefined => {
  const s = statePlace(state);
  return s && childrenOf(s).find((d) => d.name === district);
};

export function districtOptions(state: string): PlaceOption[] {
  const s = statePlace(state);
  return s
    ? childrenOf(s)
        .map((d) => ({ value: d.name, label: d.name }))
        .sort(byName)
    : [];
}

/** A district's cities and towns: its headquarters and listed cities, its tehsil towns, and the census towns in it. */
export function townOptions(state: string, district: string, data?: DistrictPlaces | null): PlaceOption[] {
  const d = districtPlace(state, district);
  if (!d) return [];
  const found = new Map<string, PlaceOption>();
  const add = (name: string, hint?: string) => {
    const key = name.toLowerCase();
    if (name && !found.has(key)) found.set(key, { value: name, label: name, hint });
  };
  for (const p of childrenOf(d, data)) if (p.kind === "town") add(p.name, (CITIES_BY_STATE[state] ?? []).includes(p.name) ? "City" : undefined);
  for (const [tehsil, villages] of data?.tehsils ?? []) {
    add(tehsil, "Tehsil town");
    for (const v of villages) if (CENSUS_TOWN.test(v)) add(v.replace(CENSUS_TOWN, ""), `${tehsil} tehsil`);
  }
  return Array.from(found.values()).sort(byName);
}

/** Every village of a district. The value carries its tehsil, as two villages may share a name: "Danta Ramgarh › Aloda". */
export function villageOptions(data?: DistrictPlaces | null): PlaceOption[] {
  const found = new Map<string, PlaceOption>();
  for (const [tehsil, villages] of data?.tehsils ?? []) {
    for (const v of villages) {
      if (CENSUS_TOWN.test(v)) continue;
      found.set(`${tehsil} › ${v}`, { value: `${tehsil} › ${v}`, label: v, hint: `${tehsil} tehsil` });
    }
  }
  return Array.from(found.values()).sort(byName);
}
