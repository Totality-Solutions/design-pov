import type { Metadata } from "next";
import MagazineHero from "@/components/magazine/MagazineHero";
import PressSection from "@/components/magazine/PressSection";
import AprilIssueSection from "@/components/magazine/AprilIssueSection";
import InterviewsSection from "@/components/magazine/InterviewSection";
import MagazineMediaForm from "@/components/magazine/MagazineMediaForm";
import HomeSponsors from "@/components/home/HomeSponsors";
import Image from "@/components/common/SmartImage";
import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { NormalizedBlog, normalizeDbBlog } from "@/lib/blog";
import { getPageContent } from "@/lib/pageContentServer";
import { getPublishedProjectCards } from "@/lib/projectsServer";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: "Design POV Magazine",
  description:
    "Stories from those who consume and create design in India and beyond: features, interviews with architects and designers, projects, and news from Design POV.",
  path: "/magazine",
});

async function getBlogs(): Promise<NormalizedBlog[]> {
  try {
    const { data, error } = await createServerClient()
      .from("blogs")
      .select("id, title, slug, category, category_display, author, date, is_featured, image, thumbnail, subtitle, description, featured_paragraphs, detailed_content")
      .eq("status", "published")
      .order("created_at", { ascending: false });

    if (error || !data || data.length === 0) return [];
    return data.map(normalizeDbBlog);
  } catch {
    return [];
  }
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTH_WORD = new RegExp(`\\b(${MONTHS.join("|")})\\b`, "i");

/**
 * Month of the most recent post, from the blogs' display dates
 * ("09 October 2026"). Null when no date can be read.
 */
function latestPostMonth(blogs: NormalizedBlog[]): string | null {
  let best: { key: number; month: string } | null = null;
  for (const b of blogs) {
    const m = b.date?.match(MONTH_WORD);
    const year = b.date?.match(/\b(\d{4})\b/);
    if (!m || !year) continue;
    const monthIdx = MONTHS.findIndex((x) => x.toLowerCase() === m[1].toLowerCase());
    const day = Number(b.date.match(/\b(\d{1,2})\b/)?.[1] ?? 1);
    const key = Number(year[1]) * 10000 + monthIdx * 100 + day;
    if (!best || key > best.key) best = { key, month: MONTHS[monthIdx] };
  }
  return best?.month ?? null;
}

export default async function MagazinePage() {
  const [allBlogs, page, projects] = await Promise.all([getBlogs(), getPageContent("magazine"), getPublishedProjectCards()]);
  const blogs = allBlogs.length > 0 ? allBlogs : undefined;
  const { hero, issue, interviews, bottomAd } = page;

  // "The May Issue" follows the latest post: the month named in the heading
  // (from CMS → Magazine or the default) becomes the month of the most recent
  // post. A heading that names no month is left as it is.
  const month = latestPostMonth(allBlogs);
  const issueHeadingBold = month ? issue.headingBold.replace(MONTH_WORD, month) : issue.headingBold;

  return (
    <>
      {hero.enabled && <MagazineHero headline={hero.headline} subtext={hero.subtext} />}
      {page.press.enabled && <PressSection allBlogs={blogs} projects={projects} />}
      {issue.enabled && (
        <AprilIssueSection headingMain={issue.headingMain} headingBold={issueHeadingBold} cards={issue.cards} ad={issue.ad} />
      )}
      {/* "The Draft" (featured stories) is hidden for now. To bring it back,
          restore: {page.featured.enabled && <FeaturedBlogSection allBlogs={blogs} />} */}
      {interviews.enabled && (
        <InterviewsSection heading={interviews.heading} rightLabel={interviews.rightLabel} items={interviews.items} />
      )}
      {page.submission.enabled && <MagazineMediaForm />}

      {bottomAd.enabled && bottomAd.image && (
        <div id="ad-section" className="hidden lg:flex flex-col bg-neutral-50">
          <div className="flex justify-center px-10 py-8">
            <Link href={bottomAd.href || "#"} target="_blank">
              <div className="w-fit bg-white p-5">
                <div className="text-[10px] text-black/40 uppercase font-bold tracking-widest">
                  Advertisement
                </div>
                <div className="w-full h-[280px] flex items-center justify-center text-gray-300">
                  <Image src={bottomAd.image} alt="Ad" width={1900} height={100} className="w-full h-full object-contain" />
                </div>
              </div>
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
