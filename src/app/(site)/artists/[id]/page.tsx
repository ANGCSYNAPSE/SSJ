import type { Metadata } from "next";
import ListingProfile from "@/components/directory/ListingProfile";

export const metadata: Metadata = { title: "Artist Profile" };

export default function ArtistProfilePage({ params }: { params: { id: string } }) {
  return <ListingProfile id={params.id} kinds={["artist", "dancer", "musician"]} />;
}
