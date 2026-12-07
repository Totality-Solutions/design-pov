"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Image from "@/components/common/SmartImage";
import { THEME_2027, THEME_2027_VISUALS as VISUALS, type ThemeVisual } from "@/lib/theme2027";

// The centre column is rendered this many times back to back; the offset wraps
// at the height of one copy, so the column never runs out.
const COPIES = 3;
// How quickly the column catches up with the scroll position, per second.
// Higher is snappier, lower is floatier. Time-based, so it feels the same at
// 60 Hz and 120 Hz.
const SMOOTHING = 9;
// Milliseconds without scrolling before the column settles on the nearest
// image. Long enough not to interrupt a slow scroll or trackpad momentum.
const SETTLE_DELAY = 350;

type Axis = "x" | "y";

const mod = (n: number, m: number) => ((n % m) + m) % m;

// Portraits sit narrower than landscapes, alternating, for the staggered
// rhythm of the design.
function visualWidth(v: ThemeVisual, i: number) {
  if (v.aspect < 1) return i % 2 ? "70%" : "80%";
  return i % 2 ? "100%" : "88%";
}

function Hero() {
  return (
    // Below lg the header is fixed over the page; on lg it starts in the flow.
    <section className="px-6 md:px-10 pt-24 lg:pt-8">
      <div className="relative w-full overflow-hidden aspect-[4/3] md:aspect-[16/8] lg:aspect-[3000/892] bg-neutral-400">
        <Image
          src={THEME_2027.heroImage}
          alt="The Middle Ground — Design POV theme 2027"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        {/* <div className="absolute inset-0 bg-black/15" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-white px-6">
          <p className="uppercase text-xs md:text-sm tracking-[0.8em] mb-3 md:mb-4 pl-[0.8em]">
            {THEME_2027.eyebrow}
          </p>
          <h1 className="font-semibold text-4xl md:text-6xl lg:text-7xl leading-tight">{THEME_2027.title}</h1>
          <p className="text-base md:text-2xl lg:text-3xl mt-1 md:mt-2">{THEME_2027.subtitle}</p>
        </div> */}
      </div>
    </section>
  );
}

/**
 * Paragraphs that scroll inside their own box when they don't fit (desktop).
 * The page-stop wheel handler leaves `data-scroll-box` elements alone.
 */
function ScrollBox({
  scroll,
  name,
  className = "",
  children,
}: {
  scroll: boolean;
  /** Lets PinnedVisuals find the box: "intro" (left) or "visual" (right). */
  name?: string;
  className?: string;
  children: React.ReactNode;
}) {
  if (!scroll) return <div className={className}>{children}</div>;
  return (
    <div data-scroll-box={name ?? ""} className={`flex-1 min-h-0 overflow-y-auto lg:overscroll-contain no-scrollbar pb-10 ${className}`}>
      {children}
    </div>
  );
}

function ThemeHeading({ scroll = false, className = "" }: { scroll?: boolean; className?: string }) {
  return (
    <div className={className}>
      {/* Desktop: puts "Middle Ground" on the section's middle line, level with the arrow. */}
      <p className="text-2xl md:text-3xl font-semibold">Theme &rsquo;27:</p>
      <h2 className="text-4xl 2xl:text-5xl font-semibold text-[var(--primary-red)] leading-tight whitespace-nowrap">Middle Ground</h2>
      {/* <p className="text-base md:text-lg mt-1">The art and beauty of the in-between</p> */}
      <ScrollBox scroll={scroll} name="intro" className="mt-8 lg:mt-10 max-w-md">
        {THEME_2027.intro.map((para) => (
          <p key={para.slice(0, 24)} className="text-sm md:text-sm leading-tight mb-5 last:mb-0">
            {para}
          </p>
        ))}
      </ScrollBox>
    </div>
  );
}

// Mobile strip: images share a top line and vary in height instead, as a share
// of the strip's height (the --strip CSS variable).
function visualHeight(v: ThemeVisual, i: number) {
  if (v.aspect < 1) return i % 2 ? 0.88 : 1;
  return i % 2 ? 0.62 : 0.5;
}

