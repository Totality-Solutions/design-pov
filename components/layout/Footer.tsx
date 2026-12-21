"use client";
import { cdn } from "@/lib/cdn";

import React, { useRef, useState, useEffect } from "react";
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowUpRight, MapPin } from "lucide-react";

import { Container } from "../common/Container";
import Link from "next/link";
import Image from "@/components/common/SmartImage";
import FooterPopup from "./FooterPopup";

const navLinks = {
  Partners: {
    title: "Ecosystem",
    href: "/ecosystem",
    img: "/image1.svg",
    items: [
      { title: "Circle", href: "/edition/schedule" },
      { title: "Elevate", href: "/ecosystem/elevate" },
      { title: "Objects", href: "/ecosystem/objects" },
      { title: "Magazine", href: "/magazine" },
    ],
  },

  AboutUs: {
    title: "2026 Edition",
    href: "/edition",
    img: "/image2.svg",
    items: [
      { title: "Theme", href: "/edition/theme" },
      { title: "Brands", href: "/edition/brands" },
      { title: "Core", href: "/edition/core" },
      { title: "Schedule", href: "/edition/schedule" },
      // { title: "2027", href: "/collaborate", type: "button" },
    ],
  },

  Edition2027: {
    title: "2027 Edition",
    href: "/edition-2027/core",
    img: "/image2.svg",
    items: [
      // { title: "Theme", href: "/edition-2027/theme", disabled: true },
      // { title: "Brands", href: "/edition-2027/brands", disabled: true },
      { title: "Core", href: "/edition-2027/core" },
      // { title: "Schedule", href: "/edition-2027/schedule", disabled: true },
    ],
  },

  Originals: {
    title: "Quick Links",
    href: "",
    img: "/image3.svg",
    items: [
      { title: "About", href: "/about" },
      { title: "Home", href: "/" },
      { title: "Collaborate", href: "/collaborate" },
      { title: "Contact", href: "/contact" },
      { title: "FAQs", href: "/faq" },
    ],
  },
};

