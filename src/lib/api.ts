/**
 * Client for the separate backend service (see `backend/`).
 *
 * The access token is held in memory only — never localStorage — so a XSS bug
 * cannot exfiltrate a long-lived credential. Across reloads the session is
 * restored from the httpOnly refresh cookie via `authApi.refresh()`.
 */
import { referralStore } from "@/lib/referral";

// Trailing slash stripped defensively — if NEXT_PUBLIC_API_URL is ever set
// with one (e.g. "https://api.example.com/"), the request path below would
// otherwise end up as ".../api" + "/v1/..." with a double slash, which
// Vercel 308-redirects and the browser's fetch() then fails on (cross-origin
// redirects drop CORS headers), surfacing as "Could not reach the server."
/**
 * Where API calls from the browser go. Empty means this site's own address: next.config.mjs
 * forwards /api/v1/* to the backend, so the login cookie is first-party. Set
 * NEXT_PUBLIC_API_DIRECT=1 to call the backend straight from the browser instead.
 */
export const API_BASE =
  process.env.NEXT_PUBLIC_API_DIRECT === "1" ? (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "") : "";

// Trailing slash stripped defensively: a double slash makes Vercel 308-redirect and fetch() then fails.
/** The backend's own address, for things that are not API calls (uploaded image URLs, public reads). */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000").replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly errors?: { field: string; message: string }[],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

let accessToken: string | null = null;
// Counts sign-outs. Anything that was on its way when the person signed out (a session refresh, a re-read of their account)
// sees the number has moved on and is dropped, so it cannot sign them back in.
let session = 0;
let signedOut = false;

export const tokenStore = {
  get: () => accessToken,
  set: (token: string | null) => {
    accessToken = token;
    if (token) signedOut = false;
  },
};

/** The session as it is now; compare it after a wait with `sessionChanged`. */
export const currentSession = () => session;
export const sessionChanged = (since: number) => since !== session;

/** Ends the session in this tab at once: no token, and no new one is fetched until the person signs in again. */
export function forgetSession() {
  session += 1;
  signedOut = true;
  accessToken = null;
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  /** A plain object is sent as JSON; a FormData body is sent as-is (file uploads). */
  body?: unknown;
  auth?: boolean;
  /** Internal: prevents a refresh loop when the refresh call itself 401s. */
  retryOnUnauthorized?: boolean;
}

/**
 * Gets a new access token from the refresh cookie. Several requests can hit an
 * expired token at once; they all share one refresh call. When the refresh
 * cookie is gone too (7 days idle, or signed out elsewhere) the user is signed
 * out in the UI by announcing it on window.
 */
let renewing: Promise<boolean> | null = null;
function renewAccessToken(): Promise<boolean> {
  // signed out in this tab: no new sign-in is fetched behind their back
  if (signedOut) return Promise.resolve(false);
  const since = session;
  renewing ??= authApi
    .refresh()
    .then((renewed) => {
      // null: the cookie is gone, so the session is over.
      if (!renewed) throw new Error("No active session.");
      if (since !== session) return false;
      accessToken = renewed.accessToken;
      return true;
    })
    .catch(() => {
      accessToken = null;
      if (typeof window !== "undefined") window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
      return false;
    })
    .finally(() => {
      renewing = null;
    });
  return renewing;
}

/**
 * The signed-in person's pass, for the requests made outside this file (a seva given while signed in is then kept on their
 * account). Empty for a visitor.
 */
export const authHeader = (): Record<string, string> => (accessToken ? { Authorization: `Bearer ${accessToken}` } : {});

export const SESSION_EXPIRED_EVENT = "ssj:session-expired";

