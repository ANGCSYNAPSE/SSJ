"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { CheckCircle2, CircleAlert, Info, Loader2, TriangleAlert, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastTone = "info" | "success" | "warning" | "error";

export interface ToastOptions {
  tone?: ToastTone;
  title?: string;
  message: string;
  /** A button inside the toast that goes somewhere (an in-site path). */
  action?: { label: string; href: string };
  /**
   * Buttons that do something (join, accept, decline...). `run` may be slow: the button waits, then the toast closes. A
   * `run` that throws keeps the toast open with the error under it.
   */
  actions?: { label: string; run?: () => Promise<void> | void; href?: string; plain?: boolean }[];
  /** A small line under the message: when it was sent, what it is about. */
  meta?: string;
  /** Milliseconds until it disappears on its own. 0 keeps it until dismissed. Default 6000 (1000 when brief). */
  duration?: number;
  /**
   * One small line (title and a short message) that is gone in a second: for news that is also kept in the bell. Pointing at
   * it pauses it. Only the first of `actions` is offered, and a tap opens `href`.
   */
  brief?: boolean;
  href?: string;
  /** Fires when the toast is closed — by the person, by its button, or by timing out. */
  onClose?: (reason: "dismissed" | "action" | "timeout") => void;
}

interface ToastItem extends ToastOptions {
  id: number;
  tone: ToastTone;
}

