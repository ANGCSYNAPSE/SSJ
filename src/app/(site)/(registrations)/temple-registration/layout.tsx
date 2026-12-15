import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Temple Registration",
  description:
    "List your Shyam temple on the Shyam Jagat Foundation temple directory, with darshan timings, aarti, photos and directions.",
  path: "/temple-registration",
});

export default function TempleRegistrationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