export async function request<T>(
  path: string,
  { method = "POST", body, auth = false, retryOnUnauthorized = true }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/v1${path}`, {
      method,
      headers,
      credentials: "include",
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Could not reach the server. Please try again.", 0);
  }

  // An expired access token is recoverable: mint a new one from the refresh
  // cookie and replay the original request once.
  if (res.status === 401 && auth && retryOnUnauthorized) {
    const renewed = await renewAccessToken();
    if (renewed) return request<T>(path, { method, body, auth, retryOnUnauthorized: false });
  }

  // "Too many requests" on a read: wait as long as the server asks (at most 5 seconds) and try once more, so a
  // short burst does not show an error on the page.
  if (res.status === 429 && method === "GET" && retryOnUnauthorized) {
    const asked = Number(res.headers.get("retry-after"));
    await new Promise((resolve) => setTimeout(resolve, Math.min(asked > 0 ? asked * 1000 : 2000, 5000)));
    return request<T>(path, { method, body, auth, retryOnUnauthorized: false });
  }

  const payload = await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiError(
      payload?.message ?? "Something went wrong. Please try again.",
      res.status,
      payload?.errors,
    );
  }

  return payload.data as T;
}

/** The things a person can register as. The first six each have their own table on the backend; a volunteer is free and kept separately. */
export type CategoryKey = "artist" | "dancer" | "musician" | "temple" | "dharamshala" | "mandal" | "volunteer";

/** A volunteer's own record: the seva they would like to help with, and the admin's review of it. */
export interface VolunteerRecord {
  id: string;
  status: "pending" | "approved" | "rejected" | "blocked";
  interests: string[];
  skills: string[];
  availability: string | null;
  city: string;
  state: string;
  about: string | null;
  createdAt: string;
}

export interface UserProfileSummary {
  id: string;
  category: CategoryKey;
  /** Admin review state — a new registration stays `pending` until verified. */
  status: "pending" | "approved" | "rejected" | "blocked";
  /** False when the person submitted with required details still blank. */
  isComplete?: boolean;
  /** Keys of the required details still missing (empty when complete). */
  missing?: string[];
}

/** Something a person is besides a Devotee: a post in a team, their art, a place they registered, or volunteering. */
export interface PersonTag {
  kind: "post" | "art" | "place" | "volunteer";
  label: string;
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  role: "devotee" | "admin";
  /** An admin has checked this account. */
  isVerified: boolean;
  emailVerified?: boolean;
  mobileVerified?: boolean;
  /** Categories this account has registered for (empty for a devotee with no registration). */
  profiles?: UserProfileSummary[];
  /** Whether the registration fee has been paid (admins never owe it). "free" is a volunteer who has not paid, and owes nothing. */
  registrationFee?: "paid" | "partial" | "pending" | "free";
  /** Online payment is paused: an unpaid fee neither holds the person back nor is asked for. */
  paymentsPaused?: boolean;
  /** The registration fee is paid: a Devotee in full. Missing from an older server. */
  isDevotee?: boolean;
  /** Their posts, art and the like (not roles). */
  tags?: PersonTag[];
  /** Present when this account is a volunteer. */
  volunteer?: VolunteerRecord;
  /** "volunteer": free, and nothing else done yet. Such an account has no bell, no message pop-ups and a short profile. */
  access?: "volunteer" | "full";
  createdAt: string;
}

export interface AuthResult {
  user: AuthUser;
  accessToken: string;
}

export interface SignupInput {
  fullName: string;
  mobile: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
  /** Plain sign-up path: the optional "Become a Member" checkbox. */
  becomeMember?: boolean;
  /** A friend's referral code. Filled in by signupStart from the signup form's referral box. */
  referralCode?: string;
  /** Registering as artist, temple, ...: the category and its own fields. */
  category?: CategoryKey;
  profile?: Record<string, unknown>;
}

export interface LoginInput {
  email: string;
  password: string;
  remember?: boolean;
}

export type SignupStage = "otp" | "details" | "pay" | "complete";

/** An unfinished signup found when someone signs in with its email and password: where to carry on, with what they entered. */
export interface SignupResume extends SignupStart {
  account: { fullName: string; email: string; mobile: string };
  becomeMember: boolean;
  details: Record<string, unknown> | null;
}

export type GoogleResult = AuthResult | { resume: SignupResume } | { newAccount: { fullName: string; email: string } };

export type CodeChannel = "email" | "sms" | "both";

/** Step 1 of signup: the code has been emailed; nothing is created yet. */
export interface SignupStart {
  pendingId: string;
  /** The email with its middle hidden, e.g. gi****@gmail.com. */
  email: string;
  /** The mobile number with all but the last 4 digits hidden. */
  mobile: string;
  category: CategoryKey | null;
  /** Ways a code can be sent; sms is false until an SMS provider is connected. */
  channels: { email: boolean; sms: boolean };
  emailVerified: boolean;
  /** The screen this signup is on: verify the email, fill step 2, pay, or (already paid) create the account. */
  stage: SignupStage;
  otpMinutes: number;
  resendAfterSeconds: number;
  fee: SignupFee;
  /** The profile photo chosen during signup; it becomes the account's photo. */
  photoUrl?: string | null;
  /** False until the server can keep a photo with an unfinished registration. */
  photoSupported?: boolean;
}

export interface SignupFee {
  status: "pending" | "partial" | "paid" | "free";
  /** True for a free registration (a volunteer): there is no payment step. */
  free?: boolean;
  total: number;
  minimum: number;
  paid: number;
  balance: number;
  nextMin: number;
  nextMax: number;
  canComplete: boolean;
  /** Online payment is not working just now: the person may skip it and pay later. */
  paused?: boolean;
}

export interface SignupOrder {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  kind: "part" | "full";
  label: string;
  prefill: { name: string; email: string; contact: string };
}

let refreshing: Promise<AuthResult | null> | null = null;

export const authApi = {
  /** Registration, in steps: start (emails a code) -> verifyOtp -> payOrder/payVerify, which creates the account. */
  signupStart: (input: SignupInput, channel: CodeChannel = "email") =>
    request<SignupStart>("/auth/signup/start", { body: { ...input, referralCode: referralStore.get(), channel } }),
  signupResend: (pendingId: string, channel: CodeChannel = "email") =>
    request<{ sent: boolean; resendAfterSeconds: number }>("/auth/signup/resend", { body: { pendingId, channel } }),
  /** After the code is verified and the form is finished: saves the artist / temple / ... details. */
  signupSetProfile: (pendingId: string, profile: Record<string, unknown>) =>
    request<SignupStart>("/auth/signup/profile", { body: { pendingId, profile } }),
  /** The profile photo, once the email is verified. */
  signupPhoto: (pendingId: string, file: File) => {
    const form = new FormData();
    form.append("pendingId", pendingId);
    form.append("file", file);
    return request<SignupStart>("/auth/signup/photo", { body: form });
  },
  signupVerifyOtp: (pendingId: string, code: string) => request<SignupStart>("/auth/signup/verify-otp", { body: { pendingId, code } }),
  signupPayOrder: (pendingId: string, amount: number) => request<SignupOrder>("/auth/signup/pay/order", { body: { pendingId, amount } }),
  signupPayVerify: (
    pendingId: string,
    payload: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string },
  ) => request<AuthResult>("/auth/signup/pay/verify", { body: { pendingId, ...payload } }),
  /** For someone who already paid and came back: creates the account. */
  /** `skipPayment` goes on without paying; the server allows it only while online payment is paused. */
  signupComplete: (pendingId: string, skipPayment = false) => request<AuthResult>("/auth/signup/complete", { body: { pendingId, ...(skipPayment && { skipPayment }) } }),

  signup: (input: SignupInput) =>
    request<AuthResult>("/auth/signup", { body: input }),

  /** Either a session, or (their registration is unfinished) where to resume it. */
  login: (input: LoginInput) =>
    request<AuthResult | { resume: SignupResume } | { twoStep: { challenge: string } }>("/auth/login", { body: input }),
  signupResume: (pendingId: string) => request<SignupResume>("/auth/signup/resume", { body: { pendingId } }),

  /** Sign in with Google's ID token: a session, an unfinished registration to resume, or a new person who still needs a mobile number. */
  google: (credential: string, remember = true) => request<GoogleResult>("/auth/google", { body: { credential, remember } }),

  /** A new Google person adds their mobile number: starts the registration at its details step (no password, no code). */
  /** `category` is how they chose to join: a role, or null for an ordinary member. */
  googleStart: (credential: string, mobile: string, category: CategoryKey | null = null) =>
    request<SignupResume>("/auth/google/start", { body: { credential, mobile, category, acceptTerms: true, referralCode: referralStore.get() } }),

  /**
   * Restores the session from the refresh cookie; null when nobody is signed in on this browser. Overlapping calls share ONE request: the server swaps the cookie on every
   * refresh, so two at the same moment (React's double render in development, a page and a retried request) would look
   * like a replayed token.
   */
  refresh: () => {
    refreshing ??= request<AuthResult | null>("/auth/refresh", { retryOnUnauthorized: false }).finally(() => {
      refreshing = null;
    });
    return refreshing;
  },

  /** Ends the sign-in on the server. A session refresh still on its way is waited for first, so the cookie it brings back is the
   * one ended, not one left behind that would sign the person in again on the next visit. */
  logout: async () => {
    await refreshing?.catch(() => null);
    return request<null>("/auth/logout", { auth: false, retryOnUnauthorized: false });
  },

  /** Forgot password, step 1: emails a 6-digit code. Always answers the same, whether or not the email has an account. */
  forgotPassword: (email: string) => request<{ resendAfterSeconds: number }>("/auth/forgot-password", { body: { email } }),

  /** Step 2: checks the emailed code and returns the one-time token that lets step 3 set the password. */
  verifyResetCode: (email: string, code: string) =>
    request<{ resetToken: string; minutes: number }>("/auth/forgot-password/verify", { body: { email, code } }),

  /** Step 3: sets the new password with the token from step 2; every signed-in session is ended. */
  resetPassword: (input: { token: string; password: string; confirmPassword: string }) =>
    request<null>("/auth/reset-password", { body: input }),

  /**
   * Asked on the first signup step. `incomplete` is set when the email belongs
   * to someone who started a category registration and never finished it.
   */
  checkAvailability: (input: { email?: string; mobile?: string }) =>
    request<Availability>("/auth/check-availability", { body: input }),

  me: () => request<{ user: AuthUser }>("/auth/me", { method: "GET", auth: true }),
};

export interface Availability {
  emailTaken: boolean;
  mobileTaken: boolean;
  incomplete: { category: CategoryKey; missing: number } | null;
}

export type NotificationCategory = "announcement" | "event" | "update" | "seva" | "payment" | "registration" | "system";

/** A message in the signed-in user's bell: from an admin, or sent automatically (payment, review...). */
export interface SiteNotification {
  id: string;
  kind: "info" | "success" | "warning";
  category: NotificationCategory;
  title: string | null;
  message: string;
  /** A path inside the site the message's button opens. */
  link: string | null;
  createdAt: string;
  readAt: string | null;
  /** What its buttons act on, e.g. { type: "event_invite", eventId, slug, role }. */
  data?: {
    type?: string;
    slug?: string | null;
    role?: string;
    eventId?: string;
    status?: string;
    changeId?: string;
    appointmentId?: string;
    activityId?: string;
    number?: string;
    amount?: number;
  } | null;
}

export interface NotificationFeed {
  items: SiteNotification[];
  /** Pass as `before` to get the next page; null at the end. */
  nextCursor: string | null;
  unread: number;
}

export const notificationsApi = {
  unread: () => request<SiteNotification[]>("/notifications", { method: "GET", auth: true }),

  /** How many are unread; cheap enough for the bell to poll. */
  count: () => request<{ unread: number }>("/notifications/count", { method: "GET", auth: true }),

  feed: (opts: { limit?: number; before?: string | null; unread?: boolean; category?: NotificationCategory | null } = {}) => {
    const q = new URLSearchParams();
    if (opts.limit) q.set("limit", String(opts.limit));
    if (opts.before) q.set("before", opts.before);
    if (opts.unread) q.set("unread", "true");
    if (opts.category) q.set("category", opts.category);
    const qs = q.toString();
    return request<NotificationFeed>(`/notifications/feed${qs ? `?${qs}` : ""}`, { method: "GET", auth: true });
  },

  /** Marks the given messages read (every unread one when no ids are given). */
  markRead: (ids?: string[]) =>
    request<{ count: number }>("/notifications/read", { body: ids ? { ids } : {}, auth: true }),
};

/** The signed-in user's own profile in one category, exactly as stored. */
export type MyProfile = { id: string; category: CategoryKey; status: string; missingFields: string[] } & Record<string, unknown>;

export const registrationsApi = {
  /** Every category profile the signed-in user has, with full details. */
  mine: () => request<MyProfile[]>("/registrations/me", { method: "GET", auth: true }),

  /** For an account that already exists and now wants to register in a category. */
  add: (category: CategoryKey, profile: Record<string, unknown>) =>
    request<unknown>(`/registrations/${category}`, { body: profile, auth: true }),

  updateMine: (category: CategoryKey, patch: Record<string, unknown>) =>
    request<unknown>(`/registrations/me/${category}`, { method: "PATCH", body: patch, auth: true }),
};

/** What a file is for; the backend keeps it in that folder of the bucket (uploads/ssj/<folder>/...). */
export type UploadFolder = "avatars" | "registrations" | "gallery" | "seva";

export const uploadsApi = {
  /** Uploads one file to the backend, which stores it in the given folder and returns its public URL. */
  upload: (file: File, folder: UploadFolder) => {
    const form = new FormData();
    form.append("folder", folder);
    form.append("file", file);
    return request<{ url: string }>("/uploads", { body: form, auth: true });
  },
};

export interface MyGalleryItem {
  id: string;
  gallery: "initiatives" | "own-wish";
  folder: string;
  kind: "photo" | "video";
  url: string;
  caption: string | null;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export const galleryApi = {
  /** A signed-in member shares a photograph or a video (already uploaded). It waits for an admin's approval. */
  share: (item: { gallery: "initiatives" | "own-wish"; folder: string; kind: "photo" | "video"; url: string; caption?: string }) => request<{ id: string; status: string }>("/gallery", { body: item, auth: true }),
  /** The sevas the member has given: the folders they can share pictures into. */
  mySevas: () => request<{ sevaType: string; offerings: number; lastAt: string }[]>("/gallery/my-sevas", { method: "GET", auth: true }),
  /** What the member has shared, and where each one stands. */
  mine: () => request<MyGalleryItem[]>("/gallery/mine", { method: "GET", auth: true }),
};

export type DashboardProfile = {
  category: CategoryKey;
  status: string;
  isComplete: boolean;
  missing: string[];
  requiredCount: number;
  completion: number;
  data: Record<string, unknown> | null;
};

export type LinkKey = "youtube" | "instagram" | "facebook" | "x" | "linkedin" | "website";
export type SocialLinks = Partial<Record<LinkKey, string>>;

/** A family member on a profile. Dates are YYYY-MM-DD. */
export type FamilyPerson = { name: string; dateOfBirth?: string | null; gender?: "male" | "female" | "other" | null; mobile?: string | null };

/** The optional personal and family details (left out until the server has them). */
export type PersonalDetails = {
  dateOfBirth: string | null;
  anniversary: string | null;
  gender: "male" | "female" | "other" | null;
  occupation: string | null;
  maritalStatus: "single" | "married" | "widowed" | "other" | null;
  spouse: FamilyPerson | null;
  children: FamilyPerson[];
  cardLayout: "left" | "right";
  /** True when WhatsApp is on the account's mobile number; otherwise `whatsapp` holds the other number. */
  whatsappSame: boolean;
  whatsapp: string | null;
};

export type Dashboard = {
  /** "volunteer": a free volunteer account that has done nothing else yet, which sees a short profile. */
  access?: "volunteer" | "full";
  /** The registration fee is paid: a Devotee in full. Missing from an older server. */
  isDevotee?: boolean;
  tags?: PersonTag[];
  /** False while phone numbers cannot be verified (texting codes is not set up). Missing from an older server. */
  phoneVerification?: boolean;
  /** The foundation's own account at the top of the referral tree (everyone without a code joins under it). */
  isMainAccount?: boolean;
  /** the post held from a member upgrade while its year runs (no other upgrade until it ends) */
  upgradeTerm?: UpgradeTerm | null;
  /** the posts they hold in the teams, the most senior first ("President" of "Shimla") */
  posts?: { designation: string; place: string; placeType: string; team: string }[];
  account: {
    id: string;
    fullName: string;
    email: string;
    mobile: string;
    role: string;
    isVerified: boolean;
    adminVerifiedAt?: string | null;
    emailVerified: boolean;
    mobileVerified: boolean;
    location: string | null;
    avatarUrl: string | null;
    /** A few words about themselves (up to 150 characters; older ones may be longer). */
    bio?: string | null;
    /** Their own links: only the ones they have filled in. */
    socialLinks?: SocialLinks;
    /** Postal address; undefined while the server cannot keep one. */
    address?: string | null;
    personal?: PersonalDetails;
    createdAt: string;
  };
  completion: { percent: number; missingAccount: string[]; account?: { key: string; filled: boolean }[] };
  profiles: DashboardProfile[];
  volunteer?: VolunteerRecord;
  notifications: { unread: number; recent: { id: string; title: string | null; message: string; link: string | null; createdAt: string }[] };
  donations: { count: number; total: number; /** What they gave in each of the last six months, oldest first. */ monthly?: { month: string; total: number }[]; recent: { id: string; amount: number; cause: string; createdAt: string }[] };
};

/** The Contact page's form: saved for the team and emailed to them. */
export const contactApi = {
  send: (input: { name: string; email: string; phone?: string; subject?: string; message: string }) =>
    request<{ id: string }>("/contact", { body: input }),
};

/** One payment of the signed-in person: a part of the registration fee, or a seva. */
export interface Transaction {
  id: string;
  /** A seva's day and time range ("12:00-15:00" or "any"): asked for, or set by the team (scheduled). */
  sevaDay?: { date: string; dates?: string[]; time: string; scheduled: boolean; note: string | null } | null;
  /** fee: the registration fee; upgrade: a member upgrade's fee */
  type: "fee" | "seva" | "upgrade";
  title: string;
  sevaType: string | null;
  dedicatedTo: string | null;
  amount: number;
  /** How much of it has gone back to the payer. */
  refunded: number;
  status: "paid" | "failed" | "refunded" | "part-refunded";
  /** "online", or how the team received it: cash, upi, bank, cheque, team, other. */
  method: string;
  reference: string | null;
  /** Present when there is a receipt to open. */
  receiptNo: string | null;
  date: string;
}

export interface Transactions {
  items: Transaction[];
  totals: { all: number; fee: number; seva: number; upgrade?: number; refunded: number };
}

export const meApi = {
  /** All payments, newest first, with their totals. */
  transactions: () => request<Transactions>("/me/transactions", { method: "GET", auth: true }),

  /** Everything the signed-in user's dashboard shows, in one call. */
  dashboard: () => request<Dashboard>("/me/dashboard", { method: "GET", auth: true }),
  update: (patch: { fullName?: string; location?: string | null; avatarUrl?: string | null; bio?: string | null; address?: string | null; socialLinks?: Partial<Record<LinkKey, string | null>> } & Partial<PersonalDetails>) =>
    request<unknown>("/me", { method: "PATCH", body: patch, auth: true }),

  /** A 6-digit code for the mobile or WhatsApp number. With our own codes (no SMS service yet) the code comes back in `code`. */
  sendMobileOtp: (channel: "mobile" | "whatsapp" = "mobile") =>
    request<{ sent?: boolean; alreadyVerified?: boolean; mobile?: string; minutes?: number; resendAfterSeconds?: number; code?: string }>("/me/mobile/send-otp", {
      body: channel === "mobile" ? {} : { channel },
      auth: true,
    }),

  /** A volunteer changes their own seva, skills, availability or note. */
  updateVolunteer: (patch: Partial<Pick<VolunteerRecord, "interests" | "skills" | "availability" | "city" | "state" | "about">>) =>
    request<VolunteerRecord>("/me/volunteer", { method: "PATCH", body: patch, auth: true }),

  /** Changes the mobile number (then unverified until confirmed with a code). The current password, when the account has one. */
  changeMobile: (mobile: string, currentPassword?: string) =>
    request<unknown>("/me/account", { method: "PATCH", body: currentPassword ? { mobile, currentPassword } : { mobile }, auth: true }),

  /** Changes the password with the current one. Other devices are signed out; this one stays signed in. */
  /** Every other device is signed out; this one carries on with the new access token (none from an older server). */
  changePassword: async (body: { currentPassword: string; newPassword: string; confirmPassword: string }) => {
    const result = await request<{ accessToken?: string } | null>("/me/password", { body, auth: true });
    if (result?.accessToken) tokenStore.set(result.accessToken);
  },

  /** Confirms the code; the phone is then marked verified. */
  verifyMobileOtp: (code: string, channel: "mobile" | "whatsapp" = "mobile") =>
    request<{ verified: boolean }>("/me/mobile/verify-otp", { body: channel === "mobile" ? { code } : { code, channel }, auth: true }),
};

/** An approved listing of the card's owner (their temple, their art ...). */
export interface CardListing {
  type: "artist" | "dancer" | "musician" | "temple" | "dharamshala" | "mandal";
  id: string;
  label: string;
  name: string | null;
  detail: string | null;
  city: string | null;
}

/** What a shared digital card shows. A phone number and email only when the owner chose to show them; never an address. */
export interface MemberCardData {
  code: string;
  /** "SJ-2026-00042". Missing from an older server. */
  devoteeId?: string;
  name: string;
  photoUrl: string | null;
  location: string | null;
  city?: string | null;
  state?: string | null;
  /** Their postal address: on their own card, and to others only when they show their contact details. */
  address?: string | null;
  /** A few words about themselves, if they wrote any. */
  bio?: string | null;
  /** The links they chose to put on their card. */
  links?: SocialLinks;
  verified: boolean;
  devoteeSince: string;
  /** A paid membership runs for one year from the first payment; null for someone who has not paid. */
  membership?: { validFrom: string; validUntil: string } | null;
  /** When their post in a team ends. Not sent by the server: added on the owner's own card, from their overview. */
  postUntil?: string | null;
  /** What the team has approved, or they have paid for: Devotee, Volunteer, Artist.... */
  kinds: string[];
  listings?: CardListing[];
  /** The seva an approved volunteer helps with. */
  seva?: string[];
  referralCode?: string | null;
  /** Their referral rank (Bronze 3 … Arc 1). */
  rank?: import("@/lib/ranks").Rank | null;
  contact?: { phone: string; email: string } | null;
}

export interface MyCard {
  enabled: boolean;
  /** Missing until the server supports showing contact details. */
  showContact?: boolean;
  url: string;
  card: MemberCardData;
}

/** A person who registered with someone's referral code, as a short card. */
export interface ReferredPerson {
  id: string;
  name: string;
  photoUrl: string | null;
  location: string | null;
  verified: boolean;
  isVolunteer: boolean;
  /** Their approved registrations: artist, temple ... */
  types: string[];
  /** Set only while they share their digital card. */
  cardCode: string | null;
  points: number;
  joinedAt: string;
  /** Everyone below them (after the network update). */
  team?: number;
}

/** A network milestone and how far the person is towards it. */
export interface ReferralMilestone {
  id: string;
  level: number;
  name: string;
  /** A rank's metal and step (Silver 2 = "silver", 2); none for a plain milestone. */
  tier?: string | null;
  division?: number | null;
  target: number;
  points: number;
  benefits: string | null;
  achievedAt: string | null;
  progress: number;
}

/** Someone in my network, for the tree (no contact details). */
export interface NetworkPerson {
  id: string;
  name: string;
  photoUrl: string | null;
  location: string | null;
  verified: boolean;
  joinedAt: string;
  direct: number;
  network: number;
  /** Their points (after the backend update). */
  points?: number;
  /** false = joined without a code (only under the main account). */
  viaCode?: boolean;
  /** A few of the people they invited, for the faces on their card. */
  faces?: { id: string; name: string; photoUrl: string | null }[];
}

/** Where my points came from: each source with how many entries and points. */
export interface PointsBreakdown {
  total: number;
  parts: Record<"welcome" | "direct" | "chain" | "main" | "milestone" | "seva" | "adjustment", { points: number; count: number }> &
    Partial<Record<"bonus" | "promotion" | "redeemed" | "refund", { points: number; count: number }>>;
}

export interface PointsEntry {
  id: string;
  kind: "welcome" | "bonus" | "referral" | "milestone" | "adjustment" | "seva" | "network" | "promotion" | "redemption" | "refund";
  level: number | null;
  points: number;
  reason: string;
  status: "credited" | "reversed" | "reserved" | "released";
  counts: boolean;
  createdAt: string;
  relatedName: string | null;
  milestone: string | null;
}

export interface ReferralSummary {
  code: string;
  link: string;
  /** What the owner of a code earns for each person who joins with it. */
  pointsPerReferral: number;
  /** What a new person earns for joining with someone's code. */
  welcomePoints?: number;
  /** Everything earned: from their own code, and for joining with someone else's. */
  points: number;
  referralPoints?: number;
  welcomeEarned?: number;
  count: number;
  /** Whether they joined with a code (the name of who invited them is never shown, as nobody sees above themselves). */
  invitedBy: { id?: string; name?: string; joinedAt: string } | null;
  people: ReferredPerson[];
  /** After the network update: points come from a ledger, and the network has levels and milestones. */
  ledger?: boolean;
  network?: number;
  /** How many at each level below me: [my own referrals, theirs, ...]. */
  levels?: number[];
  milestonePoints?: number;
  adjustments?: number;
  milestones?: ReferralMilestone[];
  rules?: {
    joinerPoints: number;
    levelPoints: number[];
    deeperPoints: number;
    milestoneBasis: "network" | "direct";
    welcomePoints?: number;
    referralBonusPoints?: number;
    /** Offer numbers a code may end with: ROHIT300 gives whoever joins 300 points instead of the usual bonus. */
    codeOffers?: number[];
  };
  /** The offer my code carries now (ROHIT300 -> 300), or null. */
  codeOffer?: number | null;
  /** My second code (e.g. my mobile number beside my name), or null when I have not chosen one. */
  secondCode?: string | null;
  breakdown?: PointsBreakdown;
  /** This account is the main account at the top of the whole tree. */
  isMain?: boolean;
}

/** Whether a code I want is free. */
export interface CodeCheck {
  code: string;
  available: boolean;
  message: string;
  /** The points this code would give whoever joins with it (an offer code), or null. */
  offer?: number | null;
}

export const referralApi = {
  me: () => request<ReferralSummary>("/me/referrals", { method: "GET", auth: true }),
  /** The people one person in my network referred (none = mine). Only my own network. */
  tree: (parent?: string) => request<NetworkPerson[]>(`/me/referrals/tree${parent ? `?parent=${encodeURIComponent(parent)}` : ""}`, { method: "GET", auth: true }),
  ledger: (before?: string) => request<PointsEntry[]>(`/me/referrals/ledger${before ? `?before=${encodeURIComponent(before)}` : ""}`, { method: "GET", auth: true }),
  /** Whether I may take this code. */
  checkMine: (code: string) => request<CodeCheck>(`/me/referrals/code-check?code=${encodeURIComponent(code)}`, { method: "GET", auth: true }),
  /** Choose my own code; the old one keeps working for me. */
  changeCode: (code: string, slot: 1 | 2 = 1) =>
    request<{ code: string; previous: string | null; link: string }>("/me/referrals/code", { method: "PATCH", body: slot === 2 ? { code, slot } : { code }, auth: true }),
  /** Whose code this is (first name), or a 404. */
  check: (code: string) => request<{ code: string; name: string; points?: number }>(`/referrals/${encodeURIComponent(code)}`, { method: "GET" }),
};

/** What the admin set on the Settings page: contact details, social links, a notice for every page, the live darshan. */
export interface PublicSettings {
  organisation: { name: string; tagline: string; contactEmail: string; phone: string; whatsapp: string; office: string };
  social: { facebook: string; instagram: string; youtube: string; twitter: string };
  announcement: { enabled: boolean; text: string; link: string; tone: "info" | "festival" | "alert" } | null;
  darshan: { liveUrl: string; channelUrl: string };
  /** The one design members' certificates are drawn in, chosen by the admin (older servers leave it out). */
  certificate?: { design: string };
}

/** An approved volunteer, as the team page shows them (no contact details). */
export interface PublicVolunteer {
  id: string;
  name: string;
  photoUrl: string | null;
  city: string | null;
  state: string | null;
  seva: string[];
  since: string;
}

export const volunteersApi = {
  list: () => request<{ total: number; items: PublicVolunteer[] }>("/volunteers", { method: "GET" }),
};

export const settingsApi = {
  // the address changes every 15 seconds, so no cache on the way can keep handing back what the admin has since changed
  get: () => request<PublicSettings>(`/settings?at=${Math.floor(Date.now() / 15_000)}`, { method: "GET" }),
};

export const cardApi = {
  /** The signed-in person's own card (made on first use), its share link, and whether sharing is on. */
  me: () => request<MyCard>("/me/card", { method: "GET", auth: true }),
  update: (patch: { enabled?: boolean; showContact?: boolean }) => request<MyCard>("/me/card", { method: "PATCH", body: patch, auth: true }),
  /** A shared card, for anyone with its link. */
  get: (code: string) => request<MemberCardData>(`/cards/${encodeURIComponent(code)}`, { method: "GET" }),
};

export interface FeeStatus {
  /** pending = nothing paid, partial = part paid with a balance due, paid = all of it, free = a volunteer who has paid nothing and owes nothing. */
  status: "pending" | "partial" | "paid" | "free";
  total: number;
  minimum: number;
  paid: number;
  balance: number;
  /** The smallest and largest amount the next payment may be. */
  nextMin: number;
  nextMax: number;
  lastPaidAt: string | null;
  receipt: string | null;
  /** Online payment is not working just now. */
  paused?: boolean;
}

export interface PaymentOrder {
  orderId: string;
  /** In paise, as Razorpay Checkout wants it. */
  amount: number;
  currency: string;
  keyId: string;
  kind: "part" | "full";
  label: string;
  prefill: { name: string; email: string; contact: string };
}

export interface PaymentHistoryItem {
  id: string;
  plan: string;
  /** What counts towards the fee (any points discount included). */
  amount: number;
  /** What was charged in money (less than amount when points paid part of it). */
  payable?: number;
  pointsRedeemed?: number;
  pointsDiscount?: number;
  /** How much of it has gone back to the payer. */
  refunded: number;
  status: string;
  receipt: string;
  paidAt: string | null;
  createdAt: string;
}

/** A file (a PDF) from the backend, fetched with the person's sign-in. */
async function fetchFile(path: string, retry = true): Promise<Blob> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/v1${path}`, { credentials: "include", headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {} });
  } catch {
    throw new ApiError("Could not reach the server. Please try again.", 0);
  }
  if (res.status === 401 && retry && (await renewAccessToken())) return fetchFile(path, false);
  if (!res.ok) throw new ApiError("Could not open this document.", res.status);
  return res.blob();
}

