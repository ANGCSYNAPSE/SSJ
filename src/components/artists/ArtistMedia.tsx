"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Play } from "lucide-react";
import { videoOf } from "@/lib/listings";

/**
 * One video: a YouTube link shows its picture and plays in place (from youtube-nocookie) only once it is pressed; an
 * uploaded clip plays in the page's own player; any other link opens in a new tab.
 */
export function VideoTile({ url, title, accent, className = "" }: { url: string; title?: string; accent: string; className?: string }) {
  const [playing, setPlaying] = useState(false);
  const v = videoOf(url);
  const frame = `relative aspect-video w-full overflow-hidden rounded-2xl bg-black ${className}`;
  if (v.kind === "file") return <video src={url} controls preload="metadata" playsInline className={frame} aria-label={title} />;
  if (v.kind === "youtube" && playing)
    return (
      <div className={frame}>
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`}
          title={title ?? "Video"}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      </div>
    );
  const inner = (
    <>
      {v.kind === "youtube" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={v.thumb} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
      ) : (
        <span aria-hidden className="absolute inset-0" style={{ background: `radial-gradient(circle at 50% 40%, ${accent}55, #000 70%)` }} />
      )}
      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
      <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full shadow-2xl ring-4 ring-white/25 transition-transform duration-300 group-hover:scale-110" style={{ background: accent }}>
        {v.kind === "youtube" ? <Play className="ml-1 h-7 w-7 fill-current text-white" aria-hidden /> : <ExternalLink className="h-6 w-6 text-white" aria-hidden />}
      </span>
      {title && <span className="absolute inset-x-0 bottom-0 truncate px-4 pb-3 text-left text-sm font-semibold text-white">{title}</span>}
    </>
  );
  return v.kind === "youtube" ? (
    <button type="button" onClick={() => setPlaying(true)} aria-label={`Play ${title ?? "video"}`} className={`group block ${frame}`}>
      {inner}
    </button>
  ) : (
    <a href={url} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Open ${title ?? "video"}`} className={`group block ${frame}`}>
      {inner}
    </a>
  );
}

/** Days, hours and minutes to an event (its day, 6 pm in India), ticking each minute. */
export function Countdown({ date, accent, ink = "#fff", light = false }: { date: string; accent: string; ink?: string; light?: boolean }) {
  const at = new Date(`${date}T18:00:00+05:30`).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);
  if (now === null) return null;
  const left = Math.max(0, at - now);
  if (left === 0) return <span className="rounded-full px-3 py-1 text-xs font-bold" style={{ background: accent, color: ink }}>{"Today"}</span>;
  const d = Math.floor(left / 86_400_000);
  const h = Math.floor((left % 86_400_000) / 3_600_000);
  const m = Math.floor((left % 3_600_000) / 60_000);
  return (
    <span className="flex gap-1.5" aria-label={`${d} days ${h} hours to go`}>
      {[
        [d, "days"],
        [h, "hrs"],
        [m, "min"],
      ].map(([n, l]) => (
        <span key={l} className={`flex min-w-[46px] flex-col items-center rounded-xl border px-2 py-1 backdrop-blur ${light ? "border-white/80 bg-white/60 text-[#3b3f55]" : "border-white/15 bg-white/10"}`}>
          <span className="font-serif text-lg font-bold leading-none tabular-nums" style={{ color: accent }}>
            {String(n).padStart(2, "0")}
          </span>
          <span className="mt-0.5 text-[9px] font-bold uppercase tracking-wider opacity-70">{l}</span>
        </span>
      ))}
    </span>
  );
}
