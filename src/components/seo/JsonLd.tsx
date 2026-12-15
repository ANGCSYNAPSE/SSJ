import { jsonLd } from "@/lib/seo";

/** schema.org data for search engines. A data block, not a script that runs. */
export default function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />;
}