/** What a payment with points came to, as the server worked it out. */
export interface PointsOnOrder {
  price: number;
  points: number;
  discount: number;
  payable: number;
}

export type WalletService = "seva" | "registration" | "upgrade";

/** The points wallet: everything earned, spent, held for a payment, and what the points are worth. */
export interface Wallet {
  earned: number;
  available: number;
  redeemed: number;
  reserved: number;
  balance: number;
  /** Rupees saved with points so far. */
  saved: number;
  /** What the available points are worth in rupees. */
  availableValue: number;
  pointsPerRupee: number;
  minPoints: number;
  maxPointsPerOrder: number;
  services: Record<WalletService, { enabled: boolean; maxPercent: number; label: string }>;
}

/** The discount on one payment, worked out on the server. The payment endpoints work it out again themselves. */
export interface PointsQuote {
  price: number;
  available: number;
  pointsPerRupee: number;
  minPoints: number;
  maxPoints: number;
  maxDiscount: number;
  points: number;
  discount: number;
  payable: number;
  allowed: boolean;
  reason?: string;
  error?: boolean;
}

export type WalletType =
  | "WELCOME_BONUS"
  | "REFERRAL_BONUS"
  | "REFERRAL_REWARD"
  | "MASTER_PLATFORM_REWARD"
  | "PROMOTIONAL_REWARD"
  | "POINTS_REDEMPTION"
  | "POINTS_REFUND"
  | "POINTS_ADJUSTMENT"
  | "MILESTONE_REWARD"
  | "SEVA_REWARD";

