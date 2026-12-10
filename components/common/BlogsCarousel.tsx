"use client";

import React, { useRef, useMemo, useState, useEffect } from "react";
import Image from "@/components/common/SmartImage";
import { useRouter } from "next/navigation";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { blogs as staticBlogs } from "@/data/magazineData";
import { NormalizedBlog, normalizeStaticBlog } from "@/lib/blog";

interface CarouselProps {
  filter: string;
  allBlogs?: NormalizedBlog[];
  /** Told when the "View all" grid opens or closes (the page pins its tabs meanwhile). */
  onViewAllChange?: (open: boolean) => void;
}

export default function BlogsCarousel({ filter, allBlogs, onViewAllChange }: CarouselProps) {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const sourceBlogs: NormalizedBlog[] = allBlogs && allBlogs.length > 0
    ? allBlogs
    : [...staticBlogs].sort((a, b) => (b.id as number) - (a.id as number)).map(normalizeStaticBlog);

  const filteredBlogs = useMemo(() => {
    return filter === "All"
      ? [...sourceBlogs]
      : sourceBlogs.filter(item => item.category.toLowerCase() === filter.toLowerCase());
  }, [filter, sourceBlogs]);

  // Function to calculate if buttons should be enabled/disabled
  const updateScrollButtons = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      // Using a 1px threshold to account for sub-pixel rounding
      setCanScrollLeft(scrollLeft > 1);
      setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 1);
    }
  };

  // "View all": the same posts as a 5 × 2 grid, a page at a time.
  const [viewAll, setViewAll] = useState(false);
  const [page, setPage] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);

  // Re-check scroll buttons whenever the filter changes, the component mounts,
  // or the carousel comes back from the grid.
  useEffect(() => {
    updateScrollButtons();
    window.addEventListener("resize", updateScrollButtons);
    return () => window.removeEventListener("resize", updateScrollButtons);
  }, [filteredBlogs, viewAll]);

  // Report the grid opening / closing; closed again if this carousel goes away
  // (e.g. the Submit or Project tab replaces it).
  const onViewAllChangeRef = useRef(onViewAllChange);
  onViewAllChangeRef.current = onViewAllChange;
  useEffect(() => { onViewAllChangeRef.current?.(viewAll); }, [viewAll]);
  useEffect(() => () => onViewAllChangeRef.current?.(false), []);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const firstItem = scrollRef.current.firstElementChild as HTMLElement;
      const cardWidth = firstItem ? firstItem.offsetWidth + 24 : 300;
      scrollRef.current.scrollTo({
        left: direction === "left"
          ? scrollRef.current.scrollLeft - cardWidth
          : scrollRef.current.scrollLeft + cardWidth,
        behavior: "smooth",
      });
    }
  };

  const pageCount = Math.max(1, Math.ceil(filteredBlogs.length / GRID_PAGE_SIZE));
  // A new tab starts on its first page.
  useEffect(() => { setPage(0); }, [filter]);
  const goToPage = (n: number) => {
    setPage(Math.min(Math.max(n, 0), pageCount - 1));
    // Bring the top of the grid back into view.
    const top = sectionRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const toggleViewAll = () => {
    setViewAll((v) => !v);
    setPage(0);
  };

  if (viewAll) {
    const shown = filteredBlogs.slice(page * GRID_PAGE_SIZE, (page + 1) * GRID_PAGE_SIZE);
    return (
      <section ref={sectionRef} className="w-full bg-white py-6 px-6 lg:px-10 scroll-mt-40">
        {shown.length > 0 ? (
          // Previous / next sit on the grid's left and right edges, centred
          // vertically, like the carousel's arrows.
          <div className="relative">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-x-6 gap-y-10">
              {shown.map((item) => (
                <BlogCard key={item.id} item={item} onOpen={() => router.push(`/magazine/${item.slug}`)} />
              ))}
            </div>
            <PageArrows page={page} pageCount={pageCount} onChange={goToPage} placement="sides" />
          </div>
        ) : (
          <div className="w-full py-36 flex flex-col items-center justify-center">
            <p className="font-['Montserrat'] text-black text-lg">No Articles found in {filter}</p>
          </div>
        )}

        {/* Below desktop the grid is one to three columns and very tall, so
            its middle can be far off screen: the arrows go under it instead. */}
        {shown.length > 0 && (
          <PageArrows page={page} pageCount={pageCount} onChange={goToPage} placement="below" />
        )}

        <div className="mt-10 flex justify-end">
          <ViewAllLink expanded onClick={toggleViewAll} />
        </div>
      </section>
    );
  }

  return (
    <section className="w-full bg-white py-6 px-6 lg:px-10">
      <div className="relative flex items-center w-full group/carousel">

        {/* Left Button */}
        {filteredBlogs.length > 0 && (
          <button
            onClick={() => scroll("left")}
            disabled={!canScrollLeft}
            className={`absolute left-[-10px] z-10 flex-shrink-0 w-8 h-8 lg:w-10 lg:h-10 bg-black text-white items-center justify-center flex transition-all duration-300 
              ${!canScrollLeft ? "opacity-0 cursor-default" : "opacity-100 hover:bg-red-600 cursor-pointer"}`}
          >
            <FiChevronLeft size={20} />
          </button>
        )}

        {/* Scroll Container */}
        <div
          ref={scrollRef}
          onScroll={updateScrollButtons}
          className="flex gap-6 overflow-x-auto no-scrollbar scroll-smooth w-full"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {filteredBlogs.length > 0 ? (
            filteredBlogs.map((item) => (
              <BlogCard
                key={item.id}
                item={item}
                onOpen={() => router.push(`/magazine/${item.slug}`)}
                className="flex-shrink-0 w-full sm:w-[calc(50%-12px)] lg:w-[calc(25%-18px)]"
              />
            ))
          ) : (
            <div className="w-full py-36 flex flex-col items-center justify-center">
              <p className="font-['Montserrat'] text-black text-lg">No Articles found in {filter}</p>
            </div>
          )}
        </div>

        {/* Right Button */}
        {filteredBlogs.length > 0 && (
          <button
            onClick={() => scroll("right")}
            disabled={!canScrollRight}
            className={`absolute right-[-10px] z-10 flex-shrink-0 w-8 h-8 lg:w-10 lg:h-10 bg-black text-white items-center justify-center flex transition-all duration-300 
              ${!canScrollRight ? "opacity-0 cursor-default" : "opacity-100 hover:bg-red-600 cursor-pointer"}`}
          >
            <FiChevronRight size={20} />
          </button>
        )}
      </div>

      {/* More posts than the four on screen: offer the full grid. */}
      {filteredBlogs.length > 4 && (
        <div className="mt-6 flex justify-end">
          <ViewAllLink expanded={false} onClick={toggleViewAll} />
        </div>
      )}
    </section>
  );
}

