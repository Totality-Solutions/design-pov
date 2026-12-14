"use client";

import React, { useState, useEffect } from "react";
import Image from "@/components/common/SmartImage";
import type { CoreTile } from "@/lib/homeContent";

// Components
import { Container } from "../common/Container";
import Section from "../common/Section";
import SectionHeading from "../common/SectionHeading";

const GRID_POSITIONS = [
  { col: "1 / 2", row: "1 / 2" },
  { col: "2 / 3", row: "1 / 2" },
  { col: "3 / 4", row: "1 / 3" }, // Center Feature
  { col: "4 / 5", row: "1 / 2" },
  { col: "5 / 6", row: "1 / 2" },
  { col: "1 / 2", row: "2 / 3" },
  { col: "2 / 3", row: "2 / 3" },
  { col: "4 / 5", row: "2 / 3" },
  { col: "5 / 6", row: "2 / 3" },
];

// ─── Media Cell ─────────────────────────
function LazyDesignerVideo({ src }: { src: string }) {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad(true);
          requestAnimationFrame(() => video.play().catch(() => {}));
        } else {
          video.pause();
        }
      },
      { rootMargin: "200px 0px", threshold: 0.1 }
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <video
      ref={videoRef}
      src={shouldLoad ? src : undefined}
      aria-label="video"
      autoPlay
      muted
      loop
      playsInline
      preload="metadata" 
      style={{ width: "100%", height: "100%", objectFit: "cover" }}
    />
  );
}

function MediaCell({ src, type, poster, isMobile }: any) {
  if (type === "video") {
    if (isMobile && poster) {
      return (
        <Image src={poster} alt="" fill sizes="100vw" style={{ objectFit: "cover" }} />
      );
    }

    return <LazyDesignerVideo src={src} />;
  }
  return (
    <Image src={src} alt="" fill sizes="(max-width: 1024px) 100vw, 33vw" style={{ objectFit: "cover" }} />
  );
}

// How long each picture stays in a tile, and how long the crossfade takes.
const CYCLE_MS = 2500;
const FADE_MS = 900;
// Tiles start their cycles this far apart, so they don't all change at once.
const STAGGER_MS = 280;
// Mobile: how long one slide of the carousel takes.
const SLIDE_MS = 900;

// ─── Designer Tile ─────────────────────────
function DesignerTile({
  designer,
  gridPos,
  isFeatured,
  isMobile,
  isActiveSlide,
  shouldAnimate = true,
  order = 0,
  /** Picture chosen by the grid (mobile carousel, or a desktop tile that swaps with a partner). */
  shownIndex,
  /** Desktop: told when the cursor enters / leaves, so the grid can hold this tile's swaps. */
  onHoverChange,
}: any) {
  const [ownIndex, setMediaIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = designer.media.length;
  const mediaIndex = shownIndex !== undefined ? shownIndex % count : ownIndex;

  const shouldCycle =
    shownIndex === undefined && count > 1 && shouldAnimate && (isMobile ? !isActiveSlide : !paused);

  useEffect(() => {
    if (!shouldCycle) return;
    let interval: ReturnType<typeof setInterval> | undefined;
    // Staggered first change, then a steady rhythm.
    const start = setTimeout(() => {
      setMediaIndex((p) => (p + 1) % count);
      interval = setInterval(() => setMediaIndex((p) => (p + 1) % count), CYCLE_MS);
    }, CYCLE_MS + order * STAGGER_MS);
    return () => {
      clearTimeout(start);
      if (interval) clearInterval(interval);
    };
  }, [shouldCycle, count, order]);

  const handleMouseEnter = () => { if (!isMobile) { setPaused(true); onHoverChange?.(true); } };
  const handleMouseLeave = () => { if (!isMobile) { setPaused(false); onHoverChange?.(false); } };

  const currentMedia = designer.media[mediaIndex];

  // The picture being replaced stays fully visible underneath while the new
  // one fades in on top (no dip to the dark background half way).
  const [fadingFrom, setFadingFrom] = useState<number | null>(null);
  const lastIndex = React.useRef(mediaIndex);
  useEffect(() => {
    if (lastIndex.current === mediaIndex) return;
    setFadingFrom(lastIndex.current);
    lastIndex.current = mediaIndex;
    const t = setTimeout(() => setFadingFrom(null), FADE_MS + 50);
    return () => clearTimeout(t);
  }, [mediaIndex]);

  // Layers kept mounted: the one fading out, the one showing, and the next
  // one, loaded in advance (invisible) so it is ready before it fades in.
  const prev = (mediaIndex - 1 + count) % count;
  const next = (mediaIndex + 1) % count;
  const layers = Array.from(new Set([prev, mediaIndex, next]));

  return (
    <a
      href={currentMedia.link}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        display: "block",
        textDecoration: "none",
        ...(isMobile
          ? {
              width: "100%",
              height: "350px",
              flex: "0 0 100%",
              position: "relative",
            }
          : {
              gridColumn: gridPos?.col,
              gridRow: gridPos?.row,
              position: "relative",
            }),
        overflow: "hidden",
        background: "#0a0a0a",
      }}
    >
      {/* Crossfade: every layer sits in the same place and only its opacity
          changes, so a picture never leaves before the next one is showing.
          Each layer carries its own caption, which fades with it. */}
      {layers.map((i) => {
        const media = designer.media[i];
        const visible = i === mediaIndex;
        // On the render where the picture changes, the effect above hasn't
        // run yet: the previous picture is still lastIndex.
        const from = lastIndex.current !== mediaIndex ? lastIndex.current : fadingFrom;
        const outgoing = i === from && !visible;
        return (
          <div
            key={i}
            aria-hidden={!visible}
            style={{
              position: "absolute",
              inset: 0,
              opacity: visible || outgoing ? 1 : 0,
              transition: `opacity ${FADE_MS}ms ease-in-out`,
              // The incoming picture is drawn on top while it fades in.
              zIndex: visible ? 2 : outgoing ? 1 : 0,
            }}
          >
            <MediaCell src={media.src} type={media.type} poster={media.poster} isMobile={isMobile} />
            {media.type !== "video" && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "space-between",
                  padding: "16px",
                  background: "linear-gradient(to top, rgba(0,0,0,0.6), transparent)",
                  pointerEvents: "none",
                }}
              >
                <span className="uppercase" style={{ color: "#fff", fontSize: "13px" }}>
                  {media.name}
                </span>
                {!isMobile && isFeatured && <span style={{ color: "#fff" }}>→</span>}
              </div>
            )}
          </div>
        );
      })}
    </a>
  );
}

