import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";
import { LEGAL_DOCS } from "@/lib/legal";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Terms of Service",
  description:
    "The rules for using the Shyam Jagat Foundation website, registering, paying the registration fee and donating.",
  path: "/terms",
});

export default function TermsPage() {
  const doc = LEGAL_DOCS.terms;
  return <LegalPage title={doc.title} intro={doc.intro} sections={doc.sections} />;
}