const Footer = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);

  const [showContactForm, setShowContactForm] = useState(false);

  const [isPastHalfway, setIsPastHalfway] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [elementWidth, setElementWidth] = useState(1600);
  const colorProgress = useMotionValue(0);
  const smoothColorProgress = useSpring(colorProgress, {
    stiffness: 140,
    damping: 24,
    mass: 0.7,
  });
  const footerBackground = useTransform(
    smoothColorProgress,
    [0, 1],
    ["#ffffff", "#000000"],
    { clamp: true }
  );

  const [currentColWidth, setCurrentColWidth] = useState(260);
  const [baseFlareWidth, setBaseFlareWidth] = useState(1017);

  const [showHiringCard, setShowHiringCard] = useState(true);

  // 1. Turned isHiring into component state driven by your global configuration API
  const [isHiring, setIsHiring] = useState(false);
  const [navButtonLabel, setNavButtonLabel] = useState("2027");
  const [navButtonHref, setNavButtonHref] = useState("/collaborate");

  useEffect(() => {
    // 2. Fetch the module visibility flag state on mount
    async function checkHiringStatus() {
      try {
        const res = await fetch("/api/cms/global-settings");
        if (res.ok) {
          const data = await res.json();
          setIsHiring(!!data.isHiring);
          if (data.navButtonLabel) setNavButtonLabel(data.navButtonLabel);
          if (data.navButtonHref) setNavButtonHref(data.navButtonHref);
        }
      } catch (err) {
        console.error("Could not sync footer hiring modules status:", err);
      }
    }

    checkHiringStatus();

    const handleResize = () => {
      const width = window.innerWidth;
      setIsMobile(width < 768);

      if (containerRef.current) {
        setElementWidth(containerRef.current.offsetWidth);
      }

      const root = document.documentElement;
      const cssColWidth = getComputedStyle(root).getPropertyValue("--footer-col-width");
      const cssFlareWidth = getComputedStyle(root).getPropertyValue("--base-flare-width");

      if (cssColWidth) setCurrentColWidth(parseInt(cssColWidth, 10));
      if (cssFlareWidth) setBaseFlareWidth(parseInt(cssFlareWidth, 10));
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const currentX = e.clientX - rect.left;
    mouseX.set(currentX);
    const pastHalfway = currentX > rect.width / 2;
    colorProgress.set(pastHalfway ? 1 : 0);
    setIsPastHalfway(pastHalfway);
  };

  return (
    <div className="!px-0 border-t border-black/10">
      <motion.footer
        ref={containerRef}
        onMouseMove={handleMouseMove}
        className="relative overflow-hidden w-full flex items-center"
        style={{
          backgroundColor: footerBackground,
          minHeight: "600px",
          isolation: "isolate",
        }}
      >
        {/* LAYER 1: FLARES */}
        <div
          className="absolute inset-0 z-10 flex justify-end pointer-events-none overflow-hidden"
          style={{ paddingLeft: "var(--footer-px)" }}
        >
          <div className="flex h-full" style={{ gap: "var(--footer-gap-links)" }}>
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="relative h-full overflow-hidden"
                style={{ width: "var(--footer-col-width)" }}
              >
                <MagneticFollowFlare
                  index={i}
                  mouseX={mouseX}
                  imageSrc={i < 2 ? navLinks.Partners.img : i === 2 ? navLinks.AboutUs.img : navLinks.Originals.img}
                  colWidth={currentColWidth}
                  baseFlareWidth={baseFlareWidth}
                  isPastHalfway={isPastHalfway}
                  parentWidth={elementWidth}
                />
              </div>
            ))}
          </div>
        </div>

        {/* MAIN CONTENT */}
        <div
          className="relative z-20 w-full lg:py-12 py-4 h-full flex flex-col justify-between mix-blend-difference "
          style={{
            paddingLeft: "var(--footer-px)",
          }}
        >
          {/* TOP SECTION */}
          <div className="flex justify-between items-start">
            {/* LEFT: Logo and Contact */}
            <div className="flex flex-col gap-[32px] max-w-[302px]">
              <div className="relative w-full max-w-[280px] h-14">
                <Image
                  src={cdn("/logo/Logo.svg")}
                  alt="Design POV Logo"
                  fill
                  unoptimized
                  className="object-contain object-left invert"
                />
              </div>
              <div className="text-white text-[12px] opacity-80">
                <div className="leading-relaxed mb-4">
                  <p>A design-led platform where lived spaces, ideas, and perspectives come together.</p>
                </div>
                <div className="leading-relaxed mb-4">
                  <Link href="https://maps.app.goo.gl/rKrz4VCGXkXpnBjt7" target="_blank" className="flex items-center gap-2 hover:underline"> <MapPin/> Jio World Convention Centre</Link>
                </div>
                <div className="flex gap-4 pointer-events-auto">
                  {[
                    { id: "IG", href: "https://www.instagram.com/designpov.india?igsh=bnVnZTRxajRoY2g4" },
                    { id: "FB", href: "https://www.facebook.com/share/1GiQ7sWhVw/?mibextid=wwXIfr" },
                    { id: "IN", href: "https://www.linkedin.com/company/design-pov/" },
                    { id: "YT", href: "https://youtube.com/@designpov?si=x8inJDuQDclsMQ9y" },
                    { id: "PT", href: "https://in.pinterest.com/DesignPOVIndia/" },
                  ].map((item) => (
                    <a
                      key={item.id}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="border border-white/20 w-[28px] h-[28px] flex items-center justify-center text-[10px] font-bold cursor-pointer hover:bg-white hover:text-black transition-colors"
                    >
                      {item.id}
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* RIGHT: Main Navigation Columns */}
            <div className="hidden lg:flex pointer-events-auto" style={{ gap: "var(--footer-gap-links)"}}>
              <FooterTextColumn {...navLinks.Partners} />
              <FooterTextColumn {...navLinks.AboutUs} navButtonOverride={{ label: navButtonLabel, href: navButtonHref }} />
              <FooterTextColumn {...navLinks.Edition2027} />
              <FooterTextColumn {...navLinks.Originals} />
            </div>
          </div>          
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:hidden pointer-events-auto my-12 gap-8" >
            <FooterTextColumn {...navLinks.Partners} />
            <FooterTextColumn {...navLinks.AboutUs} navButtonOverride={{ label: navButtonLabel, href: navButtonHref }} />
            <FooterTextColumn {...navLinks.Edition2027} />
            <FooterTextColumn {...navLinks.Originals} />
          </div>

          {/* BOTTOM SECTION */}
          <div className="flex flex-col gap-10" style={{
            paddingRight: "var(--footer-px)",
          }}>
            <div className="flex justify-between items-end lg:h-fit">
              {/* Dynamic Hiring Card Block */}
              <div className="w-auto pointer-events-auto relative">
                <motion.div
                  initial={false}
                  animate={{
                    height: showHiringCard ? "auto" : 0,
                    opacity: showHiringCard ? 1 : 0,
                    marginBottom: showHiringCard ? 0 : -8,
                  }}
                  transition={{
                    duration: 0.35,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="overflow-hidden"
                >
                  <div className="bg-black border border-white relative">
                    <div className="p-3 flex items-center justify-center">
                      <Image
                        src={isHiring ? cdn("/temp/hiring.svg") : cdn("/qr/ticket-qr.svg")}
                        alt={isHiring ? "Hiring" : "POV Index"}
                        width={140}
                        height={140}
                        className="w-[120px] lg:w-[140px] object-contain"
                      />
                    </div>
                  </div>
                </motion.div>
                
                {/* 3. Action button switches functions cleanly based on synced boolean state */}
                {isHiring ? (
                  <button
                    onClick={() => setShowContactForm(true)}
                    className="relative z-20 bg-white text-black px-5 py-3 text-[14px] font-medium flex items-center justify-between w-full hover:bg-neutral-200 transition-all"
                  >
                    Join Our Team
                    <ArrowUpRight size={14} strokeWidth={1.8} />
                  </button>
                ) : (
                  <a
                    href="https://povindex.designpovindia.com/home"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative z-20 bg-white text-black px-5 py-3 text-[14px] font-medium flex items-center justify-between w-full hover:bg-neutral-200 transition-all"
                  >
                    Explore The Show
                    <ArrowUpRight size={14} strokeWidth={1.8} />
                  </a>
                )}
              </div>

              {/* Totality Branding */}
              <a href="https://www.totality.solutions" target="_blank" rel="noopener noreferrer" className="flex flex-col items-end pointer-events-auto">
                <p className="text-white text-[12px] mb-2 uppercase tracking-widest font-medium">
                  An IP by:
                </p>
                <img
                  src={cdn("/logo/Totality.svg")}
                  alt="Totality"
                  className="w-[120px] lg:w-[140px] object-contain brightness-0 invert"
                />
              </a>
            </div>

            {/* Legal Row */}
            <div className="w-full pointer-events-auto">
              <div className="w-full border-t border-white/80 mb-6" />
              <div className="flex flex-col md:flex-col lg:flex-row justify-between items-center gap-4 text-white text-[10px] lg:text-[14px] font-medium">
                <p className="text-left lg:text-left">
                  © 2026 Design POV India. All rights reserved.
                </p>
                <div className="flex justify-center lg:justify-end gap-x-4 gap-y-2 text-right">
                  <Link href="/legal/privacy-policy">
                    <p className="cursor-pointer hover:text-neutral-400 transition">
                      Privacy Policy
                    </p>
                  </Link>
                  <Link href="/legal/terms-of-use">
                    <p className="cursor-pointer hover:text-neutral-400 transition">
                      Terms of Use
                    </p>
                  </Link>
                  <a
                    href="https://www.totality.solutions"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-neutral-400 transition"
                  >
                    Built by Totality Solutions
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

      </motion.footer>
      <FooterPopup
        isOpen={showContactForm}
        onClose={() => setShowContactForm(false)}
      />
    </div>
  );
};

// How quickly the flares catch up with the cursor, per second: ~4 settles in
// about a second — soft, but still clearly following the hand.
const FLARE_FOLLOW = 4;

const MagneticFollowFlare = ({ index, mouseX, imageSrc, colWidth, baseFlareWidth, isPastHalfway, parentWidth }: any) => {
  const responsiveScale = Math.max(0.7, Math.min(parentWidth / 1600, 1));
  const finalWidth = Math.max(800, Math.min(baseFlareWidth * (parentWidth / 1600), baseFlareWidth));
  const baseCenter = colWidth / 2 - finalWidth / 2;
  // Each flare's offset on the left half and on the right half. It used to
  // jump from one to the other at the halfway line; now it blends across the
  // width along with the cursor.
  const leftOffset = ([0, -40, -80, -120][index] || 0) * responsiveScale;
  const rightOffset = ([120, 80, 40, 0][index] || 0) * responsiveScale;
  const movementRange = 140 * responsiveScale;

  // Follows the cursor evenly across the whole footer, left edge to right
  // edge (it used to move only while the cursor was in the middle fifth).
  const rawX = useTransform(
    mouseX,
    [0, parentWidth],
    [baseCenter + leftOffset - movementRange, baseCenter + rightOffset + movementRange],
    { clamp: true }
  );

  // Soft follow: each frame the flare closes part of the gap to the cursor
  // position, scaled by the frame's real duration. Unlike a spring, this
  // can't overshoot or swing, however unevenly frames or mouse events arrive.
  const smoothFlareX = useMotionValue(rawX.get());
  useAnimationFrame((_, delta) => {
    const target = rawX.get();
    const current = smoothFlareX.get();
    const gap = target - current;
    if (Math.abs(gap) < 0.1) {
      if (gap !== 0) smoothFlareX.set(target);
      return;
    }
    const dt = Math.min(delta, 100) / 1000;
    smoothFlareX.set(current + gap * (1 - Math.exp(-FLARE_FOLLOW * dt)));
  });

  // Blend modes can't animate, so switching darken → screen at the halfway
  // line used to snap. Instead both versions are drawn and crossfaded.
  const fade = { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <motion.div
      className="absolute h-full flex items-center justify-center"
      // `left`, not a transform: a transform would isolate the images, and
      // their blend modes must mix with the footer behind them.
      style={{ width: `${finalWidth}px`, left: smoothFlareX, top: 0 }}
    >
      <motion.img
        src={imageSrc}
        alt=""
        aria-hidden
        style={{ mixBlendMode: "darken", filter: "blur(2px)" }}
        initial={false}
        // Once faded out it's hidden, so the browser stops repainting a
        // blended, blurred layer nobody can see every time the flare moves.
        animate={isPastHalfway ? { opacity: 0, transitionEnd: { visibility: "hidden" } } : { opacity: 0.4, visibility: "visible" }}
        transition={fade}
        className="absolute inset-x-0 w-full h-auto object-contain"
      />
      <motion.img
        src={imageSrc}
        alt="flare"
        style={{ mixBlendMode: "screen" }}
        initial={false}
        animate={isPastHalfway ? { opacity: 0.7, visibility: "visible" } : { opacity: 0, transitionEnd: { visibility: "hidden" } }}
        transition={fade}
        className="w-full h-auto object-contain"
      />
    </motion.div>
  );
};

const FooterTextColumn = ({ title, href, items, navButtonOverride }: any) => (
  <div
    className="flex flex-col lg:pl-4"
    style={{ width: "var(--footer-col-width)" }}
  >
    <div className="flex flex-col gap-2 lg:gap-[12px]">
      <Link href={href}>
        <h3 className="text-white text-[16px] font-normal tracking-[0.05em] hover:opacity-70 transition-opacity cursor-pointer">
          {title}
        </h3>
      </Link>

      <ul className="flex flex-col gap-1 lg:gap-3">
        {items.map((item: any) => (
          <li key={item.title}>
            {item.type === "button" ? (
              <Link
                href={navButtonOverride?.href ?? item.href}
                className="inline-block border border-white/40 text-white px-4 py-1.5 text-[13px] font-semibold hover:bg-white hover:text-black transition-colors"
              >
                {navButtonOverride?.label ?? item.title}
              </Link>
            ) : item.disabled ? (
              <span className="text-white text-[15px] font-normal tracking-[0.05em] opacity-40 cursor-not-allowed">
                {item.title}
              </span>
            ) : (
              <Link
                href={item.href}
                className="text-white text-[15px] font-normal tracking-[0.05em] opacity-90 hover:opacity-70 transition-opacity cursor-pointer"
              >
                {item.title}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  </div>
);

export default Footer;