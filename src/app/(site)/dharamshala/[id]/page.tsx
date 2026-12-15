import type { Metadata } from "next";
import ListingProfile from "@/components/directory/ListingProfile";
import { listingMeta } from "@/lib/seoData";

export function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  return listingMeta(["dharamshala"], params.id, "Dharamshala");
}

export default function DharamshalaProfilePage({ params }: { params: { id: string } }) {
  return <ListingProfile id={params.id} kinds={["dharamshala"]} />;
}
