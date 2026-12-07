import type { Metadata } from "next";

export const metadata: Metadata = { title: "Temple Registration" };

export default function TempleRegistrationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
