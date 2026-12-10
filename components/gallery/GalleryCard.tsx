"use client";

import { memo, useCallback, useMemo, useState, useRef, useEffect } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Download, Eye, Heart, Pin, RotateCw, Share2, X } from "lucide-react";
import { Component as LumaSpin } from "@/components/ui/luma-spin";
import type { GalleryItem } from "./types";

interface GalleryCardProps {
  item: GalleryItem;
  index: number;
  isExpanded: boolean;
  isPinned?: boolean;
  isLiked: boolean;
  likeCount: number;
  onExpand: (item: GalleryItem) => void;
  onCollapse: () => void;
  onView: (item: GalleryItem) => void;
  onCategoryClick: (category: string) => void;
  onToggleLike: (item: GalleryItem) => void;
}

// Curated display ratios cycled by position so the masonry always shows real
// height variety, independent of the source photos' actual aspect ratios
// (most of this gallery's photos share the same 3:2 ratio).
const DISPLAY_RATIOS = [4 / 5, 1, 3 / 4, 4 / 3, 3 / 5, 1, 4 / 5, 5 / 4, 3 / 4];

function GalleryCard({
  item,
  index,
  isExpanded,
  isPinned = false,
  isLiked,
  likeCount,
  onExpand,
  onCollapse,
  onView,
  onCategoryClick,
  onToggleLike,
}: GalleryCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [expandedImageLoaded, setExpandedImageLoaded] = useState(false);
  const [rotation, setRotation] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);
  const dotsRef = useRef<HTMLButtonElement>(null);
  const expandedImgRef = useRef<HTMLImageElement>(null);
  const thumbImgRef = useRef<HTMLImageElement>(null);

  // React's onLoad prop on next/image isn't reliably firing here — attach a
  // native listener directly to the <img> DOM node instead, which doesn't
  // depend on React's synthetic event system picking it up in time.
  useEffect(() => {
    if (!isExpanded) return;
    setRotation(0);
    const startedAt = performance.now();
    const img = expandedImgRef.current;

    const markLoaded = (source: string) => {
      console.log(`[gallery-expand] loaded via ${source} after ${(performance.now() - startedAt).toFixed(0)}ms`);
      setExpandedImageLoaded(true);
    };

    if (img?.complete && img.naturalWidth > 0) {
      markLoaded("already-complete");
      return;
    }

    img?.addEventListener("load", () => markLoaded("native-load-event"));
    img?.addEventListener("error", () => markLoaded("native-error-event"));

    // Last-resort safety net so the spinner can never spin forever.
    const timer = setTimeout(() => markLoaded("10s-timeout-fallback"), 10000);
    return () => clearTimeout(timer);
  }, [isExpanded]);

  useEffect(() => {
    if (thumbImgRef.current?.complete) {
      setImageLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        dotsRef.current &&
        !dotsRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  const handleClick = useCallback(() => {
    if (isExpanded) {
      onCollapse();
    } else {
      onExpand(item);
    }
  }, [isExpanded, item, onExpand, onCollapse]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleClick();
      }
    },
    [handleClick]
  );

  const toggleMenu = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setMenuOpen((prev) => !prev);
  }, []);

  const handleView = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      setMenuOpen(false);
      onView(item);
    },
    [item, onView]
  );

  const handleClose = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onCollapse();
    },
    [onCollapse]
  );

  const handleTitleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onCategoryClick(item.category);
    },
    [item.category, onCategoryClick]
  );

  const handleLike = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onToggleLike(item);
    },
    [item, onToggleLike]
  );

  const handleRotate = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setRotation((prev) => (prev + 90) % 360);
  }, []);

  const handleShare = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      setMenuOpen(false);
      try {
        const imageUrl = item.imageSrc;
        if (navigator.share) {
          await navigator.share({
            title: item.title,
            text: item.title,
            url: window.location.origin + imageUrl,
          });
        } else {
          await navigator.clipboard.writeText(window.location.origin + imageUrl);
          alert("Image link copied to clipboard.");
        }
      } catch (err) {
        console.error(err);
      }
    },
    [item]
  );

  const handleDownload = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      setMenuOpen(false);
      try {
        const response = await fetch(item.imageSrc);
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${item.title.replace(/\s+/g, "-")}.jpg`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      } catch (error) {
        console.error("Download failed", error);
      }
    },
    [item]
  );

  const displayRatio = DISPLAY_RATIOS[index % DISPLAY_RATIOS.length];

  // Same technique as the original grid: a small gridAutoRows increment on
  // the parent means a card's real pixel height is `rowSpan * rowUnit`, so
  // items pack tightly instead of leaving gaps like grid-cols-only masonry.
  const rowSpan = useMemo(() => {
    if (isExpanded) {
      return Math.round((500 + 10) / 20);
    }
    const estimatedImageHeight = 300 * displayRatio;
    return Math.round((estimatedImageHeight + 10) / 20);
  }, [isExpanded, displayRatio]);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
      style={{
        gridRowEnd: `span ${rowSpan}`,
        height: "100%",
      }}
      className={`overflow-hidden  w-full transform-gpu origin-center transition-shadow ${
        isExpanded
          ? "col-span-2 sm:col-span-2 lg:col-span-2 xl:col-span-2 z-10 bg-black"
          : "col-span-1 z-0 bg-white hover:shadow-lg"
      }`}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
    >
      {isExpanded ? (
        <div className="relative h-full w-full">
          {/* Tiny low-res placeholder — loads almost instantly and gets
              replaced by the full image once it finishes loading. */}
          <Image
            src={item.imageSrc}
            alt=""
            aria-hidden
            fill
            quality={30}
            sizes="128px"
            style={{ transform: `rotate(${rotation}deg)` }}
            className={`object-contain transition-opacity duration-500 ${
              expandedImageLoaded ? "opacity-0" : "opacity-100"
            }`}
          />
          <Image
            ref={expandedImgRef}
            src={item.imageSrc}
            alt={item.title}
            fill
            onLoad={() => setExpandedImageLoaded(true)}
            style={{ transform: `rotate(${rotation}deg)` }}
            className={`object-contain transition-[opacity,transform] duration-500 ${
              expandedImageLoaded ? "opacity-100" : "opacity-0"
            }`}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 80vw, 70vw"
            priority
          />
          <button
            onClick={handleClose}
            className="absolute top-[14px] right-[14px] w-[32px] h-[32px] flex items-center justify-center bg-black/50 rounded-full hover:bg-black/70 transition-colors cursor-pointer z-10"
            aria-label="Close"
          >
            <X className="w-[18px] h-[18px] text-white" strokeWidth={2} />
          </button>
          {!expandedImageLoaded && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
              <div className="scale-50 sm:scale-75">
                <LumaSpin />
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={handleTitleClick}
            aria-label={`Show all ${item.title}`}
            className="absolute top-[14px] left-[14px] max-w-[calc(100%-70px)] w-fit bg-black/50 hover:bg-black/70 transition-colors rounded-full px-4 py-1.5 cursor-pointer z-10"
          >
            <span className="text-white text-[14px] font-(family-name:--font-family) font-medium leading-5 truncate block drop-shadow-md">
              {item.title}
            </span>
          </button>
          <div className="absolute bg-black/90 bottom-0 left-0 right-0 flex items-center justify-evenly gap-7 sm:gap-6 py-5 sm:py-5">
              <button
                type="button"
                onClick={handleLike}
                aria-pressed={isLiked}
                aria-label={isLiked ? "Unlike image" : "Like image"}
                className="flex items-center gap-1.5 text-white hover:opacity-80 transition cursor-pointer"
              >
                <Heart
                  className={`w-5 h-5 transition-colors ${isLiked ? "fill-red-500 text-red-500" : ""}`}
                  strokeWidth={2}
                />
                {likeCount > 0 && <span className="text-[13px] tabular-nums">{likeCount}</span>}
              </button>
              <button
                type="button"
                onClick={handleRotate}
                className="text-white hover:opacity-80 transition cursor-pointer"
                aria-label="Rotate image"
              >
                <RotateCw className="w-5 h-5" strokeWidth={2} />
              </button>
              <button
                type="button"
                onClick={handleView}
                className="text-white hover:opacity-80 transition cursor-pointer"
                aria-label="Open in lightbox"
              >
                <Eye className="w-5 h-5" strokeWidth={2} />
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="text-white hover:opacity-80 transition cursor-pointer"
                aria-label="Share image"
              >
                <Share2 className="w-5 h-5" strokeWidth={2} />
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="text-white hover:opacity-80 transition cursor-pointer"
                aria-label="Download image"
              >
                <Download className="w-5 h-5" strokeWidth={2} />
              </button>
          </div>
        </div>
      ) : (
        <div className="relative h-full w-full overflow-hidden bg-[#F2F2F2]">
          {!imageLoaded && (
            <div className="absolute inset-0 w-full h-full rounded-none animate-pulse bg-[#F2F2F2]" />
          )}
          <Image
            ref={thumbImgRef}
            src={item.imageSrc}
            alt={item.title}
            fill
            loading="lazy"
            decoding="async"
            quality={75}
            onLoad={() => setImageLoaded(true)}
            className={`object-cover object-top transition-opacity duration-300 ${
              imageLoaded ? "opacity-100" : "opacity-0"
            }`}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, (max-width: 1280px) 25vw, 20vw"
          />

          <button
            type="button"
            onClick={handleLike}
            aria-pressed={isLiked}
            aria-label={isLiked ? "Unlike image" : "Like image"}
            className="absolute bottom-2 right-2 z-10 h-7 min-w-7 px-2 flex items-center justify-center gap-1 rounded-full bg-white/90 hover:bg-white shadow-sm cursor-pointer transition-colors"
          >
            <Heart
              className={`w-3.5 h-3.5 transition-colors ${isLiked ? "fill-red-500 text-red-500" : "text-black"}`}
              strokeWidth={2}
            />
            {/* {likeCount > 0 && (
              <span className="text-[12px] leading-none font-medium text-black tabular-nums">{likeCount}</span>
            )} */}
          </button>

          {isPinned && (
            <div className="absolute top-2 left-2 z-10 group/pin">
              <span
                aria-label="Pinned image"
                className="w-7 h-7 flex items-center justify-center rounded-full bg-primary-red text-white shadow-sm"
              >
                <Pin className="w-3.5 h-3.5 fill-current" strokeWidth={2} />
              </span>
              <span
                role="tooltip"
                className="pointer-events-none absolute top-full left-0 mt-1.5 w-max max-w-[200px] bg-black text-white text-[11px] leading-4 px-2.5 py-1.5 opacity-0 -translate-y-1 group-hover/pin:opacity-100 group-hover/pin:translate-y-0 transition-all duration-150"
              >
                Featured pick — pinned to the top by our team
              </span>
            </div>
          )}

          <div className="absolute top-2 right-2 z-10">
            <button
              ref={dotsRef}
              type="button"
              onClick={toggleMenu}
              aria-label="Image options"
              className="w-7 h-7 flex items-center justify-center rounded-full bg-white/90 hover:bg-white shadow-sm cursor-pointer transition-colors"
            >
              <span className="w-1 h-1 bg-black rounded-full mx-[1px]" />
              <span className="w-1 h-1 bg-black rounded-full mx-[1px]" />
              <span className="w-1 h-1 bg-black rounded-full mx-[1px]" />
            </button>

            {menuOpen && (
              <div
                ref={menuRef}
                className="absolute top-full right-0 mt-1 z-20 bg-white border border-gray-200 shadow-lg min-w-[140px]"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={handleView}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-black hover:bg-gray-100 transition-colors"
                >
                  <Eye size={15} strokeWidth={1.5} />
                  View
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-black hover:bg-gray-100 transition-colors"
                >
                  <Download size={15} strokeWidth={1.5} />
                  Download
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-black hover:bg-gray-100 transition-colors"
                >
                  <Share2 size={15} strokeWidth={1.5} />
                  Share
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </motion.article>
  );
}

export default memo(GalleryCard);
