import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Bhajan Artist Registration",
  description:
    "Register as a bhajan singer or artist with Shyam Jagat Foundation and reach devotees, mandals and event organisers across India.",
  path: "/artist-registration",
});

export default function ArtistRegistrationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
