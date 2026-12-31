"use client";

import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { darshanChannel } from "@/lib/data/darshan";
import { useSiteSettings } from "@/lib/useSiteSettings";

interface Darshan {
  live: boolean;
  videoId: string;
  title: string;
  embeddable: boolean;
}

export default function LiveDarshanCard({ className = "" }: { className?: string }) {
  const settings = useSiteSettings();
  const channel = darshanChannel(settings?.darshan);
  const [result, setResult] = useState<{ channel: string; video: Darshan | null }>();
  const [playingId, setPlayingId] = useState("");
  const darshan = result?.channel === channel ? result.video : undefined;
  const liveUrl = `https://www.youtube.com/${channel}/live`;

  useEffect(() => {
    const controller = new AbortController();
    let busy = false;
    async function ask() {
      if (document.hidden || busy) return;
      busy = true;
      let video: Darshan | null = null;
      try {
        const response = await fetch("/api/darshan?channel=" + encodeURIComponent(channel), {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
        });
        if (response.ok) video = await response.json();
      } catch {
        // Keep the channel link available until the next poll.
      } finally {
        busy = false;
        if (!controller.signal.aborted) setResult({ channel, video });
      }
    }
    void ask();
    const timer = window.setInterval(ask, 60_000);
    document.addEventListener("visibilitychange", ask);
    return () => {
      controller.abort();
      document.removeEventListener("visibilitychange", ask);
      window.clearInterval(timer);
    };
  }, [channel]);

  if (!darshan) return (
    <div className={`flex flex-col items-center justify-center gap-4 rounded-2xl bg-white p-8 text-center text-[#3e1815] ${className}`}>
      <p role="status">{darshan === undefined ? "Checking for live Aarti…" : "Watch Aarti on the temple’s YouTube channel."}</p>
      <a href={liveUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[#e47105] px-6 py-3 font-bold text-white">Open live Aarti on YouTube</a>
      <a href={liveUrl.replace(/live$/, "streams")} target="_blank" rel="noopener noreferrer" className="underline">Recent Aartis</a>
    </div>
  );

  const watchUrl = `https://www.youtube.com/watch?v=${darshan.videoId}`;
  const playing = playingId === darshan.videoId;
  const play = () => setPlayingId(darshan.videoId);

  return (
    <div className={`flex w-full flex-col overflow-hidden rounded-2xl bg-white text-[#3e1815] ${className}`}>
      <div className="relative aspect-video w-full shrink-0 bg-black">
        {playing && darshan.embeddable ? (
          <iframe
            key={darshan.videoId}
            className="absolute inset-0 h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${darshan.videoId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
            title={darshan.title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : (
          <a
            href={darshan.embeddable ? undefined : watchUrl}
            target={darshan.embeddable ? undefined : "_blank"}
            rel="noopener noreferrer"
            onClick={darshan.embeddable ? play : undefined}
            onKeyDown={(e) => { if (darshan.embeddable && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); play(); } }}
            role={darshan.embeddable ? "button" : undefined}
            tabIndex={0}
            aria-label="Play the aarti darshan"
            className="group absolute inset-0 block cursor-pointer"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://i.ytimg.com/vi/${darshan.videoId}/hqdefault.jpg`} alt="" className="h-full w-full object-cover opacity-90 transition-opacity group-hover:opacity-100" />
            <span className="absolute inset-0 flex items-center justify-center bg-black/25">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#e47105] shadow-xl transition-transform group-hover:scale-110">
                <Play className="ml-1 h-7 w-7 fill-white text-white" aria-hidden />
              </span>
            </span>
          </a>
        )}

        <span
          className={`pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-lg ${darshan.live ? "bg-red-600" : "bg-black/70"}`}
        >
          {darshan.live && (
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
            </span>
          )}
          {darshan.live ? "Aarti now" : "Latest Aarti · Replay"}
        </span>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center p-6 text-center lg:p-7">
        <p className="notranslate text-base font-semibold leading-relaxed text-[#3e1815]" translate="no">
          {darshan.title}
        </p>
        <p key={String(darshan.live)} className="mt-1.5 text-sm leading-relaxed text-[#6b4f4f]">
          {darshan.live ? "This aarti is live now." : "The latest aarti. The next one appears here by itself."}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <a
            href={watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-lg bg-[#e47105] px-6 py-3 text-sm font-bold uppercase tracking-wide text-white shadow-lg transition-opacity hover:opacity-90"
          >
            {darshan.live ? "Watch live on YouTube" : "Watch replay on YouTube"}
          </a>
          {!darshan.live && <a href={liveUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold underline">Open live channel</a>}
        </div>
      </div>
    </div>
  );
}
