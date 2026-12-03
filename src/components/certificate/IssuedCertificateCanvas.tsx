"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import type { VerifiedCertificate } from "@/lib/api";
import { drawIssued, nameIn } from "@/lib/issuedCertificate";

/**
 * A numbered certificate drawn in a language, at the width it is given. `scale` is how finely it is drawn (1 is the printing
 * size). `onDrawn` hands over the drawing, for saving or sharing.
 */
export default function IssuedCertificateCanvas({
  certificate,
  lang,
  scale = 0.5,
  onDrawn,
}: {
  certificate: VerifiedCertificate;
  lang: string;
  scale?: number;
  onDrawn?: (canvas: HTMLCanvasElement | null) => void;
}) {
  const holder = useRef<HTMLSpanElement>(null);
  const [state, setState] = useState<"drawing" | "ready" | "failed">("drawing");
  const drawn = useRef(onDrawn);
  drawn.current = onDrawn;

  useEffect(() => {
    let cancelled = false;
    setState("drawing");
    drawn.current?.(null);
    drawIssued(certificate, lang, scale)
      .then((canvas) => {
        if (cancelled || !holder.current) return;
        canvas.style.width = "100%";
        canvas.style.height = "auto";
        canvas.style.display = "block";
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", `${certificate.typeNames[lang] ?? certificate.typeName}: ${nameIn(certificate, lang)}`);
        holder.current.replaceChildren(canvas);
        setState("ready");
        drawn.current?.(canvas);
      })
      .catch(() => !cancelled && setState("failed"));
    return () => {
      cancelled = true;
    };
  }, [certificate, lang, scale]);

  return (
    <span className="relative block aspect-[3508/2480] w-full overflow-hidden bg-white">
      <span ref={holder} className="notranslate block" translate="no" />
      {state !== "ready" && (
        <span className="absolute inset-0 flex items-center justify-center">
          {state === "drawing" ? (
            <Loader2 className="h-6 w-6 animate-spin text-[#e47105]" aria-label="Preparing the certificate" />
          ) : (
            <span className="px-3 text-center text-xs text-red-700">{"The certificate could not be drawn. Please reload the page."}</span>
          )}
        </span>
      )}
    </span>
  );
}
