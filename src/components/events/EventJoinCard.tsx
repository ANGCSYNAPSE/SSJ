"use client";

import { useState } from "react";
import Link from "next/link";
import { Award, CalendarCheck, Loader2, Star } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { ApiError, eventsApi, type EventDetail, type EventRole } from "@/lib/api";
import { eventDate, eventTime, type SiteEvent } from "@/lib/events";

const ROLE_LABEL: Record<EventRole, string> = {
  attendee: "Attend",
  volunteer: "Volunteer (seva)",
  artist: "Perform as an artist",
};

const ROLE_NAME: Record<EventRole, string> = {
  attendee: "an attendee",
  volunteer: "a volunteer",
  artist: "an artist",
};

const CLOSED_TEXT: Record<string, string> = {
  cancelled: "This event has been cancelled.",
  ended: "This event is over.",
  closed: "Registration has closed.",
  not_published: "Registration is not open yet.",
};

const when = (iso: string) => `${eventDate(iso)}, ${eventTime(iso)}`;

/**
 * Joining the event: as an attendee, a volunteer or an artist (whichever the event asks for), the visitor's own registration
 * with its status and a cancel button, and, once it is over, a review.
 */
export default function EventJoinCard({
  slug,
  detail,
  signedIn,
  onChange,
}: {
  slug: string;
  detail: EventDetail<SiteEvent>;
  signedIn: boolean;
  onChange: () => void;
}) {
  const toast = useToast();
  const { event, registration, mine } = detail;
  const roles = (["attendee", "volunteer", "artist"] as EventRole[]).filter((role) =>
    role === "attendee" ? event.allowAttendees !== false : role === "volunteer" ? Boolean(event.volunteersNeeded) : Boolean(event.artistsNeeded),
  );
  const [role, setRole] = useState<EventRole>(roles[0] ?? "attendee");
  const [note, setNote] = useState("");
  const [performanceType, setPerformanceType] = useState("");
  const [busy, setBusy] = useState(false);

  const active = mine && (mine.status === "pending" || mine.status === "approved");
  const ended = event.phase === "ended" || registration.reason === "ended";
  const seatsFull = role === "attendee" && Boolean(registration.full);

  async function act(work: () => Promise<unknown>, success: string) {
    setBusy(true);
    try {
      await work();
      toast.show({ tone: "success", message: success });
      onChange();
    } catch (error) {
      toast.show({ tone: "error", message: error instanceof ApiError ? error.message : "That did not work. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  const join = () =>
    act(
      () => eventsApi.join(slug, { role, note: note.trim() || undefined, performanceType: role === "artist" ? performanceType.trim() || undefined : undefined }),
      role === "attendee" && event.approvalMode === "auto" ? "You are registered. Jai Shri Shyam!" : "Registration received. The team will confirm your place.",
    );

  const cancel = () => {
    if (!window.confirm("Cancel your registration for this event?")) return;
    void act(() => eventsApi.cancel(slug), "Your registration is cancelled.");
  };

  let body: React.ReactNode;

  if (active) {
    body = (
      <div className="flex flex-col gap-3">
        <div className={`rounded-xl px-4 py-3 ${mine.status === "approved" ? "bg-[#eaf7ee] text-[#1e7b3a]" : "bg-[#fff8e6] text-[#8a6100]"}`}>
          <p className="text-[15px] font-bold">{mine.status === "approved" ? "You're confirmed" : "Waiting for the team to confirm"}</p>
          <p className="text-[13px]">
            {"You joined as "}
            {ROLE_NAME[mine.role]}
            {"."}
          </p>
          {mine.status === "approved" && ended && mine.attendance === "present" && <p className="text-[13px]">{"You were marked present."}</p>}
        </div>
        {!ended && event.status !== "cancelled" && (
          <button
            type="button"
            onClick={cancel}
            disabled={busy}
            className="rounded-lg border border-[#c0392b] py-3 text-[15px] font-bold text-[#c0392b] transition hover:bg-[#fdf0ef] disabled:opacity-60"
          >
            {"Cancel my registration"}
          </button>
        )}
      </div>
    );
  } else if (mine?.status === "rejected") {
    body = <p className="text-[14px] text-[#595656]">{"The team could not take your registration for this event. Thank you for offering."}</p>;
  } else if (!registration.open) {
    body = (
      <p className="text-[14px] text-[#595656]">
        {registration.reason === "not_open_yet" && event.registrationOpensAt
          ? `Registration opens on ${when(event.registrationOpensAt)}.`
          : CLOSED_TEXT[registration.reason ?? ""] ?? "Registration is not open."}
        {registration.reason === "cancelled" && event.cancelReason ? ` ${event.cancelReason}` : ""}
      </p>
    );
  } else if (!roles.length) {
    body = null;
  } else if (!signedIn) {
    body = (
      <div className="flex flex-col gap-3">
        <p className="text-[14px] text-[#595656]">{"Sign in to register for this event."}</p>
        <Link
          href={`/login?next=${encodeURIComponent(`/events/${slug}`)}`}
          className="rounded-lg bg-primary py-3.5 text-center text-[15px] font-bold text-white transition hover:bg-primary-dark"
        >
          {"Sign in to join"}
        </Link>
      </div>
    );
  } else {
    body = (
      <div className="flex flex-col gap-4">
        {roles.length > 1 && (
          <div className="flex flex-col gap-2" role="radiogroup" aria-label="How you will take part">
            {roles.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={role === option}
                onClick={() => setRole(option)}
                className={`rounded-lg border px-4 py-2.5 text-left text-[14px] font-semibold transition ${
                  role === option ? "border-primary bg-cream text-primary" : "border-[rgba(212,175,55,0.35)] text-[#3e1815]"
                }`}
              >
                {ROLE_LABEL[option]}
              </button>
            ))}
          </div>
        )}
        {role === "artist" && (
          <input
            value={performanceType}
            onChange={(e) => setPerformanceType(e.target.value.slice(0, 120))}
            placeholder="What you would perform (e.g. bhajan, dance)"
            className="rounded-lg border border-[rgba(212,175,55,0.35)] px-3.5 py-2.5 text-[14px] text-[#3e1815] focus:border-primary focus:outline-none"
          />
        )}
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value.slice(0, 500))}
          rows={2}
          placeholder="A note for the team (optional)"
          className="resize-none rounded-lg border border-[rgba(212,175,55,0.35)] px-3.5 py-2.5 text-[14px] text-[#3e1815] focus:border-primary focus:outline-none"
        />
        {role === "attendee" && registration.seatsLeft !== null && (
          <p className="text-[13px] text-[#595656]">{seatsFull ? "All seats are taken." : `${registration.seatsLeft} seats left.`}</p>
        )}
        {mine?.status === "cancelled" && <p className="text-[13px] text-[#595656]">{"You cancelled earlier. You can join again."}</p>}
        <button
          type="button"
          onClick={join}
          disabled={busy || seatsFull}
          className="flex items-center justify-center gap-2 rounded-lg bg-primary py-3.5 text-[15px] font-bold text-white transition hover:bg-primary-dark disabled:opacity-60"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {role === "attendee" ? "Register to attend" : role === "volunteer" ? "Offer to volunteer" : "Offer to perform"}
        </button>
        {event.registrationClosesAt && <p className="text-xs text-[#6b6b6b]">{`Registration closes on ${when(event.registrationClosesAt)}.`}</p>}
      </div>
    );
  }

  const canReview = ended && event.reviewsEnabled !== false && mine?.status === "approved" && mine.attendance !== "absent";
  const certificates = ended && mine?.status === "approved" && event.certificateRule && event.certificateRule !== "none";

  if (!body && !canReview) return null;

  return (
    <div className="flex flex-col gap-5 rounded-[20px] border border-[rgba(212,175,55,0.35)] bg-white p-6 shadow-[0px_12px_16px_rgba(139,0,0,0.08)] sm:p-8">
      <h2 className="flex items-center gap-2 font-serif text-[26px] font-bold text-[#3e1815]">
        <CalendarCheck className="h-6 w-6 text-primary" aria-hidden />
        {"Take part"}
      </h2>
      {body}
      {certificates && (
        <p className="flex items-start gap-2 text-[13px] text-[#595656]">
          <Award className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
          <span>
            {"Certificates are issued by the team after the event. Yours will appear in "}
            <Link href="/profile#events" className="font-bold text-primary hover:underline">
              {"your profile"}
            </Link>
            {"."}
          </span>
        </p>
      )}
      {canReview && <ReviewForm slug={slug} />}
    </div>
  );
}

