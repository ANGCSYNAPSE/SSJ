"use client";

import { notificationsApi } from "@/lib/api";
import NotificationInbox from "@/components/notifications/NotificationInbox";
import { useProfileHeaderAvatar } from "@/components/profile/ProfileShell";
import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Award, Bell, Menu, CalendarCheck, Gift, Images, Network, CheckCircle2, CircleAlert, HandHeart, CreditCard, UsersRound, Sparkles, LayoutDashboard, MessageSquareText, Pencil, Settings, Star, UserRound, Users, Wallet } from "lucide-react";
import { ProfileBottomNav, ProfileSidebar, useSideWidth, type NavGroup, type NavTab } from "@/components/profile/ProfileNav";
import UpgradeProfileDialog from "@/components/profile/UpgradeProfileDialog";
import RequireAuth from "@/components/auth/RequireAuth";
import { ACCOUNT_CHANGED, NOTIFICATIONS_CHANGED } from "@/components/notifications/NotificationBell";
import EditProfileDialog from "@/components/profile/EditProfileDialog";
import ProfileHero from "@/components/profile/ProfileHero";
import { ActivityList, SevaChart } from "@/components/profile/ProfileOverview";
import RegistrationEditor from "@/components/profile/RegistrationEditor";
import { DetailsCard } from "@/components/profile/ProfileDetails";
import ProfileGallery from "@/components/profile/ProfileGallery";
import VerifyPhoneDialog from "@/components/profile/VerifyPhoneDialog";
import MyQrDialog from "@/components/card/MyQrDialog";
import MemberUpgrade from "@/components/profile/MemberUpgrade";
import RegistrationFeeCard from "@/components/payments/RegistrationFeeCard";
import VolunteerCard from "@/components/profile/VolunteerCard";
import VolunteerUpgrade from "@/components/profile/VolunteerUpgrade";
import DigitalCardSection from "@/components/profile/DigitalCardSection";
import CertificateSection from "@/components/profile/CertificateSection";
import ReferralSection, { ReferralStrip } from "@/components/profile/ReferralSection";
import MyMembers from "@/components/profile/MyMembers";
import Transactions from "@/components/payments/Transactions";
import MyCertificates from "@/components/profile/MyCertificates";
import MyEvents from "@/components/profile/MyEvents";
import MySeva from "@/components/profile/MySeva";
import { AccountSettings, MyReviews, OverviewFacts, PointsRewards } from "@/components/profile/ProfileSections";
import MyTeam from "@/components/profile/MyTeam";
import { useAuth } from "@/components/auth/AuthProvider";
import { categoryByKey, type Field } from "@/components/auth/signup/categories";
import { ApiError, meApi, uploadsApi, type Dashboard, type DashboardProfile } from "@/lib/api";
import { cn } from "@/lib/utils";
import AdSlot from "@/components/ui/AdSlot";
import PhotoCropDialog from "@/components/ui/PhotoCropDialog";

const STATUS_STYLE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-700",
  blocked: "bg-red-100 text-red-700",
};

const isBlank = (v: unknown) =>
  v === undefined || v === null || (typeof v === "string" && v.trim() === "") || (Array.isArray(v) && v.length === 0);


/** One stored value as something readable. */
function Value({ field, value }: { field: Field; value: unknown }) {
  if (isBlank(value)) return null;
  if (field.type === "file" && typeof value === "string") {
    return (
      <a href={value} target="_blank" rel="noreferrer" className="font-semibold text-primary hover:underline">
        View uploaded file
      </a>
    );
  }
  if (field.type === "files" && Array.isArray(value)) {
    return (
      <span className="flex flex-wrap gap-2">
        {value.map((url, i) => (
          <a key={String(url)} href={String(url)} target="_blank" rel="noreferrer" className="font-semibold text-primary hover:underline">
            File {i + 1}
          </a>
        ))}
      </span>
    );
  }
  if (typeof value === "boolean") return <>{value ? "Yes" : "No"}</>;
  if (Array.isArray(value)) return <>{value.join(", ")}</>;
  return <>{String(value)}</>;
}