export interface WalletEntry extends PointsEntry {
  type: WalletType | string;
  orderService?: WalletService | null;
  orderId?: string | null;
  discountRupees?: number | null;
  expiresAt?: string | null;
}

export const walletApi = {
  get: () => request<Wallet>("/me/wallet", { method: "GET", auth: true }),
  quote: (service: WalletService, price: number, points?: number) =>
    request<PointsQuote>(`/me/wallet/quote?service=${service}&price=${price}${points === undefined ? "" : `&points=${points}`}`, { method: "GET", auth: true }),
  history: (before?: string) => request<WalletEntry[]>(`/me/wallet/history${before ? `?before=${encodeURIComponent(before)}` : ""}`, { method: "GET", auth: true }),
};

/** A member level a person can move up to (National biggest ... Village smallest), with what it would cost them. */
export interface MemberLevel {
  key: string;
  name: string;
  hindi: string | null;
  price: number;
  enabled: boolean;
  description: string | null;
  rank: number;
  /** The price less what their current level cost. */
  amount?: number;
  /** False for their own level and smaller ones. */
  available?: boolean;
}

export type UpgradeStatus = "requested" | "pending_payment" | "pending_approval" | "approved" | "rejected" | "cancelled";

export interface UpgradeRequest {
  id: string;
  /** the post: what they asked for, or what the team gave when approving (older requests have none) */
  designation: string | null;
  /** their answers on the application form (older requests have none) */
  application?: { occupation?: string; organisation?: string; experience?: string; about?: string; why?: string } | null;
  /** when the team approved it and set the fee (then it can be paid) */
  acceptedAt: string | null;
  /** when the team started looking at a new request ("Under review"); null = not yet */
  underReviewAt?: string | null;
  level: string;
  levelName: string;
  fromLevel: string | null;
  area: string | null;
  note: string | null;
  price: number;
  credit: number;
  amount: number;
  points: number;
  discount: number;
  payable: number;
  status: UpgradeStatus;
  payMethod: "online" | "offline";
  orderId: string | null;
  paidAt: string | null;
  refundStatus: string | null;
  refundedAmount: number;
  adminNote: string | null;
  decidedAt: string | null;
  createdAt: string;
}

