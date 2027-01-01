/**
 * The look of each artist on the website: their role's icon and colours from the Role Manager. Artists who registered
 * before the Role Manager get the look of the role of their kind (artist, musician, dancer), or of their art.
 */
import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { API_URL } from "@/lib/api";
import { familyOf, type ArtFamily } from "@/lib/artForms";
import type { Listing } from "@/lib/listings";
import { roleIcon, roleTheme, type RoleGroup, type RoleTheme } from "@/lib/roleLook";

/** A role as the public website gets it (GET /registrations/roles). */
export interface PublicRole {
  id: string;
  name: string;
  nameHi: string | null;
  description: string;
  category: string | null;
  icon: string;
  theme: string;
  group: RoleGroup;
  subtypes: string[];
}

let held: { at: number; roles: PublicRole[] } | null = null;

/** The roles of the Role Manager, kept for a minute. Empty while loading or if they could not be loaded. */
export function useRoles() {
  const [roles, setRoles] = useState<PublicRole[]>(held?.roles ?? []);
  useEffect(() => {
    if (held && Date.now() - held.at < 60_000) return;
    let live = true;
    fetch(`${API_URL}/api/v1/registrations/roles`)
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => {
        if (!live || !Array.isArray(body?.data)) return;
        held = { at: Date.now(), roles: body.data };
        setRoles(body.data);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return roles;
}

const BY_FAMILY: Record<ArtFamily, { icon: string; theme: string; name: string }> = {
  singers: { icon: "mic", theme: "stage", name: "Singer" },
  musicians: { icon: "music", theme: "midnight", name: "Musician" },
  rhythm: { icon: "drum", theme: "earth", name: "Musician" },
  dancers: { icon: "footprints", theme: "rose", name: "Dancer" },
  speakers: { icon: "book", theme: "saffron", name: "Artist" },
  visual: { icon: "palette", theme: "lotus", name: "Artist" },
  other: { icon: "palette", theme: "lotus", name: "Artist" },
};

export interface ArtistLook {
  /** The role's id when known; else the art's family, so the page can still group them. */
  key: string;
  name: string;
  nameHi: string | null;
  Icon: LucideIcon;
  theme: RoleTheme;
}

/** The role look of one artist. */
export function lookOf(item: Listing, roles: PublicRole[]): ArtistLook {
  const byId = item.role?.id ? roles.find((r) => r.id === item.role!.id) : undefined;
  // registered before the Role Manager: first the role of their art (a "Bhajan Singer" is a Singer: one of its kinds), then
  // the role made for their kind (artist, musician, dancer)
  const tag = item.tag.trim().toLowerCase();
  const byArt = !item.role && tag ? roles.find((r) => r.subtypes.some((k) => k.toLowerCase() === tag)) : undefined;
  const byKind = !item.role ? roles.find((r) => r.category === item.kind) : undefined;
  const role = byId ?? byArt ?? byKind;
  if (role) return { key: role.id, name: role.name, nameHi: role.nameHi, Icon: roleIcon(role.icon, role.name), theme: roleTheme(role.theme) };
  if (item.role) return { key: item.role.id ?? item.tag, name: item.tag, nameHi: item.role.nameHi, Icon: roleIcon(item.role.icon, item.tag), theme: roleTheme(item.role.theme) };
  const f = BY_FAMILY[familyOf(item)];
  return { key: `family:${familyOf(item)}`, name: f.name, nameHi: null, Icon: roleIcon(f.icon, item.tag), theme: roleTheme(f.theme) };
}

/** Their kinds, or for older profiles the speciality they wrote. */
export const kindsOf = (item: Listing) => (item.kinds.length ? item.kinds : !item.role && item.tag ? [item.tag] : []);

/** 12 Mar 2027 */
export const dayLabel = (date: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("en-IN", opts);

/** An accent colour with some transparency, e.g. for glows: alpha 0–255. */
export const tint = (hex: string, alpha: number) => `${hex}${Math.round(alpha).toString(16).padStart(2, "0")}`;
