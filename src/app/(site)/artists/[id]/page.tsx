import type { Metadata } from "next";
import ListingProfile from "@/components/directory/ListingProfile";
import { listingMeta } from "@/lib/seoData";

export function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  return listingMeta(["artist", "dancer", "musician"], params.id, "Artist Profile");
}

export default function ArtistProfilePage({ params }: { params: { id: string } }) {
  return <ListingProfile id={params.id} kinds={["artist", "dancer", "musician"]} />;
}