export interface UpgradeTerm {
  id: string;
  designation: string | null;
  levelName: string;
  area: string | null;
  since: string;
  until: string;
}

export interface MyUpgrades {
  /** the post held now from an upgrade, while its year runs: no new request until it ends */
  term?: UpgradeTerm | null;
  current: { key: string; name: string; hindi: string | null } | null;
  credit: number;
  paymentsPaused: boolean;
  /** the posts a member can ask for */
  designations?: string[];
  /** a level with its own list of posts */
  designationsByLevel?: Record<string, string[]>;
  /** the server keeps the answers on the application form (an older one takes only a note) */
  applicationForm?: boolean;
  levels: MemberLevel[];
  requests: UpgradeRequest[];
  open: UpgradeRequest | null;
  unavailable?: boolean;
}

/** Someone who holds a post, with what anyone may see on their card (as on the team page). */
export interface SeatHolder {
  id: string;
  name: string;
  photoUrl: string | null;
  person: {
    city: string | null;
    location: string | null;
    verified: boolean;
    phone: string | null;
    kind?: "Volunteer" | "Devotee";
    tags?: string[];
    joined: string;
    about: string | null;
    links: Partial<Record<string, string>>;
    referralCode: string | null;
    cardCode: string | null;
    rank: import("@/lib/ranks").Rank | null;
  } | null;
}

