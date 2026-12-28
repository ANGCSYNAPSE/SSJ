"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import AuthShell from "@/components/auth/AuthShell";
import RequireAuth from "@/components/auth/RequireAuth";
import CategoryWizard from "@/components/auth/signup/CategoryWizard";
import { categoryByKey } from "@/components/auth/signup/categories";
import { ApiError, registrationsApi } from "@/lib/api";

/**
 * "Upgrade profile": a signed-in person registers in one more role (artist, temple, dharamshala ...) with the same steps
 * as at signup, without the account step. A role they already have opens its own form to finish instead.
 */
function AddRole() {
  const router = useRouter();
  const params = useSearchParams();
  const category = categoryByKey(params.get("category"));
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!category) {
      router.replace("/profile#personal");
      return;
    }
    let cancelled = false;
    registrationsApi
      .mine()
      .then((list) => {
        if (cancelled) return;
        if (list.some((p) => p.category === category.key)) router.replace(`/complete-profile?category=${category.key}`);
        else setReady(true);
      })
      .catch((err) => !cancelled && setError(err instanceof ApiError ? err.message : "Could not load your profile."));
    return () => {
      cancelled = true;
    };
  }, [category, router]);

  if (error) return <p className="py-6 text-center text-sm text-red-600">{error}</p>;
  if (!category || !ready) return <p className="py-10 text-center text-sm text-muted-foreground">Loading the form…</p>;
  return <CategoryWizard key={category.key} category={category} adding onBack={() => router.push("/profile")} />;
}

export default function AddRolePage() {
  return (
    <AuthShell
      quote={
        <>
          &ldquo;सेवा ही परम धर्म है&rdquo; —
          <br />
          {"Grow with Shyam Jagat"}
        </>
      }
      quoteSub={"Add a new role to your profile and our seva team will review it"}
    >
      <RequireAuth>
        {/* useSearchParams (?category=) needs a Suspense boundary. */}
        <Suspense fallback={<div className="min-h-[320px]" />}>
          <AddRole />
        </Suspense>
      </RequireAuth>
    </AuthShell>
  );
}
