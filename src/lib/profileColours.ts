/**
 * Which colours a person's profile wears when they have both: their role's (the default) or their rank's. Kept in this
 * browser, per account, so two people sharing a browser each keep their own choice.
 */
import { useEffect, useState } from "react";

export type ColourChoice = "role" | "rank";
const EVENT = "sj-profile-colours";
const key = (userId: string) => `sj-profile-colours:${userId}`;

export function setColourChoice(userId: string, choice: ColourChoice) {
  try {
    window.localStorage.setItem(key(userId), choice);
  } catch {
    // private mode: the choice lasts for this visit only
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { userId, choice } }));
}

export function useColourChoice(userId?: string | null): ColourChoice {
  const [choice, setChoice] = useState<ColourChoice>("role");
  useEffect(() => {
    if (!userId) return;
    try {
      setChoice(window.localStorage.getItem(key(userId)) === "rank" ? "rank" : "role");
    } catch {
      setChoice("role");
    }
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ userId: string; choice: ColourChoice }>).detail;
      if (d.userId === userId) setChoice(d.choice);
    };
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, [userId]);
  return choice;
}
