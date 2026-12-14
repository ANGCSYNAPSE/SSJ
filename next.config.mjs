/** @type {import('next').NextConfig} */
// The backend, as the server sees it. The browser never talks to it directly for
// sign-in, sessions or account calls: it calls this site's own /api/v1/..., and
// Next forwards the request. That makes the refresh cookie first-party, so it
// survives page reloads in every browser (Safari and Chrome both block the
// cookie of a different site) and no CORS is involved.
const BACKEND = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000").replace(/\/+$/, "");

const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    // Older links and the signup form used /privacy; the page lives at /privacy-policy.
    return [
      { source: "/privacy", destination: "/privacy-policy", permanent: true },
      // The Donation page is hidden for now and Give Seva takes its place. Its code stays in app/(site)/donation: delete this line to bring it back.
      { source: "/donation", destination: "/seva", permanent: false },
      // Joining a team is done from the profile now ("Upgrade membership"); old links to the form go there.
      { source: "/team/join", destination: "/profile#upgrade", permanent: true },
    ];
  },
  async headers() {
    // The admin panel (another site) reads the same tehsil and village lists when the team registers someone.
    return [{ source: "/places/:path*", headers: [{ key: "Access-Control-Allow-Origin", value: "*" }] }];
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
