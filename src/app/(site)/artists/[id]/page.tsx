import type { Metadata } from "next";
import ArtistProfile from "@/components/artists/ArtistProfile";
import { listingMeta } from "@/lib/seoData";

export function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  return listingMeta(["artist", "dancer", "musician"], params.id, "Artist Profile");
}

export default function ArtistProfilePage({ params }: { params: { id: string } }) {
  return <ArtistProfile id={params.id} />;
}
