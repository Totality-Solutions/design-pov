"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { FiChevronDown, FiChevronLeft, FiChevronRight, FiSearch, FiX } from "react-icons/fi";
import { BlogCard } from "@/components/common/BlogsCarousel";
import { NormalizedBlog, categorySlug } from "@/lib/blog";

/** The Latest tabs, in the same order. Project has its own page. */
const CATEGORIES = ["All", "POV Blogs", "Art", "Design", "Spotlight"];

/** Cards per row at the grid's breakpoints (sm 640, lg 1024, xl 1280). */
function columnsFor(width: number) {
  return width >= 1280 ? 4 : width >= 1024 ? 3 : width >= 640 ? 2 : 1;
}
const ROWS_PER_PAGE = 4;

const SORTS = [
  { value: "newest", label: "Date: newest first" },
  { value: "oldest", label: "Date: oldest first" },
  { value: "az", label: "Name: A to Z" },
  { value: "za", label: "Name: Z to A" },
] as const;
type Sort = (typeof SORTS)[number]["value"];

/** A post's date is free text ("09 October 2026"); unreadable dates sort last. */
function dateValue(text: string): number {
  const t = new Date(text).getTime();
  return Number.isNaN(t) ? NaN : t;
}

/**
 * The "View all" list: category tabs and a search box in a bar that stays
 * under the site header, then the posts four rows at a time with a paginator.
 * Category and search are kept in the URL (?category=art&q=chair).
 */
