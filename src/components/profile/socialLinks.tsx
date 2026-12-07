import type { ComponentType } from "react";
import { Facebook, Globe, Instagram, Linkedin, Twitter, Youtube } from "lucide-react";
import type { LinkKey, SocialLinks } from "@/lib/api";

/**
 * The places a person can link to from their profile and card. The order here is the order they are shown in. `prefix` is the
 * address before the person's own name on that platform: they type only "yourname", and the full link is made from it.
 */
export const PLATFORMS: { key: LinkKey; label: string; icon: ComponentType<{ className?: string; size?: number | string; color?: string }>; colour: string; prefix: string; placeholder: string }[] = [
  { key: "youtube", label: "YouTube", icon: Youtube, colour: "#e62117", prefix: "youtube.com/@", placeholder: "yourchannel" },
  { key: "instagram", label: "Instagram", icon: Instagram, colour: "#d62976", prefix: "instagram.com/", placeholder: "yourname" },
  { key: "facebook", label: "Facebook", icon: Facebook, colour: "#1877f2", prefix: "facebook.com/", placeholder: "yourname" },
  { key: "x", label: "X (Twitter)", icon: Twitter, colour: "#16181c", prefix: "x.com/", placeholder: "yourname" },
  { key: "linkedin", label: "LinkedIn", icon: Linkedin, colour: "#0a66c2", prefix: "linkedin.com/in/", placeholder: "yourname" },
  { key: "website", label: "Website", icon: Globe, colour: "#e47105", prefix: "", placeholder: "yourwebsite.com" },
];

type Platform = (typeof PLATFORMS)[number];

/** A stored link as the short name the person typed ("https://instagram.com/ram" → "ram"). Other links stay whole. */
export function handleOf(platform: Platform, url?: string | null): string {
  if (!url) return "";
  const bare = url.replace(/^https?:\/\/(www\.|m\.)?/i, "").replace(/\/$/, "");
  if (!platform.prefix) return bare;
  const prefixes = [platform.prefix, ...(platform.key === "youtube" ? ["youtube.com/"] : []), ...(platform.key === "x" ? ["twitter.com/"] : [])];
  for (const p of prefixes) if (bare.toLowerCase().startsWith(p.toLowerCase())) return bare.slice(p.length);
  return bare;
}

/**
 * What the person typed as a full link. A short name ("ram" or "@ram") gets the platform's address in front; a whole link that
 * they pasted is kept as it is.
 */
export function linkFrom(platform: Platform, typed: string): string | null {
  const value = typed.trim();
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  if (!platform.prefix) return `https://${value}`;
  const host = platform.prefix.split("/")[0];
  if (value.toLowerCase().replace(/^(www\.|m\.)/, "").startsWith(host) || (platform.key === "x" && value.toLowerCase().startsWith("twitter.com"))) return `https://${value}`;
  return `https://${platform.prefix}${value.replace(/^@/, "").replace(/^\/+/, "")}`;
}

/** The links a person has filled in, in display order. */
export const filledLinks = (links?: SocialLinks | null) => PLATFORMS.filter((p) => links?.[p.key]).map((p) => ({ ...p, href: links![p.key]! }));

/** A row of round icon buttons, one per link the person has (`plain`: the logos alone, with no round backing). Renders nothing when there are none. */
export function SocialIcons({ links, size = 40, className = "", plain = false }: { links?: SocialLinks | null; size?: number; className?: string; plain?: boolean }) {
  const items = filledLinks(links);
  if (items.length === 0) return null;
  return (
    <ul className={`flex flex-wrap items-center gap-2.5 ${className}`}>
      {items.map((p) => (
        <li key={p.key}>
          <a
            href={p.href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            aria-label={p.label}
            title={p.label}
            className={plain ? "flex items-center justify-center transition-transform hover:-translate-y-0.5 hover:scale-110" : "flex items-center justify-center rounded-full text-white shadow-md transition-transform hover:-translate-y-1 hover:shadow-lg"}
            style={plain ? { width: size, height: size, color: p.key === "x" ? "#ffffff" : p.colour } : { width: size, height: size, background: p.colour }}
          >
            <p.icon size={plain ? Math.round(size * 0.72) : Math.round(size * 0.48)} />
          </a>
        </li>
      ))}
    </ul>
  );
}