/** A post at a place: how many may hold it (null = no limit), how many places are left, whether it is full and who holds it. */
export interface DesignationSeat {
  name: string;
  vacancies: number | null;
  seatsLeft: number | null;
  full: boolean;
  holders: SeatHolder[];
}

/** A role that is not in the list, asked for from "Upgrade profile" and decided by the team. */
/** What an approved person's page shows, as saved (the team may have hidden single items). */
export interface SavedShowcase {
  cover?: string;
  /** their photo on the page, instead of the registration photo */
  photo?: string;
  tagline?: string;
  kinds: string[];
  events: { id: string; when: "past" | "upcoming"; name: string; date: string; place: string; poster?: string; note?: string; hidden?: boolean }[];
  photos: { id: string; url: string; caption?: string; hidden?: boolean }[];
  videos: { id: string; url: string; title?: string; hidden?: boolean }[];
  socials: Partial<Record<"youtube" | "instagram" | "facebook" | "spotify" | "website", string>>;
  hiddenSocials?: string[];
  playlist: { id: string; title: string; url: string; hidden?: boolean }[];
  achievements: { id: string; title: string; year?: string; hidden?: boolean }[];
}

export interface CustomRoleRequest {
  /** the role's look and what its page shows (from a server with the Role Manager) */
  look?: {
    icon: string;
    theme: string;
    nameHi: string | null;
    group: "artists" | "services" | "places" | "organisations" | null;
    subtypes: string[];
    parts: { listed: boolean; gallery: boolean; videos: boolean; events: boolean; socials: boolean; playlist: boolean; achievements: boolean; photos: number; clips: number };
    formActive: boolean;
  };
  submission?: {
    shareMedia: boolean;
    showcase?: SavedShowcase;
    /** changes sent, waiting for the team */
    showcaseDraft?: SavedShowcase & { sentAt: string };
    /** the team's last answer to changes */
    showcaseReview?: { status: "approved" | "declined"; note: string | null; at: string };
  } | null;
  assignedFormId?: string;
  bookings?: { date: string; start: string; end: string }[];
  id: string;
  role: string;
  about: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  adminNote: string | null;
  decidedAt: string | null;
  createdAt: string;
}

export const roleRequestsApi = {
  /** Theirs, newest first (an empty list from a server without them yet). */
  mine: () => request<CustomRoleRequest[]>("/me/role-requests", { method: "GET", auth: true }),
  send: (body: { role: string; about?: string }) => request<CustomRoleRequest>("/me/role-requests", { body, auth: true }),
  takeBack: (id: string) => request<CustomRoleRequest>(`/me/role-requests/${id}`, { method: "DELETE", auth: true }),
  /** Send changes to an approved role's page; they go live once the team approves them. */
  changePage: (id: string, showcase: unknown) => request<CustomRoleRequest>(`/me/role-requests/${id}/showcase`, { method: "PUT", body: showcase, auth: true }),
  /** Take back changes still waiting for the team. */
  takeBackChanges: (id: string) => request<CustomRoleRequest>(`/me/role-requests/${id}/showcase`, { method: "DELETE", auth: true }),
};

export const upgradesApi = {
  /** The posts at a place for a team, with who holds each and whether it is full. Missing from an older server. */
  seats: (level: string, area: string) => request<DesignationSeat[]>(`/me/upgrades/seats?${new URLSearchParams({ level, area })}`, { method: "GET", auth: true }),
  me: () => request<MyUpgrades>("/me/upgrades", { method: "GET", auth: true }),
  /** Ask to serve at a place as a designation. Nothing is paid until the team approves it and sets the fee. */
  request: (body: {
    level: string;
    area?: string;
    designation: string;
    /** with the designation "Other" */
    otherDesignation?: string;
    note?: string;
    application?: { occupation: string; organisation?: string; experience?: string; about: string; why: string };
  }) => request<UpgradeRequest>("/me/upgrades/request", { body, auth: true }),
  /** Pay the fee the team set (points can pay part of it). */
  pay: (id: string, body: { points?: number }) =>
    request<{ request: UpgradeRequest; checkout: (Omit<PaymentOrder, "kind"> & PointsOnOrder) | null }>(`/me/upgrades/${id}/pay`, { body, auth: true }),
  verify: (payload: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) =>
    request<{ confirming: boolean; request: UpgradeRequest }>("/me/upgrades/verify", { body: payload, auth: true }),
  cancel: (id: string) => request<UpgradeRequest>(`/me/upgrades/${id}/cancel`, { body: {}, auth: true }),
  /** While online payment is paused: complete an approved request now; the team collects the fee later. */
  skipPayment: (id: string) => request<UpgradeRequest>(`/me/upgrades/${id}/skip-payment`, { body: {}, auth: true }),
};

