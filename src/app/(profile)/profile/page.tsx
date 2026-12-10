"use client";

import { useProfileHeaderAvatar } from "@/components/profile/ProfileShell";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Award, Bell, Menu, CalendarCheck, Gift, Network, CheckCircle2, CircleAlert, HandHeart, CreditCard, Crown, LayoutDashboard, MessageSquareText, Pencil, Settings, Star, UserRound, Users, Wallet } from "lucide-react";
import { ProfileBottomNav, ProfileSidebar, type NavGroup, type NavTab } from "@/components/profile/ProfileNav";
import RequireAuth from "@/components/auth/RequireAuth";
import { ACCOUNT_CHANGED } from "@/components/notifications/NotificationBell";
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
import { CATEGORIES, categoryByKey, type Field } from "@/components/auth/signup/categories";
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

const date = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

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
const TAB_KEYS: TabKey[] = ["overview", "personal", "events", "seva", "certificates", "team", "membership", "upgrade", "referrals", "members", "points", "payments", "notifications", "reviews", "settings"];

/** What a volunteer-only account (free, nothing else done yet) sees. */
const SHORT_TABS: TabKey[] = ["overview", "personal", "events", "seva", "certificates", "team", "membership", "upgrade", "notifications", "settings"];

/** The parts of "Personal information". */
type Part = "details" | "registrations" | "gallery";

/**
 * Older addresses (and links in messages already sent) still open the right place: the section, a part of it, and an
 * element to bring into view.
 */
const LEGACY: Record<string, { tab: TabKey; part?: Part; scroll?: string }> = {
  profile: { tab: "overview" },
  card: { tab: "membership" },
  "my-card": { tab: "membership", scroll: "my-card" },
  registrations: { tab: "personal", part: "registrations" },
  gallery: { tab: "personal", part: "gallery" },
  messages: { tab: "notifications" },
  certificate: { tab: "certificates", scroll: "my-certificate" },
  "my-certificates": { tab: "certificates" },
  upgrades: { tab: "upgrade" },
  "member-upgrade": { tab: "upgrade" },
};

