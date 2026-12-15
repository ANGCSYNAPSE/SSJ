"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { categoryByKey } from "@/components/auth/signup/categories";
import { useToast, type ToastOptions, type ToastTone } from "@/components/ui/Toast";
import { eventsApi, notificationsApi, sevaActivitiesApi, teamApi, type EventRole, type SiteNotification } from "@/lib/api";
import { ACCOUNT_CHANGED, NOTIFICATIONS_CHANGED } from "./NotificationBell";

// A refund or payment message shows up within a minute while the tab is open, and at once when the person comes back to it.
const POLL_MS = 60_000;
/** Only something sent in the last day pops up; older unread ones wait quietly in the bell. */
const FRESH_MS = 24 * 60 * 60 * 1000;
/** A pile of unread messages never becomes a wall of toasts: at most three, shown one at a time as tabs (the rest are in the bell). */
const MAX_TOASTS = 3;
const maxToasts = () => MAX_TOASTS;

const TONE: Record<SiteNotification["kind"], ToastTone> = {
  info: "info",
  success: "success",
  warning: "warning",
};

/** A short button label for the pages an admin can link a message to. */
function actionLabel(href: string): string {
  if (href === "/complete-profile") return "Complete my profile";
  if (href === "/") return "Go to home";
  if (href.startsWith("/events")) return "View event";
  if (href.startsWith("/initiatives")) return "See initiative";
  if (href.startsWith("/blog")) return "Read more";
  if (href.startsWith("/donation") || href.startsWith("/seva")) return "Give Seva";
  if (href.startsWith("/profile")) return "Open my profile";
  return "Open";
}

const JOIN_LABEL: Record<string, string> = { attendee: "Join", volunteer: "Join as volunteer", artist: "Join as artist" };

/** When it was sent, as a short line under the message. */
const sentAt = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/**
 * The buttons a message offers. Each one calls the real API (join, cancel, accept, decline, withdraw); `done` tells the
 * person it worked and refreshes the page's numbers. Anything else just opens the message's page.
 */
function actionsFor(item: SiteNotification, done: (message: string) => void): ToastOptions["actions"] {
  const d = item.data ?? {};
  const link = item.link ?? undefined;
  const view = (label = "View details") => (link ? [{ label, href: link, plain: true }] : []);
  const event = d.slug ?? d.eventId;
  switch (d.type) {
    case "event_invite":
      if (!event) break;
      return [
        {
          label: JOIN_LABEL[d.role ?? "attendee"] ?? "Join",
          run: async () => {
            await eventsApi.join(event, { role: (d.role ?? "attendee") as EventRole });
            done("You have joined. Jai Shri Shyam!");
          },
        },
        ...view(),
      ];
    case "event_registration":
      if (!event || d.status === "rejected" || d.status === "cancelled") break;
      return [
        ...(link ? [{ label: "View details", href: link }] : []),
        {
          label: "Cancel my place",
          plain: true,
          run: async () => {
            if (!window.confirm("Cancel your place at this event?")) throw new Error("Nothing was cancelled.");
            await eventsApi.cancel(event);
            done("Your place is cancelled.");
          },
        },
      ];
    case "change_offer":
      if (!d.changeId) break;
      return [
        {
          label: "Accept",
          run: async () => {
            await teamApi.acceptChange(d.changeId!);
            done("Accepted. Your profile shows what is left to do.");
          },
        },
        {
          label: "Decline",
          plain: true,
          run: async () => {
            if (!window.confirm("Decline this offer? Your designation stays as it is.")) throw new Error("Nothing was changed.");
            await teamApi.declineChange(d.changeId!);
            done("Declined. Your designation stays as it is.");
          },
        },
        ...view("View the offer"),
      ];
    case "payment_request":
      return [
        { label: "Pay now", href: "/profile#team" },
        { label: "View breakdown", href: "/profile#team", plain: true },
        ...(d.changeId || d.appointmentId
          ? [
              {
                label: "Decline",
                plain: true,
                run: async () => {
                  if (!window.confirm("Withdraw this application? Nothing more is owed for it.")) throw new Error("Nothing was changed.");
                  if (d.changeId) await teamApi.declineChange(d.changeId);
                  else await teamApi.withdraw(d.appointmentId!);
                  done("Withdrawn.");
                },
              },
            ]
          : []),
      ];
    case "payment_failed":
      return link ? [{ label: "Try again", href: link }] : undefined;
    case "seva_invite":
      if (!d.activityId) break;
      return [
        {
          label: "Join",
          run: async () => {
            await sevaActivitiesApi.join(d.activityId!);
            done("You have joined the seva. Jai Shri Shyam!");
          },
        },
        { label: "View", href: "/profile#seva", plain: true },
      ];
    case "certificate":
      return link ? [{ label: "View certificate", href: link }] : undefined;
  }
  return link ? [{ label: actionLabel(link), href: link }] : undefined;
}

