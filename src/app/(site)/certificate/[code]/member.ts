import { API_URL } from "@/lib/api";

/** The name on a public certificate, asked from the server when the page's link is read; null when it is not public. */
export async function sharedMemberName(code: string): Promise<string | null> {
  if (!/^[A-Za-z0-9]{6,12}$/.test(code)) return null;
  try {
    const res = await fetch(`${API_URL}/api/v1/cards/${code}`, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    const body = res.ok ? await res.json() : null;
    return typeof body?.data?.name === "string" ? body.data.name : null;
  } catch {
    return null;
  }
}
