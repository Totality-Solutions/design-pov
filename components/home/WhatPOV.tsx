"use client"

import React, { useEffect, useRef, useState } from "react"
import { Container } from "../common/Container"
import MarqueeFlow from "../common/MarqueeFlow"
import Image from "@/components/common/SmartImage";
import Link from "next/link"
import type { MarqueeItem } from "@/lib/homeContent"

// Plays only while on screen (the marquee holds several videos at once), on
// every screen size — muted + playsInline is what lets mobile autoplay it.
function LazyMarqueeVideo({ src, poster }: { src: string; poster?: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { rootMargin: "200px 0px", threshold: 0.05 }
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <video
      ref={videoRef}
      src={src} // ✅ ALWAYS set src
      poster={poster}
      autoPlay
      loop
      muted
      playsInline
      preload="metadata" // ✅ IMPORTANT
      className="absolute inset-0 w-full h-full object-cover object-top"
    />
  );
}
const WhatPOV = ({ paragraphs, items }: { paragraphs: string[]; items: MarqueeItem[] }) => {
  // The card under the mouse grows taller; the rest stay short.
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)

  return (
    <Container>
      <div className="relative w-full">
        <div className="relative flex flex-col justify-center pt-10 lg:pt-20 gap-16 md:gap-24">

          {/* 🔹 TEXT SECTION — shown as it is, no scroll animation */}
          <div className="flex items-justify justify-center px-6 md:px-10">
            <div className="space-y-6 md:space-y-8 w-full text-center">
              {paragraphs.map((text, i) => (
                <p key={i} className="leading-relaxed text-lg md:text-xl lg:text-2xl font-medium tracking-tight text-black">
                  {text}
                </p>
              ))}
            </div>
          </div>

          {/* 🔹 MARQUEE SECTION */}
          <div className="w-full">
            {/* Added explicit height classes for mobile to ensure visibility */}
            <div className="w-full overflow-hidden h-[280px] sm:h-[320px] md:h-[300px] lg:h-[340px] flex items-end">
              <MarqueeFlow
                items={items}
                gap={5}
                // Step mode: average glide speed, px/s (one card ≈ 3 s on desktop).
                speed={120}
                desktopCount={4}
                autoExpand={false}
                pauseOnHover
                stepPause={2500}
                renderItem={(item, index) => {
                  const isExpanded = index === hoveredIndex;
                  const isVideo = item.type === 'video';
                  return (
                    <Link
                      href={item.href || '#'}
                      onMouseEnter={() => setHoveredIndex(index)}
                      onMouseLeave={() => setHoveredIndex((h) => (h === index ? null : h))}
                      className="relative block w-full overflow-hidden shadow-xl"
                      style={{
                        aspectRatio: isExpanded ? '6/5' : '10/5',
                        transition: "aspect-ratio 1.5s cubic-bezier(0.22, 1, 0.36, 1)",
                        transformOrigin: 'bottom',
                      }}
                    >
                      <div className="absolute inset-0 w-full h-full">
                        {isVideo ? (
                          <LazyMarqueeVideo src={item.src} poster={item.poster} />
                        ) : (
                          <Image
                            src={item.src}
                            alt={item.title}
                            fill
                            className="object-cover object-top"
                            sizes="(max-width: 768px) 50vw, 25vw"
                            loading="lazy"
                          />
                        )}
                      </div>
                    </Link>
                  );
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </Container>
  )
}

export default WhatPOV
