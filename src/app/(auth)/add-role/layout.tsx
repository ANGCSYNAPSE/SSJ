import type { Metadata } from "next";

export const metadata: Metadata = { title: "Upgrade Your Profile", robots: { index: false, follow: false } };

export default function AddRoleLayout({ children }: { children: React.ReactNode }) {
  return children;
}
