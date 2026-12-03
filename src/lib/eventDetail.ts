"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { eventsApi, type EventDetail } from "@/lib/api";
import type { SiteEvent } from "@/lib/events";

/**
 * One event's joining details: whether it is open, the published reviews, and the visitor's own registration. Asked again
 * when the visitor signs in or out. Null while loading, and when the backend cannot say (the page then shows the event
 * without the joining panel).
 */
export function useEventDetail(idOrSlug: string) {
  const { user, loading } = useAuth();
  const [detail, setDetail] = useState<EventDetail<SiteEvent> | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (loading) return;
    let cancelled = false;
    eventsApi
      .detail<SiteEvent>(idOrSlug)
      .then((found) => {
        if (!cancelled) setDetail(found);
      })
      .catch(() => {
        if (!cancelled) setDetail(null);
      });
    return () => {
      cancelled = true;
    };
  }, [idOrSlug, user?.id, loading, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { detail, reload, signedIn: Boolean(user) };
}
