"use client";

import React, { useState, useRef, useEffect } from "react";
import { X } from "lucide-react";

interface NavProps {
  activeCategory: string;
  setActiveCategory: (val: string) => void;
}

// Category tabs. "Recent" shows every post and project. "Submit" isn't a category: it's the
// black button on the right (SUBMIT below).
const navItems = [
  { label: "Recent" },
  { label: "POV Blogs" },
  { label: "Art" },
  { label: "Design" },
  { label: "Spotlight" },
  { label: "Project" },
];
const SUBMIT = "Submit";

export default function MagazineNav({ activeCategory, setActiveCategory }: NavProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [sliderStyle, setSliderStyle] = useState({ left: 0, width: 0 });
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const submitOpen = activeCategory === SUBMIT;

  const updateSlider = (index: number | null) => {
    // We only update the position if the index is valid and not the first item (Recent)
    if (index !== null && index !== 0 && itemRefs.current[index]) {
      const element = itemRefs.current[index];
      if (element) {
        setSliderStyle({
          left: element.offsetLeft,
          width: element.offsetWidth,
        });
      }
    } else {
      // If index is null or "Recent", we reset width to 0 to hide it effectively
      setSliderStyle((prev) => ({ ...prev, width: 0 }));
    }
  };

  // Effect to update slider position when activeCategory changes 
  // (This keeps the position data ready, but opacity handles visibility)
  useEffect(() => {
    const activeIdx = navItems.findIndex(item => item.label === activeCategory);
    updateSlider(activeIdx);
  }, [activeCategory]);

  return (
    <nav 
      className="w-full h-full bg-white border border-[#DDDDDD] flex items-center justify-start overflow-x-auto no-scrollbar px-6 lg:px-10">
      <div
        className="relative flex items-center gap-[10px] min-w-max w-full"
        onMouseLeave={() => {
          setHoveredIndex(null);
          // Optional: also call updateSlider(null) if you want it to shrink immediately
          updateSlider(null); 
        }}
      >
        
        {/* ✅ THE SLIDING RED UNDERLINE */}
        <div 
          className="absolute bottom-[-1px] h-[2px] bg-[#E02914] transition-all duration-500 ease-in-out pointer-events-none z-20"
          style={{
            left: `${sliderStyle.left}px`,
            width: `${sliderStyle.width}px`,
            // CHANGE: Underline is ONLY visible if hoveredIndex is not null and not the first item
            opacity: (hoveredIndex !== null && hoveredIndex !== 0) ? 1 : 0
          }}
        />

        {navItems.map((item, index) => {
          const isActive = activeCategory === item.label;
          const isFirst = index === 0;
          const isHovered = hoveredIndex === index;

          return (
            <button
              key={item.label}
              ref={(el) => { itemRefs.current[index] = el; }}
              onMouseEnter={() => {
                setHoveredIndex(index);
                updateSlider(index);
              }}
              onClick={() => setActiveCategory(item.label)}
              aria-pressed={isActive}
              className={`
                relative flex items-center justify-center transition-colors duration-300
                font-['Montserrat'] text-[16px] leading-[24px] outline-none cursor-pointer
                ${isFirst ? "py-[15px] pr-[28px] border-r border-[#DDDDDD] font-normal" : "px-[30px] py-[15px] font-normal"}
                ${(isHovered || isActive) ? "text-primary-red font-semibold opacity-100" : "text-black"}
              `}
            >
              {item.label}
            </button>
          );
        })}

        {/* Submit: pushed to the right end, as a black button. While the form
            is open it shows a close icon, and a second click closes the form
            (back to "Recent"). */}
        <button
          type="button"
          onMouseEnter={() => { setHoveredIndex(null); updateSlider(null); }}
          onClick={() => setActiveCategory(submitOpen ? "Recent" : SUBMIT)}
          aria-expanded={submitOpen}
          aria-label={submitOpen ? "Close submission form" : undefined}
          className={`ml-auto shrink-0 inline-flex items-center gap-2 font-['Montserrat'] text-[15px] leading-[24px] font-medium px-7 py-2 text-white outline-none cursor-pointer transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-black ${
            submitOpen ? "bg-[#E02914] hover:bg-[#c2230f]" : "bg-black hover:bg-neutral-800"
          }`}
        >

          { submitOpen ? <X size={16} strokeWidth={2.25} aria-hidden /> :SUBMIT}
        </button>
      </div>
    </nav>
  );
}