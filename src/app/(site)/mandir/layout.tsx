import type { Metadata } from "next";

export const metadata: Metadata = { title: "Mandir" };

export default function MandirLayout({ children }: { children: React.ReactNode }) {
  return children;
}
