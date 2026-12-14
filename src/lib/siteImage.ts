/**
 * Where one of the website's own pictures is loaded from.
 *
 * With NEXT_PUBLIC_MEDIA_URL set (the AWS picture address, e.g. https://media.example.org), a PNG or JPG under
 * /images or /hero comes from the bucket's "site" folder as the much smaller WebP copy that
 * scripts/convert-site-images.mjs made: "/images/home/hero.png" -> "https://media.example.org/site/images/home/hero.webp".
 * Without it — and for anything else (SVG, icons) — the picture comes from public/ as before.
 *
 * Pictures drawn into a download (the member card, certificates) are not passed through here: a picture from another
 * address could not be saved into the downloaded file.
 */
const MEDIA = (process.env.NEXT_PUBLIC_MEDIA_URL ?? "").replace(/\/+$/, "");

export function siteImage(path: string): string {
  if (!MEDIA || !/^\/(images|hero)\/.+\.(png|jpe?g)$/i.test(path)) return path;
  return `${MEDIA}/site${path.replace(/\.(png|jpe?g)$/i, ".webp")}`;
}
