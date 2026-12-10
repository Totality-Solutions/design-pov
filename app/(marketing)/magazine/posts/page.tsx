import type { Metadata } from "next";
import Link from "next/link";
import PostsBrowser from "@/components/magazine/PostsBrowser";
import { createServerClient } from "@/lib/supabase/server";
import { NormalizedBlog, categorySlug, normalizeDbBlog } from "@/lib/blog";
import { pageMetadata } from "@/lib/seo";

// "View all" from the magazine's Latest tabs: every post, filterable by
// category (?category=art) and searchable (?q=chair).

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: "All Stories",
  description:
    "Every story in the Design POV magazine: POV blogs, art, design and spotlight features from those who consume and create design.",
  path: "/magazine/posts",
});

async function getBlogs(): Promise<NormalizedBlog[]> {
  try {
    // Only what a card shows: the full article text isn't needed here.
    const { data, error } = await createServerClient()
      .from("blogs")
      .select("id, title, slug, category, author, date, image, thumbnail")
      .eq("status", "published")
      .order("created_at", { ascending: false });
    if (error || !data) return [];
    return data.map(normalizeDbBlog);
  } catch {
    return [];
  }
}

export default async function MagazinePostsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[]; q?: string | string[]; sort?: string | string[] }>;
}) {
  const { category, q, sort } = await searchParams;
  const blogs = await getBlogs();

  return (
    <main className="bg-white font-['Montserrat'] px-6 md:px-10 pt-24 lg:pt-16 pb-20">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[12px] uppercase tracking-widest text-black/50 mb-5">
        <Link href="/magazine" className="hover:text-black transition-colors">Magazine</Link>
        <span aria-hidden>/</span>
        <span>All Stories</span>
      </nav>
      <h1 className="text-3xl md:text-5xl font-semibold tracking-tight pb-2">All Stories</h1>

      <PostsBrowser
        blogs={blogs}
        initialCategory={typeof category === "string" ? categorySlug(category) : ""}
        initialQuery={typeof q === "string" ? q : ""}
        initialSort={typeof sort === "string" ? sort : ""}
      />
    </main>
  );
}
