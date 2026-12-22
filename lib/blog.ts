import { StaticImageData } from "next/image";
import type { ContentBlock, Blog } from "@/data/magazineData";
import { cdn } from "@/lib/cdn";

export interface NormalizedBlog {
  type: "blog";
  id: string | number;
  slug: string;
  category: string;
  categoryDisplay?: string;
  author: string;
  date: string;
  isFeatured: boolean;
  image: StaticImageData | string;
  thumbnail: StaticImageData | string;
  title: string;
  subtitle: string;
  description: string;
  featuredParagraphs: string[];
  detailedContent: ContentBlock[];
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/**
 * A date as a timestamp, or NaN if unreadable. Reads ISO dates ("2026-10-09",
 * project published_on) and the free-text post dates ("09 October 2026",
 * "October 9, 2026") the same way in every browser — Safari's Date.parse
 * rejects "09 October 2026".
 */
export function parseDisplayDate(text: string): number {
  const s = text.trim();
  if (!s) return NaN;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return Date.parse(s);
  const dmy = s.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]+)\.?,?\s+(\d{4})$/i);
  const mdy = s.match(/^([a-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/i);
  const [day, monthName, year] = dmy ? [dmy[1], dmy[2], dmy[3]] : mdy ? [mdy[2], mdy[1], mdy[3]] : [];
  if (monthName) {
    const month = MONTHS.indexOf(monthName.slice(0, 3).toLowerCase());
    if (month >= 0) return Date.UTC(Number(year), month, Number(day));
  }
  return Date.parse(s);
}

/** "POV Blogs" → "pov-blogs": a category as it appears in /magazine/posts?category=… */
export function categorySlug(category: string): string {
  return category.trim().toLowerCase().replace(/\s+/g, "-");
}

/** The "View all" page for a Latest tab: every post for "All", else one category's. */
export function postsPageHref(category: string): string {
  return category === "All" || category === "Recent"
    ? "/magazine/posts"
    : `/magazine/posts?category=${categorySlug(category)}`;
}

// Extracts the numeric folder from a legacy "/temp/magazine/{n}/..." path, e.g. 42.
function extractMagazineFolderNumber(path?: string | null): number | null {
  const match = path?.match(/\/temp\/magazine\/(\d+)\//);
  return match ? parseInt(match[1], 10) : null;
}

/**
 * Scans every blog's image/thumbnail/content-block paths for the highest
 * "/temp/magazine/{n}/" folder number in use, and returns the next one.
 * Used to pre-fill the image path fields on the "New Blog Post" form.
 */
export function getNextMagazineFolderNumber(rows: Array<Record<string, any>>): number {
  let max = 0;

  const scan = (path?: string | null) => {
    const n = extractMagazineFolderNumber(path);
    if (n !== null) max = Math.max(max, n);
  };

  rows.forEach((row) => {
    scan(row.image);
    scan(row.thumbnail);
    (row.detailed_content ?? []).forEach((block: any) => {
      if (block?.type === "image") scan(block.value);
    });
  });

  return max + 1;
}

/** Collects every image path/URL referenced by a blog row (cover, thumbnail, content blocks). */
export function collectBlogImageValues(row: Record<string, any>): string[] {
  const values: string[] = [];
  if (row.image) values.push(row.image);
  if (row.thumbnail) values.push(row.thumbnail);
  (row.detailed_content ?? []).forEach((block: any) => {
    if (block?.type === "image" && block.value) values.push(block.value);
  });
  return values;
}

export function normalizeStaticBlog(blog: Blog): NormalizedBlog {
  return {
    type:               blog.type,
    id:                 blog.id,
    slug:               blog.slug,
    category:           blog.category,
    categoryDisplay:    blog.categoryDisplay,
    author:             blog.author,
    date:               blog.date,
    isFeatured:         blog.isFeatured,
    image:              blog.image,
    thumbnail:          blog.thumbnail,
    title:              blog.title,
    subtitle:           blog.subtitle,
    description:        blog.description,
    featuredParagraphs: blog.featuredParagraphs,
    detailedContent:    blog.detailedContent,
  };
}

export function normalizeDbBlog(row: Record<string, any>): NormalizedBlog {
  return {
    type: "blog",
    id: String(row.id),
    slug: row.slug ?? "",
    category: row.category ?? "Design",
    categoryDisplay: row.category_display ?? undefined,
    author: row.author ?? "",
    date: row.date ?? "",
    isFeatured: row.is_featured ?? false,
    image: cdn(row.image || "/temp/home/blogs/blog-16.jpg"),
    thumbnail: cdn(row.thumbnail || row.image || "/temp/home/blogs/blog-16.jpg"),
    title: row.title ?? "",
    subtitle: row.subtitle ?? "",
    description: row.description ?? "",
    featuredParagraphs: row.featured_paragraphs ?? [],
    detailedContent: (row.detailed_content ?? []).map((block: any) => ({
      type: block.type,
      value: block.type === "image" ? cdn(block.value ?? "") : (block.value ?? ""),
      ...(block.title   ? { title:   block.title   } : {}),
      ...(block.caption ? { caption: block.caption } : {}),
      ...(block.size    ? { size:    block.size    } : {}),
    })),
  };
}
