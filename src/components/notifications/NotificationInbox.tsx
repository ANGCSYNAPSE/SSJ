"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { NOTIFICATIONS_CHANGED } from "@/components/notifications/NotificationBell";
import { CATEGORY_META, FILTER_CATEGORIES, timeAgo } from "@/components/notifications/meta";
import { notificationsApi, type NotificationCategory, type SiteNotification } from "@/lib/api";
import { cn } from "@/lib/utils";

type Filter = "all" | "unread" | NotificationCategory;

export default function NotificationInbox({ embedded = false }: { embedded?: boolean }) {
  const Heading = embedded ? "h2" : "h1";
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const [items, setItems] = useState<SiteNotification[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [revision, refresh] = useState(0);
  const generation = useRef(0);

  useEffect(() => {
    const onChanged = () => refresh((value) => value + 1);
    window.addEventListener(NOTIFICATIONS_CHANGED, onChanged);
    return () => window.removeEventListener(NOTIFICATIONS_CHANGED, onChanged);
  }, []);

  const query = useCallback(
    (before?: string | null) =>
      notificationsApi.feed({
        limit: 20,
        before,
        unread: filter === "unread",
        category: filter === "all" || filter === "unread" ? null : filter,
      }),
    [filter],
  );

  useEffect(() => {
    let cancelled = false;
    generation.current += 1;
    setMore(false);
    setLoading(true);
    setFailed(false);
    query()
      .then((feed) => {
        if (cancelled) return;
        setItems(feed.items);
        setCursor(feed.nextCursor);
        setUnread(feed.unread);
      })
      .catch(() => !cancelled && setFailed(true))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
      generation.current += 1;
    };
  }, [query, revision]);

  async function loadMore() {
    if (!cursor || more) return;
    const requestedGeneration = generation.current;
    setMore(true);
    try {
      const feed = await query(cursor);
      if (requestedGeneration !== generation.current) return;
      setItems((list) => [...list, ...feed.items]);
      setCursor(feed.nextCursor);
    } catch {
      if (requestedGeneration === generation.current) setFailed(true);
    } finally {
      if (requestedGeneration === generation.current) setMore(false);
    }
  }

  async function read(ids?: string[]) {
    if (saving) return;
    setSaving(true);
    setSaveFailed(false);
    try {
      await notificationsApi.markRead(ids);
      if (!ids) setFilter("all");
      window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));
    } catch {
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  }

  function open(item: SiteNotification) {
    if (!item.readAt) void read([item.id]);
    if (item.link) router.push(item.link);
  }

  const filters: { key: Filter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "unread", label: unread > 0 ? `Unread (${unread})` : "Unread" },
    ...FILTER_CATEGORIES.map((key) => ({ key: key as Filter, label: CATEGORY_META[key].label })),
  ];

  return (
    <div className={cn("min-w-0 w-full", !embedded && "mx-auto max-w-3xl px-4 py-10 sm:py-14")}>
      <div className={cn("flex flex-wrap items-end justify-between gap-3", embedded && unread === 0 && "hidden")}>
        {/* in the profile the title sits on the top line, beside Back */}
        {!embedded && (
          <div>
            <Heading className="font-serif text-3xl font-bold text-pf-6b1f1f">{"Notifications"}</Heading>
            <p className="mt-1 text-sm text-[#595656]">{"Events, seva, updates and your registration."}</p>
          </div>
        )}
        {unread > 0 && (
          <button
            type="button"
            onClick={() => void read()}
            disabled={saving || loading}
            className="flex items-center gap-1.5 rounded-lg border border-pf-e87722 px-3 py-2 text-sm font-semibold text-pf-e87722 transition-colors hover:bg-pf-fde9c8"
          >
            <CheckCheck className="h-4 w-4" aria-hidden />
            {"Mark all as read"}
          </button>
        )}
      </div>

      {saveFailed && <p role="alert" className="mt-3 text-sm text-red-800">{"Could not mark notifications as read. Please try again."}</p>}

      {/* the tabs wrap onto a second line on a narrow screen, so none is ever cut off */}
      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Filter notifications">
        {filters.map((f) => (
          <button
            key={f.key}
            type="button"
            role="tab"
            aria-selected={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={cn(
              "shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
              filter === f.key
                ? "border-pf-e87722 bg-pf-e87722 text-white"
                : "border-pf-d4af37/40 bg-white text-pf-6b1f1f hover:bg-[#fff8ec]",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-pf-d4af37/30 bg-white shadow-sm">
        {loading && (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-[#595656]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            {"Loading…"}
          </div>
        )}

        {!loading && failed && (
          <p className="px-6 py-14 text-center text-sm text-[#595656]">{"Could not load your notifications. Please refresh and try again."}</p>
        )}

        {!loading && !failed && items.length === 0 && (
          <div className="px-6 py-16 text-center">
            <Bell className="mx-auto h-9 w-9 text-pf-d4af37" aria-hidden />
            <p className="mt-3 font-medium text-pf-6b1f1f">{filter === "unread" ? "Nothing unread" : "Nothing here yet"}</p>
            <p className="mt-1 text-sm text-[#595656]">{"When there is an event, a seva drive or news from Shyam Jagat Foundation, you will see it here."}</p>
          </div>
        )}

        {!loading &&
          items.map((item) => {
            const meta = CATEGORY_META[item.category] ?? CATEGORY_META.announcement;
            return (
              <div
                key={item.id}
                className={cn("flex gap-4 border-b border-pf-d4af37/15 px-4 py-4 last:border-0 sm:px-5", !item.readAt && "bg-[#fffbf3]")}
              >
                <span className={cn("mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full", meta.tint)}>
                  <meta.Icon className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                    <p className={cn("text-pf-6b1f1f", item.readAt ? "font-medium" : "font-semibold")}>{item.title ?? meta.label}</p>
                    <span className="shrink-0 text-xs text-[#8a8585]">{timeAgo(item.createdAt)}</span>
                  </div>
                  <p className="mt-1 whitespace-pre-line [overflow-wrap:anywhere] text-sm leading-relaxed text-[#595656]">{item.message}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                    <span className="rounded-full bg-pf-6b1f1f/5 px-2 py-0.5 text-pf-6b1f1f">{meta.label}</span>
                    {item.link && (
                      <button type="button" onClick={() => open(item)} className="font-semibold text-pf-e87722 hover:underline">
                        {"Open"}
                      </button>
                    )}
                    {!item.readAt && (
                      <button type="button" onClick={() => void read([item.id])} disabled={saving} className="font-medium text-[#595656] hover:underline">
                        {"Mark as read"}
                      </button>
                    )}
                  </div>
                </div>
                {!item.readAt && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-pf-e87722" aria-label="Unread" />}
              </div>
            );
          })}
      </div>

      {cursor && !loading && (
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => void loadMore()}
            disabled={more}
            className="rounded-lg border border-pf-d4af37/50 bg-white px-5 py-2 text-sm font-semibold text-pf-6b1f1f transition-colors hover:bg-[#fff8ec] disabled:opacity-60"
          >
            {more ? "Loading…" : "Load older"}
          </button>
        </div>
      )}
    </div>
  );
}