function ReviewForm({ slug }: { slug: string }) {
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  if (done) return <p className="text-[14px] text-[#1e7b3a]">{"Thank you. Your review will appear once the team has seen it."}</p>;

  async function send() {
    setBusy(true);
    try {
      await eventsApi.review(slug, { rating, body: body.trim() || undefined });
      setDone(true);
    } catch (error) {
      const message = error instanceof ApiError ? error.message : "That did not work. Please try again.";
      if (error instanceof ApiError && error.status === 409) setDone(true);
      toast.show({ tone: error instanceof ApiError && error.status === 409 ? "info" : "error", message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 border-t border-[rgba(212,175,55,0.25)] pt-4">
      <p className="text-[15px] font-bold text-[#3e1815]">{"How was it?"}</p>
      <div className="flex gap-1" role="radiogroup" aria-label="Your rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} of 5`} onClick={() => setRating(n)} className="text-primary">
            <Star className="h-7 w-7" fill={n <= rating ? "currentColor" : "none"} aria-hidden />
          </button>
        ))}
      </div>
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value.slice(0, 2000))}
        rows={3}
        placeholder="Share your experience (optional)"
        className="resize-none rounded-lg border border-[rgba(212,175,55,0.35)] px-3.5 py-2.5 text-[14px] text-[#3e1815] focus:border-primary focus:outline-none"
      />
      <button
        type="button"
        onClick={send}
        disabled={busy || !rating}
        className="rounded-lg bg-primary py-3 text-[15px] font-bold text-white transition hover:bg-primary-dark disabled:opacity-60"
      >
        {"Send review"}
      </button>
    </div>
  );
}
