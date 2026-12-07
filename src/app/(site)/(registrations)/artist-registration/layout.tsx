import type { Metadata } from "next";

export const metadata: Metadata = { title: "Artist Registration" };

export default function ArtistRegistrationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
