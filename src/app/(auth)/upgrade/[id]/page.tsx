"use client";

import { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import RequireAuth from "@/components/auth/RequireAuth";
import RoleUpgrade from "@/components/upgrade/RoleUpgrade";

/** Upgrade profile for one role (/upgrade/<role id>), in the role's own colours. ?from= is where Back returns to. */
function UpgradeRole() {
  const { id } = useParams<{ id: string }>();
  const from = useSearchParams().get("from");
  return <RoleUpgrade roleId={id} from={from} />;
}

export default function UpgradeRolePage() {
  return (
    <RequireAuth>
      <Suspense fallback={null}>
        <UpgradeRole />
      </Suspense>
    </RequireAuth>
  );
}
