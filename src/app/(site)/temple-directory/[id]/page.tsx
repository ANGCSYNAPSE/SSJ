import type { Metadata } from "next";
import ListingProfile from "@/components/directory/ListingProfile";

export const metadata: Metadata = { title: "Temple" };

export default function TempleProfilePage({ params }: { params: { id: string } }) {
  return <ListingProfile id={params.id} kinds={["temple"]} />;
}
