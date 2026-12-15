import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";
import { LEGAL_DOCS } from "@/lib/legal";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Refund & Cancellation Policy",
  description:
    "When registration fees and donations can be refunded, and how long a refund takes.",
  path: "/refund-policy",
});

export default function RefundPage() {
  const doc = LEGAL_DOCS.refund;
  return <LegalPage title={doc.title} intro={doc.intro} sections={doc.sections} />;
}
