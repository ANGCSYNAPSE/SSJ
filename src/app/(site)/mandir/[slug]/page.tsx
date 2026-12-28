import { permanentRedirect } from "next/navigation";
import { MANDIRS } from "@/lib/mandirs";

export function generateStaticParams() {
  return MANDIRS.map((m) => ({ slug: m.slug }));
}

/** The mandir pages are now one page, Shri Khatu Shyam Ji Mandir at /mandir: older links to a mandir go there. */
export default function MandirSlugPage() {
  permanentRedirect("/mandir");
}