function VisualImage({ v, i, axis = "y" }: { v: ThemeVisual; i: number; axis?: Axis }) {
  // Row images get both sides explicitly: iOS Safari doesn't count the width
  // of a flex item sized by percentage height + aspect-ratio, so images overlap.
  const h = visualHeight(v, i);
  const size =
    axis === "y"
      ? { width: visualWidth(v, i) }
      : { height: `calc(var(--strip) * ${h})`, width: `calc(var(--strip) * ${h * v.aspect})` };
  return (
    <div className="relative overflow-hidden bg-neutral-200 shrink-0" style={{ ...size, aspectRatio: v.aspect }}>
      <Image src={v.src} alt={`${v.title}, ${v.credit}`} fill sizes="(min-width: 1024px) 340px, 60vw" className="object-cover" />
    </div>
  );
}

/**
 * Endless column (desktop) or row (mobile) of visuals, moved by scrolling
 * (wheel or touch); the page does not scroll meanwhile. A vertical swipe moves
 * a row right to left. Reports which visual crosses the arrow.
 */
const InfiniteColumn = memo(function InfiniteColumn({
  onActive,
  focusRef,
  touchRef,
  pinGap,
  axis = "y",
  className = "",
}: {
  onActive: (i: number) => void;
  /** Element whose centre marks where images settle (the arrow). Defaults to the middle. */
  focusRef?: React.RefObject<HTMLElement | null>;
  /**
   * Element that takes touch swipes (default: the column itself). Outside the
   * column, a swipe back down scrolls the page up, and paragraph boxes scroll
   * their own text first.
   */
  touchRef?: React.RefObject<HTMLElement | null>;
  /**
   * How far the page still has to scroll before the section is in place (0
   * once it is). A swipe up scrolls the page that far first, then the rest of
   * the same swipe moves the images.
   */
  pinGap?: () => number;
  axis?: Axis;
  className?: string;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const firstSetRef = useRef<HTMLDivElement>(null);
  const onActiveRef = useRef(onActive);
  onActiveRef.current = onActive;
  const pinGapRef = useRef(pinGap);
  pinGapRef.current = pinGap;

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let target = 0; // where scrolling has asked the column to be
    let offset = 0; // where it is drawn, easing towards target
    let drawn = NaN; // last transform written, to skip idle frames
    let started = false;
    let active = -1;
    let raf = 0;
    let lastFrame = performance.now();
    // After scrolling stops, the column settles with the nearest image centred.
    let lastInput = 0;
    let settled = true;

    // Layout, measured on resize only (reading it every frame forces layout work).
    let setHeight = 0;
    let focus = 0; // distance from the top of the view to the line images settle on
    let centres: number[] = [];
    const measure = () => {
      const set = firstSetRef.current;
      if (!set) return;
      const x = axis === "x";
      setHeight = x ? set.offsetWidth : set.offsetHeight;
      const focusEl = focusRef?.current;
      if (focusEl) {
        const f = focusEl.getBoundingClientRect();
        const v = viewport.getBoundingClientRect();
        focus = x ? f.left + f.width / 2 - v.left : f.top + f.height / 2 - v.top;
      } else {
        focus = (x ? viewport.clientWidth : viewport.clientHeight) / 2;
      }
      centres = Array.from(set.children, (el) => {
        const item = el as HTMLElement;
        return x ? item.offsetLeft + item.offsetWidth / 2 : item.offsetTop + item.offsetHeight / 2;
      });
      settled = false; // re-centre after any size change
    };
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(viewport);
    if (firstSetRef.current) resizeObserver.observe(firstSetRef.current);

    const input = (delta: number) => {
      target += delta;
      lastInput = performance.now();
      settled = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? viewport.clientHeight : 1;
      input(e.deltaY * unit);
    };
    const touchEl = touchRef?.current ?? viewport;
    let touchX = 0;
    let touchY = 0;
    let fromColumn = false;
    let mode: "column" | "native" | null = null; // decided on the first move of each swipe
    const onTouchStart = (e: TouchEvent) => {
      touchX = e.touches[0].clientX;
      touchY = e.touches[0].clientY;
      fromColumn = e.target instanceof Node && viewport.contains(e.target);
      mode = null;
    };
    const onTouchMove = (e: TouchEvent) => {
      const { clientX: x, clientY: y } = e.touches[0];
      const dx = touchX - x;
      const dy = touchY - y;
      const gap = pinGapRef.current?.() ?? 0;
      if (mode === null) {
        if (gap > 0) {
          // Section not in place yet: up carries the page to it (below),
          // down scrolls the page back as usual.
          mode = dy > 0 ? "column" : "native";
        } else if (fromColumn) {
          mode = "column";
        } else {
          const box = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-scroll-box]") : null;
          const boxCanScroll =
            !!box && (dy > 0 ? box.scrollTop + box.clientHeight < box.scrollHeight - 1 : box.scrollTop > 0);
          mode = boxCanScroll || dy < 0 ? "native" : "column";
        }
      }
      if (mode === "native") return;
      e.preventDefault();
      // A row follows the stronger of the two directions.
      let delta = axis === "x" && Math.abs(dx) > Math.abs(dy) ? dx : dy;
      if (gap > 0 && delta > 0) {
        const page = Math.min(delta, gap);
        window.scrollBy(0, page);
        delta -= page;
      }
      if (delta) input(delta);
      touchX = x;
      touchY = y;
    };

    /** Image whose centre is nearest the middle of the view at scroll position `pos`, and how far off it is. */
    const nearest = (pos: number) => {
      const middle = mod(pos + focus, setHeight);
      let index = 0;
      let delta = Infinity;
      for (let i = 0; i < centres.length; i++) {
        let d = centres[i] - middle;
        if (d > setHeight / 2) d -= setHeight;
        if (d < -setHeight / 2) d += setHeight;
        if (Math.abs(d) < Math.abs(delta)) {
          index = i;
          delta = d;
        }
      }
      return { index, delta };
    };
    viewport.addEventListener("wheel", onWheel, { passive: false });
    touchEl.addEventListener("touchstart", onTouchStart, { passive: true });
    touchEl.addEventListener("touchmove", onTouchMove, { passive: false });

    const tick = (now: number) => {
      const dt = Math.min((now - lastFrame) / 1000, 0.05);
      lastFrame = now;
      const track = trackRef.current;

      // Hidden at this screen size (size 0): nothing to move.
      if (track && setHeight > 0 && centres.length) {
        // Start with the first image centred.
        if (!started) {
          target = offset = centres[0] - focus;
          started = true;
        }
        if (!settled && now - lastInput > SETTLE_DELAY) {
          target += nearest(target).delta;
          settled = true;
        }

        offset = reduceMotion ? target : offset + (target - offset) * (1 - Math.exp(-SMOOTHING * dt));
        if (Math.abs(target - offset) < 0.05) offset = target;
        if (offset !== drawn) {
          drawn = offset;
          const shift = -mod(offset, setHeight);
          track.style.transform = axis === "x" ? `translate3d(${shift}px, 0, 0)` : `translate3d(0, ${shift}px, 0)`;
        }

        const { index } = nearest(offset);
        if (index !== active) {
          active = index;
          onActiveRef.current(index);
        }
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      viewport.removeEventListener("wheel", onWheel);
      touchEl.removeEventListener("touchstart", onTouchStart);
      touchEl.removeEventListener("touchmove", onTouchMove);
    };
  }, [axis, focusRef, touchRef]);

  return (
    <div ref={viewportRef} className={`relative h-full overflow-hidden overscroll-contain touch-none ${className}`}>
      <div ref={trackRef} className={`will-change-transform ${axis === "x" ? "flex h-full w-max" : ""}`}>
        {Array.from({ length: COPIES }, (_, copy) => (
          <div
            key={copy}
            ref={copy === 0 ? firstSetRef : undefined}
            aria-hidden={copy > 0 || undefined}
            className={
              axis === "x"
                ? "relative h-full flex items-start gap-3 pr-3"
                : "relative flex flex-col items-center gap-2 pb-2"
            }
          >
            {VISUALS.map((v, i) => (
              <VisualImage key={v.src} v={v} i={i} axis={axis} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
});

/**
 * The section fills the screen below the fixed header, and the page ends with
 * it, so scrolling stops exactly there and the images take over. Scrolling up
 * still returns to the hero.
 */
function usePageStopsAt(sectionRef: React.RefObject<HTMLElement | null>, query: string) {
  // The site header turns fixed once the page scrolls; the section sits just
  // below it and fills the rest of the screen.
  const [headerHeight, setHeaderHeight] = useState(0);

  useEffect(() => {
    // Only the section shown at this screen size stops the page.
    const desktop = window.matchMedia(query);
    const header = () => document.querySelector("header")?.offsetHeight ?? 0;
    const measure = () => setHeaderHeight(header());
    measure();
    window.addEventListener("resize", measure);
    // Where the page stops: section top, less the fixed header above it.
    const sectionTop = () =>
      (sectionRef.current?.getBoundingClientRect().top ?? 0) + window.scrollY - header();

    // The page ends with the section (the footer is hidden here), so the
    // browser stops there by itself, smoothly. This is only a safety net for
    // a page that is taller than that; a few pixels of slack keep it from
    // fighting the browser's own scrolling.
    const onScroll = () => {
      if (!desktop.matches || !sectionRef.current) return;
      const top = sectionTop();
      if (window.scrollY > top + 4) window.scrollTo({ top });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onScroll);
    };
  }, [sectionRef, query]);

  return headerHeight;
}

function PinnedVisuals() {
  const [active, setActive] = useState(0);
  const v = VISUALS[active];
  const sectionRef = useRef<HTMLElement>(null);
  const arrowRef = useRef<HTMLSpanElement>(null);
  const liveRef = useRef<HTMLDivElement>(null);
  const headerHeight = usePageStopsAt(sectionRef, "(min-width: 1024px)");

  // The right-hand paragraphs end on the same line as the left intro text:
  // their box is cut at that line and scrolls if the text is longer.
  useEffect(() => {
    const section = sectionRef.current;
    const live = liveRef.current;
    if (!section || !live) return;
    const fit = () => {
      const intro = section.querySelector<HTMLElement>('[data-scroll-box="intro"]');
      const box = live.querySelector<HTMLElement>('[data-scroll-box="visual"]');
      const motionEl = live.firstElementChild as HTMLElement | null;
      if (!intro || !box || !motionEl) return;
      // Where the intro text ends (its last paragraph), or the bottom of its box
      // if the text is long enough to scroll.
      const introRect = intro.getBoundingClientRect();
      const last = intro.lastElementChild;
      const textHeight = last ? last.getBoundingClientRect().bottom - introRect.top + intro.scrollTop : 0;
      const introBottom = introRect.top + Math.min(textHeight, intro.clientHeight);
      // Measured against the untransformed wrapper, so the fade-in slide doesn't skew it.
      const boxTop = live.getBoundingClientRect().top + (box.getBoundingClientRect().top - motionEl.getBoundingClientRect().top);
      box.style.maxHeight = `${Math.max(96, introBottom - boxTop)}px`;
    };
    fit();
    const resize = new ResizeObserver(fit);
    resize.observe(section);
    const mutations = new MutationObserver(fit); // new visual's text mounted
    mutations.observe(live, { childList: true, subtree: true });
    return () => {
      resize.disconnect();
      mutations.disconnect();
    };
  }, []);

  return (
    <section ref={sectionRef} className="hidden lg:block relative">
      <div style={{ height: `calc(100vh - ${headerHeight}px)` }} className="grid grid-cols-[1fr_min(24vw,340px)_1fr] gap-12 xl:gap-20 px-10">
        {/* Both side columns start their heading near the top fifth of the
            screen; paragraphs fill the rest and scroll. The column settles each
            image on the arrow's line, so the arrow points at the image its
            title describes. */}
        <ThemeHeading scroll className="min-h-0 flex flex-col pt-[20vh]" />

        <InfiniteColumn onActive={setActive} focusRef={arrowRef} />

        <div className="min-h-0 flex items-start gap-14 xl:gap-20 pt-[calc(20vh+1.75rem)]">
          <span
            ref={arrowRef}
            aria-hidden
            className="mt-[3px] xl:mt-[7px] shrink-0 w-0 h-0 border-y-[12px] border-y-transparent border-l-[16px] border-l-black"
          />
          <div ref={liveRef} className="h-full min-h-0 max-w-md flex-1" aria-live="polite">
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="h-full flex flex-col"
              >
                <VisualText v={v} index={active} scroll />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Number, title, place | architect, the pair of opposites, then the text. */
function VisualText({ v, index, scroll = false }: { v: ThemeVisual; index: number; scroll?: boolean }) {
  return (
    <>
      {/* <p className="text-xs text-black/50 mb-1">{String(index + 1).padStart(2, "0")}</p> */}
      <h3 className="text-xl lg:text-2xl xl:text-3xl text-[var(--primary-blue)] font-medium leading-tight">{v.title}</h3>
      <p className="text-xs uppercase tracking-relaxed text-black/70 mt-2">{v.credit}</p>
      <p className="text-base xl:text-lg font-semibold text-[var(--primary-red)] mt-6 lg:mt-8">{v.pair}</p>
      <ScrollBox scroll={scroll} name="visual" className="mt-3">
        {v.description.map((para) => (
          <p key={para.slice(0, 24)} className="text-sm leading-tight mb-3 last:mb-0">
            {para}
          </p>
        ))}
      </ScrollBox>
    </>
  );
}

/**
 * Below lg: the heading and intro, then a section that fills the screen with an
 * endless row of images. Swiping up moves the row right to left; the arrow
 * points down at the image whose text is shown below it.
 */
function MobileVisuals() {
  const [active, setActive] = useState(0);
  const v = VISUALS[active];
  const sectionRef = useRef<HTMLElement>(null);
  const arrowRef = useRef<HTMLSpanElement>(null);
  const headerHeight = usePageStopsAt(sectionRef, "(max-width: 1023.98px)");
  // In place once its top has reached the bottom of the fixed header.
  const pinGap = useCallback(() => {
    const top = sectionRef.current?.getBoundingClientRect().top ?? 0;
    const gap = top - (document.querySelector("header")?.offsetHeight ?? 0);
    return gap > 1 ? gap : 0;
  }, []);

  return (
    <div className="lg:hidden">
      <ThemeHeading className="px-6 md:px-10 pt-12 pb-4" />
      <section
        ref={sectionRef}
        style={
          {
            height: `calc(100dvh - ${headerHeight}px)`,
            "--strip": `calc((100dvh - ${headerHeight}px) * 0.36)`,
          } as React.CSSProperties
        }
        className="flex flex-col pt-6"
      >
        <InfiniteColumn
          axis="x"
          onActive={setActive}
          focusRef={arrowRef}
          touchRef={sectionRef}
          pinGap={pinGap}
          className="h-(--strip)! shrink-0"
        />
        <span
          ref={arrowRef}
          aria-hidden
          className="self-center mt-6 shrink-0 w-0 h-0 border-x-[12px] border-x-transparent border-t-[14px] border-t-black"
        />
        {/* pb: the paragraph box stops well above the bottom of the screen,
            leaving clear space under the text; longer text scrolls inside. */}
        <div className="flex-1 min-h-0 px-6 md:px-10 mt-4 pb-[7.5dvh]" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="h-full flex flex-col text-center max-w-md mx-auto"
            >
              <VisualText v={v} index={active} scroll />
            </motion.div>
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}

export default function Theme2027() {
  return (
    <main className="bg-white" data-theme-2027>
      {/* The pinned section is the end of this page: no footer after it, so
          scrolling stops there naturally instead of being pulled back. */}
      <style>{`main:has([data-theme-2027]) ~ * { display: none; }`}</style>
      <Hero />
      <PinnedVisuals />
      <MobileVisuals />
    </main>
  );
}
