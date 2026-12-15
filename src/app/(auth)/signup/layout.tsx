import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Join Shyam Jagat - Sign Up",
  description:
    "Become a member of Shyam Jagat Foundation: join devotees of Baba Shyam in seva, bhajan, events and community work across India.",
  path: "/signup",
});

export default function SignupLayout({ children }: { children: React.ReactNode }) {
  return children;
}