export const paymentsApi = {
  me: () => request<{ fee: FeeStatus; history: PaymentHistoryItem[] }>("/payments/me", { method: "GET", auth: true }),

  /** The receipt for a paid seva, as a PDF. */
  sevaReceipt: (donationId: string) => fetchFile(`/payments/documents/seva/${donationId}`),

  /** The receipt for a paid payment, or the registration-fee invoice, as a PDF. */
  document: (paymentId: string, kind: "receipt" | "invoice" = "receipt") => fetchFile(`/payments/documents/${paymentId}?kind=${kind}`),
  /** `amount` is in whole rupees, between fee.nextMin and fee.nextMax; `points` (optional) are spent for a discount on it. */
  createOrder: (amount: number, points?: number) =>
    request<PaymentOrder & PointsOnOrder>("/payments/registration/order", { body: { amount, ...(points ? { points } : {}) }, auth: true }),
  verify: (payload: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) =>
    // confirming: Razorpay has not confirmed the money yet; it will show up on the profile shortly.
    request<{ fee: FeeStatus; confirming?: boolean }>("/payments/registration/verify", { body: payload, auth: true }),
};

/* ───────── Events: joining, reviews and certificates ───────── */

export type EventRole = "attendee" | "volunteer" | "artist";
export type EventRegistrationStatus = "pending" | "approved" | "rejected" | "cancelled";

export interface MyEventRegistration {
  id: string;
  role: EventRole;
  status: EventRegistrationStatus;
  attendance: "unknown" | "present" | "absent";
  note: string | null;
  performanceType: string | null;
  createdAt: string;
  cancelledBy: "user" | "admin" | null;
}

/** Whether the event can be joined now, and why not. */
export interface EventRegistrationState {
  open: boolean;
  reason: "cancelled" | "not_published" | "ended" | "not_open_yet" | "closed" | null;
  full?: boolean;
  seatsLeft: number | null;
}

export interface PublishedReview {
  id: string;
  rating: number;
  body: string | null;
  images: string[];
  createdAt: string;
  name: string;
  avatarUrl: string | null;
}

export interface EventDetail<E> {
  event: E;
  registration: EventRegistrationState;
  reviews: PublishedReview[];
  mine: MyEventRegistration | null;
}

/** An event the signed-in person joined, with how it went for them. */
export interface MyEvent {
  id: string;
  slug: string | null;
  title: string;
  image: string | null;
  location: string;
  startDate: string;
  endDate: string | null;
  phase: string;
  status?: string;
  reviewsEnabled?: boolean;
  registrationId: string;
  role: EventRole;
  registrationStatus: EventRegistrationStatus;
  attendance: "unknown" | "present" | "absent";
  joinedAt: string;
  cancelledBy: "user" | "admin" | null;
  certificateNumber: string | null;
  reviewStatus: "pending" | "published" | "hidden" | null;
}

export type CertificateStatus = "issued" | "pending" | "revoked" | "replaced" | "ended";

/** A certificate in the holder's own list. */
export interface MyCertificate {
  id: string;
  number: string;
  kind: string;
  typeName: string;
  typeNames: Record<string, string>;
  title: string;
  status: CertificateStatus;
  issuedAt: string;
  eventSlug: string | null;
  eventDate: string | null;
  holder: string;
}

/** The words of a certificate type in one language. Words may hold {title}, {date}, {designation}, {place}, {team}, {count}. */
export interface CertificateWords {
  title: string;
  subtitle: string;
  presented: string;
  body: string;
}

export interface CertificateLook {
  design: string;
  backgroundUrl: string | null;
  logoUrl: string | null;
  showLogo: boolean;
  showSeal: boolean;
  showQr: boolean;
  signatories: { name: Record<string, string>; title: Record<string, string>; signatureUrl?: string | null }[];
}

/** Everything needed to check a certificate and draw it, in any of its languages. */
export interface VerifiedCertificate {
  number: string;
  kind: string;
  typeName: string;
  typeNames: Record<string, string>;
  title: string;
  status: CertificateStatus;
  lang: string;
  issuedAt: string;
  endedAt: string | null;
  endedBecause: string | null;
  replacedBy: string | null;
  holder: string;
  /** The holder's name as they saved it in other languages ({"hi": "..."}). */
  holderNames: Record<string, string>;
  detail: {
    date: string | null;
    place: string | null;
    designation: string | null;
    team: string | null;
    /** what that team is called where they serve, by language: "State Team" (left out by an older server) */
    teamNames?: Record<string, string> | null;
    count: number | null;
    titles: Record<string, string> | null;
    eventPlace: string | null;
  };
  eventSlug: string | null;
  texts: Record<string, CertificateWords>;
  template: CertificateLook;
  languages: { code: string; name: string }[];
  verifyUrl: string;
}

const eventPath = (idOrSlug: string) => `/events/${encodeURIComponent(idOrSlug)}`;

export const eventsApi = {
  /** Signed in or not: a visitor's token, when there is one, adds their own registration. */
  detail: <E>(idOrSlug: string) => request<EventDetail<E>>(eventPath(idOrSlug), { method: "GET", auth: true }),
  join: (idOrSlug: string, input: { role: EventRole; note?: string; performanceType?: string }) =>
    request<MyEventRegistration>(`${eventPath(idOrSlug)}/join`, { body: input, auth: true }),
  cancel: (idOrSlug: string) => request<MyEventRegistration>(`${eventPath(idOrSlug)}/cancel`, { auth: true }),
  review: (idOrSlug: string, input: { rating: number; body?: string }) => request<{ id: string }>(`${eventPath(idOrSlug)}/reviews`, { body: input, auth: true }),
  mine: () => request<MyEvent[]>("/me/events", { method: "GET", auth: true }),
  certificates: () => request<MyCertificate[]>("/me/certificates", { method: "GET", auth: true }),
  verify: (number: string) => request<VerifiedCertificate>(`/certificates/verify/${encodeURIComponent(number)}`, { method: "GET" }),
};

export const certificatesApi = {
  mine: () => request<MyCertificate[]>("/me/certificates", { method: "GET", auth: true }),
  verify: (number: string) => request<VerifiedCertificate>(`/certificates/verify/${encodeURIComponent(number)}`, { method: "GET" }),
  /** How the holder's name is written in other languages on their certificates. */
  names: () => request<{ name: string; names: Record<string, string> }>("/me/certificates/names", { method: "GET", auth: true }),
  saveNames: (names: Record<string, string>) => request<{ name: string; names: Record<string, string> }>("/me/certificates/names", { method: "PUT", body: { names }, auth: true }),
};

/* ───────── Teams: applying, and my own team ───────── */

export interface TeamFeeQuote {
  lines: { key: string; label: string; amount: number; note?: string | null }[];
  total: number;
  paid: number;
  due: number;
}

export interface TeamApplication {
  bodyId: string;
  designationId: string;
  planId?: string | null;
  bio?: string | null;
  tags?: string[];
  note?: string | null;
  documents?: { label: string; url: string }[];
  referralCode?: string;
  consent: true;
}

export type AppointmentStatus = "pending_payment" | "pending_approval" | "approved" | "rejected" | "withdrawn" | "ended";

export interface TeamColleague {
  userId: string;
  name: string;
  photoUrl: string | null;
  designation: string;
}

