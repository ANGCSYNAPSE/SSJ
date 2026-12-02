"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Award, Bell, Gift, Images, CheckCircle2, CircleAlert, ClipboardList, HandHeart, Pencil, UserRound, Wallet } from "lucide-react";
import { ProfileBottomNav, ProfileSidebar, type NavTab } from "@/components/profile/ProfileNav";
import RequireAuth from "@/components/auth/RequireAuth";
import { ACCOUNT_CHANGED } from "@/components/notifications/NotificationBell";
import EditProfileDialog from "@/components/profile/EditProfileDialog";
import ProfileHero from "@/components/profile/ProfileHero";
import { ActivityList, CompleteNudge, ReportTiles, SevaChart, StatCard } from "@/components/profile/ProfileOverview";
import RegistrationEditor from "@/components/profile/RegistrationEditor";
import { DetailsCard, LinksCard } from "@/components/profile/ProfileDetails";
import ProfileGallery from "@/components/profile/ProfileGallery";
import VerifyPhoneDialog from "@/components/profile/VerifyPhoneDialog";
import RegistrationFeeCard from "@/components/payments/RegistrationFeeCard";
import VolunteerCard from "@/components/profile/VolunteerCard";
import VolunteerUpgrade from "@/components/profile/VolunteerUpgrade";
import DigitalCardSection from "@/components/profile/DigitalCardSection";
import CertificateSection from "@/components/profile/CertificateSection";
import ReferralSection, { ReferralStrip } from "@/components/profile/ReferralSection";
import Transactions from "@/components/payments/Transactions";
import { useAuth } from "@/components/auth/AuthProvider";
import { CATEGORIES, categoryByKey, type Field } from "@/components/auth/signup/categories";
import { ApiError, meApi, uploadsApi, type Dashboard, type DashboardProfile } from "@/lib/api";
import { cn } from "@/lib/utils";
import AdSlot from "@/components/ui/AdSlot";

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

/** The places of the account. "Profile" holds everything about the person (the numbers, the chart, the details, the links and the digital card). */
type TabKey = "profile" | "card" | "registrations" | "referrals" | "payments" | "gallery" | "messages";
const TAB_KEYS: TabKey[] = ["profile", "card", "registrations", "referrals", "payments", "gallery", "messages"];

/** What a volunteer-only account (free, nothing else done yet) sees: its details, its card and its registration. */
const SHORT_TABS: TabKey[] = ["profile", "card", "registrations"];

/** Addresses that open the card tab at one of its two parts. */
const PARTS: Record<string, string> = { "my-card": "my-card", certificate: "my-certificate" };

