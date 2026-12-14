"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "@/components/common/SmartImage";

// Common UI Components
import Section from "../common/Section";
import { Container } from "../common/Container";
import SectionHeading from "../common/SectionHeading";
import Link from "next/link";

// import { Blog, blogs } from "@/data/magazineData";
import type { NormalizedBlog } from "@/lib/blog";

// The main picture fills the left column (about 40% of the page on desktop,
// the full width on phones, below 900px where the layout stacks).
const HERO_SIZES = "(min-width: 901px) 42vw, 100vw";

/** Published posts, newest first: loaded with the page, so the section is there straight away. */
export default function MarqueeCarousel({ heading, blogs }: { heading: string; blogs: NormalizedBlog[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [imgKey, setImgKey] = useState(0);
  const [textKey, setTextKey] = useState(0);
  const [direction, setDirection] = useState<"up" | "down">("down");
  const [isHovered, setIsHovered] = useState(false);
  const [isInView, setIsInView] = useState(true);

  const rootRef = useRef<HTMLDivElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const autoRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reversedBlogs = blogs;

  const goTo = useCallback(
    (index: number, dir?: "up" | "down") => {
      if (isAnimating || index === activeIndex) return;
      const d = dir ?? (index > activeIndex ? "down" : "up");
      setDirection(d);
      setPrevIndex(activeIndex);
      setIsAnimating(true);
      setActiveIndex(index);
      setImgKey((k) => k + 1);
      setTextKey((k) => k + 1);
      setTimeout(() => {
        setIsAnimating(false);
        setPrevIndex(null);
      }, 800);
    },
    [isAnimating, activeIndex]
  );

  const next = useCallback(() => {
    if (!reversedBlogs.length) return;
    const nextIdx = (activeIndex + 1) % reversedBlogs.length;
    goTo(nextIdx, "down");
  }, [activeIndex, goTo, reversedBlogs.length]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const observer = new IntersectionObserver(
      ([entry]) => setIsInView(entry.isIntersecting && document.visibilityState === "visible"),
      { rootMargin: "160px 0px", threshold: 0.01 }
    );

    const handleVisibility = () => {
      setIsInView(document.visibilityState === "visible");
    };

    observer.observe(root);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  useEffect(() => {
    if (!reversedBlogs.length || !isInView) return;
    autoRef.current = setTimeout(next, 4000);
    return () => {
      if (autoRef.current) clearTimeout(autoRef.current);
    };
  }, [next, reversedBlogs.length, isInView]);

  // Scroll active thumbnail into view
  useEffect(() => {
    const container = carouselRef.current;
    const el = container?.querySelector(`[data-idx="${activeIndex}"]`) as HTMLElement;

    if (!container || !el) return;

    const isMobile = window.innerWidth <= 900;

    if (isMobile) {
      const containerRect = container.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      const offset =
        elRect.left -
        containerRect.left +
        container.scrollLeft -
        container.clientWidth / 2 +
        el.clientWidth / 2;

      container.scrollTo({ left: offset, behavior: "smooth" });
    } else {
      const containerRect = container.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      const offset =
        elRect.top -
        containerRect.top +
        container.scrollTop -
        container.clientHeight / 2 +
        el.clientHeight / 2;

      container.scrollTo({ top: offset, behavior: "smooth" });
    }
  }, [activeIndex]);

  if (!reversedBlogs.length) return null;

  const current = reversedBlogs[activeIndex];

  return (
    <div
      ref={rootRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
    <Container className="">
      <SectionHeading
        titleMain={heading}
        sticky={false}
        isSectionHovered={isHovered}
      />
      <Section className="!py-0 !pb-6 md:!pb-0 ">
        <div className="mc-root">
          <div className="mc-wrap">
            {/* ── LEFT (Hero Image) ── */}
                <Link
                  href={`/magazine/${current.slug}`}
                  key={`read-${textKey}`}
                  className="inline-block"
                >
            <div className="w-full h-full flex flex-col items-start justify-center gap-10">
              <div className="hero-frame">
                {prevIndex !== null && (
                  <Image
                    className={`hero-img z1 ${direction === "down" ? "exit-down" : "exit-up"}`}
                    src={reversedBlogs[prevIndex].image}
                    alt=""
                    loading="lazy"
                    fill
                    sizes={HERO_SIZES}
                  />
                )}
                <Image
                  key={imgKey}
                  className={`hero-img z2 ${direction === "down" ? "enter-down" : "enter-up"}`}
                  src={current.image}
                  alt={current.title}
                  loading="lazy"
                  fill
                  sizes={HERO_SIZES}
                />
              </div>
            </div>
                </Link>

            {/* ── CENTER (Thumbnails) ── */}
            <div className="thumb-strip" ref={carouselRef}>
              {reversedBlogs.map((s, i) => (
                <div
                  key={s.id}
                  data-idx={i}
                  className={`thumb-item${i === activeIndex ? " active" : ""}`}
                  onClick={() => goTo(i)}
                >
                  {/* Thumbs are at most 112px wide: without sizes the browser fetched 1920px images for each. */}
                  <Image src={s.thumbnail} alt={s.title} fill sizes="112px" loading="lazy" />
                </div>
              ))}
            </div>

            {/* ── RIGHT (Text Panel) ── */}
            <div className="text-panel">
              {/* Every story's text sits in the same spot, invisible except the
                  current one, so the panel is always as tall as the longest
                  story and the page doesn't jump when the story changes. */}
              <div className="clip grid">
                {reversedBlogs.map((b, i) =>
                  i === activeIndex ? null : (
                    <p key={`size-desc-${b.id}`} aria-hidden className="text-desc invisible [grid-area:1/1]">
                      {b.description}
                    </p>
                  ),
                )}
                <p key={`desc-${textKey}`} className="text-desc rtl s1 [grid-area:1/1]">
                  {current.description}
                </p>
              </div>

              {/* <div>
                <div className="clip">
                  <p key={`label-${textKey}`} className="text-label rtl s2">
                    {current.author}
                  </p>
                </div>
                <div className="clip">
                  <p key={`sub-${textKey}`} className="text-sub rtl s3">
                    {current.subtitle}
                  </p>
                </div>
              </div> */}

              <div className="clip">
                <div className="grid">
                  {reversedBlogs.map((b, i) =>
                    i === activeIndex ? null : (
                      <span key={`size-big-${b.id}`} aria-hidden className="text-big block invisible [grid-area:1/1]">
                        {b.title}
                      </span>
                    ),
                  )}
                  <h2
                    key={`big-${textKey}`}
                    className="text-big rtl s4 block [grid-area:1/1]"
                  >
                    {current.title}
                  </h2>
                </div>
                  <a
                  href={`/magazine/${current.slug}`}
                  key={`read-${textKey}`}
                  className="mt-2 rtl s4 inline-block text-sm md:text-base font-medium text-black border-b border-black hover:text-[var(--primary-blue)] hover:border-[var(--primary-blue)] transition-colors duration-300"
                >
                  Read More
                </a>
              </div>
            </div>
          </div>
        </div>
      </Section>
    </Container>
    </div>
  );
}
