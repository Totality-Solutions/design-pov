"use client";

import React, { useRef, useMemo, useState, useEffect } from "react";
import Image from "@/components/common/SmartImage";
import Link from "next/link";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { blogs as staticBlogs } from "@/data/magazineData";
import { NormalizedBlog, normalizeStaticBlog, parseDisplayDate, postsPageHref } from "@/lib/blog";
import ProjectCard from "../magazine/projects/ProjectCard";
import type { Project } from "@/lib/projects";

interface CarouselProps {
  filter: string;
  allBlogs?: NormalizedBlog[];
  projects?: Project[];
}

export default function BlogsCarousel({ filter, allBlogs, projects = [] }: CarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const sourceBlogs: NormalizedBlog[] = allBlogs && allBlogs.length > 0
    ? allBlogs
    : [...staticBlogs].sort((a, b) => (b.id as number) - (a.id as number)).map(normalizeStaticBlog);

  const filteredBlogs = useMemo(() => {
    return filter === "Recent"
      ? [...sourceBlogs]
      : sourceBlogs.filter(item => item.category.toLowerCase() === filter.toLowerCase());
  }, [filter, sourceBlogs]);
  const recentItems = useMemo(() => {
    if (filter !== "Recent") return [];
    // Posts and projects in one list, newest first. Items without a readable
    // date go last, keeping their original order (the sort is stable).
    return [
      ...sourceBlogs.map((blog) => ({ type: "blog" as const, time: parseDisplayDate(blog.date), blog })),
      ...projects.map((project) => ({ type: "project" as const, time: parseDisplayDate(project.publishedOn), project })),
    ].sort((a, b) => {
      const aBad = Number.isNaN(a.time), bBad = Number.isNaN(b.time);
      if (aBad || bBad) return aBad === bBad ? 0 : aBad ? 1 : -1;
      return b.time - a.time;
    });
  }, [filter, projects, sourceBlogs]);
  const itemCount = filter === "Recent" ? recentItems.length : filteredBlogs.length;

  // Function to calculate if buttons should be enabled/disabled
  const updateScrollButtons = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      // Using a 1px threshold to account for sub-pixel rounding
      setCanScrollLeft(scrollLeft > 1);
      setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 1);
    }
  };

  // Re-check scroll buttons whenever the filter changes or component mounts
  useEffect(() => {
    updateScrollButtons();
    window.addEventListener("resize", updateScrollButtons);
    return () => window.removeEventListener("resize", updateScrollButtons);
  }, [filteredBlogs, projects]);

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

  return (
    <section className="w-full bg-white py-6 px-6 lg:px-10">
      <div className="relative flex items-center w-full group/carousel">

        {/* Left Button */}
        {itemCount > 0 && (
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
          {itemCount > 0 ? (
            <>
              {filter === "Recent"
                ? recentItems.map((item) =>
                    item.type === "blog" ? (
                      <BlogCard
                        key={`blog-${item.blog.id}`}
                        item={item.blog}
                        className="flex-shrink-0 w-full sm:w-[calc(50%-12px)] lg:w-[calc(25%-18px)]"
                      />
                    ) : (
                      <ProjectCard
                        key={`project-${item.project.id}`}
                        project={item.project}
                        className="flex-shrink-0 w-full sm:w-[calc(50%-12px)] lg:w-[calc(25%-18px)]"
                      />
                    )
                  )
                : filteredBlogs.map((item) => (
                    <BlogCard
                      key={`blog-${item.id}`}
                      item={item}
                      className="flex-shrink-0 w-full sm:w-[calc(50%-12px)] lg:w-[calc(25%-18px)]"
                    />
                  ))}
            </>
          ) : (
            <div className="w-full py-36 flex flex-col items-center justify-center">
              <p className="font-['Montserrat'] text-black text-lg">No Articles found in {filter}</p>
            </div>
          )}
        </div>

        {/* Right Button */}
        {itemCount > 0 && (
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

      {/* More posts than the four on screen: "View all" opens the full list on its own page. */}
      {itemCount > 4 && (
        <div className="mt-6 flex justify-end">
          <Link
            href={postsPageHref(filter)}
            className="group/va inline-flex items-center gap-2 font-['Montserrat'] text-[15px] font-medium text-black hover:text-primary-red transition-colors"
          >
            <span className="underline underline-offset-4 decoration-black/30 group-hover/va:decoration-current">View all</span>
            <FiChevronRight size={18} aria-hidden className="transition-transform group-hover/va:translate-x-0.5" />
          </Link>
        </div>
      )}
    </section>
  );
}

/** A post's card: image, category, title, author and date. Links to the post. */
export function BlogCard({ item, className = "" }: { item: NormalizedBlog; className?: string }) {
  return (
    <Link href={`/magazine/${item.slug}`} className={`group block ${className}`}>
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
    </Link>
  );
}
