"use client";

import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export default function FitLine({ text, className, min = 10 }: { text: string; className?: string; min?: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const line = ref.current;
    if (!line) return;
    const fit = () => {
      line.style.removeProperty("font-size");
      const preferred = parseFloat(getComputedStyle(line).fontSize);
      if (line.scrollWidth > line.clientWidth && line.clientWidth > 0) {
        line.style.fontSize = `${Math.max(min, Math.floor(preferred * line.clientWidth / line.scrollWidth))}px`;
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    if (line.parentElement) observer.observe(line.parentElement);
    document.fonts.addEventListener("loadingdone", fit);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", fit);
    };
  }, [text, min]);

  return <span ref={ref} title={text} className={cn("block min-w-0 truncate", className)}>{text}</span>;
}
