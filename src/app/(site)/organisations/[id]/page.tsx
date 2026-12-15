import type { Metadata } from "next";
import ListingProfile from "@/components/directory/ListingProfile";
import { listingMeta } from "@/lib/seoData";

export function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  return listingMeta(["mandal"], params.id, "Mandal");
}

export default function OrganisationProfilePage({ params }: { params: { id: string } }) {
  return <ListingProfile id={params.id} kinds={["mandal"]} />;
}
