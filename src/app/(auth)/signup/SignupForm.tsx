"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Lock,
  Mail,
  Phone,
  User,
} from "lucide-react";
import { RESUME_KEY, useAuth } from "@/components/auth/AuthProvider";
import GoogleSignInButton from "@/components/auth/GoogleSignInButton";
import PolicyLink from "@/components/legal/PolicyDialog";
import GoogleMobileStep, { GOOGLE_NEW_KEY, type GoogleNewAccount } from "@/components/auth/signup/GoogleMobileStep";
import { useToast } from "@/components/ui/Toast";
import VerifyAndPay from "@/components/auth/signup/VerifyAndPay";
import MemberDetails, { type MemberDetailsValue } from "@/components/auth/signup/MemberDetails";
import ReferralField from "@/components/referral/ReferralField";
import { authApi, meApi, uploadsApi, type SignupResume, type SignupStart } from "@/lib/api";
import {
  AuthField,
  AuthDivider,
  AuthSwitchLink,
} from "@/components/auth/AuthShell";
import { TextField, PasswordField, SubmitButton } from "@/components/auth/TextField";
import CategoryWizard from "@/components/auth/signup/CategoryWizard";
import { categoryByKey } from "@/components/auth/signup/categories";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

type Errors = Partial<Record<string, string>> & { form?: string };
type Stage = "member" | "wizard";

const initial = {
  fullName: "",
  mobile: "",
  email: "",
  password: "",
  confirmPassword: "",
};

/** Mirrors the backend validator so users get feedback before the round trip. */
function validate(v: typeof initial, accept: boolean): Errors {
  const found: Errors = {};

  if (v.fullName.trim().length < 2) found.fullName = "Please enter your full name.";
  if (!/^[6-9]\d{9}$/.test(v.mobile.trim())) found.mobile = "Enter a valid 10-digit Indian mobile number.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) found.email = "Enter a valid email address.";
  if (v.password.length < 8) {
    found.password = "Password must be at least 8 characters.";
  } else if (!/(?=.*[a-zA-Z])(?=.*\d)/.test(v.password)) {
    found.password = "Include at least one letter and one number.";
  }
  if (v.confirmPassword !== v.password) found.confirmPassword = "Passwords do not match.";
  if (!accept) found.acceptTerms = "Please accept the Terms of Service to continue.";

  return found;
}

function CheckRow({
  checked,
  onToggle,
  label,
  children,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        aria-label={label}
        onClick={onToggle}
        className={cn(
          "mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded",
          checked ? "bg-primary" : "border-[1.5px] border-border bg-white",
        )}
      >
        {checked && <Check className="h-2.5 w-2.5 text-white" />}
      </button>
      <p className="text-[13px] text-muted-foreground">{children}</p>
    </div>
  );
}

