import type { Metadata } from "next";

export const metadata: Metadata = { title: "Baba Shyam" };

export default function BabaShyamLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