/**
 * Shows the messages an admin has sent as toasts while the person is signed
 * in: once when the page loads, then every minute. A message stays on screen
 * until it is dismissed or its button is used, and only then is it marked
 * read. Only recent ones (up to three) pop up; everything else is in the bell.
 */
export default function NotificationWatcher() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const pathname = usePathname();
  const shown = useRef(new Set<string>());
  const reminded = useRef<string | null>(null);
  // Every toast this watcher put on screen, so signing out can take them away: a reminder about someone's profile
  // must not stay on the login screen.
  const mine = useRef(new Set<number>());

  useEffect(() => {
    if (user) return;
    toast.clear(mine.current);
    mine.current.clear();
  }, [user, toast]);

  // Someone who registered but left details blank is reminded once per visit,
  // even if no admin has written to them. Not while they're already on the
  // page that fixes it, or just after submitting a registration.
  useEffect(() => {
    if (!user) {
      reminded.current = null;
      return;
    }
    if (pathname.startsWith("/complete-profile") || pathname.startsWith("/signup")) return;
    const unfinished = user.profiles?.find((p) => p.isComplete === false);
    if (!unfinished || reminded.current === user.id) return;
    reminded.current = user.id;
    const label = categoryByKey(unfinished.category)?.label ?? unfinished.category;
    const left = unfinished.missing?.length ?? 0;
    const reminderId = toast.show({
      tone: "warning",
      title: "Finish your profile",
      message: `Your ${label.toLowerCase()} registration still needs ${left} detail${left === 1 ? "" : "s"}. It only takes a minute.`,
      action: { label: "Complete my profile", href: "/complete-profile" },
      duration: 10000,
    });
    mine.current.add(reminderId);
  }, [user, pathname, toast]);

  useEffect(() => {
    if (!user) {
      shown.current.clear();
      return;
    }

    let cancelled = false;

    async function check() {
      let unread: SiteNotification[];
      try {
        unread = await notificationsApi.unread();
      } catch {
        return; // A missed check is fine; the next one tries again.
      }
      if (cancelled) return;

      const fresh = unread.filter((n) => !shown.current.has(n.id) && Date.now() - new Date(n.createdAt).getTime() < FRESH_MS);
      // The rest are still in the bell; remember them so they never pop up later.
      for (const n of unread) shown.current.add(n.id);
      // Anything new may have changed numbers on the page (a payment, a refund, a review, a verification): refresh them
      // without a reload. Any new message counts, whatever its category, so an older backend that sends none still works.
      if (fresh.length > 0) {
        void refreshUser();
        window.dispatchEvent(new Event(ACCOUNT_CHANGED));
      }
      // A volunteer-only account has no notifications: the check above still keeps the page up to date, but nothing pops up.
      if (user?.access === "volunteer") return;
      // a new rank gets its own celebration (RankCelebration), not a toast
      for (const item of fresh.filter((n) => !/^New rank:/.test(n.title ?? "")).slice(0, maxToasts())) {
        // one short line, gone in a second: the whole message stays in the bell
        const id = toast.show({
          tone: TONE[item.kind] ?? "info",
          title: item.title ?? undefined,
          message: item.message,
          brief: true,
          href: item.link ?? undefined,
          actions: actionsFor(item, (message) => {
            toast.show({ tone: "success", message, brief: true });
            void refreshUser();
            window.dispatchEvent(new Event(ACCOUNT_CHANGED));
          }),
          onClose: (reason) => {
            if (reason !== "timeout") {
              void notificationsApi.markRead([item.id]).then(() => window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED))).catch(() => {});
            }
          },
        });
        mine.current.add(id);
      }
    }

    void check();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void check();
    }, POLL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [user, toast, refreshUser]);

  return null;
}
