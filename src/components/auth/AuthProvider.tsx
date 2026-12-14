"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ApiError,
  authApi,
  tokenStore,
  currentSession,
  forgetSession,
  sessionChanged,
  SESSION_EXPIRED_EVENT,
  type AuthResult,
  type AuthUser,
  type SignupResume,
  type LoginInput,
  type SignupInput,
} from "@/lib/api";

interface AuthContextValue {
  user: AuthUser | null;
  /** True until the initial session restore settles. */
  loading: boolean;
  signup: (input: SignupInput) => Promise<AuthUser>;
  /** Signs in with a result the signup steps already returned (the account was just created). */
  adopt: (result: AuthResult) => void;
  login: (input: LoginInput) => Promise<AuthUser>;
  /** Signs in with a Google ID token; see GoogleOutcome for the other things that can happen. */
  loginWithGoogle: (credential: string, remember?: boolean) => Promise<GoogleOutcome>;
  logout: () => Promise<void>;
  /** True once the person has signed out in this tab (until they sign in again): guarded pages then go home, not to login. */
  signedOut: boolean;
  /** Re-reads the signed-in user (e.g. after finishing a profile, so its completeness is current). */
  refreshUser: () => Promise<void>;
}

/** What signing in with Google led to. */
export type GoogleOutcome =
  | { kind: "signedIn" }
  | { kind: "resume"; resume: SignupResume }
  | { kind: "new"; account: { credential: string; fullName: string; email: string } };

/** Thrown by login() when the email and password belong to a signup that was never finished (no account yet). */
export class SignupInProgress extends Error {
  constructor(readonly resume: SignupResume) {
    super("Your registration is not finished yet.");
  }
}

/** Where the login page leaves an unfinished signup for the signup page to pick up. */
export const RESUME_KEY = "ssj-resume-signup";

const AuthContext = createContext<AuthContextValue | null>(null);

/** Admin accounts work only in the admin panel, never on this website (whose address is not shown to the public). */
const isAdmin = (user: AuthUser) => user.role === "admin";

/** An administrator signed in here: end that sign-in straight away (the admin panel keeps its own, on its own address). */
const adminRefused = () => new ApiError("This is an administrator account. It cannot be used to sign in on this website.", 403);

async function refuseAdmin(): Promise<never> {
  try {
    await authApi.logout();
  } catch {
    /* the sign-in is dropped here anyway */
  }
  tokenStore.set(null);
  throw adminRefused();
}

/** Marks a fresh sign-in, so the header can point the new user to their profile (not on a plain reload). */
export const WELCOME_KEY = "ssj-welcome";
function flagWelcome() {
  try {
    window.sessionStorage.setItem(WELCOME_KEY, "1");
  } catch {
    /* storage blocked: skip the hint */
  }
}

export default function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<AuthUser | null>(null);
  // Starts true: until the saved session has been checked, the app can't tell
  // "signed out" from "not known yet", so it shows a loading state instead of
  // flashing the signed-out header and bouncing people off guarded pages.
  const [loading, setLoading] = useState(true);
  const [signedOut, setSignedOut] = useState(false);

  // Bring back the session after a reload from the httpOnly refresh cookie.
  useEffect(() => {
    let cancelled = false;
    const since = currentSession();
    authApi
      .refresh()
      .then((result) => {
        // null: nobody is signed in on this browser. Signed out while this was on its way: stay signed out.
        if (cancelled || !result || sessionChanged(since)) return;
        // An administrator's saved sign-in is not used on the website: it is ended quietly.
        if (isAdmin(result.user)) return refuseAdmin().catch(() => undefined);
        tokenStore.set(result.accessToken);
        setUser(result.user);
      })
      .catch(() => {
        // No cookie, or it has expired: simply not signed in.
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const signup = useCallback(async (input: SignupInput) => {
    const result = await authApi.signup(input);
    flagWelcome();
    tokenStore.set(result.accessToken);
    setUser(result.user);
    return result.user;
  }, []);

  const login = useCallback(async (input: LoginInput) => {
    const result = await authApi.login(input);
    if ("resume" in result) throw new SignupInProgress(result.resume);
    // only an admin account has a second step, and it signs in on the admin panel
    if ("twoStep" in result) throw adminRefused();
    if (isAdmin(result.user)) return refuseAdmin();
    flagWelcome();
    tokenStore.set(result.accessToken);
    setUser(result.user);
    return result.user;
  }, []);

  const loginWithGoogle = useCallback(async (credential: string, remember = true): Promise<GoogleOutcome> => {
    const result = await authApi.google(credential, remember);
    if ("resume" in result) return { kind: "resume", resume: result.resume };
    if ("newAccount" in result) return { kind: "new", account: { ...result.newAccount, credential } };
    if (isAdmin(result.user)) return refuseAdmin();
    flagWelcome();
    tokenStore.set(result.accessToken);
    setUser(result.user);
    return { kind: "signedIn" };
  }, []);

  const adopt = useCallback((result: AuthResult) => {
    flagWelcome();
    tokenStore.set(result.accessToken);
    setUser(result.user);
  }, []);

  const refreshUser = useCallback(async () => {
    const since = currentSession();
    try {
      const { user: fresh } = await authApi.me();
      if (sessionChanged(since)) return;
      if (isAdmin(fresh)) {
        await refuseAdmin().catch(() => undefined);
        setUser(null);
        return;
      }
      setUser(fresh);
    } catch {
      // Keep what we have; the next page load restores the session anyway.
    }
  }, []);

  // The refresh cookie ran out (or the account was signed out elsewhere): leave the signed-in state.
  useEffect(() => {
    const onExpired = () => {
      tokenStore.set(null);
      setUser(null);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  const logout = useCallback(async () => {
    // Signed out here at once (the page does not wait for the server), and nothing on its way can sign them back in.
    forgetSession();
    setUser(null);
    setSignedOut(true);
    try {
      await authApi.logout();
    } catch {
      // the server may be slow or away: they are signed out on this page anyway, and the session there ends with its cookie
    }
  }, []);

  const value = useMemo(
    () => ({ user, loading, signup, adopt, login, loginWithGoogle, logout, signedOut: signedOut && !user, refreshUser }),
    [user, loading, signup, adopt, login, loginWithGoogle, logout, signedOut, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>.");
  }
  return context;
}