/** Where the overview's own links (written for the older sections) now go. */
const FROM_OVERVIEW: Record<string, TabKey> = { profile: "personal", registrations: "personal", payments: "payments", messages: "notifications" };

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
  const [part, setPart] = useState<Part>("details");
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
    return () => window.removeEventListener(ACCOUNT_CHANGED, load);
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
  const openCard = () => setShowQr(true);

  // The address names a section (#seva), or an older place (#registrations, #my-card, #certificate) that still works.
  useEffect(() => {
    const read = () => {
      const hash = window.location.hash.replace("#", "");
      if ((TAB_KEYS as string[]).includes(hash)) setTab(hash as TabKey);
      else if (LEGACY[hash]) {
        const to = LEGACY[hash];
        setTab(to.tab);
        if (to.part) setPart(to.part);
        if (to.scroll) window.setTimeout(() => document.getElementById(to.scroll!)?.scrollIntoView({ behavior: "smooth", block: "start" }), 400);
      }
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const choose = (next: TabKey, nextPart?: Part) => {
    if (next !== tab) setTrail((t) => [...t.slice(-19), tab]);
    setTab(next);
    if (nextPart) setPart(nextPart);
    window.history.replaceState(null, "", `#${next}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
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
      const { url } = await uploadsApi.upload(file);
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
  const shownTab: TabKey = short && !SHORT_TABS.includes(tab) ? "overview" : tab === "upgrade" && data.upgradeTerm ? "team" : tab;
  const goOverview = (t: string) => choose(FROM_OVERVIEW[t] ?? "overview", t === "registrations" ? "registrations" : t === "profile" ? "details" : undefined);
  const registered = new Set(profiles.map((p) => p.category));
  const others = CATEGORIES.filter((c) => !registered.has(c.key) && !(c.key === "volunteer" && data.volunteer));
  const kinds = profiles.map((p) => categoryByKey(p.category)?.label).filter((k): k is string => Boolean(k));
  const feeDue = user?.registrationFee === "pending" || user?.registrationFee === "partial";
  const incomplete = profiles.filter((p) => !p.isComplete).length;

  // Whatever shows on the card changes this key, so the card is made again at once and always matches the page.
  const cardKey = JSON.stringify([account.fullName, account.avatarUrl, account.location, account.address, account.bio, account.socialLinks, account.isMember, account.isVerified, profiles.map((p) => [p.category, p.status]), data.volunteer?.status]);

  const allTabs: NavTab<TabKey>[] = [
    { key: "overview", label: "Overview", short: "Overview", icon: LayoutDashboard },
    { key: "personal", label: "My details", short: "Details", icon: UserRound, badge: incomplete || undefined },
    { key: "events", label: "My events", short: "Events", icon: CalendarCheck },
    { key: "seva", label: "My seva activities", short: "Seva", icon: HandHeart },
    { key: "certificates", label: "My certificates", short: "Certificates", icon: Award },
    { key: "team", label: "My team & designation", short: "Team", icon: Network },
    { key: "membership", label: short ? "My card" : "My membership", short: "Card", icon: CreditCard, dot: feeDue },
    { key: "upgrade", label: "Upgrade membership", short: "Upgrade", icon: Crown },
    // the main account gets everyone who joins, with or without a code: its referrals and its connections
    { key: "referrals", label: data.isMainAccount ? "My referrals & connections" : "My referrals", short: data.isMainAccount ? "Network" : "Refer", icon: Gift },
    { key: "members", label: "My members", short: "Members", icon: Users },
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
    { key: "details", label: "My details", short: "Details", icon: UserRound, items: of("personal") },
    { key: "activities", label: "My activities", short: "Activities", icon: CalendarCheck, items: of("events", "seva", "reviews") },
    { key: "membership", label: "Membership & team", short: "Membership", icon: CreditCard, items: of("membership", "upgrade", "team") },
    { key: "rewards", label: "Rewards", short: "Rewards", icon: Gift, items: of("referrals", "points") },
    { key: "certificates", label: "My certificates", short: "Certificates", icon: Award, items: of("certificates") },
    { key: "payments", label: "Payment history", short: "Payments", icon: Wallet, items: of("payments") },
    { key: "notifications", label: "Notifications", short: "Alerts", icon: Bell, items: of("notifications") },
    { key: "settings", label: "Settings", short: "Settings", icon: Settings, items: of("settings") },
  ].filter((g) => g.items.length > 0);
  // On a phone the bar has four buttons and a menu: Overview, Details, Activities, Membership, and "More" (☰) with the rest:
  // rewards, points, certificates, payments, messages and settings.
  const more = of("referrals", "points", "certificates", "payments", "notifications", "settings");
  const phoneGroups: NavGroup<TabKey>[] = [
    ...groups.filter((g) => ["overview", "details", "activities", "membership"].includes(g.key)),
    ...(more.length ? [{ key: "more", label: "More", short: "More", icon: Menu, items: more }] : []),
  ];
  const tag = data.isMainAccount ? "Main Account" : account.isMember ? "Member" : data.volunteer ? "Volunteer" : "Devotee";
  // The page translation keeps showing the old words of a text that changes. A part that shows account data is therefore
  // made afresh whenever that data changes, so a saved detail appears at once.
  const stamp = JSON.stringify([account, data.completion, profiles.map((p) => [p.category, p.status, p.completion, p.missing.length]), data.volunteer, donations, notifications.unread]);

  return (
    <div className="profile-glass pb-32 lg:pb-12 lg:pl-[280px]">
      {showQr && <MyQrDialog onClose={() => setShowQr(false)} />}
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
      {cropping && <PhotoCropDialog file={cropping} onCancel={() => setCropping(null)} onDone={(f) => void savePhoto(f)} />}
      {editing && (
        <EditProfileDialog
          account={account}
          onClose={() => setEditing(false)}
          onSaved={(change) => {
            setEditing(false);
            void Promise.all([load(), refreshUser()]);
            // a new mobile number: verify it straight away
            if (change?.mobileChanged) setVerifyingPhone("mobile");
          }}
        />
      )}

      {/* the way round the account: a panel down the left on a computer, a floating bar at the foot on a phone */}
      <ProfileSidebar key={stamp} groups={groups} tab={shownTab} onChoose={(t) => choose(t)} name={account.fullName} avatarUrl={account.avatarUrl} percent={data.completion.percent} tag={tag} upgrade={tabs.some((t) => t.key === "upgrade") ? { key: "upgrade" } : undefined} />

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
                <DetailsCard key={`details-${stamp}`} account={account} onEdit={() => setEditing(true)} onVerifyPhone={() => setVerifyingPhone("mobile")} />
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
              <OverviewFacts key={`facts-${stamp}`} syncKey={stamp} onGo={(t) => choose(t)} whatsapp={account.personal ? { same: account.personal.whatsappSame, number: account.personal.whatsapp } : undefined} onVerify={setVerifyingPhone} />
              <VolunteerUpgrade onRegistrations={() => choose("personal", "registrations")} />
            </>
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

              <OverviewFacts showPoints={false} key={`facts-${stamp}`} syncKey={stamp} onGo={(t) => choose(t)} whatsapp={account.personal ? { same: account.personal.whatsappSame, number: account.personal.whatsapp } : undefined} onVerify={setVerifyingPhone} />

              <div className="hidden md:block">
                <DetailsCard key={`details-${stamp}`} account={account} onEdit={() => setEditing(true)} onVerifyPhone={() => setVerifyingPhone("mobile")} />
              </div>

              <div className="grid gap-6 sm:gap-8 lg:grid-cols-2 lg:items-start">
                <SevaChart key={`chart-${stamp}`} monthly={donations.monthly ?? []} />
                <ActivityList key={`activity-${stamp}`} data={data} onGo={goOverview} />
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

          {shownTab === "personal" && (
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl font-bold text-maroon">{"My details"}</h2>
                <p className="mt-1 text-sm text-[#595656]">{"Your details, your registrations and the photos you shared."}</p>
              </div>
              <div className="flex w-full max-w-full flex-wrap items-stretch gap-0.5 rounded-2xl bg-[#fff1d8] p-1 sm:w-auto sm:rounded-full" role="group" aria-label="Part of personal information">
                {(
                  [
                    ["details", "My details"],
                    ["registrations", "Registrations"],
                    ["gallery", "My gallery"],
                  ] as const
                ).map(([key, text]) => (
                  <button key={key} type="button" onClick={() => setPart(key)} aria-pressed={part === key} className={cn("min-h-10 flex-auto rounded-xl px-2 py-1.5 text-xs font-bold sm:min-h-0 sm:rounded-full sm:px-4 sm:text-sm", part === key ? "bg-[#e47105] text-white shadow" : "text-[#6b1f1f]")}>
                    {text}
                    {key === "registrations" && incomplete ? <span className="ml-1.5 rounded-full bg-white/80 px-1.5 text-[10px] text-[#8b1d12]">{incomplete}</span> : null}
                  </button>
                ))}
              </div>
            </div>
          )}

          {shownTab === "personal" && part === "details" && (
            <>
              <DetailsCard key={`details-p-${stamp}`} account={account} onEdit={() => setEditing(true)} onVerifyPhone={() => setVerifyingPhone("mobile")} />
              {data.volunteer && <VolunteerCard key={`volunteer-p-${stamp}`} volunteer={data.volunteer} />}
            </>
          )}

          {shownTab === "personal" && part === "gallery" && <ProfileGallery />}

          {shownTab === "personal" && part === "registrations" && (
            <div className="flex flex-col gap-6">
              <p className="text-sm text-[#595656]">{"Fill in the details right here, and save as you go."}</p>
              {short && data.volunteer ? (
                <VolunteerCard key={`volunteer-reg-${stamp}`} volunteer={data.volunteer} />
              ) : profiles.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#d4af37]/50 bg-white p-8 text-center">
                  <p className="text-sm text-[#595656]">
                    You have not registered as an artist, temple, dharamshala or mandal yet. Join the community and
                    get listed.
                  </p>
                </div>
              ) : (
                profiles.map((p) => <ProfileCard key={p.category} profile={p} onSaved={async () => { await Promise.all([load(), refreshUser()]); }} />)
              )}

              {others.length > 0 && (
                <section className="rounded-2xl border border-[#d4af37]/30 bg-gradient-to-br from-[#fff8ec] to-[#fde9c8] p-5">
                  <h3 className="font-serif text-lg font-bold text-maroon">Grow with Shyam Jagat Foundation</h3>
                  <p className="mt-1 text-sm text-[#595656]">
                    {short ? "Register as an artist, temple, dharamshala or mandal from the same login, and your full profile opens." : "Register in another category from the same account."}
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {others.map((c) => (
                      <Link key={c.key} href="/register" className="group flex items-center min-w-0 gap-2.5 rounded-xl border border-[#d4af37]/30 bg-white px-3 py-2.5 transition-colors hover:border-primary/60">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary sm:h-9 sm:w-9 text-white">
                          <c.icon className="h-[18px] w-[18px]" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-bold text-maroon">{c.label}</span>
                          <span className="block [overflow-wrap:anywhere] text-[11px] leading-snug text-[#8a8580]">{c.blurb}</span>
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-1" aria-hidden />
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {shownTab === "payments" && (
            <>
              <div>
                <h2 className="font-serif text-2xl font-bold text-maroon">{"Payment history"}</h2>
                <p className="mt-1 text-sm text-[#595656]">{"Your receipts and every offering you have made. Team fees are under My team & designation."}</p>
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

          {shownTab === "membership" && (
            <>
              {/* Registration fee: pending with the two plans, or paid. A volunteer sees an optional "become a member" version. */}
              <RegistrationFeeCard />
              <div id="my-card" className="scroll-mt-32">
                <DigitalCardSection syncKey={cardKey} onEdit={() => setEditing(true)} />
              </div>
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

          {shownTab === "notifications" && (
            <section className="rounded-2xl border border-[#d4af37]/30 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="font-serif text-2xl font-bold text-maroon">Notifications</h2>
              {notifications.recent.length === 0 ? (
                <p className="mt-3 text-sm text-[#8a8580]">No new messages. You are all caught up.</p>
              ) : (
                <ul className="mt-4 flex flex-col gap-3">
                  {notifications.recent.map((n) => (
                    <li key={n.id} className="rounded-xl bg-[#fff8ec] p-4">
                      {n.title && <p className="text-sm font-bold text-maroon">{n.title}</p>}
                      <p className="text-sm text-[#3e1815]">{n.message}</p>
                      <p className="mt-1 text-[11px] text-[#8a8580]">{date(n.createdAt)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
        {/* one slim ad at the foot of the account's pages; the card and certificate are left clear */}
        {shownTab !== "membership" && shownTab !== "certificates" && (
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
      <ProfileBottomNav groups={phoneGroups} tab={shownTab} onChoose={(t) => choose(t)} />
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
