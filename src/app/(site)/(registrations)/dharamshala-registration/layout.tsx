import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Dharamshala Registration",
  description:
    "List your dharamshala or guesthouse near Khatu Shyam Ji on Shyam Jagat Foundation, with rooms, amenities and prices.",
  path: "/dharamshala-registration",
});

export default function DharamshalaRegistrationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
