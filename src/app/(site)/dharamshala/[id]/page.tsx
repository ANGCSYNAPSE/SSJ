import type { Metadata } from "next";
import ListingProfile from "@/components/directory/ListingProfile";

export const metadata: Metadata = { title: "Dharamshala" };

export default function DharamshalaProfilePage({ params }: { params: { id: string } }) {
  return <ListingProfile id={params.id} kinds={["dharamshala"]} />;
}
