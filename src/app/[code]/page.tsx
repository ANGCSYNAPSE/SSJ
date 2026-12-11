import { notFound, redirect } from "next/navigation";
import { API_URL } from "@/lib/api";
import { tidyCode } from "@/lib/referral";

/** Whether anyone has this code. When the server cannot say, the benefit of the doubt: the sign-up form checks it again. */
async function isCode(code: string) {
  try {
    const res = await fetch(`${API_URL}/api/v1/referrals/${code}`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(4000) });
    return res.status !== 404;
  } catch {
    return true;
  }
}

/**
 * A member's short referral link, shyamjagat.com/drpuneetaggarwal: opens the sign-up page with their code filled in. Every page
 * of the website comes before this one, so only an address that is no page gets here; if it is no one's code either, it is
 * the usual "page not found".
 */
export default async function ReferralLinkPage({ params }: { params: { code: string } }) {
  if (!/^[a-z0-9]{4,20}$/i.test(params.code)) notFound();
  const code = tidyCode(params.code);
  if (!(await isCode(code))) notFound();
  redirect(`/signup?ref=${code}`);
}
