import type { Metadata } from "next";
import CertificatePage from "./CertificatePage";
import { sharedMemberName } from "./member";

/** The words and picture a social network shows when this page's link is posted. */
export async function generateMetadata({ params }: { params: { code: string } }): Promise<Metadata> {
  const name = await sharedMemberName(params.code);
  const title = name ? `${name} · Certificate of Appreciation` : "Certificate of Appreciation";
  const description = "A certificate of appreciation from Shyam Jagat Foundation: a family of faith, service and humanity.";
  return {
    title,
    description,
    alternates: { canonical: `/certificate/${params.code}` },
    // a member's own certificate: shared by link, kept out of search results
    robots: { index: false, follow: true },
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function Page({ params }: { params: { code: string } }) {
  return <CertificatePage code={params.code} />;
}
