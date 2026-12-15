import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Khatu Shyam Mandirs",
  description:
    "Famous Baba Shyam temples: Khatu Shyam Ji and other Shyam mandirs, with darshan timings, how to reach and what to see.",
  path: "/mandir",
});

export default function MandirLayout({ children }: { children: React.ReactNode }) {
  return children;
}
