"use client";

import React from "react";
import { Container } from "@/components/common/Container";
import { DEFAULT_ELEVATE } from "@/lib/elevateContent";

// Intro paragraphs, shown as they are (no scroll animation).
const ElevateHero = ({ paragraphs = DEFAULT_ELEVATE.intro.paragraphs }: { paragraphs?: string[] }) => {
  return (
    <Container>
      {/* Phone: justified text, as before. Tablet/desktop: centred, larger type. */}
      <section className="relative w-full py-16 px-6 md:py-24 md:px-10 lg:py-32">
        <div className="pt-15 md:pt-0 px-6 md:px-0 text-center">
          <div className="max-w-5xl md:max-w-none mx-auto space-y-10 md:space-y-4">
            {paragraphs.map((text, i) => (
              <p
                key={i}
                className="text-h3-mobile md:text-h3-tab lg:text-h3 font-medium leading-[1.3] md:tracking-[-0.02em] text-justify md:text-center text-neutral-900 md:text-black pb-4 md:pb-0 last:pb-0 m-0"
              >
                {text}
              </p>
            ))}
          </div>
        </div>
      </section>
    </Container>
  );
};

export default ElevateHero;