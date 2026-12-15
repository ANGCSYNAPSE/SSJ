import type { Metadata } from "next";

export const metadata: Metadata = { title: "Complete Your Registration", robots: { index: false, follow: false } };

export default function CompleteRegistrationLayout({ children }: { children: React.ReactNode }) {
  return children;
}
