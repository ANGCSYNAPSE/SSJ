import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Register with Shyam Jagat",
  description:
    "Register as an artist, dancer, musician, temple, mandal or dharamshala on the Shyam Jagat Foundation directory.",
  path: "/register",
});

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
