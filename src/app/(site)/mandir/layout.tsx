import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Shri Khatu Shyam Ji Mandir",
  description:
    "Shri Khatu Shyam Ji Mandir, Khatu, Rajasthan: its story, darshan and aarti timings, festivals, what to see and how to reach.",
  path: "/mandir",
});

export default function MandirLayout({ children }: { children: React.ReactNode }) {
  return children;
}
