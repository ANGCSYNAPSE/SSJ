/**
 * Where a member serves, as a tree: India → State / Union Territory → District → Tehsil → Village (rural), or District →
 * Town (urban) → Sector → Colony or Society. States, districts, tehsils and villages are the real lists (tehsils and villages
 * from the Government's Local Government Directory, loaded per district); below a town a few sample names are given, and
 * anyone can add their own place at any level, so nobody is left out.
 *
 * Each kind of place matches a member level: choosing a district makes you a District Member, a society a Society Member.
 */
import { CITIES_BY_STATE } from "@/lib/data/indiaCities";
import { DISTRICT_HQ, DISTRICTS_BY_STATE, UNION_TERRITORIES } from "@/lib/data/indiaDistricts";
import type { DistrictPlaces } from "@/lib/placeData";

export type PlaceKind = "country" | "state" | "ut" | "district" | "tehsil" | "town" | "village" | "sector" | "colony" | "society";

export interface Place {
  /** names from India down to this place, e.g. ["India", "Rajasthan", "Jaipur"] */
  path: string[];
  name: string;
  kind: PlaceKind;
  /** a name below the district that is a sample, or one the person typed */
  sample?: boolean;
  custom?: boolean;
}

/** The member level each kind of place gives (a tehsil has none: its villages do). */
export const LEVEL_OF: Partial<Record<PlaceKind, string>> = {
  country: "national",
  state: "state",
  ut: "state",
  district: "district",
  town: "town",
  village: "village",
  sector: "sector",
  colony: "colony",
  society: "society",
};

export const KIND_LABEL: Record<PlaceKind, string> = {
  country: "Country",
  state: "State",
  ut: "Union Territory",
  district: "District",
  tehsil: "Tehsil",
  town: "Town / City",
  village: "Village",
  sector: "Sector",
  colony: "Colony",
  society: "Society",
};

/** How the places under one kind of place are split: each group is a tab ("States" | "Union Territories" ...). */
export const GROUPS: Partial<Record<PlaceKind, { kind: PlaceKind; label: string; hint: string }[]>> = {
  country: [
    { kind: "state", label: "States", hint: "Find your state" },
    { kind: "ut", label: "Union Territories", hint: "Find your union territory" },
  ],
  state: [{ kind: "district", label: "Districts", hint: "Find your district" }],
  ut: [{ kind: "district", label: "Districts", hint: "Find your district" }],
  district: [
    { kind: "tehsil", label: "Tehsils & villages (rural)", hint: "Find your tehsil or village" },
    { kind: "town", label: "Towns & cities (urban)", hint: "Find your town or city" },
  ],
  tehsil: [{ kind: "village", label: "Villages", hint: "Find your village" }],
  town: [{ kind: "sector", label: "Sectors & wards", hint: "Find your sector or ward" }],
  sector: [
    { kind: "colony", label: "Colonies", hint: "Find your colony" },
    { kind: "society", label: "Societies", hint: "Find your society" },
  ],
};

export const INDIA: Place = { path: ["India"], name: "India", kind: "country" };

const STATES = Object.keys(DISTRICTS_BY_STATE).sort((a, b) => a.localeCompare(b));
const child = (parent: Place, name: string, kind: PlaceKind, sample = false): Place => ({ path: [...parent.path, name], name, kind, ...(sample ? { sample } : {}) });
const first = (name: string) => name.replace(/\(.*\)/, "").split(/[\s-]+/)[0];

/**
 * The places directly under a place (custom ones the person added are kept by the picker, not here). For a district or a
 * tehsil, `data` is that district's tehsils and villages (see useDistrictPlaces).
 */
export function childrenOf(p: Place, data?: DistrictPlaces | null): Place[] {
  switch (p.kind) {
    case "country":
      return STATES.map((s) => child(p, s, UNION_TERRITORIES.includes(s) ? "ut" : "state"));
    case "state":
    case "ut":
      return (DISTRICTS_BY_STATE[p.name] ?? []).map((d) => child(p, d, "district"));
    case "district": {
      const state = p.path[1];
      const hq = DISTRICT_HQ[p.name] ?? p.name;
      // the headquarters, and the state's other listed towns that carry the district's name
      const towns = new Set([hq, ...(CITIES_BY_STATE[state] ?? []).filter((c) => c !== hq && first(c) === first(p.name) && c.length > 3)]);
      return [...(data?.tehsils ?? []).map(([t]) => child(p, t, "tehsil")), ...Array.from(towns).map((t) => child(p, t, "town"))];
    }
    case "tehsil":
      return (data?.tehsils.find(([t]) => t === p.name)?.[1] ?? []).map((v) => child(p, v, "village"));
    case "town":
      return ["Sector 1", "Sector 2", "Sector 3", "Ward 1", "Ward 2"].map((s) => child(p, s, "sector", true));
    case "sector":
      return [
        ...["Shyam Colony", "Shanti Nagar Colony", "Gandhi Colony"].map((c) => child(p, c, "colony", true)),
        ...["Shri Shyam Residency", "Gokul Dham Society", "Krishna Kunj Apartments"].map((s) => child(p, s, "society", true)),
      ];
    default:
      return [];
  }
}

/** Every district in India, for searching from the top ("Jaipur" → Rajasthan › Jaipur). */
export const ALL_DISTRICTS: Place[] = STATES.flatMap((s) => {
  const state = child(INDIA, s, UNION_TERRITORIES.includes(s) ? "ut" : "state");
  return (DISTRICTS_BY_STATE[s] ?? []).map((d) => child(state, d, "district"));
});

/** Every village of a district, for finding one without knowing its tehsil. */
export function villagesOf(district: Place, data?: DistrictPlaces | null): Place[] {
  return (data?.tehsils ?? []).flatMap(([t, villages]) => {
    const tehsil = child(district, t, "tehsil");
    return villages.map((v) => child(tehsil, v, "village"));
  });
}

/** "Rajasthan › Jaipur › Sector 3", without India (kept short for the request). */
export const areaText = (p: Place) => (p.kind === "country" ? "India" : p.path.slice(1).join(" › ")).slice(0, 160);
