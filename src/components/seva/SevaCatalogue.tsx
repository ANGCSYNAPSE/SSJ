"use client";

import { createContext, useContext, useMemo } from "react";
import { SEVA_TYPES, type SevaType } from "@/lib/data/seva";
import { withChanges, type SevaChanges } from "@/lib/sevaChanges";

const Catalogue = createContext<SevaType[]>(SEVA_TYPES);

/** Gives every part of the site the same "Give Seva" cards, with the team's changes. */
export function SevaCatalogueProvider({ changes, children }: { changes: SevaChanges; children: React.ReactNode }) {
  const sevas = useMemo(() => withChanges(changes), [changes]);
  return <Catalogue.Provider value={sevas}>{children}</Catalogue.Provider>;
}

/** The sevas as they are shown: all of them, one by its short name, and the "Seva of Own Wish". */
export function useSevas() {
  const sevas = useContext(Catalogue);
  return useMemo(
    () => ({
      sevas,
      find: (slug: string | null | undefined) => sevas.find((seva) => seva.slug === slug),
      own: sevas.find((seva) => seva.special) as SevaType,
    }),
    [sevas],
  );
}