// Posts per page in the "View all" grid: 5 across × 2 rows on desktop.
const GRID_PAGE_SIZE = 10;

function BlogCard({ item, onOpen, className = "" }: { item: NormalizedBlog; onOpen: () => void; className?: string }) {
  return (
    <div className={`group cursor-pointer ${className}`} onClick={onOpen}>
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-gray-100 mb-4">
        <Image
          src={item.thumbnail || item.image}
          alt={item.title}
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover object-top transition-transform duration-700 group-hover:scale-110"
        />
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-[16px] text-black/60">{item.category}</span>
        <h3 className="text-base md:text-[18px] font-medium leading-tight text-black line-clamp-2 group-hover:text-red-600 transition-colors">
          {item.title}
        </h3>
        <div className="flex items-center gap-2 mt-1 text-[11px] font-medium text-black/60 uppercase">
          <span>{item.author}</span>
          <span className="w-1 h-1 rounded-full bg-black/20" />
          <span>{item.date}</span>
        </div>
      </div>
    </div>
  );
}

/** "View all →" under the carousel; "Show less" under the grid. */
function ViewAllLink({ expanded, onClick }: { expanded: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={expanded}
      className="group/va inline-flex items-center gap-2 font-['Montserrat'] text-[15px] font-medium text-black hover:text-primary-red transition-colors cursor-pointer"
    >
      <span className="underline underline-offset-4 decoration-black/30 group-hover/va:decoration-current">
        {expanded ? "Show less" : "View all"}
      </span>
      {expanded ? (
        <FiChevronLeft size={18} aria-hidden />
      ) : (
        <FiChevronRight size={18} aria-hidden className="transition-transform group-hover/va:translate-x-0.5" />
      )}
    </button>
  );
}

/**
 * Previous / next page arrows on the grid's left and right edges, centred
 * vertically, in the carousel arrows' style. An arrow with nowhere to go
 * fades out, as the carousel's do.
 */
function PageArrows({
  page,
  pageCount,
  onChange,
  placement,
}: {
  page: number;
  pageCount: number;
  onChange: (n: number) => void;
  /** "sides": on the grid's edges, desktop only. "below": under the grid, below desktop only. */
  placement: "sides" | "below";
}) {
  if (pageCount <= 1) return null;
  const atStart = page === 0;
  const atEnd = page === pageCount - 1;
  const sides = placement === "sides";
  const square = `${sides ? "absolute top-1/2 -translate-y-1/2 z-10" : ""} w-10 h-10 flex items-center justify-center bg-black text-white transition-all duration-300`;
  // At either end the arrow fades out on the sides (as the carousel's do), and dims below.
  const off = sides ? "opacity-0 pointer-events-none" : "opacity-30 cursor-default";
  return (
    <nav
      aria-label={`Posts, page ${page + 1} of ${pageCount}`}
      className={sides ? "hidden lg:block" : "lg:hidden mt-8 flex items-center justify-center gap-3"}
    >
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={atStart}
        aria-label="Previous page"
        className={`${square} ${sides ? "left-[-10px]" : ""} ${atStart ? off : "opacity-100 hover:bg-red-600 cursor-pointer"}`}
      >
        <FiChevronLeft size={20} />
      </button>
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={atEnd}
        aria-label="Next page"
        className={`${square} ${sides ? "right-[-10px]" : ""} ${atEnd ? off : "opacity-100 hover:bg-red-600 cursor-pointer"}`}
      >
        <FiChevronRight size={20} />
      </button>
    </nav>
  );
}