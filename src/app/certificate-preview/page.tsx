"use client";

import { useEffect, useState } from "react";
import IssuedCertificateCanvas from "@/components/certificate/IssuedCertificateCanvas";
import type { VerifiedCertificate } from "@/lib/api";

/**
 * A bare page the admin panel opens in a frame, to show a template or a certificate type exactly as the website will draw
 * it, before it is saved. The admin sends what to draw with postMessage; this page only draws it and keeps nothing.
 */
export default function CertificatePreviewPage() {
  const [shown, setShown] = useState<{ certificate: VerifiedCertificate; lang: string } | null>(null);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; certificate?: VerifiedCertificate; lang?: string } | null;
      if (data?.type !== "sj-certificate-preview" || !data.certificate?.texts || !data.certificate.template) return;
      setShown({ certificate: data.certificate, lang: data.lang || "en" });
    };
    window.addEventListener("message", onMessage);
    // tells the panel it can send now
    window.parent?.postMessage({ type: "sj-certificate-preview-ready" }, "*");
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <main className="min-h-screen bg-white">
      <meta name="robots" content="noindex" />
      {shown ? (
        <IssuedCertificateCanvas certificate={shown.certificate} lang={shown.lang} scale={0.4} />
      ) : (
        <p className="p-6 text-center text-sm text-[#8c8c8c]">{"Waiting for the preview…"}</p>
      )}
    </main>
  );
}
