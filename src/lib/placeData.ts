"use client";

/**
 * The tehsils (sub-districts) of a district and the villages in each, from the Government of India's Local Government
 * Directory (LGD). One small file per district lives in /public/places/<state>/<district>.json (built by
 * scripts/build-places.mjs) and is fetched only when someone opens that district. Urban-only districts (Kolkata, Mumbai City
 * ...) have no file, as they have no villages.
 */
import { useEffect, useState } from "react";

export interface DistrictPlaces {
  source: string;
  updated: string;
  /** [tehsil name, its villages] */
  tehsils: [string, string[]][];
}

/** The same file name the build script writes. */
export const placeSlug = (s: string) =>
  s
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const cache = new Map<string, Promise<DistrictPlaces | null>>();

export function loadDistrict(state: string, district: string): Promise<DistrictPlaces | null> {
  const url = `/places/${placeSlug(state)}/${placeSlug(district)}.json`;
  if (!cache.has(url)) {
    cache.set(
      url,
      fetch(url)
        .then((r) => (r.ok ? (r.json() as Promise<DistrictPlaces>) : null))
        .catch(() => {
          cache.delete(url); // a network failure may be tried again
          return null;
        }),
    );
  }
  return cache.get(url)!;
}

/** A district's tehsils and villages: undefined while loading, null when it has none. */
export function useDistrictPlaces(state?: string | null, district?: string | null) {
  const [data, setData] = useState<DistrictPlaces | null | undefined>(undefined);
  useEffect(() => {
    if (!state || !district) return setData(null);
    let cancelled = false;
    setData(undefined);
    loadDistrict(state, district).then((d) => !cancelled && setData(d));
    return () => {
      cancelled = true;
    };
  }, [state, district]);
  return data;
}
