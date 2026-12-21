import Hero from "@/components/home/Hero";
import WhatPOV from "@/components/home/WhatPOV";
import Theme from "@/components/home/Theme";
import Ecosystem from "@/components/home/Ecosystem";
import FeaturedDesigners from "@/components/home/Featured";
import ClientLogo from "@/components/home/ClientLogo";
import FeaturedStory from "@/components/home/FeaturedStory";
import CTAStrip from "@/components/common/CTAStrip";
import ScrollMaskText from "@/components/home/ScrollRevealText";
import HomeSponsors from "@/components/home/HomeSponsors";
import ShowDeckCTA from "@/components/common/ShowDeckCTA";
import DeferredRender from "@/components/common/DeferredRender";
import { getPageContent } from "@/lib/pageContentServer";
import { createServerClient } from "@/lib/supabase/server";
import { normalizeStudio } from "@/lib/studios";
import { normalizeDbBlog, type NormalizedBlog } from "@/lib/blog";
import { CORE_TILE_COUNT, type CoreMedia, type CoreTile } from "@/lib/homeContent";
import type { StudioItem } from "@/types";
import type { Metadata } from "next";
import JsonLd from "@/components/seo/JsonLd";
import { ALTERNATE_NAMES, DEFAULT_SHARE_IMAGE, EDITIONS, HOME_TITLE, NEXT_EDITION, pageMetadata, SEARCH_KEYWORDS, SITE_URL } from "@/lib/seo";

// Search-engine / AI text only — nothing here is shown on the page.
const HOME_DESCRIPTION =
  "Design POV is India's design, architecture and interiors exhibition at Jio World Convention Centre, Mumbai. 2–4 July 2027: brand stalls and pavilions, The Core architecture showcase, art installations and The Circle talks.";

export const metadata: Metadata = {
  ...pageMetadata({ title: HOME_TITLE, description: HOME_DESCRIPTION, path: "/" }),
  title: { absolute: HOME_TITLE },
  keywords: ["Design POV", ...ALTERNATE_NAMES, "Design POV 2027", ...SEARCH_KEYWORDS, "Jio World Convention Centre design event"],
};

// Design POV as a recurring event: every edition with dates and venue — the
// clearest signal that "Design POV" is an event company, not a design-thinking term.
const venue = {
  "@type": "Place",
  name: NEXT_EDITION.venueName,
  address: { "@type": "PostalAddress", addressLocality: "Mumbai", addressRegion: "Maharashtra", addressCountry: "IN" },
};
const organizer = { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: "Design POV", url: SITE_URL };
const EVENT_SERIES_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "EventSeries",
  "@id": `${SITE_URL}/#event-series`,
  name: "Design POV",
  alternateName: ALTERNATE_NAMES,
  description: HOME_DESCRIPTION,
  url: SITE_URL,
  image: [DEFAULT_SHARE_IMAGE],
  location: venue,
  organizer,
  eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
  subEvent: EDITIONS.map((e) => ({
    "@type": "Event",
    name: e.name,
    startDate: e.startDate,
    endDate: e.endDate,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: venue,
    organizer,
    image: [DEFAULT_SHARE_IMAGE],
    ...(e.status === "upcoming" ? { url: `${SITE_URL}${NEXT_EDITION.url}` } : {}),
  })),
};

// Saving a section in CMS → Home revalidates "/" immediately; this is only
// the fallback refresh interval.
export const revalidate = 3600;

/** Core Collective shows the studios of this edition (CMS → Studios). */
const CORE_EDITION = 2027;
const CORE_PAGE = "/edition-2027/core";
/** Of the grid's 9 tiles, this one is the large centre tile: it keeps the CMS video. */
const CENTRE_TILE = 2;

async function getCoreStudios(): Promise<StudioItem[]> {
  try {
    const { data } = await createServerClient()
      .from("studios")
      .select("*")
      .eq("active", true)
      .eq("edition", CORE_EDITION)
      .order("sort_order", { ascending: true });
    return (data ?? []).map(normalizeStudio).filter((s) => s.core_image);
  } catch (err) {
    console.error("[Home] Failed to fetch Core studios:", err);
    return [];
  }
}

function shuffled<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * The 9-tile grid from the edition's studios (their Core image only). The
 * studios are paired at random and each pair shares two tiles placed at
 * random: one shows A then B, the other B then A, and the grid swaps them
 * at the same moment. So every studio appears on two tiles, and no studio
 * is ever on screen twice. The centre tile keeps the CMS video. Each tile
 * links to the studio on the Core page. With fewer than 8 studios the CMS
 * tiles are used as they are.
 *
 * The draw is made when the page is generated: a new random order each time
 * the home page refreshes (hourly, or when a studio or home section is saved).
 */