interface ToastApi {
  show: (options: ToastOptions) => number;
  dismiss: (id: number) => void;
  /** Removes these toasts without running their onClose (for example when the person signs out). */
  clear: (ids: Iterable<number>) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const TONES: Record<ToastTone, { icon: LucideIcon; bar: string; iconColor: string }> = {
  info: { icon: Info, bar: "bg-sky-500", iconColor: "text-sky-600" },
  success: { icon: CheckCircle2, bar: "bg-green-500", iconColor: "text-green-600" },
  warning: { icon: TriangleAlert, bar: "bg-primary", iconColor: "text-primary" },
  error: { icon: CircleAlert, bar: "bg-red-500", iconColor: "text-red-600" },
};

/** On a phone a toast is small and quick: one second each, so it never sits over the page. Touching it holds it. */
const PHONE_MS = 1000;
/** A brief toast is gone in a second. */
const BRIEF_MS = 1000;

function usePhone() {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 639px)");
    const update = () => setPhone(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return phone;
}

function ToastCard({
  toast,
  onClose,
  running,
  compact,
}: {
  toast: ToastItem;
  onClose: (reason: "dismissed" | "action" | "timeout") => void;
  /** only the toast on show counts down; the others wait their turn behind the tabs */
  running: boolean;
  compact: boolean;
}) {
  const { icon: Icon, bar, iconColor } = TONES[toast.tone];
  // the person touched or pointed at it: it stays until they act or close it
  const [held, setHeld] = useState(false);
  const wanted = toast.duration ?? (toast.brief ? BRIEF_MS : 6000);
  const duration = held ? 0 : compact ? PHONE_MS : wanted;
  const [busy, setBusy] = useState<number | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  async function run(i: number, work: () => Promise<void> | void) {
    setBusy(i);
    setFailure(null);
    try {
      await work();
      onClose("action");
    } catch (err) {
      setFailure(err instanceof Error && err.message ? err.message : "That did not work. Please try again.");
      setBusy(null);
    }
  }

  useEffect(() => {
    if (duration === 0 || !running) return;
    const timer = window.setTimeout(() => onClose("timeout"), duration);
    return () => window.clearTimeout(timer);
  }, [duration, running, onClose]);

  if (toast.brief) {
    const first = toast.actions?.[0];
    const text = (
      <>
        {toast.title && <b className="font-bold text-maroon">{toast.title}</b>}
        {toast.title && toast.message ? <span className="text-muted-foreground">{" · "}</span> : null}
        <span className="text-foreground/80">{toast.message}</span>
      </>
    );
    return (
      <div
        role={toast.tone === "error" ? "alert" : "status"}
        // pointing at it pauses it; moving away lets it go
        onMouseEnter={() => setHeld(true)}
        onMouseLeave={() => setHeld(false)}
        className="gs-toast-in pointer-events-auto flex w-full items-center gap-2 overflow-hidden rounded-full border border-border bg-white py-1.5 pl-1.5 pr-2 shadow-[0_8px_22px_rgba(107,31,31,0.15)]"
      >
        <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#fbf6ee]")}>
          <Icon className={cn("h-4 w-4", iconColor)} aria-hidden />
        </span>
        {toast.href ? (
          <Link href={toast.href} onClick={() => onClose("action")} className="min-w-0 flex-1 truncate text-[13px] hover:underline">
            {text}
          </Link>
        ) : (
          <p className="min-w-0 flex-1 truncate text-[13px]">{text}</p>
        )}
        {first &&
          (first.href ? (
            <Link href={first.href} onClick={() => onClose("action")} className="shrink-0 rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-white hover:opacity-90">
              {first.label}
            </Link>
          ) : first.run ? (
            <button type="button" disabled={busy !== null} onClick={() => void run(0, first.run!)} className="flex shrink-0 items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-white hover:opacity-90 disabled:opacity-60">
              {busy === 0 && <Loader2 className="h-3 w-3 animate-spin" aria-hidden />}
              {first.label}
            </button>
          ) : null)}
        <button type="button" onClick={() => onClose("dismissed")} aria-label="Dismiss" className="shrink-0 text-muted-foreground transition-colors hover:text-maroon">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div
      role={toast.tone === "error" ? "alert" : "status"}
      onPointerDown={() => setHeld(true)}
      onMouseEnter={() => !compact && setHeld(true)}
      className="gs-toast-in pointer-events-auto relative flex w-full overflow-hidden rounded-xl border border-border bg-white shadow-[0_12px_32px_rgba(107,31,31,0.18)]"
    >
      <span className={cn("shrink-0", compact ? "w-1" : "w-1.5", bar)} aria-hidden />
      <div className={cn("flex flex-1 items-start", compact ? "gap-2 p-2.5" : "gap-3 p-3.5")}>
        <Icon className={cn("mt-0.5 shrink-0", compact ? "h-4 w-4" : "h-5 w-5", iconColor)} aria-hidden />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {toast.title && <p className={cn("font-bold text-maroon", compact ? "truncate text-[13px]" : "text-sm")}>{toast.title}</p>}
          <p className={cn("leading-snug text-foreground", compact ? "line-clamp-2 text-[12px]" : "text-[13px]")}>{toast.message}</p>
          {toast.meta && !compact && <p className="text-[11px] text-muted-foreground">{toast.meta}</p>}
          {toast.actions && toast.actions.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1.5">
              {toast.actions.map((a, i) => {
                const style = cn(
                  "flex w-fit items-center gap-1 rounded-full font-semibold transition-opacity hover:opacity-90 disabled:opacity-50",
                  compact ? "px-2.5 py-0.5 text-[11px]" : "px-3.5 py-1 text-xs",
                  a.plain ? "border border-primary text-primary" : "bg-primary text-white",
                );
                return a.href && !a.run ? (
                  <Link key={a.label} href={a.href} onClick={() => onClose("action")} className={style}>
                    {a.label}
                  </Link>
                ) : (
                  <button key={a.label} type="button" disabled={busy !== null} onClick={() => a.run && void run(i, a.run)} className={style}>
                    {busy === i && <Loader2 className="h-3 w-3 animate-spin" aria-hidden />}
                    {a.label}
                  </button>
                );
              })}
            </div>
          )}
          {failure && <p className="text-[12px] font-medium text-red-700">{failure}</p>}
          {toast.action && (
            <Link
              href={toast.action.href}
              onClick={() => onClose("action")}
              className="mt-1 w-fit rounded-full bg-primary px-3.5 py-1 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            >
              {toast.action.label}
            </Link>
          )}
        </div>
        <button
          type="button"
          onClick={() => onClose("dismissed")}
          aria-label="Dismiss"
          className="shrink-0 text-muted-foreground transition-colors hover:text-maroon"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const current = useRef<ToastItem[]>([]);
  current.current = toasts;
  const closed = useRef(new Set<number>());

  const close = useCallback((id: number, reason: "dismissed" | "action" | "timeout") => {
    // Closed once only, even if a timeout and a click land together.
    if (closed.current.has(id)) return;
    closed.current.add(id);
    const found = current.current.find((t) => t.id === id);
    setToasts((prev) => prev.filter((t) => t.id !== id));
    found?.onClose?.(reason);
  }, []);

  const show = useCallback((options: ToastOptions) => {
    const id = nextId.current++;
    setToasts((prev) => [...prev, { ...options, id, tone: options.tone ?? "info" }]);
    return id;
  }, []);
  // Toasts are one deck, not a pile: one shows, the others wait as tabs above it and come up one after another.
  const [picked, setPicked] = useState<number | null>(null);
  const phone = usePhone();

  const dismiss = useCallback((id: number) => close(id, "dismissed"), [close]);
  const clear = useCallback((ids: Iterable<number>) => {
    const gone = new Set(ids);
    for (const id of gone) closed.current.add(id);
    setToasts((prev) => prev.filter((t) => !gone.has(t.id)));
  }, []);
  const api = useMemo<ToastApi>(() => ({ show, dismiss, clear }), [show, dismiss, clear]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      {/* A computer: the bottom corner, clear of the header's menus. A phone: a small strip under the header, clear of the
          bottom bar, gone in a moment. */}
      <ToastDeck toasts={toasts} picked={picked} onPick={setPicked} phone={phone} onClose={close} />
    </ToastContext.Provider>
  );
}

function ToastDeck({
  toasts,
  picked,
  onPick,
  phone,
  onClose,
}: {
  toasts: ToastItem[];
  picked: number | null;
  onPick: (id: number) => void;
  phone: boolean;
  onClose: (id: number, reason: "dismissed" | "action" | "timeout") => void;
}) {
  if (toasts.length === 0) return null;
  // the one picked, or else the oldest still waiting, so they come up in the order they arrived
  const active = toasts.find((t) => t.id === picked) ?? toasts[0];
  return (
    <div
      className={cn(
        "pointer-events-none fixed z-[100] flex flex-col gap-1.5",
        phone ? "inset-x-3 top-[72px]" : "bottom-6 right-6 w-[380px] max-w-[calc(100vw-2rem)]",
      )}
    >
      {toasts.length > 1 && (
        <div role="tablist" aria-label="Messages" className="pointer-events-auto flex items-center gap-1 self-end rounded-full border border-border bg-white/95 p-1 shadow-sm backdrop-blur">
          {toasts.map((t, i) => {
            const on = t.id === active.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={on}
                aria-label={t.title ?? t.message}
                title={t.title ?? t.message}
                onClick={() => onPick(t.id)}
                className={cn(
                  "flex h-6 min-w-6 items-center justify-center gap-1 rounded-full px-2 text-[11px] font-bold transition-colors",
                  on ? "bg-primary text-white" : "text-maroon hover:bg-[#fff1d8]",
                )}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", on ? "bg-white" : TONES[t.tone].bar)} aria-hidden />
                {i + 1}
              </button>
            );
          })}
        </div>
      )}
      <ToastCard key={active.id} toast={active} running compact={phone} onClose={(reason) => onClose(active.id, reason)} />
    </div>
  );
}

export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside <ToastProvider>.");
  return context;
}
