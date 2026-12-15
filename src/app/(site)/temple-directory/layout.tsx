import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Shyam Temple Directory",
  description:
    "Find Shyam temples near you, with darshan and aarti timings, photos, address and directions, on the Shyam Jagat Foundation directory.",
  path: "/temple-directory",
});

export default function TempleDirectoryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