function coreTilesFromStudios(studios: StudioItem[], cmsTiles: CoreTile[]): CoreTile[] {
  const studioTiles = CORE_TILE_COUNT - 1;
  if (studios.length < studioTiles) return cmsTiles;

  const toMedia = (s: StudioItem): CoreMedia => ({
    src: s.core_image,
    type: "image",
    name: s.label,
    link: `${CORE_PAGE}?designer=${s.id}`,
  });

  const picked = shuffled(studios).slice(0, studioTiles);
  const positions = shuffled(Array.from({ length: studioTiles }, (_, i) => i));
  const tiles: CoreTile[] = new Array(studioTiles);
  for (let p = 0; p < studioTiles; p += 2) {
    const [a, b] = [toMedia(picked[p]), toMedia(picked[p + 1])];
    tiles[positions[p]] = { media: [a, b] };
    tiles[positions[p + 1]] = { media: [b, a] };
  }

  const centre = cmsTiles[CENTRE_TILE];
  if (centre) tiles.splice(CENTRE_TILE, 0, { media: centre.media.map((m) => ({ ...m, link: CORE_PAGE })) });
  return tiles;
}

/** Published posts for the Magazine section: only the fields it shows, newest first. */
async function getMagazineBlogs(): Promise<NormalizedBlog[]> {
  try {
    const { data } = await createServerClient()
      .from("blogs")
      .select("id, title, slug, category, author, date, image, thumbnail, description, subtitle")
      .eq("status", "published")
      .order("created_at", { ascending: false });
    return (data ?? []).map(normalizeDbBlog);
  } catch (err) {
    console.error("[Home] Failed to fetch blogs:", err);
    return [];
  }
}

export default async function HomePage() {
  const [home, coreStudios, magazineBlogs] = await Promise.all([getPageContent("home"), getCoreStudios(), getMagazineBlogs()]);
  const coreTiles = coreTilesFromStudios(coreStudios, home.coreCollective.tiles);

  return (
    <>
      <JsonLd data={EVENT_SERIES_SCHEMA} />
      {home.hero.enabled && <Hero slides={home.hero.slides} />}
      {home.ctaStrip.enabled && (
        <DeferredRender minHeight="120px">
          <div className="w-full z-10 bg-white border-t border-b border-[#DFDFDF]">
            <CTAStrip
              title={home.ctaStrip.title}
              ctaLabel={home.ctaStrip.ctaLabel}
              ctaHref={home.ctaStrip.ctaHref}
              hoverBgColor="#000000"
              textColor="var(--primary-red)"
              hoverTextColor="var(--color-white)"
            />
          </div>
        </DeferredRender>
      )}
      {home.whatPov.enabled && <WhatPOV paragraphs={home.whatPov.paragraphs} items={home.whatPov.items} />}
      {home.theme.enabled && (
        <DeferredRender minHeight="720px">
          <Theme {...home.theme} />
        </DeferredRender>
      )}
      {home.brands.enabled && (
        <DeferredRender minHeight="180px">
          {/* Breathing room between Theme above and Ecosystem below (home only;
              Edition → Brands uses this component with its own spacing). */}
          <div className="py-10 md:py-14 lg:py-20">
            <ClientLogo headingMain={home.brands.headingMain} headingBold={home.brands.headingBold} />
          </div>
        </DeferredRender>
      )}
      {home.ecosystem.enabled && (
        <DeferredRender minHeight="620px">
          <Ecosystem heading={home.ecosystem.heading} items={home.ecosystem.items} />
        </DeferredRender>
      )}
      {home.intro.enabled && <ScrollMaskText {...home.intro} />}
      
      {home.coreCollective.enabled && (
        <DeferredRender minHeight="680px">
          <FeaturedDesigners heading={home.coreCollective.heading} tiles={coreTiles} />
        </DeferredRender>
      )}
      {home.partners.enabled && (
        <DeferredRender minHeight="320px">
          <HomeSponsors heading={home.partners.heading} />
        </DeferredRender>
      )}
      {home.magazine.enabled && (
        <DeferredRender minHeight="620px">
          <FeaturedStory heading={home.magazine.heading} blogs={magazineBlogs} />
        </DeferredRender>
      )}
      {/* <DeferredRender minHeight="220px"> */}
        <ShowDeckCTA />
      {/* </DeferredRender> */}
    </>
  );
}
