/** @type {import('next').NextConfig} */
// The backend, as the server sees it. The browser never talks to it directly for
// sign-in, sessions or account calls: it calls this site's own /api/v1/..., and
// Next forwards the request. That makes the refresh cookie first-party, so it
// survives page reloads in every browser (Safari and Chrome both block the
// cookie of a different site) and no CORS is involved.
const BACKEND = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000").replace(/\/+$/, "");

const DEV = process.env.NODE_ENV !== "production";

/**
 * Content Security Policy: where the browser may load each kind of thing from. Anything not listed is blocked, so a
 * script slipped into the page from elsewhere cannot run. Each outside service the site really uses is named:
 *  - Razorpay checkout (payments), Google sign-in, GTranslate and the Google Translate engine behind it (the language
 *    buttons), YouTube (bhajans, live darshan, gallery videos), Google Maps (the contact page) and Google Fonts.
 *  - Pictures may come from any https address (member photos, the backend, Cloudinary, the AWS bucket, Google avatars).
 *  - Calls (connect-src) may go to any https address too: the card and certificate downloads fetch the pictures they
 *    draw, wherever those are kept.
 * 'unsafe-inline' for scripts is needed by Next's own small inline start-up scripts; 'unsafe-eval' only while developing.
 * Vercel's preview toolbar (vercel.live) is allowed so preview deployments keep working.
 */
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${DEV ? " 'unsafe-eval'" : ""} https://checkout.razorpay.com https://accounts.google.com https://cdn.gtranslate.net https://translate.google.com https://translate.googleapis.com https://translate-pa.googleapis.com https://www.gstatic.com https://vercel.live`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com https://www.gstatic.com https://translate.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  // while developing, the site may also call a backend running on this computer
  `connect-src 'self' https:${DEV ? " http://localhost:* http://127.0.0.1:*" : ""}`,
  "frame-src 'self' blob: https://www.google.com https://www.youtube-nocookie.com https://www.youtube.com https://api.razorpay.com https://checkout.razorpay.com https://accounts.google.com https://translate.google.com https://vercel.live",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://api.razorpay.com",
  // nobody else may show this site inside a frame (clickjacking)
  "frame-ancestors 'self'",
  ...(DEV ? [] : ["upgrade-insecure-requests"]),
].join("; ");

/** Sent with every page and file of the site. */
const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CSP },
  // the same protection against framing, for older browsers that do not read frame-ancestors
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // the browser must treat each file as the type it is sent as, never guess
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // features the site never uses are switched off for it and anything it embeds
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self \"https://checkout.razorpay.com\" \"https://api.razorpay.com\")" },
  // one year, this domain only: subdomains are left out until each one is known to work over https (security audit, part 04)
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  async redirects() {
    // Older links and the signup form used /privacy; the page lives at /privacy-policy.
    return [
      { source: "/privacy", destination: "/privacy-policy", permanent: true },
      // The Donation page is hidden for now and Give Seva takes its place. Its code stays in app/(site)/donation: delete this line to bring it back.
      { source: "/donation", destination: "/seva", permanent: false },
      // Joining a team is done from the profile now ("Join Team"); old links to the form go there.
      { source: "/team/join", destination: "/profile#upgrade", permanent: true },
      // The old registration pages are gone: each role is joined with the sign-up form (or "Upgrade profile" when signed in).
      { source: "/register", destination: "/signup", permanent: true },
      ...["artist", "dancer", "musician", "temple", "dharamshala", "mandal"].map((role) => ({ source: `/${role}-registration`, destination: `/signup?register=${role}`, permanent: true })),
    ];
  },
  async headers() {
    // The admin panel (another site) reads the same tehsil and village lists when the team registers someone.
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      { source: "/places/:path*", headers: [{ key: "Access-Control-Allow-Origin", value: "*" }] },
    ];
  },
  async rewrites() {
    return [{ source: "/api/v1/:path*", destination: `${BACKEND}/api/v1/:path*` }];
  },
  images: {
    // Cover images for blog posts (and other admin-uploaded content) are
    // served from the backend's own /uploads endpoint (local dev) or
    // Cloudinary (deployed — the backend now uploads there instead of local
    // disk, which doesn't persist on Vercel's serverless functions) —
    // next/image refuses any host not listed here.
    remotePatterns: [
      { protocol: "https", hostname: "ssj-backend-chi.vercel.app" },
      { protocol: "http", hostname: "localhost", port: "5000" },
      { protocol: "https", hostname: "res.cloudinary.com" },
      // the AWS picture address (CloudFront), once pictures move there: NEXT_PUBLIC_MEDIA_URL, e.g. https://media.example.org
      ...(process.env.NEXT_PUBLIC_MEDIA_URL ? [{ protocol: "https", hostname: new URL(process.env.NEXT_PUBLIC_MEDIA_URL).hostname }] : []),
      // Whichever backend this build talks to.
      { protocol: new URL(BACKEND).protocol.replace(":", ""), hostname: new URL(BACKEND).hostname },
    ],
  },
};

export default nextConfig;