// ─── Main Component ─────────────────────────
export default function FeaturedDesigners({ heading, tiles }: { heading: string; tiles: CoreTile[] }) {
  const sectionRef = React.useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isInView, setIsInView] = useState(true);

  // A tile with no media would crash DesignerTile — skip empty ones.
  const baseSlots = tiles.filter((t) => t.media.length > 0);
  const loopedSlots = [...baseSlots, ...baseSlots, ...baseSlots];
  const [activeIndex, setActiveIndex] = useState(baseSlots.length);
  // Slides near the current one stay mounted, and so do their copies one set
  // back: the loop jumps there, and it must already be loaded.
  const shouldMountMobileSlide = (index: number) => {
    const near = (a: number) => Math.abs(index - a) <= 2;
    return near(activeIndex) || near(activeIndex - baseSlots.length);
  };

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 1024);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const observer = new IntersectionObserver(
      ([entry]) => setIsInView(entry.isIntersecting && document.visibilityState === "visible"),
      { rootMargin: "160px 0px", threshold: 0.01 }
    );

    const handleVisibility = () => {
      setIsInView(document.visibilityState === "visible");
    };

    observer.observe(section);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  // Partner tiles: two tiles holding the same two pictures in opposite order
  // (A then B, and B then A). Swapping them at the same moment means the same
  // picture is never on screen twice. -1: no partner (the tile cycles alone).
  const partners = React.useMemo(() => {
    const key = (m: { src: string; link: string }) => `${m.src}|${m.link}`;
    return baseSlots.map((t, i) => {
      if (t.media.length !== 2) return -1;
      return baseSlots.findIndex(
        (u, j) => j !== i && u.media.length === 2 && key(u.media[0]) === key(t.media[1]) && key(u.media[1]) === key(t.media[0]),
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tiles]);
  const partnersRef = React.useRef(partners);
  partnersRef.current = partners;
  const pairs = partners.flatMap((p, i) => (p > i ? [[i, p] as const] : []));
  const pairsKey = pairs.map((p) => p.join("-")).join(",");

  // Desktop: the grid swaps one pair at a time, spread evenly over the cycle,
  // so the pictures change softly without ever matching. A hovered tile holds
  // its pair still.
  const [deskShown, setDeskShown] = useState<number[]>([]);
  const hoveredRef = React.useRef(new Set<number>());
  useEffect(() => {
    if (isMobile || !isInView || pairs.length === 0) return;
    const step = CYCLE_MS / pairs.length;
    let k = 0;
    let interval: ReturnType<typeof setInterval> | undefined;
    const tick = () => {
      const [a, b] = pairs[k % pairs.length];
      k++;
      if (hoveredRef.current.has(a) || hoveredRef.current.has(b)) return;
      setDeskShown((s) => {
        const c = [...s];
        const n = (c[a] ?? 0) + 1;
        c[a] = n;
        c[b] = n;
        return c;
      });
    };
    // The first pair changes after a full cycle, then the rest follow.
    const start = setTimeout(() => { tick(); interval = setInterval(tick, step); }, CYCLE_MS);
    return () => {
      clearTimeout(start);
      if (interval) clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMobile, isInView, pairsKey]);

  // Mobile: which picture each tile shows (by tile, not by copy). A tile moves
  // on to its next picture once it has slid off screen, and its partner with
  // it, unless the partner is the slide on screen: it catches up when it
  // slides off in turn.
  const [shown, setShown] = useState<number[]>([]);
  const activeRef = React.useRef(activeIndex);
  activeRef.current = activeIndex;
  useEffect(() => {
    if (!isMobile || !isInView) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const interval = setInterval(() => {
      const left = activeRef.current % baseSlots.length;
      setActiveIndex((prev) => prev + 1);
      // Once that slide has moved out of view.
      timers.push(setTimeout(() => setShown((s) => {
        const c = [...s];
        const n = (c[left] ?? 0) + 1;
        c[left] = n;
        const partner = partnersRef.current[left];
        if (partner >= 0 && activeRef.current % baseSlots.length !== partner) c[partner] = n;
        return c;
      }), SLIDE_MS + 100));
    }, 5000);
    return () => {
      clearInterval(interval);
      timers.forEach(clearTimeout);
    };
  }, [isMobile, isInView, baseSlots.length]);

  // Endless loop: after sliding onto the third copy, wait for the slide to
  // finish, then jump back to the same picture in the middle copy with the
  // transition switched off, so the jump can't be seen.
  const [instant, setInstant] = useState(false);
  useEffect(() => {
    if (!isMobile || activeIndex < baseSlots.length * 2) return;
    const t = setTimeout(() => {
      setInstant(true);
      setActiveIndex((i) => i - baseSlots.length);
    }, SLIDE_MS + 50);
    return () => clearTimeout(t);
  }, [activeIndex, isMobile, baseSlots.length]);
  useEffect(() => {
    if (!instant) return;
    // Two frames: let the jump paint without animation, then re-enable it.
    let r2 = 0;
    const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => setInstant(false)); });
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
  }, [instant]);

  return (
    <div  
      ref={sectionRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="pt-6 lg:pt-0"
    >
      <SectionHeading
        titleMain={heading}
        sticky={false}
        isSectionHovered={isHovered} 
        className=' !border-0'
      />

      <Section className="!py-0 !pb-0">
        <Container>
          {!isMobile && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1.8fr 1fr 1fr",
                gridTemplateRows: "290px 290px",
                gap: "1px",
              }}
            >
              {baseSlots.map((d, i) => (
                <DesignerTile
                  key={i}
                  designer={d}
                  isFeatured={i === 2}
                  gridPos={GRID_POSITIONS[i]}
                  isMobile={false}
                  shouldAnimate={isInView}
                  order={i}
                  shownIndex={partners[i] >= 0 ? deskShown[i] ?? 0 : undefined}
                  onHoverChange={(on: boolean) => {
                    if (on) hoveredRef.current.add(i);
                    else hoveredRef.current.delete(i);
                  }}
                />
              ))}
            </div>
          )}
  
          {isMobile && (
            <div
              style={{
                width: "100%",
                overflow: "hidden",
                position: "relative",
              }}
            >
              <div
                style={{
                  display: "flex",
                  width: "100%",
                  transform: `translateX(-${activeIndex * 100}%)`,
                  // Even ease-in-out: no lurch at the start of the slide.
                  transition: instant ? "none" : `transform ${SLIDE_MS}ms cubic-bezier(0.65, 0, 0.35, 1)`,
                }}
              >
                {loopedSlots.map((d, i) => (
                  <div
                    key={i}
                    style={{
                      width: "100%",
                      flex: "0 0 100%",
                    }}
                  >
                    {shouldMountMobileSlide(i) ? (
                      <DesignerTile
                        designer={d}
                        isMobile={true}
                        isActiveSlide={i === activeIndex}
                        shouldAnimate={isInView}
                        shownIndex={shown[i % baseSlots.length] ?? 0}
                      />
                    ) : (
                      <div style={{ width: "100%", height: "350px", background: "#0a0a0a" }} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </Container>
      </Section>
    </div>
  );
}
