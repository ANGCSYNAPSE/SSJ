import type { Metadata } from "next";
import JsonLd from "@/components/seo/JsonLd";
import { PUBLIC_URL, absoluteMedia, breadcrumbSchema, clip, pageMeta } from "@/lib/seo";
import { blogPosts } from "@/lib/seoData";

async function findPost(slug: string) {
  return (await blogPosts()).find((p) => p.slug === slug) ?? null;
}

/** The post itself is drawn in the browser; its title, description, share picture and schema.org data come from here. */
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const post = await findPost(params.slug);
  if (!post) return { title: "Blog", robots: { index: false, follow: true } };
  return pageMeta({
    title: post.title,
    description: post.excerpt || clip(post.content ?? "") || post.title,
    path: `/blog/${post.slug}`,
    image: absoluteMedia(post.coverImage),
    type: "article",
  });
}

export default async function BlogPostLayout({ children, params }: { children: React.ReactNode; params: { slug: string } }) {
  const post = await findPost(params.slug);
  return (
    <>
      {post && (
        <JsonLd
          data={[
            {
              "@context": "https://schema.org",
              "@type": "BlogPosting",
              headline: post.title,
              description: post.excerpt || clip(post.content ?? ""),
              image: absoluteMedia(post.coverImage) ?? undefined,
              datePublished: post.publishedAt ?? post.createdAt ?? undefined,
              dateModified: post.updatedAt ?? post.publishedAt ?? undefined,
              author: post.author ? { "@type": "Person", name: post.author } : { "@id": `${PUBLIC_URL}/#organization` },
              publisher: { "@id": `${PUBLIC_URL}/#organization` },
              mainEntityOfPage: `${PUBLIC_URL}/blog/${post.slug}`,
            },
            breadcrumbSchema([
              { name: "Blog", path: "/blog" },
              { name: post.title, path: `/blog/${post.slug}` },
            ]),
          ]}
        />
      )}
      {children}
    </>
  );
}