function Bar({ percent }: { percent: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-[#f3e3c3]">
      <div
        className="h-full rounded-full bg-gradient-to-r from-[#f47700] to-[#ffb347] transition-all duration-700"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

function ProfileCard({ profile, onSaved }: { profile: DashboardProfile; onSaved: () => void | Promise<void> }) {
  // While something required is still missing, the blank fields are open for filling at once; a complete profile shows its details to read.
  const [editing, setEditing] = useState(!profile.isComplete);
  const category = categoryByKey(profile.category);
  if (!category) return null;
  const data = profile.data ?? {};
  const Icon = category.icon;

  return (
    <section className="overflow-hidden rounded-2xl border border-[#d4af37]/30 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-4 border-b border-[#d4af37]/20 bg-[#fff8ec] px-5 py-4">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-white">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-serif text-lg font-bold text-maroon">{category.label}</h3>
          <div key={profile.completion} className="mt-1 flex items-center gap-3">
            <div className="w-40">
              <Bar percent={profile.completion} />
            </div>
            <span className="text-xs font-semibold text-[#595656]">{profile.completion}% complete</span>
          </div>
        </div>
        <span key={profile.status} className={cn("rounded-full px-3 py-1 text-xs font-bold capitalize", STATUS_STYLE[profile.status] ?? "bg-gray-100 text-gray-700")}>
          {profile.status}
        </span>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-all hover:-translate-y-0.5",
              profile.isComplete ? "border border-[#e0b94f] text-maroon hover:bg-[#fff1d8]" : "bg-primary text-white hover:opacity-90",
            )}
          >
            {profile.isComplete ? (
              <>
                <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit details
              </>
            ) : (
              <>
                Complete now <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </>
            )}
          </button>
        )}
      </div>

      {profile.isComplete ? (
        <p className="flex items-center gap-2 bg-green-50 px-5 py-2.5 text-xs font-semibold text-green-800">
          <CheckCircle2 className="h-4 w-4" aria-hidden /> Everything required is filled in.
        </p>
      ) : (
        <p key={profile.missing.length} className="flex items-center gap-2 bg-amber-50 px-5 py-2.5 text-xs font-semibold text-amber-800">
          <CircleAlert className="h-4 w-4" aria-hidden /> {profile.missing.length} required detail
          {profile.missing.length === 1 ? "" : "s"} still missing.
        </p>
      )}

      {editing ? (
        <RegistrationEditor
          category={category}
          data={data}
          onCancel={() => setEditing(false)}
          onSaved={async () => {
            await onSaved();
            setEditing(false);
          }}
        />
      ) : (
      <div key={JSON.stringify(data)} className="flex flex-col gap-6 px-5 py-5">
        {category.steps.map((step) => {
          const fields = step.fields.filter((f) => !f.local && f.type !== "checkbox");
          if (fields.length === 0) return null;
          return (
            <div key={step.title}>
              <h4 className="mb-3 text-[13px] font-bold uppercase tracking-wide text-primary">{step.title}</h4>
              <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
                {fields.map((field) => {
                  const value = data[field.key];
                  const filled = !isBlank(value);
                  return (
                    <div key={field.key} className="min-w-0">
                      <dt className="text-xs text-[#8a8580]">{field.label.replace(" (Optional)", "")}</dt>
                      <dd className="mt-0.5 break-words text-sm font-medium text-[#3e1815]">
                        {filled ? <Value field={field} value={value} /> : <span aria-label="Not filled" className="text-[#c9c0b6]">{"—"}</span>}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          );
        })}
      </div>
      )}
    </section>
  );
}

/** The thirteen sections of the account, in the order they are listed. */
type TabKey =
  | "overview"
  | "personal"
  | "gallery"
  | "events"
  | "seva"
  | "certificates"
  | "team"
  | "membership"
  | "upgrade"
  | "referrals"
  | "members"
  | "points"
  | "payments"
  | "notifications"
  | "reviews"
  | "settings";
const TAB_KEYS: TabKey[] = ["overview", "personal", "gallery", "events", "seva", "certificates", "team", "membership", "upgrade", "referrals", "members", "points", "payments", "notifications", "reviews", "settings"];

/** What a volunteer-only account (free, nothing else done yet) sees. */
const SHORT_TABS: TabKey[] = ["overview", "personal", "gallery", "events", "seva", "certificates", "team", "membership", "upgrade", "notifications", "settings"];

/** The sections shown as tabs under "My details", and under "Rewards". */
const DETAIL_TABS: TabKey[] = ["personal", "gallery", "certificates", "upgrade", "team"];
const REWARD_TABS: TabKey[] = ["referrals", "points"];
const ACTIVITY_TABS: TabKey[] = ["events", "seva", "reviews"];

/**
 * Older addresses (and links in messages already sent) still open the right place: the section, a part of it, and an
 * element to bring into view.
 */
const LEGACY: Record<string, { tab: TabKey; scroll?: string }> = {
  profile: { tab: "overview" },
  card: { tab: "personal", scroll: "my-card" },
  "my-card": { tab: "personal", scroll: "my-card" },
  registrations: { tab: "personal", scroll: "my-registrations" },
  messages: { tab: "notifications" },
  certificate: { tab: "certificates", scroll: "my-certificate" },
  "my-certificates": { tab: "certificates" },
  upgrades: { tab: "upgrade" },
  "member-upgrade": { tab: "upgrade" },
};

/** Where the overview's own links (written for the older sections) now go. */

type SectionTab = { key: TabKey; label: string; icon: typeof Award; dot?: boolean };

/**
 * The tabs of a section with parts (My details, Rewards): one wide bar, each part a big tab with its icon, and a saffron pill
 * that slides from left to right to the part chosen. On a phone the bar scrolls sideways.
 */
function SectionTabs({ items, on, onChoose, label }: { items: SectionTab[]; on: TabKey; onChoose: (key: TabKey) => void; label: string }) {
  const index = Math.max(0, items.findIndex((t) => t.key === on));
  if (items.length < 2) return null;
  return (
    <div className="no-scrollbar -mx-1 overflow-x-auto px-1 pb-1">
      <div role="tablist" aria-label={label} className="relative grid rounded-2xl border border-[#e0b94f]/50 bg-white/85 p-1.5 shadow-[0_10px_28px_rgba(107,31,31,0.08)] backdrop-blur" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`, minWidth: `${items.length * 128}px` }}>
        <span
          aria-hidden
          className="absolute bottom-1.5 left-1.5 top-1.5 rounded-xl bg-gradient-to-r from-[#f47700] to-[#ff9d2e] shadow-[0_8px_18px_rgba(244,119,0,0.35)] transition-transform duration-500 ease-[cubic-bezier(0.34,1.3,0.64,1)]"
          style={{ width: `calc((100% - 0.75rem) / ${items.length})`, transform: `translateX(${index * 100}%)` }}
        />
        {items.map((t) => {
          const active = t.key === on;
          return (
            <button key={t.key} type="button" role="tab" aria-selected={active} onClick={() => !active && onChoose(t.key)} className={cn("relative z-10 flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold transition-colors duration-300", active ? "text-white" : "text-[#6b1f1f] hover:bg-[#fff4e0]")}>
              <t.icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
              <span className="whitespace-nowrap">{t.label}</span>
              {t.dot && <span aria-label="Something is due" className={cn("h-2 w-2 shrink-0 rounded-full", active ? "bg-white" : "bg-red-500")} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function DashboardView() {
  const { user, refreshUser } = useAuth();
  const [data, setData] = useState<Dashboard | null>(null);
  useProfileHeaderAvatar(data?.account.avatarUrl ?? null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [verifyingPhone, setVerifyingPhone] = useState<"mobile" | "whatsapp" | null>(null);
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [cropping, setCropping] = useState<File | null>(null);
  const [tab, setTab] = useState<TabKey>("overview");
  // the sections visited before this one, so "Back" returns to them in turn
  const [trail, setTrail] = useState<TabKey[]>([]);
  // the choice made on this visit, until the account has it; the card starts with the photo on the left
  const [localLayout, setLocalLayout] = useState<"left" | "right" | null>(null);
  useEffect(() => {
    try {
      window.localStorage.removeItem("sj-card-layout"); // an older choice kept in the browser, shared by every account on it
    } catch {
      // nothing saved
    }
  }, []);

  const load = () =>
    meApi
      .dashboard()
      .then(setData)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load your dashboard."));

  useEffect(() => {
    load();
    // A payment, refund or review message arrived: the numbers on this page refresh without a reload.
    window.addEventListener(ACCOUNT_CHANGED, load);
    let active = true;
    const refreshUnread = () => {
      void notificationsApi.count().then(({ unread }) => {
        if (active) setData((current) => current ? { ...current, notifications: { ...current.notifications, unread } } : current);
      }).catch(() => {});
    };
    window.addEventListener(NOTIFICATIONS_CHANGED, refreshUnread);
    return () => {
      active = false;
      window.removeEventListener(ACCOUNT_CHANGED, load);
      window.removeEventListener(NOTIFICATIONS_CHANGED, refreshUnread);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Opens the membership card or the certificate, and brings it into view. */
  const openPart = (hash: "my-card" | "certificate") => {
    const to = LEGACY[hash];
    setTab(to.tab);
    window.history.replaceState(null, "", `#${hash}`);
    window.setTimeout(() => document.getElementById(to.scroll ?? "")?.scrollIntoView({ behavior: "smooth", block: "start" }), 160);
  };
  // the QR button on the profile opens the code in the middle of the screen
  const [showQr, setShowQr] = useState(false);
  // "Upgrade profile": the list of roles to register in
  const [upgradingProfile, setUpgradingProfile] = useState(false);
  // the side panel can be dragged wider or narrower; the page moves with it
  const [sideWidth, setSideWidth] = useSideWidth();
  const openCard = () => setShowQr(true);

  // The address names a section (#seva), or an older place (#registrations, #my-card, #certificate) that still works.
  useEffect(() => {
    const read = () => {
      const hash = window.location.hash.replace("#", "");
      if ((TAB_KEYS as string[]).includes(hash)) setTab(hash as TabKey);
      else if (LEGACY[hash]) {
        const to = LEGACY[hash];
        setTab(to.tab);
        if (to.scroll) window.setTimeout(() => document.getElementById(to.scroll!)?.scrollIntoView({ behavior: "smooth", block: "start" }), 400);
      }
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const choose = (next: TabKey) => {
    if (next !== tab) setTrail((t) => [...t.slice(-19), tab]);
    setTab(next);
    window.history.replaceState(null, "", `#${next}`);
    // the membership card is the top of "My details" now: going to it brings the card into view
    if (next === "membership") window.setTimeout(() => document.getElementById("my-card")?.scrollIntoView({ behavior: "smooth", block: "start" }), 160);
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /** A new profile photo: checked here, then opened to be framed (moved, zoomed, turned) before it is uploaded. */
  function changePhoto(file: File) {
    setPhotoError(null);
    if (!file.type.startsWith("image/")) return setPhotoError("Please choose a picture (JPG or PNG).");
    if (file.size > 15 * 1024 * 1024) return setPhotoError("Please choose a picture smaller than 15 MB.");
    setCropping(file);
  }

  /** The framed photo: uploaded and saved on the account. */
  async function savePhoto(file: File) {
    setCropping(null);
    setUploading(true);
    try {
      const { url } = await uploadsApi.upload(file, "avatars");
      await meApi.update({ avatarUrl: url });
      await Promise.all([load(), refreshUser()]);
    } catch (err) {
      setPhotoError(err instanceof ApiError ? err.message : "Could not upload the picture. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  /**
   * Which side of the card the photo is on: shown at once, then saved on the account.
   */
  const setLayout = (next: "left" | "right") => {
    setLocalLayout(next);
    if (data?.account.personal) {
      setData((d) => (d && d.account.personal ? { ...d, account: { ...d.account, personal: { ...d.account.personal, cardLayout: next } } } : d));
      meApi.update({ cardLayout: next }).catch(() => load());
    }
  };

  if (error) return <p className="py-20 text-center text-sm text-red-600">{error}</p>;
  if (!data) return <p className="py-20 text-center text-sm text-[#595656]">Loading your dashboard…</p>;

  const { account, profiles, notifications, donations } = data;
  // A volunteer who has not yet paid, given or registered for anything else: a short profile. Doing any of those opens all of it.
  const short = data.access === "volunteer";
  // in a team: approved for a post, or holding one from an upgrade. Only then is "My team" shown; until then "Join Team".
  const inTeam = (data.posts?.length ?? 0) > 0 || Boolean(data.upgradeTerm);
  // the membership card is at the top of "My details"
  let shownTab: TabKey = tab === "membership" ? "personal" : tab;
  if (shownTab === "upgrade" && data.upgradeTerm) shownTab = "team";
  if (shownTab === "team" && !inTeam) shownTab = "upgrade";
  if (short && !SHORT_TABS.includes(shownTab)) shownTab = "overview";
  // the side panel marks the heading the section is under
  const navTab: TabKey = DETAIL_TABS.includes(shownTab) ? "personal" : REWARD_TABS.includes(shownTab) ? "referrals" : ACTIVITY_TABS.includes(shownTab) ? "events" : shownTab;
  const kinds = profiles.map((p) => categoryByKey(p.category)?.label).filter((k): k is string => Boolean(k));
  // phone numbers can be verified once texting codes is set up on the server
  const canVerify = data.phoneVerification !== false;
  const feeDue = user?.registrationFee === "pending" || user?.registrationFee === "partial";
  const incomplete = profiles.filter((p) => !p.isComplete).length;
  // How much is done: the account's details (80%), the registration fee (10%) and the roles' details (10%). 100% only when
  // nothing at all is left: then the bar goes away.
  const feeShare = user?.registrationFee === "pending" ? 0 : user?.registrationFee === "partial" ? 0.5 : 1;
  const roleShare = profiles.length ? (profiles.length - incomplete) / profiles.length : 1;
  const filled = Math.min(100, Math.round(data.completion.percent * 0.8 + feeShare * 10 + roleShare * 10));
  const filledNote = feeDue ? "Registration fee pending" : incomplete ? `${incomplete} role${incomplete > 1 ? "s" : ""} to finish` : data.completion.percent < 100 ? "Details to add" : null;
  // Whatever shows on the card changes this key, so the card is made again at once and always matches the page.
  const cardKey = JSON.stringify([account.fullName, account.avatarUrl, account.location, account.address, account.bio, account.socialLinks, account.isVerified, profiles.map((p) => [p.category, p.status]), data.volunteer?.status]);

  const allTabs: NavTab<TabKey>[] = [
    { key: "overview", label: "Overview", short: "Overview", icon: LayoutDashboard },
    { key: "personal", label: "My details", short: "Details", icon: UserRound, badge: incomplete || undefined },
    { key: "events", label: "My events", short: "Events", icon: CalendarCheck },
    { key: "seva", label: "My seva activities", short: "Seva", icon: HandHeart },
    { key: "certificates", label: "My certificates", short: "Certificates", icon: Award },
    { key: "team", label: "My team & designation", short: "Team", icon: Network },
    { key: "membership", label: short ? "My card" : "My membership", short: "Card", icon: CreditCard, dot: feeDue },
    { key: "upgrade", label: "Join Team", short: "Join Team", icon: UsersRound },
    // the main account gets everyone who joins, with or without a code: its referrals and its connections
    { key: "referrals", label: data.isMainAccount ? "My referrals & connections" : "My referrals", short: data.isMainAccount ? "Network" : "Refer", icon: Gift },
    { key: "members", label: "My devotees", short: "Devotees", icon: Users },
    { key: "points", label: "Points & rewards", short: "Points", icon: Star },
    { key: "payments", label: "Payment history", short: "Payments", icon: Wallet },
    { key: "notifications", label: "Notifications", short: "Alerts", icon: Bell, badge: notifications.unread || undefined },
    { key: "reviews", label: "Reviews & feedback", short: "Reviews", icon: MessageSquareText },
    { key: "settings", label: "Settings", short: "Settings", icon: Settings },
  ];
  // while a post from an upgrade runs (a year), there is no upgrading: the section is not shown
  const tabs = (short ? allTabs.filter((t) => SHORT_TABS.includes(t.key)) : allTabs).filter((t) => !(t.key === "upgrade" && data.upgradeTerm));
  // the sections under a few headings, so the list stays short; a heading left with nothing in it is not shown
  const of = (...keys: TabKey[]) => keys.map((k) => tabs.find((t) => t.key === k)).filter((t): t is NavTab<TabKey> => Boolean(t));
  const groups: NavGroup<TabKey>[] = [
    { key: "overview", label: "Overview", short: "Overview", icon: LayoutDashboard, items: of("overview") },
    { key: "details", label: "My details", short: "Details", icon: UserRound, items: of("personal").map((t) => ({ ...t, dot: feeDue })) },
    { key: "activities", label: "My activities", short: "Activities", icon: CalendarCheck, items: of("events").map((t) => ({ ...t, label: "My activities", short: "Activities" })) },
    { key: "rewards", label: "Rewards", short: "Rewards", icon: Gift, items: of("referrals").map((t) => ({ ...t, label: "Rewards", short: "Rewards" })) },
    { key: "payments", label: "Payment history", short: "Payments", icon: Wallet, items: of("payments") },
    { key: "notifications", label: "Notifications", short: "Alerts", icon: Bell, items: of("notifications") },
    { key: "settings", label: "Settings", short: "Settings", icon: Settings, items: of("settings") },
  ].filter((g) => g.items.length > 0);
  // On a phone the bar has four buttons and a menu: Overview, Details, Activities, Rewards, and "More" (☰) with the rest:
  // payments, messages and settings.
  const more = of("payments", "notifications", "settings");
  const phoneGroups: NavGroup<TabKey>[] = [
    ...groups.filter((g) => ["overview", "details", "activities", "rewards"].includes(g.key)),
    ...(more.length ? [{ key: "more", label: "More", short: "More", icon: Menu, items: more }] : []),
  ];
  const has = (k: TabKey) => tabs.some((t) => t.key === k);
  const detailTabs = ([
    { key: "personal", label: "My details", icon: UserRound, dot: feeDue },
    { key: "gallery", label: "My gallery", icon: Images },
    { key: "certificates", label: "My certificates", icon: Award },
    ...(inTeam ? [{ key: "team", label: "My team", icon: Network }] : has("upgrade") ? [{ key: "upgrade", label: "Join Team", icon: UsersRound }] : []),
  ] as SectionTab[]).filter((t) => has(t.key));
  const rewardTabs = ([
    { key: "referrals", label: data.isMainAccount ? "Referrals & connections" : "My referrals", icon: Gift },
    { key: "points", label: "Points & rewards", icon: Star },
  ] as SectionTab[]).filter((t) => has(t.key));
  const activityTabs = ([
    { key: "events", label: "Events", icon: CalendarCheck },
    { key: "seva", label: "Seva", icon: HandHeart },
    { key: "reviews", label: "Reviews", icon: MessageSquareText },
  ] as SectionTab[]).filter((t) => has(t.key));
  // the foundation's own account shows no label under its name
  const tag = data.isMainAccount ? "" : data.volunteer ? "Volunteer" : "Devotee";
  // The page translation keeps showing the old words of a text that changes. A part that shows account data is therefore
  // made afresh whenever that data changes, so a saved detail appears at once.
  const stamp = JSON.stringify([account, data.completion, profiles.map((p) => [p.category, p.status, p.completion, p.missing.length]), data.volunteer, donations, notifications.unread]);

  return (
    <div className="profile-glass pb-32 lg:pb-12 lg:pl-[calc(var(--side-w)+28px)]" style={{ "--side-w": `${sideWidth}px` } as CSSProperties}>
      {showQr && <MyQrDialog onClose={() => setShowQr(false)} />}
      {upgradingProfile && <UpgradeProfileDialog profiles={profiles} onClose={() => setUpgradingProfile(false)} />}
      {verifyingPhone && (
        <VerifyPhoneDialog
          channel={verifyingPhone}
          onClose={() => setVerifyingPhone(null)}
          onVerified={() => {
            setVerifyingPhone(null);
            void Promise.all([load(), refreshUser()]);
          }}
        />
      )}
      {cropping && <PhotoCropDialog allowMirror file={cropping} onCancel={() => setCropping(null)} onDone={(f) => void savePhoto(f)} />}
      {editing && (
        <EditProfileDialog
          account={account}
          onPhoto={changePhoto}
          cropping={Boolean(cropping)}
          uploading={uploading}
          photoError={photoError}
          onClose={() => setEditing(false)}
          onSaved={(change) => {
            setEditing(false);
            void Promise.all([load(), refreshUser()]);
            // a new mobile number: verify it straight away
            if (change?.mobileChanged && canVerify) setVerifyingPhone("mobile");
          }}
        />
      )}

      {/* the way round the account: a panel down the left on a computer, a floating bar at the foot on a phone */}
      <ProfileSidebar key={stamp} groups={groups} tab={navTab} onChoose={(t) => choose(t)} name={account.fullName} avatarUrl={account.avatarUrl} percent={filled} percentNote={filledNote} tag={tag} upgrade={tabs.some((t) => t.key === "upgrade") ? { key: "upgrade" } : undefined} onUpgradeProfile={() => setUpgradingProfile(true)} width={sideWidth} onWidth={setSideWidth} />

      <div className="mx-auto max-w-[1080px] px-3 pt-4 sm:px-6 lg:px-8 lg:pt-8">
        {/* back to the section seen before (from the overview: back to the page before the profile) */}
        <button
          type="button"
          onClick={() => {
            const previous = trail[trail.length - 1];
            if (previous) {
              setTrail((t) => t.slice(0, -1));
              setTab(previous);
              window.history.replaceState(null, "", `#${previous}`);
              window.scrollTo({ top: 0, behavior: "smooth" });
            } else if (shownTab !== "overview") choose("overview");
            else if (window.history.length > 1) window.history.back();
            else window.location.assign("/");
          }}
          className="mb-4 hidden items-center md:inline-flex gap-1.5 rounded-full border border-[#e0b94f]/70 bg-white/80 px-3.5 py-1.5 text-xs font-bold text-maroon shadow-sm backdrop-blur transition-all hover:-translate-x-0.5 hover:bg-[#fff4d6]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          {"Back"}
        </button>
        <div key={shownTab} role="tabpanel" className="gs-slide flex min-w-0 flex-col gap-4 sm:gap-8">
          {shownTab === "overview" && short && (
            <>
              <ProfileHero key={`hero-${stamp}`} data={data} kinds={kinds} onEdit={() => setEditing(true)} onCard={openCard} onPhoto={changePhoto} uploading={uploading} photoError={photoError} layout={account.personal?.cardLayout ?? localLayout ?? "left"} onLayout={setLayout} />
              {data.volunteer && <VolunteerCard key={`volunteer-${stamp}`} volunteer={data.volunteer} />}
              <div className="hidden md:block">
                <DetailsCard key={`details-${stamp}`} account={account} onEdit={() => setEditing(true)} onVerifyPhone={canVerify ? () => setVerifyingPhone("mobile") : undefined} />
              </div>
              <div className="grid gap-6 sm:gap-8">
                <div className="flex min-w-0 flex-col gap-6 sm:gap-8">
                  <button type="button" onClick={() => openPart("my-card")} className="group flex items-center gap-4 rounded-2xl border border-[#e0b94f]/50 bg-white px-5 py-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f47700] to-[#ff9417] text-white">
                      <Award className="h-6 w-6" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-serif text-lg font-bold text-maroon">{"My volunteer card"}</span>
                      <span className="block text-xs text-[#6b6b6b]">{"See, print and share your identity card."}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#e47105] transition-transform group-hover:translate-x-1" aria-hidden />
                  </button>
                </div>
              </div>
              <OverviewFacts key={`facts-${stamp}`} syncKey={stamp} onGo={(t) => choose(t)} upgradedUntil={data.upgradeTerm?.until} whatsapp={account.personal ? { same: account.personal.whatsappSame, number: account.personal.whatsapp } : undefined} onVerify={canVerify ? setVerifyingPhone : undefined} noPhoneCheck={!canVerify} />
              <VolunteerUpgrade onRegistrations={() => setUpgradingProfile(true)} />
            </>
          )}

          {shownTab === "overview" && feeDue && (
            <button type="button" onClick={() => choose("membership")} className="group -mb-1 flex w-fit max-w-full items-center gap-2 self-end rounded-full border border-[#f3c9bd]/80 bg-[#fff6f1]/90 py-1 pl-2.5 pr-1 text-[12px] text-[#8b3a1f] shadow-sm backdrop-blur transition-all hover:border-[#e8a48f] hover:bg-[#fff1ea] sm:-mb-3">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#f47700]/50" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#e2571b]" />
              </span>
              <span className="truncate font-medium">{user?.registrationFee === "partial" ? "Registration fee balance pending" : "Registration fee pending"}</span>
              <span className="shrink-0 rounded-full bg-gradient-to-r from-[#f47700] to-[#ff9417] px-2.5 py-0.5 text-[11px] font-bold text-white transition-transform group-hover:translate-x-0.5">{"Pay now"}</span>
            </button>
          )}

          {shownTab === "overview" && !short && (
            <>
              <ProfileHero
                key={`hero-${stamp}`}
                data={data}
                kinds={kinds}
                onEdit={() => setEditing(true)}
                onCard={openCard}
                onPhoto={changePhoto}
                uploading={uploading}
                photoError={photoError}
                layout={account.personal?.cardLayout ?? localLayout ?? "left"}
                onLayout={setLayout}
              />

              <ReferralStrip onOpen={() => choose("referrals")} />

              <OverviewFacts showPoints={false} key={`facts-${stamp}`} syncKey={stamp} onGo={(t) => choose(t)} upgradedUntil={data.upgradeTerm?.until} whatsapp={account.personal ? { same: account.personal.whatsappSame, number: account.personal.whatsapp } : undefined} onVerify={canVerify ? setVerifyingPhone : undefined} noPhoneCheck={!canVerify} />

              <div className="hidden md:block">
                <DetailsCard key={`details-${stamp}`} account={account} onEdit={() => setEditing(true)} onVerifyPhone={canVerify ? () => setVerifyingPhone("mobile") : undefined} />
              </div>

              <div className="grid min-w-0 grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-2 lg:items-start">
                <SevaChart key={`chart-${stamp}`} monthly={donations.monthly ?? []} />
                <ActivityList key={`activity-${stamp}`} data={data} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { hash: "my-card" as const, title: "My membership card", text: "See, print and share your identity card." },
                  { hash: "certificate" as const, title: "My certificate", text: "Download it to frame, or share it with others." },
                ].map((item) => (
                  <button key={item.hash} type="button" onClick={() => openPart(item.hash)} className="group flex items-center gap-4 rounded-2xl border border-[#e0b94f]/50 bg-white px-5 py-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f47700] to-[#ff9417] text-white">
                      <Award className="h-6 w-6" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-serif text-lg font-bold text-maroon">{item.title}</span>
                      <span className="block text-xs text-[#6b6b6b]">{item.text}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#e47105] transition-transform group-hover:translate-x-1" aria-hidden />
                  </button>
                ))}
              </div>
              {data.volunteer && <VolunteerCard key={`volunteer-${stamp}`} volunteer={data.volunteer} />}
            </>
          )}

          {DETAIL_TABS.includes(shownTab) && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-2xl font-bold text-maroon">{"My details"}</h2>
                {/* on a computer this is also at the foot of the side panel */}
                <button type="button" onClick={() => setUpgradingProfile(true)} className="flex min-h-9 items-center gap-1.5 rounded-full border border-[#e0b94f]/70 bg-gradient-to-r from-[#fffaf0] to-[#fdf0d5] px-4 text-xs font-bold text-[#6b1f1f] shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md sm:text-sm">
                  <Sparkles className="h-4 w-4 text-[#e47105]" aria-hidden />
                  {"Upgrade profile"}
                </button>
              </div>
              <SectionTabs label="Parts of my details" items={detailTabs} on={shownTab} onChoose={choose} />
            </div>
          )}

          {ACTIVITY_TABS.includes(shownTab) && (
            <div className="flex flex-col gap-4">
              <h2 className="font-serif text-2xl font-bold text-maroon">{"My activities"}</h2>
              <SectionTabs label="Parts of my activities" items={activityTabs} on={shownTab} onChoose={choose} />
            </div>
          )}

          {REWARD_TABS.includes(shownTab) && (
            <div className="flex flex-col gap-4">
              <h2 className="font-serif text-2xl font-bold text-maroon">{"Rewards"}</h2>
              <SectionTabs label="Parts of rewards" items={rewardTabs} on={shownTab} onChoose={choose} />
            </div>
          )}

          {shownTab === "personal" && (
            <>
              {/* the membership card first, with the registration fee as a small box at its side */}
              <div id="my-card" className="scroll-mt-32">
                <DigitalCardSection syncKey={cardKey} onEdit={() => setEditing(true)} aside={<RegistrationFeeCard compact />} />
              </div>
              <DetailsCard key={`details-p-${stamp}`} account={account} onEdit={() => setEditing(true)} onVerifyPhone={canVerify ? () => setVerifyingPhone("mobile") : undefined} />
              {data.volunteer && <VolunteerCard key={`volunteer-p-${stamp}`} volunteer={data.volunteer} />}
              {/* the roles they registered in (artist, temple ...): fill in what is missing right here; new ones come from "Upgrade profile" */}
              {profiles.length > 0 && (
                <div id="my-registrations" className="flex scroll-mt-32 flex-col gap-4">
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <h3 className="font-serif text-xl font-bold text-maroon">
                      {"My roles"}
                      {incomplete ? <span className="ml-2 rounded-full bg-[#fde4dc] px-2 py-0.5 align-middle text-[11px] font-bold text-[#8b1d12]">{`${incomplete} to finish`}</span> : null}
                    </h3>
                    <p className="text-xs text-[#595656]">{"Fill in the details right here, and save as you go."}</p>
                  </div>
                  {profiles.map((p) => <ProfileCard key={p.category} profile={p} onSaved={async () => { await Promise.all([load(), refreshUser()]); }} />)}
                </div>
              )}
            </>
          )}

          {shownTab === "gallery" && <ProfileGallery />}

          {shownTab === "payments" && (
            <>
              <div>
                <h2 className="font-serif text-2xl font-bold text-maroon">{"Payment history"}</h2>
                <p className="mt-1 text-sm text-[#595656]">{"Your receipts and offerings."}</p>
              </div>
              <Link href="/seva#give-seva" className="group flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#f47700] to-[#ff9417] px-5 py-4 text-white shadow-[0_12px_28px_rgba(244,119,0,0.3)] transition-transform hover:-translate-y-1">
                <span>
                  <span className="block font-serif text-xl font-bold">Give seva</span>
                  <span className="block text-xs text-white/90">Food, cows, children, water and more</span>
                </span>
                <HandHeart className="h-7 w-7 transition-transform group-hover:scale-110" aria-hidden />
              </Link>
              <Transactions recent={donations.recent} sevaTotal={donations.total} />
            </>
          )}

          {shownTab === "upgrade" && <MemberUpgrade applicant={{ name: account.fullName, mobile: account.mobile, email: account.email, occupation: account.personal?.occupation, bio: account.bio }} />}

          {shownTab === "certificates" && (
            <>
              <MyCertificates />
              <div id="my-certificate" className="scroll-mt-32">
                <CertificateSection syncKey={cardKey} />
              </div>
            </>
          )}

          {shownTab === "seva" && <MySeva />}

          {shownTab === "points" && <PointsRewards onReferrals={() => choose("referrals")} onSeva={() => choose("seva")} />}

          {shownTab === "reviews" && <MyReviews onEvents={() => choose("events")} />}

          {shownTab === "settings" && <AccountSettings />}

          {shownTab === "team" && <MyTeam onJoin={data.upgradeTerm ? undefined : () => choose("upgrade")} />}

          {shownTab === "events" && <MyEvents />}

          {shownTab === "referrals" && <ReferralSection me={{ name: account.fullName, photoUrl: account.avatarUrl ?? null, main: data.isMainAccount }} />}

          {shownTab === "members" && <MyMembers onShare={() => choose("referrals")} />}

          {shownTab === "notifications" && <NotificationInbox embedded />}
        </div>
        {/* one slim ad at the foot of the account's pages; the card and certificate are left clear */}
        {shownTab !== "personal" && shownTab !== "certificates" && (
          <div key={`ad-${tab}`} className="mt-8 overflow-hidden rounded-2xl">
            <AdSlot format="slim" />
          </div>
        )}
      </div>

      {/* the round "give seva" button, on a phone (on a computer it is in the panel at the left) */}
      <Link href="/seva#give-seva" aria-label="Give seva" title="Give seva" className="gs-glow fixed bottom-[calc(68px+env(safe-area-inset-bottom))] right-3 z-40 flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#f47700] to-[#ff9417] text-white shadow-[0_14px_30px_rgba(244,119,0,0.5)] transition-transform active:scale-95 lg:hidden">
        <HandHeart className="h-6 w-6" aria-hidden />
      </Link>

      {/* On a phone the bell at the top already opens the messages, so the bar keeps to five headings. */}
      <ProfileBottomNav groups={phoneGroups} tab={navTab} onChoose={(t) => choose(t)} />
    </div>
  );
}

export default function ProfilePage() {
  return (
    <RequireAuth>
      <DashboardView />
    </RequireAuth>
  );
}
