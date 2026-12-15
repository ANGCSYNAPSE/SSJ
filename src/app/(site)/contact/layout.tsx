import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
export const metadata: Metadata = pageMeta({
  title: "Contact Us",
  description:
    "Contact Shyam Jagat Foundation: call +91 99900 53600, email us, or visit our office in Sector 37, Gurugram, Haryana. Mon-Sat, 9 AM to 6 PM.",
  path: "/contact",
});

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
