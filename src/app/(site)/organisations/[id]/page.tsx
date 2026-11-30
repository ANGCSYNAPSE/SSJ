import type { Metadata } from "next";
import ListingProfile from "@/components/directory/ListingProfile";

export const metadata: Metadata = { title: "Mandal" };

export default function OrganisationProfilePage({ params }: { params: { id: string } }) {
  return <ListingProfile id={params.id} kinds={["mandal"]} />;
}
