"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "@/components/common/SmartImage";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Container } from "../common/Container";
import type { HeroSlide } from "@/lib/homeContent";

const AUTOPLAY_MS = 5000;

function HeroVideo({
  src,
  poster,
  active,
  loop,
  onDone,
}: {
  src: string;
  poster?: string;
  active: boolean;
  /** Only slide in the hero: play on repeat instead of moving on. */
  loop: boolean;
  /** Called when the video has played to the end (or can't play at all). */
  onDone: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (active) {
      // Each time the slide comes round, play the video from the start.
      video.currentTime = 0;
      video.play().catch(() => {
        // Autoplay refused (e.g. low-power mode): don't get stuck on a still frame.
        if (!loop) onDone();
      });
    } else {
      video.pause();
    }
    // onDone is read fresh from the ended/error handlers; replaying only on activation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, loop]);

  return (
    <video
      ref={videoRef}
      src={src}
      poster={poster}
      muted
      loop={loop}
      onEnded={() => active && onDone()}
      onError={() => active && !loop && onDone()}
      playsInline
      preload="metadata"
      className="absolute inset-0 w-full h-full object-cover"
    />
  );
}

export default function Hero({ slides: SLIDES }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const hasMultiple = SLIDES.length > 1;

  const goTo = useCallback((next: number) => {
    setIndex(((next % SLIDES.length) + SLIDES.length) % SLIDES.length);
  }, [SLIDES.length]);

  const handlePrev = useCallback(() => goTo(index - 1), [goTo, index]);
  const handleNext = useCallback(() => goTo(index + 1), [goTo, index]);

  // Images stay for AUTOPLAY_MS; a video stays until it finishes (onDone below).
  const activeIsVideo = SLIDES[index]?.type === "video";
  useEffect(() => {
    if (!hasMultiple || activeIsVideo) return;
    const timer = setTimeout(() => goTo(index + 1), AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [index, goTo, hasMultiple, activeIsVideo]);

  if (SLIDES.length === 0) return null;

  return (
    <Container className="w-full overflow-hidden lg:max-w-none px-0 pt-20">
      <div className="group relative w-full aspect-5/3 sm:aspect-21/8 md:aspect-16/7 overflow-hidden">
        {SLIDES.map((slide, i) => {
          const isActive = i === index;
          const content =
            slide.type === "video" ? (
              <HeroVideo
                src={slide.src}
                poster={slide.poster}
                active={isActive}
                loop={!hasMultiple}
                onDone={handleNext}
              />
            ) : (
              <Image
                src={slide.src}
                alt={slide.alt ?? `Hero slide ${i + 1}`}
                fill
                priority={isActive}
                sizes="100vw"
                className="object-cover"
              />
            );

          return (
            <div
              key={`${slide.type ?? "image"}-${slide.src}`}
              className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                isActive ? "opacity-100" : "opacity-0 pointer-events-none"
              }`}
            >
              {slide.href ? (
                <a href={slide.href} className="block w-full h-full" aria-label={slide.alt ?? `Go to ${slide.href}`}>
                  {content}
                </a>
              ) : (
                content
              )}
            </div>
          );
        })}

        {/* Manual nav arrows — always visible on touch, hidden until hover on desktop */}
        {hasMultiple && (<>
        <button
          onClick={handlePrev}
          aria-label="Previous hero slide"
          className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-12 sm:h-12 rounded-full bg-black/60 text-white flex items-center justify-center opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-300 hover:bg-black/80"
        >
          <ChevronLeft size={20} className="sm:w-6 sm:h-6" />
        </button>
        <button
          onClick={handleNext}
          aria-label="Next hero slide"
          className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-12 sm:h-12 rounded-full bg-black/60 text-white flex items-center justify-center opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-300 hover:bg-black/80"
        >
          <ChevronRight size={20} className="sm:w-6 sm:h-6" />
        </button>

        {/* Slide indicators */}
        <div className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-10 flex gap-2">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              aria-label={`Go to hero slide ${i + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${
                i === index ? "w-7 bg-white" : "w-2 bg-white/50 hover:bg-white/80"
              }`}
            />
          ))}
        </div>
        </>)}
      </div>
    </Container>
  );
}
