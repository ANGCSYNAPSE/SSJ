import { NextResponse, type NextRequest } from "next/server";

/**
 * A password must never sit in an address, where it is kept in the browser history, server logs and anything the link is
 * shared with. If a sign-in or sign-up page is ever opened with one (a form sent before the page had loaded, or a link someone
 * made), the address is cleaned at once: the same page opens without it.
 */
const SECRET = ["password", "pass", "pwd", "confirmPassword", "currentPassword", "newPassword"];

export function middleware(request: NextRequest) {
  const url = request.nextUrl;
  if (!SECRET.some((key) => url.searchParams.has(key))) return NextResponse.next();
  const clean = url.clone();
  // drop the password and anything typed with it; only harmless pointers (why they were sent here) stay
  for (const key of [...clean.searchParams.keys()]) {
    if (key !== "reason" && key !== "register" && key !== "ref") clean.searchParams.delete(key);
  }
  return NextResponse.redirect(clean, 303);
}

export const config = {
  matcher: ["/login", "/signup", "/forgot-password", "/reset-password"],
};
