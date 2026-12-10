"use client";

import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export default function FitLine({ text, className, min = 10, wrap = false }: { text: string; className?: string; min?: number; wrap?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const line = ref.current;
    if (!line) return;
    const fit = () => {
      line.style.removeProperty("font-size");
      if (wrap) line.style.whiteSpace = "nowrap";
      const preferred = parseFloat(getComputedStyle(line).fontSize);
      if (line.scrollWidth > line.clientWidth && line.clientWidth > 0) {
        line.style.fontSize = `${Math.max(min, Math.floor(preferred * (line.clientWidth - 2) / line.scrollWidth))}px`;
      }
      if (wrap) line.style.removeProperty("white-space");
    };
    fit();
    let width = line.clientWidth;
    const observer = new ResizeObserver(() => {
      if (width === line.clientWidth) return;
      width = line.clientWidth;
      fit();
    });
    if (line.parentElement) observer.observe(line.parentElement);
    document.fonts.addEventListener("loadingdone", fit);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", fit);
    };
  }, [text, min, wrap]);

  return <span ref={ref} title={text} className={cn("block min-w-0", wrap ? "[overflow-wrap:anywhere]" : "truncate", className)}>{text}</span>;
}
