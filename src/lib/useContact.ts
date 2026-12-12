"use client";

import { CONTACT, SITE } from "@/lib/constants";
import { useSiteSettings } from "@/lib/useSiteSettings";

/** How to reach the foundation: what the admin saved under Settings → Organisation & contact, or the built-in details until it arrives. */
export function useContact() {
  const org = useSiteSettings()?.organisation;
  return {
    name: org?.name?.trim() || SITE.name,
    email: org?.contactEmail?.trim() || CONTACT.email,
    phone: org?.phone?.trim() || CONTACT.phone,
    office: org?.office?.trim() || CONTACT.office,
  };
}
