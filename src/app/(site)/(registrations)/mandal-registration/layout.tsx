import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Mandal & Organisation Registration",
  description:
    "Register your Shyam mandal or seva organisation with Shyam Jagat Foundation and reach devotees in your city.",
  path: "/mandal-registration",
});

export default function MandalRegistrationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
