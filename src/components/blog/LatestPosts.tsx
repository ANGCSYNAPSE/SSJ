"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { API_URL } from "@/lib/api";

type Post = { id: string; title: string; slug: string; excerpt: string; coverImage?: string | null; publishedAt?: string | null; createdAt: string };

const HOW_MANY = 3;

/** "Latest from the Community": the newest published blog posts. While there are none, nothing is shown at all. */
export default function LatestPosts() {
  const [posts, setPosts] = useState<Post[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_URL}/api/v1/blog-posts`)
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!cancelled && Array.isArray(payload?.data)) setPosts(payload.data.slice(0, HOW_MANY));
      })
      .catch(() => {}); // the section simply stays hidden
    return () => {
      cancelled = true;
    };
  }, []);

  if (posts.length === 0) return null;

  return (
    <section className="bg-cream px-6 py-16 lg:px-20 lg:py-20">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-10">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[2px] text-primary">{"Updates & Blog"}</p>
            <h2 className="mt-4 font-serif text-3xl font-semibold text-maroon sm:text-4xl">{"Latest from the Community"}</h2>
          </div>
          <Link href="/blog" className="flex shrink-0 items-center gap-1.5 text-base font-semibold text-primary">
            {"View All"} <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        <div className="cards-2 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <Link key={post.id} href={`/blog/${post.slug}`} className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0px_8px_16px_rgba(0,0,0,0.03)] transition hover:-translate-y-1">
              <div className="relative h-[200px] w-full">
                {post.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={post.coverImage.startsWith("http") ? post.coverImage : `${API_URL}${post.coverImage}`} alt="" loading="lazy" width={640} height={400} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-cream to-[#f0e4d0]">
                    <BookOpen className="h-10 w-10 text-primary/40" aria-hidden />
                  </div>
                )}
                <span className="absolute left-4 top-4 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white">
                  {new Date(post.publishedAt ?? post.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-3 p-6">
                <h3 className="font-serif text-xl font-bold text-maroon">{post.title}</h3>
                <p className="line-clamp-3 text-sm leading-[22px] text-[#595656]">{post.excerpt}</p>
                <span className="mt-auto flex items-center gap-1.5 pt-2 text-sm font-semibold text-primary">
                  {"Read More"} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