export interface MyAppointment {
  id: string;
  /** the people appointed in the places inside theirs (their team below them) */
  under?: { userId: string; name: string; photoUrl: string | null; designation: string; place: string }[];
  /** a post that came from a member upgrade: its fee and how it was paid */
  upgrade?: UpgradePayment | null;
  status: AppointmentStatus;
  team: "management" | "national" | "international";
  teamName: string;
  designation: string;
  responsibilities: string | null;
  benefits: string[];
  certificateEligible: boolean;
  planName: string | null;
  bodyId: string;
  path: { id: string; name: string; type: string }[];
  planFee: number;
  designationFee: number;
  amountDue: number;
  complimentary: boolean;
  isPublic: boolean;
  validUntil: string | null;
  createdAt: string;
  decidedAt: string | null;
  colleagues: TeamColleague[];
  reportsTo: TeamColleague[];
}

export interface TeamChange {
  id: string;
  appointmentId: string;
  status: "offered" | "awaiting_payment" | "awaiting_approval" | "completed" | "declined" | "cancelled";
  initiatedBy: "user" | "admin";
  reason: string | null;
  fromDesignation: string;
  fromBody: string;
  toDesignation: string;
  toBody: string;
  toPlan: string | null;
  oldFee: number;
  newFee: number;
  waived: number;
  requiresApproval: boolean;
  createdAt: string;
  quote: (TeamFeeQuote & { spare?: number }) | null;
}

export interface TeamStatement {
  balance: TeamFeeQuote & { spare: number };
  payments: { id: string; source: "joining" | "team"; label: string; amount: number; refunded: number; method: string; status: string; at: string; reference: string | null; manual?: boolean }[];
  allocations: { paymentId: string; source: string; charge: "membership" | "designation" | "credit"; label: string; amount: number }[];
  changes: TeamChange[];
  onlinePayment: boolean;
}

export interface TeamCheckout {
  keyId: string;
  orderId: string;
  amount: number;
  currency: string;
  label: string;
  prefill: { name: string; email: string; contact: string };
}

export interface MyTeam {
  statement?: TeamStatement | null;
  membership: { id: string; name: string; fee: number; benefits: string[] } | null;
  /** the member level from an upgrade (National ... Village member), if any */
  memberLevel?: string | null;
  appointments: MyAppointment[];
  payments: { id: string; amount: number; method: string; reference: string | null; status: string; receivedAt: string }[];
  paid: { joining: number; recorded: number; upgrades?: number; total: number };
  /** fees paid for member upgrades (online, or cash the team recorded) */
  upgradePayments?: UpgradePayment[];
  owed: number;
}

export interface UpgradePayment {
  id: string;
  levelName: string;
  fee: number;
  paid: number;
  points: number;
  method: "online" | "offline";
  reference: string | null;
  paidAt: string | null;
  /** the fee was set but not paid yet (they went ahead while online payment was paused) */
  toCollect: boolean;
}

export const teamApi = {
  /** Signed in, it counts what the person already holds and has paid. */
  quote: (choice: { bodyId: string; designationId: string; planId?: string | null }) => request<TeamFeeQuote>("/teams/quote", { body: choice, auth: true }),
  apply: (input: TeamApplication) => request<{ appointment: { id: string; status: AppointmentStatus }; quote: TeamFeeQuote }>("/teams/apply", { body: input, auth: true }),
  mine: () => request<MyTeam>("/me/team", { method: "GET", auth: true }),
  withdraw: (id: string) => request<{ id: string }>(`/me/team/${id}/withdraw`, { auth: true }),
  /** Ask to change one of my designations (same body unless another is chosen). */
  requestChange: (appointmentId: string, input: { toDesignationId: string; toBodyId?: string; toPlanId?: string | null; reason?: string }) =>
    request<TeamChange>(`/me/team/${appointmentId}/change`, { body: input, auth: true }),
  acceptChange: (id: string) => request<TeamChange>(`/me/team/changes/${id}/accept`, { auth: true }),
  declineChange: (id: string) => request<TeamChange>(`/me/team/changes/${id}/decline`, { auth: true }),
  /** Starts an online payment for what is due; the amount is the server's. */
  pay: (what: { appointmentId: string } | { changeId: string }) => request<TeamCheckout>("/me/team/pay", { body: what, auth: true }),
  verify: (r: { orderId: string; paymentId: string; signature: string }) => request<{ status: "verified" | "pending" }>("/me/team/pay/verify", { body: r, auth: true }),
};

/* ───────── Seva activities (time given) and the profile overview ───────── */

export interface SevaActivity {
  id: string;
  title: string;
  category: string;
  description: string | null;
  location: string | null;
  city: string | null;
  recurrence?: { frequency: "daily"; occurrences: number; time: string } | null;
  startsAt: string;
  endsAt: string | null;
  capacity: number | null;
  points: number;
  givesCertificate: boolean;
  imageUrl: string | null;
  contact: string | null;
  phase: "upcoming" | "live" | "ended" | "cancelled";
  taken: number;
  full: boolean;
}

export type SevaStatus = "joined" | "reported" | "verified" | "not_verified" | "cancelled";

export interface MySeva {
  id: string;
  activityId: string | null;
  title: string;
  category: string;
  location: string | null;
  sevaDate: string;
  hours: number | string | null;
  description: string | null;
  photos: string[];
  status: SevaStatus;
  points: number;
  certificateNumber: string | null;
  certificateStatus: string | null;
  adminNote: string | null;
  verifiedAt: string | null;
  createdAt: string;
}

export interface SevaReport {
  title: string;
  category: string;
  location?: string | null;
  sevaDate: string;
  hours?: number | null;
  description: string;
  photos: string[];
}

export const sevaActivitiesApi = {
  open: () => request<SevaActivity[]>("/seva-activities", { method: "GET" }),
  mine: () => request<{ items: MySeva[]; totals: { verified: number; waiting: number; hours: number; points: number } }>("/me/seva", { method: "GET", auth: true }),
  join: (activityId: string, note?: string) => request<MySeva>(`/me/seva/${activityId}/join`, { body: note ? { note } : {}, auth: true }),
  report: (input: SevaReport) => request<MySeva>("/me/seva/report", { body: input, auth: true }),
  cancel: (id: string) => request<MySeva>(`/me/seva/${id}/cancel`, { auth: true }),
};

export interface ProfileOverview {
  userId: string;
  devoteeId: string | null;
  fullName: string;
  email: string | null;
  mobile: string | null;
  location: string | null;
  avatarUrl: string | null;
  joinedAt: string;
  /** `whatsapp`: verified with the mobile number, or on its own when it is another number (left out by an older server). */
  verification: { account: boolean; email: boolean; mobile: boolean; whatsapp?: boolean };
  membership: { validFrom: string; validUntil: string; active: boolean } | null;
  category: { name: string; slug: string | null } | null;
  /** The level they upgraded to, while its year runs (left out by an older server). */
  upgrade?: { level: string; designation: string | null; area: string | null; until: string } | null;
  team: { id: string; status: string; validUntil: string | null; designation: string; body: string; team: "management" | "national" | "international"; /** "State Team" (left out by an older server) */ teamName?: string }[];
  points: number | null;
  referrals: number;
  seva: { verified: number; waiting: number; hours: number } | null;
  events: { joined: number; upcoming: number } | null;
  certificates: { issued: number; pending: number } | null;
}

export interface MyReview {
  id: string;
  rating: number;
  body: string | null;
  status: "pending" | "published" | "hidden";
  createdAt: string;
  eventTitle: string;
  eventSlug: string;
  eventDate: string;
}

export const overviewApi = {
  get: () => request<ProfileOverview>("/me/overview", { method: "GET", auth: true }),
  reviews: () => request<MyReview[]>("/me/reviews", { method: "GET", auth: true }),
};
