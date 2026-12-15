import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Donate",
  description:
    "Donate to Shyam Jagat Foundation and support food seva, gaushala, education, health care and help for devotees. Secure payments by Razorpay.",
  path: "/donation",
});

export default function DonationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