export default function PostsBrowser({
  blogs,
  initialCategory,
  initialQuery,
  initialSort,
}: {
  blogs: NormalizedBlog[];
  /** Category slug from the URL, "" for all. */
  initialCategory: string;
  initialQuery: string;
  initialSort: string;
}) {
  const [category, setCategory] = useState(
    CATEGORIES.find((c) => c !== "All" && categorySlug(c) === initialCategory) ?? "All",
  );
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState<Sort>(SORTS.find((s) => s.value === initialSort)?.value ?? "newest");
  const [page, setPage] = useState(0);

  // Page size follows the column count, so a page is always four full rows.
  const [columns, setColumns] = useState(4);
  useEffect(() => {
    const update = () => setColumns(columnsFor(window.innerWidth));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  const pageSize = columns * ROWS_PER_PAGE;

  // The bar sits just under the fixed site header.
  const [headerHeight, setHeaderHeight] = useState(0);
  useEffect(() => {
    const header = document.querySelector("header");
    if (!header) return;
    const measure = () => setHeaderHeight(header.getBoundingClientRect().height);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(header);
    return () => ro.disconnect();
  }, []);

  const results = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const list = blogs.filter((b) => {
      if (category !== "All" && categorySlug(b.category) !== categorySlug(category)) return false;
      const text = `${b.title} ${b.author} ${b.category}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });
    if (sort === "az" || sort === "za") {
      const dir = sort === "az" ? 1 : -1;
      return list.sort((a, b) => dir * a.title.trim().localeCompare(b.title.trim(), undefined, { sensitivity: "base", numeric: true }));
    }
    const dir = sort === "newest" ? -1 : 1;
    // Stable sort: posts with the same (or no) date keep their publishing order.
    return list.sort((a, b) => {
      const da = dateValue(a.date), db = dateValue(b.date);
      if (Number.isNaN(da) || Number.isNaN(db)) return Number.isNaN(da) ? (Number.isNaN(db) ? 0 : 1) : -1;
      return dir * (da - db);
    });
  }, [blogs, category, query, sort]);

  // Back to the first page when the filter, search or order changes.
  useEffect(() => { setPage(0); }, [category, query, sort]);

  // Keep the URL in step, without reloading, so the list can be shared or revisited.
  useEffect(() => {
    const params = new URLSearchParams();
    if (category !== "All") params.set("category", categorySlug(category));
    if (query.trim()) params.set("q", query.trim());
    if (sort !== "newest") params.set("sort", sort);
    const search = params.toString();
    window.history.replaceState(null, "", search ? `?${search}` : window.location.pathname);
  }, [category, query, sort]);

  const pageCount = Math.max(1, Math.ceil(results.length / pageSize));
  const current = Math.min(page, pageCount - 1);
  const shown = results.slice(current * pageSize, (current + 1) * pageSize);

  const listRef = useRef<HTMLDivElement>(null);
  const goTo = (n: number) => {
    setPage(n);
    // Show the new page from its first row, below the sticky bar.
    const el = listRef.current;
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - headerHeight - 90, behavior: "smooth" });
  };

  return (
    <>
      <div className="sticky z-30 bg-white -mx-6 md:-mx-10 px-6 md:px-10 py-4 mb-8 border-b border-black/10" style={{ top: headerHeight }}>
        <div className="flex flex-col-reverse gap-4 md:flex-row md:items-center md:justify-between">
          <nav aria-label="Categories" className="flex flex-wrap gap-x-6 gap-y-2">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                aria-pressed={category === c}
                className={`text-[15px] transition-colors hover:text-primary-red cursor-pointer ${category === c ? "text-primary-red font-semibold" : "text-black"}`}
              >
                {c}
              </button>
            ))}
            <Link href="/magazine/projects" className="text-[15px] text-black hover:text-primary-red transition-colors">
              Project
            </Link>
          </nav>

          <div className="flex w-full gap-3 md:w-auto">
          <label className="relative block shrink-0">
            <span className="sr-only">Sort by</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="h-full appearance-none border border-black/20 bg-white py-2 pl-3 pr-9 text-[15px] outline-none focus:border-black cursor-pointer"
            >
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <FiChevronDown size={16} aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-black/50" />
          </label>
          <label className="relative block min-w-0 flex-1 md:w-72 md:flex-none">
            <span className="sr-only">Search stories</span>
            <FiSearch size={16} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search stories"
              className="w-full border border-black/20 bg-white py-2 pl-9 pr-9 text-[15px] outline-none focus:border-black [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-black/50 hover:text-black cursor-pointer"
              >
                <FiX size={16} />
              </button>
            )}
          </label>
          </div>
        </div>
      </div>

      <div ref={listRef}>
        <p className="mb-6 text-[12px] text-black/50 tabular-nums" aria-live="polite">
          {results.length} {results.length === 1 ? "story" : "stories"}
          {query.trim() && <> for “{query.trim()}”</>}
        </p>

        {shown.length === 0 ? (
          <p className="py-24 text-center text-lg">No stories found.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-12">
            {shown.map((b) => <BlogCard key={b.id} item={b} />)}
          </div>
        )}

        {pageCount > 1 && <Paginator page={current} pageCount={pageCount} onChange={goTo} />}
      </div>
    </>
  );
}

/** Page numbers with previous / next; long runs collapse to "…". */
function Paginator({ page, pageCount, onChange }: { page: number; pageCount: number; onChange: (n: number) => void }) {
  // First, last, and the pages either side of the current one.
  const items: (number | "gap")[] = [];
  for (let i = 0; i < pageCount; i++) {
    if (i === 0 || i === pageCount - 1 || Math.abs(i - page) <= 1) items.push(i);
    else if (items[items.length - 1] !== "gap") items.push("gap");
  }
  const square = "w-10 h-10 flex items-center justify-center text-[14px] tabular-nums transition-colors";
  return (
    <nav aria-label="Pages" className="mt-14 flex items-center justify-center gap-2">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page === 0}
        aria-label="Previous page"
        className={`${square} bg-black text-white ${page === 0 ? "opacity-30 cursor-default" : "hover:bg-red-600 cursor-pointer"}`}
      >
        <FiChevronLeft size={18} />
      </button>
      {items.map((it, i) =>
        it === "gap" ? (
          <span key={`gap-${i}`} className="w-6 text-center text-black/40">…</span>
        ) : (
          <button
            key={it}
            type="button"
            onClick={() => onChange(it)}
            aria-current={it === page ? "page" : undefined}
            className={`${square} border cursor-pointer ${it === page ? "border-black bg-black text-white" : "border-black/20 text-black hover:border-black"}`}
          >
            {it + 1}
          </button>
        ),
      )}
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page === pageCount - 1}
        aria-label="Next page"
        className={`${square} bg-black text-white ${page === pageCount - 1 ? "opacity-30 cursor-default" : "hover:bg-red-600 cursor-pointer"}`}
      >
        <FiChevronRight size={18} />
      </button>
    </nav>
  );
}
