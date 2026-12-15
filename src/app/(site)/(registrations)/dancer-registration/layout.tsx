import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Dancer Registration",
  description:
    "Register as a devotional dancer with Shyam Jagat Foundation and be found by mandals, temples and event organisers.",
  path: "/dancer-registration",
});

export default function DancerRegistrationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
