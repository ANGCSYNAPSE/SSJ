import type { Metadata } from "next";
import ProfileShell from "@/components/profile/ProfileShell";

// a member's own pages: never in search results
export const metadata: Metadata = { title: "My Account", robots: { index: false, follow: false } };

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return <ProfileShell>{children}</ProfileShell>;
}