export default function SignupForm() {
  const router = useRouter();
  const { user, loading, adopt, loginWithGoogle } = useAuth();
  const toast = useToast();
  const [verify, setVerify] = useState<SignupStart | null>(null);
  // The code comes first; then step 2 (where they live); then the payment, which creates the account.
  const [verifyMode, setVerifyMode] = useState<"otp" | "pay">("otp");
  const [signup, setSignup] = useState<SignupStart | null>(null);
  const [details, setDetails] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [savingDetails, setSavingDetails] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [stage, setStage] = useState<Stage>("member");
  const [categoryKey, setCategoryKey] = useState<string | null>(null);
  // An unfinished signup picked up from the login screen: the wizard continues from its stage.
  const [resume, setResume] = useState<SignupResume | null>(null);
  // A new person who signed in with Google, who still has to add a mobile number.
  const [googleNew, setGoogleNew] = useState<(GoogleNewAccount & { mobile?: string }) | null>(null);
  // The Google person once their registration has started, so Back from the details returns to the mobile step.
  const [googleAccount, setGoogleAccount] = useState<(GoogleNewAccount & { mobile: string }) | null>(null);
  // This registration is a Google one: the role's form then has no "create your login" step.
  const [viaGoogle, setViaGoogle] = useState(false);
  // Set when this page was opened already part-way (from the login screen), so that first step replaces the entry.
  const arrivedMidway = useRef(false);
  const [values, setValues] = useState(initial);
  // Not ticked to begin with: nobody agrees to the Terms for them. Without the tick, the account cannot be created.
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [becomeMember, setBecomeMember] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);
  /** Signed in here with Google (an account that already existed), as against arriving already signed in. */
  const justSignedIn = useRef(false);
  const [done, setDone] = useState(false);

  // Carries a registration on from the step it had reached: after the login screen, or after Google proved the email.
  async function carryOn(stored: SignupResume, title = "Welcome back", message = "Your registration is not finished yet. Let's carry on where you stopped.") {
    // Re-read the state: it may have moved on (a payment made, a code expired) since the person left.
    const current = await authApi.signupResume(stored.pendingId);
    toast.show({ tone: "info", title, message });
    if (current.stage === "complete") {
      // Already paid: only the account is left to create.
      setVerifyMode("pay");
      setVerify({ ...current, emailVerified: true });
    } else if (current.category) {
      setCategoryKey(current.category);
      setResume(current);
      setStage("wizard");
    } else {
      setStage("member");
      setSignup(current);
      if (current.stage === "otp") {
        setVerifyMode("otp");
        setVerify(current);
      } else if (current.stage === "details") {
        setDetails(true);
      } else {
        setVerifyMode("pay");
        setVerify({ ...current, emailVerified: true });
      }
    }
  }

  // The login screen leaves an unfinished registration (or a new Google person) here to be picked up.
  useEffect(() => {
    let saved: string | null = null;
    let google: string | null = null;
    try {
      saved = window.sessionStorage.getItem(RESUME_KEY);
      window.sessionStorage.removeItem(RESUME_KEY);
      google = window.sessionStorage.getItem(GOOGLE_NEW_KEY);
      window.sessionStorage.removeItem(GOOGLE_NEW_KEY);
    } catch {
      /* storage blocked */
    }
    if (google || saved) arrivedMidway.current = true;
    // A link such as /signup?register=artist opens straight on that category's form (anything else, "?register=user" included, opens on the user form).
    const register = !saved && !google ? new URLSearchParams(window.location.search).get("register") : null;
    const asked = categoryByKey(register);
    if (asked) {
      arrivedMidway.current = true; // the page that sent them here is the entry before this one
      setCategoryKey(asked.key);
      setStage("wizard");
    }
    if (google) {
      try {
        setGoogleNew(JSON.parse(google) as GoogleNewAccount);
      } catch {
        /* unreadable: they simply start again */
      }
    }
    if (!saved) return;
    (async () => {
      try {
        await carryOn(JSON.parse(saved!) as SignupResume);
      } catch {
        /* the signup expired or was finished meanwhile: the person starts again from the form */
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onGoogle(credential: string) {
    try {
      const outcome = await loginWithGoogle(credential);
      if (outcome.kind === "new") {
        setGoogleNew(outcome.account);
      } else if (outcome.kind === "resume") {
        const { resume: earlier } = outcome;
        setViaGoogle(true);
        await carryOn(earlier, "Email verified", "Google confirmed your email. Let's finish your registration.");
      } else {
        // "signedIn": the redirect below takes them home.
        justSignedIn.current = true;
      }
    } catch (err) {
      toast.show({ tone: "error", title: "Google sign-in did not work", message: err instanceof ApiError ? err.message : "Please try again, or use your email and password." });
    }
  }

  // ───── The browser's Back button walks back through the steps just taken, not off the page ─────
  const stepKey: string = done ? "done" : googleNew ? "google" : verify ? (verifyMode === "otp" ? "otp" : "pay") : details && signup ? "details" : stage;
  const stepRef = useRef(stepKey);
  const popping = useRef(false);

  /** One step back, wherever the person is. The Back buttons and the browser's Back both end up here. */
  function previousStep() {
    switch (stepKey) {
      case "google":
        setGoogleNew(null);
        break;
      case "otp":
        setVerify(null);
        break;
      case "pay":
        setVerify(null);
        setDetails(true);
        break;
      case "details":
        setDetails(false);
        if (googleAccount) {
          // Back to the mobile number.
          setStage("member");
          setGoogleNew(googleAccount);
        }
        break;
      case "wizard":
        setStage("member");
        // A Google registration steps back to the mobile number.
        if (googleAccount) setGoogleNew(googleAccount);
        break;
      case "done":
        router.replace("/profile");
        break;
    }
  }
  const previousRef = useRef(previousStep);
  previousRef.current = previousStep;

  // Mark where the page started, so going back to its first screen is recognised as ours.
  useEffect(() => {
    window.history.replaceState({ ...window.history.state, ssjSignupStep: stepRef.current }, "");
    const onPop = () => {
      // Only entries this page made are ours; anything else is the person leaving, which the browser does as usual.
      if (!window.history.state?.ssjSignupStep || stepRef.current === "member") return;
      popping.current = true;
      window.setTimeout(() => (popping.current = false), 200);
      previousRef.current();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Each new step gets its own history entry, so Back has something to return to.
  useEffect(() => {
    const before = stepRef.current;
    stepRef.current = stepKey;
    if (before === stepKey) return;
    if (popping.current) {
      popping.current = false;
      return;
    }
    const marked = { ...window.history.state, ssjSignupStep: stepKey };
    if (arrivedMidway.current) {
      // Came from the login screen: that screen is the entry before this one, so this step takes the page's place.
      arrivedMidway.current = false;
      window.history.replaceState(marked, "");
    } else {
      window.history.pushState(marked, "");
    }
  }, [stepKey]);

  // Someone already signed in has no business on this page — except mid-registration. They came from a "Become a
  // Member" button, so they are taken to their membership instead of back to the home page.
  // The category wizard signs the person in, then uploads files and shows its own confirmation.
  useEffect(() => {
    if (!loading && user && !pending && !done && stage !== "wizard") router.replace(justSignedIn.current ? "/profile" : "/profile#membership");
  }, [loading, user, pending, done, stage, router]);

  const update =
    (field: keyof typeof initial) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      let next = e.target.value;
      if (field === "mobile") {
        // Pasted/autofilled values like "+91 98765 43210" must still fit the 10-digit field.
        next = next.replace(/\D/g, "");
        if (next.length > 10 && next.startsWith("91")) next = next.slice(2);
        next = next.slice(0, 10);
      }
      setValues((v) => ({ ...v, [field]: next }));
      setErrors((prev) => ({
        ...prev,
        [field]: undefined,
        // A stale "do not match" error must not outlive an edit to either password field.
        ...(field === "password" ? { confirmPassword: undefined } : {}),
        form: undefined,
      }));
    };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();

    const found = validate(values, acceptTerms);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }

    setPending(true);
    setErrors({});

    try {
      // Nothing is created yet: a code is emailed, then the payment, then the account.
      const started = await authApi.signupStart({ ...values, acceptTerms, becomeMember });
      // They may have verified their email on an earlier visit: no new code, go to where they were.
      if (started.stage === "details") {
        setSignup(started);
        setDetails(true);
      } else if (started.stage === "pay" || started.stage === "complete") {
        setSignup(started);
        setVerifyMode("pay");
        setVerify({ ...started, emailVerified: true });
      } else {
        setVerifyMode("otp");
        setVerify(started);
      }
    } catch (err) {
      if (err instanceof ApiError && err.errors?.length) {
        if (err.status === 409 && err.errors.some((f) => f.field === "email" || f.field === "mobile")) {
          toast.show({
            tone: "warning",
            title: "Already registered",
            message: "This email or mobile number already has an account. Please sign in instead.",
            action: { label: "Sign in", href: `/login?email=${encodeURIComponent(values.email.trim().toLowerCase())}` },
          });
        }
        setErrors(Object.fromEntries(err.errors.map((f) => [f.field, f.message])));
      } else {
        setErrors({
          form: err instanceof ApiError ? err.message : "Something went wrong. Please try again.",
        });
      }
    } finally {
      setPending(false);
    }
  }

  if (googleNew) {
    return (
      <GoogleMobileStep
        account={googleNew}
        initialMobile={googleNew.mobile}
        onCancel={() => window.history.back()}
        onStarted={(started) => {
          setGoogleAccount({ ...googleNew, mobile: started.account.mobile });
          setGoogleNew(null);
          setViaGoogle(true);
          setDetails(false);
          carryOn(started, "Email verified", "Google confirmed your email. Let's finish your registration.").catch(() =>
            toast.show({ tone: "error", message: "Something went wrong. Please try again." }),
          );
        }}
      />
    );
  }

  if (done) {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <CheckCircle2 className="h-12 w-12 text-primary" aria-hidden />
        <h1 className="font-serif text-2xl font-bold text-maroon">{"Welcome to the Family"}</h1>
        <p className="max-w-[340px] text-sm text-muted-foreground">
          {"Your account is ready. Jai Shree Shyam!"}
        </p>
        <Link
          href="/"
          className="mt-2 w-full rounded-[14px] bg-gradient-to-r from-primary to-primary-dark py-2 text-center text-base font-semibold text-white"
        >
          {"Continue"}
        </Link>
      </div>
    );
  }

  if (verify) {
    return (
      <VerifyAndPay
        start={verify}
        mode={verifyMode === "otp" ? "otp" : "full"}
        onBack={() => window.history.back()}
        onVerified={(next) => {
          // Email verified: step 2 (their details) comes next, then the payment.
          setSignup(next);
          setVerify(null);
          setDetails(true);
        }}
        onCreated={(result) => {
          // done first, so the "already signed in" redirect does not fire before the welcome screen.
          setDone(true);
          setVerify(null);
          adopt(result);
          toast.show({ tone: "success", title: "Account created", message: "Welcome to Shyam Jagat Foundation. Jai Shri Shyam!" });
          // The photo can only go up now that there is an account; a failure never undoes the registration.
          if (photo) {
            uploadsApi
              .upload(photo, "avatars")
              .then(({ url }) => meApi.update({ avatarUrl: url }))
              .catch(() => undefined);
          }
        }}
      />
    );
  }

  if (details && signup) {
    return (
      <MemberDetails
        pendingId={signup.pendingId}
        photoSupported={signup.photoSupported}
        photoUrl={signup.photoUrl}
        name={googleAccount?.fullName ?? values.fullName}
        onPhoto={(photoUrl) => setSignup((s) => (s ? { ...s, photoUrl } : s))}
        pending={savingDetails}
        error={detailsError}
        onBack={() => window.history.back()}
        onSubmit={async (value: MemberDetailsValue) => {
          setSavingDetails(true);
          setDetailsError(null);
          try {
            const saved = await authApi.signupSetProfile(signup.pendingId, { city: value.city, state: value.state });
            setSignup(saved);
            setPhoto(value.photo);
            setDetails(false);
            setVerifyMode("pay");
            setVerify({ ...saved, emailVerified: true });
          } catch (err) {
            setDetailsError(err instanceof ApiError ? err.message : "Could not save your details. Please try again.");
          } finally {
            setSavingDetails(false);
          }
        }}
      />
    );
  }

  const chosen = categoryByKey(categoryKey);
  if (stage === "wizard" && chosen) {
    return <CategoryWizard key={resume?.pendingId ?? chosen.key} category={chosen} resume={resume ?? undefined} skipAccount={viaGoogle} onBack={() => window.history.back()} />;
  }

  return (
    <>
      <div className="flex flex-col items-center gap-0.5 text-center">
        <h1 className="font-serif text-2xl font-bold leading-tight text-maroon">{"Join Our Sacred Family"}</h1>
        <p className="text-xs text-muted-foreground [@media(max-height:760px)]:hidden">{"Create your account and begin your journey of seva."}</p>
      </div>

      <form onSubmit={onSubmit} method="post" noValidate className="mt-3 flex flex-col gap-3">
        <div className="flex flex-col gap-3">
          <AuthField label={"Full Name"} htmlFor="fullName" error={errors.fullName}>
            <TextField
              id="fullName"
              icon={User}
              autoComplete="name"
              placeholder={"Enter your full name"}
              value={values.fullName}
              onChange={update("fullName")}
            />
          </AuthField>

          {/* Side by side from tablet width up, so the whole form fits on one screen */}
          <div className="grid gap-3 sm:grid-cols-2">
            <AuthField label={"Mobile Number"} htmlFor="mobile" error={errors.mobile}>
              <TextField
                id="mobile"
                icon={Phone}
                prefix="+91"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder={"Mobile number"}
                value={values.mobile}
                onChange={update("mobile")}
              />
            </AuthField>

            <AuthField label={"Email Address"} htmlFor="email" error={errors.email}>
              <TextField
                id="email"
                icon={Mail}
                type="email"
                autoComplete="email"
                placeholder={"your@email.com"}
                value={values.email}
                onChange={update("email")}
              />
            </AuthField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <AuthField label={"Password"} htmlFor="password" error={errors.password}>
              <PasswordField
                id="password"
                icon={Lock}
                autoComplete="new-password"
                placeholder={"Create a password"}
                value={values.password}
                onChange={update("password")}
              />
            </AuthField>

            <AuthField label={"Confirm Password"} htmlFor="confirmPassword" error={errors.confirmPassword}>
              <PasswordField
                id="confirmPassword"
                icon={Lock}
                autoComplete="new-password"
                placeholder={"Confirm your password"}
                value={values.confirmPassword}
                onChange={update("confirmPassword")}
              />
            </AuthField>
          </div>

          <ReferralField error={errors.referralCode} onEdit={() => setErrors((prev) => ({ ...prev, referralCode: undefined, form: undefined }))} />

          <div className="flex flex-col gap-2.5">
            {/* "Become a Member of Shyam Jagat Foundation (optional)" checkbox: hidden for now
            <CheckRow
              checked={becomeMember}
              onToggle={() => setBecomeMember((v) => !v)}
              label="Become a Member"
            >
              {"Become a Member of Shyam Jagat Foundation (optional)"}
            </CheckRow>
            */}
            <CheckRow
              checked={acceptTerms}
              onToggle={() => {
                setAcceptTerms((v) => !v);
                setErrors((p) => ({ ...p, acceptTerms: undefined }));
              }}
              label="I agree to the Terms of Service and Privacy Policy"
            >
              {"I agree to the"}{" "}
              <PolicyLink doc="terms" with={["privacy"]}>
                {"Terms of Service"}
              </PolicyLink>{" "}
              {"and"}{" "}
              <PolicyLink doc="privacy" with={["terms"]}>
                {"Privacy Policy"}
              </PolicyLink>
            </CheckRow>
            {errors.acceptTerms && <p className="text-xs text-red-600">{errors.acceptTerms}</p>}
          </div>
        </div>

        {errors.form && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {errors.form}
          </p>
        )}

        <SubmitButton pending={pending} blocked={!acceptTerms}>{"Create My Account →"}</SubmitButton>
      </form>

      <div className="mt-2 flex flex-col gap-2">
        <AuthDivider label={"— or continue with —"} />
        <GoogleSignInButton onCredential={(c) => void onGoogle(c)} disabled={pending} />
        <AuthSwitchLink prompt={"Already have an account?"} href="/login" label={"Sign In"} />
      </div>
    </>
  );
}
