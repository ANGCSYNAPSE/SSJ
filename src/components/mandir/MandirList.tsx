"use client";

import { useState } from "react";
import MandirCard from "@/components/mandir/MandirCard";
import { MANDIRS } from "@/lib/mandirs";
import { cn } from "@/lib/utils";

/** The mandirs as cards: the main dham first and large, then the rest, with a choice of state. */
export default function MandirList() {
  const states = Array.from(new Set(MANDIRS.map((m) => m.state)));
  const [state, setState] = useState("all");
  const shown = MANDIRS.filter((m) => state === "all" || m.state === state);
  const featured = shown.find((m) => m.featured);
  const rest = shown.filter((m) => m !== featured);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Choose a state">
        {["all", ...states].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setState(s)}
            aria-pressed={state === s}
            className={cn(
              "rounded-full border px-4 py-2 text-sm font-semibold transition",
              state === s ? "border-maroon bg-maroon text-white shadow-[0_6px_16px_rgba(107,31,31,0.2)]" : "border-[rgba(212,175,55,0.45)] bg-white text-[#3e1815] hover:border-primary",
            )}
          >
            {s === "all" ? `All mandirs (${MANDIRS.length})` : s}
          </button>
        ))}
      </div>

      {featured && <MandirCard mandir={featured} wide />}

      {rest.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((m) => (
            <MandirCard key={m.slug} mandir={m} />
          ))}
        </div>
      )}
    </div>
  );
}