function DashboardView() {
  const { user, refreshUser } = useAuth();
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [verifyingPhone, setVerifyingPhone] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabKey>("profile");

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
    setTab("card");
    window.history.replaceState(null, "", `#${hash}`);
    window.setTimeout(() => document.getElementById(PARTS[hash])?.scrollIntoView({ behavior: "smooth", block: "start" }), 160);
  };
  const openCard = () => openPart("my-card");

  // The address can name a tab (#registrations), or the card or certificate (#my-card, #certificate).
  useEffect(() => {
    const read = () => {
      const hash = window.location.hash.replace("#", "");
      // the old names still work: "overview" is now part of Profile, and "notifications" is the messages
      const named = hash === "overview" ? "profile" : hash === "notifications" ? "messages" : hash;
      if ((TAB_KEYS as string[]).includes(named)) setTab(named as TabKey);
      else if (PARTS[hash]) {
        setTab("card");
        window.setTimeout(() => document.getElementById(PARTS[hash])?.scrollIntoView({ behavior: "smooth", block: "start" }), 400);
      }
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const choose = (next: TabKey) => {
    setTab(next);
    window.history.replaceState(null, "", `#${next}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /** A new profile photo: checked here, uploaded, and saved on the account. */
  async function changePhoto(file: File) {
    setPhotoError(null);
    if (!file.type.startsWith("image/")) return setPhotoError("Please choose a picture (JPG or PNG).");
    if (file.size > 5 * 1024 * 1024) return setPhotoError("Please choose a picture smaller than 5 MB.");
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

  if (error) return <p className="py-20 text-center text-sm text-red-600">{error}</p>;
  if (!data) return <p className="py-20 text-center text-sm text-[#595656]">Loading your dashboard…</p>;

  const { account, profiles, notifications, donations } = data;
  // A volunteer who has not yet paid, given or registered for anything else: a short profile. Doing any of those opens all of it.
  const short = data.access === "volunteer";
  const shownTab: TabKey = short && !SHORT_TABS.includes(tab) ? "profile" : tab;
  const registered = new Set(profiles.map((p) => p.category));
  const others = CATEGORIES.filter((c) => !registered.has(c.key) && !(c.key === "volunteer" && data.volunteer));
  const kinds = profiles.map((p) => categoryByKey(p.category)?.label).filter((k): k is string => Boolean(k));
  const feeDue = user?.registrationFee === "pending" || user?.registrationFee === "partial";
  const incomplete = profiles.filter((p) => !p.isComplete).length;

  // Whatever shows on the card changes this key, so the card is made again at once and always matches the page.
  const cardKey = JSON.stringify([account.fullName, account.avatarUrl, account.location, account.address, account.bio, account.socialLinks, account.isMember, account.isVerified, profiles.map((p) => [p.category, p.status]), data.volunteer?.status]);

  const allTabs: NavTab<TabKey>[] = [
    { key: "profile", label: "Profile", short: "Profile", icon: UserRound },
    { key: "card", label: short ? "My card" : "Card & certificate", short: "Card", icon: Award },
    { key: "registrations", label: "Registrations", short: "Forms", icon: ClipboardList, badge: incomplete || undefined },
    { key: "referrals", label: "Refer & earn", short: "Refer", icon: Gift },
    { key: "payments", label: "Payments & seva", short: "Payments", icon: Wallet, dot: feeDue },
    { key: "gallery", label: "My gallery", short: "Gallery", icon: Images },
    { key: "messages", label: "Notifications", short: "Alerts", icon: Bell, badge: notifications.unread || undefined },
  ];
  const tabs = short ? allTabs.filter((t) => SHORT_TABS.includes(t.key)) : allTabs;
  const tag = account.isMember ? "Member" : data.volunteer ? "Volunteer" : "Devotee";
  // The page translation keeps showing the old words of a text that changes. A part that shows account data is therefore
  // made afresh whenever that data changes, so a saved detail appears at once.
  const stamp = JSON.stringify([account, data.completion, profiles.map((p) => [p.category, p.status, p.completion, p.missing.length]), data.volunteer, donations, notifications.unread]);

  return (
    <div className="bg-[#fffaf1] pb-32 lg:pb-12 lg:pl-[264px]">
      {verifyingPhone && (
        <VerifyPhoneDialog
          onClose={() => setVerifyingPhone(false)}
          onVerified={() => {
            setVerifyingPhone(false);
            void Promise.all([load(), refreshUser()]);
          }}
        />
      )}
      {editing && (
        <EditProfileDialog
          account={account}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            void Promise.all([load(), refreshUser()]);
          }}
        />
      )}

      {/* the way round the account: a panel down the left on a computer, a floating bar at the foot on a phone */}
      <ProfileSidebar key={stamp} tabs={tabs} tab={shownTab} onChoose={choose} name={account.fullName} avatarUrl={account.avatarUrl} percent={data.completion.percent} tag={tag} />

      <div className="mx-auto max-w-[1080px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-8">
        <div key={shownTab} role="tabpanel" className="gs-slide flex flex-col gap-6 sm:gap-8">
          {shownTab === "profile" && short && (
            <>
              <ProfileHero key={`hero-${stamp}`} data={data} kinds={kinds} onEdit={() => setEditing(true)} onCard={openCard} onPhoto={changePhoto} uploading={uploading} photoError={photoError} />
              <CompleteNudge key={`nudge-${stamp}`} data={data} onEdit={() => setEditing(true)} />
              {data.volunteer && <VolunteerCard key={`volunteer-${stamp}`} volunteer={data.volunteer} />}
              <div className="grid gap-6 sm:gap-8 lg:grid-cols-2 lg:items-start">
                <DetailsCard key={`details-${stamp}`} account={account} onEdit={() => setEditing(true)} onVerifyPhone={() => setVerifyingPhone(true)} />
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
                  <LinksCard key={`links-${stamp}`} account={account} onEdit={() => setEditing(true)} />
                </div>
              </div>
              <VolunteerUpgrade onRegistrations={() => choose("registrations")} />
            </>
          )}

          {shownTab === "profile" && !short && (
            <>
              <div>
                <ProfileHero key={`hero-${stamp}`} data={data} kinds={kinds} onEdit={() => setEditing(true)} onCard={openCard} onPhoto={changePhoto} uploading={uploading} photoError={photoError} />
                <StatCard key={`stat-${stamp}`} data={data} onGo={choose} />
              </div>

              <CompleteNudge key={`nudge-${stamp}`} data={data} onEdit={() => setEditing(true)} />

              <ReferralStrip onOpen={() => choose("referrals")} />

              <div className="grid gap-6 sm:gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-start">
                <div className="flex min-w-0 flex-col gap-6 sm:gap-8">
                  <ReportTiles key={`tiles-${stamp}`} data={data} onGo={choose} />
                  <SevaChart key={`chart-${stamp}`} monthly={donations.monthly ?? []} />
                  <ActivityList key={`activity-${stamp}`} data={data} onGo={choose} />
                </div>
                <div className="flex min-w-0 flex-col gap-6 sm:gap-8">
                  <DetailsCard key={`details-${stamp}`} account={account} onEdit={() => setEditing(true)} onVerifyPhone={() => setVerifyingPhone(true)} />
                  <LinksCard key={`links-${stamp}`} account={account} onEdit={() => setEditing(true)} />
                </div>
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

          {shownTab === "registrations" && (
            <div className="flex flex-col gap-6">
              <div>
                <h2 className="font-serif text-2xl font-bold text-maroon">My registrations</h2>
                <p className="mt-1 text-sm text-[#595656]">Fill in the details right here, and save as you go.</p>
              </div>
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
                  <h3 className="font-serif text-lg font-bold text-maroon">Grow with Shyam Jagat</h3>
                  <p className="mt-1 text-sm text-[#595656]">
                    {short ? "Register as an artist, temple, dharamshala or mandal from the same login, and your full profile opens." : "Register in another category from the same account."}
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {others.map((c) => (
                      <Link key={c.key} href="/register" className="group flex items-center gap-3 rounded-xl border border-[#d4af37]/30 bg-white px-3.5 py-3 transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-md">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white">
                          <c.icon className="h-[18px] w-[18px]" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-bold text-maroon">{c.label}</span>
                          <span className="block truncate text-[11px] text-[#8a8580]">{c.blurb}</span>
                        </span>
                        <ArrowRight className="h-4 w-4 text-primary transition-transform group-hover:translate-x-1" aria-hidden />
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
                <h2 className="font-serif text-2xl font-bold text-maroon">{"Payments & seva"}</h2>
                <p className="mt-1 text-sm text-[#595656]">{"Your registration fee, receipts and every offering you have made."}</p>
              </div>
              {/* Registration fee: pending with the two plans, or paid. A volunteer sees an optional "become a member" version. */}
              <RegistrationFeeCard />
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

          {shownTab === "card" && (
            <>
              <div id="my-card" className="scroll-mt-24">
                <DigitalCardSection syncKey={cardKey} onEdit={() => setEditing(true)} />
              </div>
              {!short && (
                <div id="my-certificate" className="scroll-mt-24">
                  <CertificateSection syncKey={cardKey} />
                </div>
              )}
            </>
          )}

          {shownTab === "referrals" && <ReferralSection />}

          {shownTab === "gallery" && <ProfileGallery />}

          {shownTab === "messages" && (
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
        {shownTab !== "card" && (
          <div key={`ad-${tab}`} className="mt-8 overflow-hidden rounded-2xl">
            <AdSlot format="slim" />
          </div>
        )}
      </div>

      {/* the round "give seva" button, on a phone (on a computer it is in the panel at the left) */}
      <Link href="/seva#give-seva" aria-label="Give seva" title="Give seva" className="gs-glow fixed bottom-[92px] right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#f47700] to-[#ff9417] text-white shadow-[0_14px_30px_rgba(244,119,0,0.5)] transition-transform active:scale-95 lg:hidden">
        <HandHeart className="h-6 w-6" aria-hidden />
      </Link>

      {/* On a phone the bell at the top already opens the messages, so the bar keeps to six places. */}
      <ProfileBottomNav tabs={tabs.filter((t) => t.key !== "messages")} tab={shownTab} onChoose={choose} />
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
