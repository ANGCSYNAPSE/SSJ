import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Musician Registration",
  description:
    "Register as a musician for Shyam bhajan sandhya and kirtan with Shyam Jagat Foundation and be found by organisers.",
  path: "/musician-registration",
});

export default function MusicianRegistrationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
