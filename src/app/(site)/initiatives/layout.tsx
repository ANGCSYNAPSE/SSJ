import type { Metadata } from "next";

export const metadata: Metadata = { title: "Our Initiatives" };

export default function InitiativesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
