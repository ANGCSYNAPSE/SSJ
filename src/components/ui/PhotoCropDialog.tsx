"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, RotateCw, X, ZoomIn, ZoomOut } from "lucide-react";

/** The size of the round window the photo is framed in, and of the picture that is saved. */
const FRAME = 280;
const OUTPUT = 640;

/**
 * After a photo is chosen: it opens here to be framed before it is used. Drag it to move it, zoom in or out, and turn it a
 * quarter at a time; what is inside the circle is saved as a square picture.
 */
export default function PhotoCropDialog({ file, onCancel, onDone, title = "Adjust your photo" }: { file: File; onCancel: () => void; onDone: (cropped: File) => void; title?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [turn, setTurn] = useState(0); // quarter turns, clockwise
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    const image = new Image();
    image.onload = () => setImg(image);
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onCancel]);

  // The photo's size once turned, and the scale at which it just covers the circle.
  const sideways = turn % 2 === 1;
  const w = img ? (sideways ? img.naturalHeight : img.naturalWidth) : 1;
  const h = img ? (sideways ? img.naturalWidth : img.naturalHeight) : 1;
  const cover = FRAME / Math.min(w, h);
  const scale = cover * zoom;

  /** Keeps the photo covering the whole circle, so no empty corner is ever saved. */
  const clamp = (x: number, y: number, s = scale) => {
    const maxX = Math.max(0, (w * s - FRAME) / 2);
    const maxY = Math.max(0, (h * s - FRAME) / 2);
    return { x: Math.min(maxX, Math.max(-maxX, x)), y: Math.min(maxY, Math.max(-maxY, y)) };
  };

  const setZoomTo = (z: number) => {
    const next = Math.min(4, Math.max(1, z));
    setZoom(next);
    setOffset((o) => clamp(o.x, o.y, cover * next));
  };

  async function save() {
    if (!img) return;
    setSaving(true);
    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT;
    canvas.height = OUTPUT;
    const ctx = canvas.getContext("2d");
    if (!ctx) return onDone(file);
    const k = OUTPUT / FRAME;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, OUTPUT, OUTPUT);
    ctx.translate(OUTPUT / 2 + offset.x * k, OUTPUT / 2 + offset.y * k);
    ctx.rotate((turn * Math.PI) / 2);
    const s = scale * k;
    ctx.drawImage(img, (-img.naturalWidth * s) / 2, (-img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
    canvas.toBlob(
      (blob) => {
        setSaving(false);
        if (!blob) return onDone(file);
        const name = file.name.replace(/\.[^.]+$/, "") || "photo";
        onDone(new File([blob], `${name}.jpg`, { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.9,
    );
  }

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/70 backdrop-blur-[2px] sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div role="dialog" aria-modal="true" aria-label={title} className="gs-rise flex w-full max-w-[420px] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <header className="flex items-center justify-between gap-3 border-b border-[#f0e6d9] px-5 py-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#6b1f1f]">{title}</h2>
            <p className="text-xs text-[#6b6b6b]">{"Drag to move it. Zoom and turn until it looks right."}</p>
          </div>
          <button type="button" onClick={onCancel} aria-label="Close" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fdf6ec] text-[#3e1815] hover:bg-[#f3e3c3]">
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex flex-col items-center gap-4 bg-[#1d0b0b] px-5 py-6">
          <div
            className="relative touch-none select-none overflow-hidden rounded-full ring-4 ring-[#e0b94f] ring-offset-4 ring-offset-[#1d0b0b]"
            style={{ width: FRAME, height: FRAME, cursor: drag.current ? "grabbing" : "grab" }}
            onPointerDown={(e) => {
              (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
              drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (d) setOffset(clamp(d.ox + e.clientX - d.x, d.oy + e.clientY - d.y));
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
            onWheel={(e) => setZoomTo(zoom - e.deltaY * 0.002)}
          >
            {src && img && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={src}
                alt=""
                draggable={false}
                className="pointer-events-none absolute left-1/2 top-1/2 max-w-none"
                style={{
                  width: img.naturalWidth * scale,
                  height: img.naturalHeight * scale,
                  transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) rotate(${turn * 90}deg)`,
                }}
              />
            )}
          </div>

          <div className="flex w-full max-w-[300px] items-center gap-3 text-white">
            <button type="button" onClick={() => setZoomTo(zoom - 0.25)} aria-label="Zoom out" className="rounded-full p-1.5 hover:bg-white/10">
              <ZoomOut className="h-5 w-5" />
            </button>
            <input type="range" min={1} max={4} step={0.01} value={zoom} onChange={(e) => setZoomTo(Number(e.target.value))} aria-label="Zoom" className="flex-1 accent-[#f47700]" />
            <button type="button" onClick={() => setZoomTo(zoom + 0.25)} aria-label="Zoom in" className="rounded-full p-1.5 hover:bg-white/10">
              <ZoomIn className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setTurn((t) => (t + 1) % 4);
                setOffset({ x: 0, y: 0 });
              }}
              aria-label="Turn"
              title="Turn"
              className="rounded-full p-1.5 hover:bg-white/10"
            >
              <RotateCw className="h-5 w-5" />
            </button>
          </div>
        </div>

        <footer className="flex items-center justify-end gap-3 px-5 py-4">
          <button type="button" onClick={onCancel} className="rounded-full px-5 py-2.5 text-sm font-semibold text-[#6b1f1f] hover:bg-[#fdf6ec]">
            {"Cancel"}
          </button>
          <button type="button" onClick={save} disabled={!img || saving} className="inline-flex items-center gap-2 rounded-full bg-[#e87722] px-6 py-2.5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(232,119,34,0.35)] disabled:opacity-60">
            <Check className="h-4 w-4" aria-hidden /> {"Use this photo"}
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
