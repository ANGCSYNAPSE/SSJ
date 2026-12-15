import type { Metadata } from "next";

export const metadata: Metadata = { title: "Certificate Check", robots: { index: false, follow: false } };

export default function CertificateCheckLayout({ children }: { children: React.ReactNode }) {
  return children;
}
