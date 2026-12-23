import { cdn } from "@/lib/cdn";

// --- Types ---
export type SubLink = {
  label: string;
  href: string;
  type?: "button";
  disabled?: boolean;
};

export type SubmenuContent = {
  mainHref: string;
  video?: string;
  image?: string;
  filetype?: "video" | "image" | "none";
  col1Title?: string;
  col1Links?: SubLink[];
  col2Title?: string;
  col2Links?: SubLink[];
};

// --- Navigation Data ---
// OPTIMISATION: Items with no submenu content (About, Collaborate, Gallery)
// are marked filetype:"none" so the submenu panel is never triggered for them.
// Only "2026 Edition", "2027 Edition" and "Ecosystem" have submenus — matching the component logic.
export const NAV_DATA: Record<string, SubmenuContent> = {
  About: {
    mainHref: "/about",
    filetype: "none",
  },
  Ecosystem: {
    mainHref: "/ecosystem",
    // OPTIMISATION: Use a smaller/optimised image here if possible.
    // The submenu image is 60% wide on desktop — a 800px wide image is plenty.
    image: cdn("/temp/home/theme/WEBSITE_THEME BANNER_1.jpg.jpeg"),
    filetype: "image",
    col1Links: [
      { label: "Circle",  href: "/edition/schedule" },
      { label: "Elevate", href: "/ecosystem/elevate" },
      { label: "Objects", href: "/ecosystem/objects" },
      { label: "Magazine", href: "/magazine" },
      { label: "Contact", href: "/contact" },
    ],
  },
  "2026 Edition": {
    mainHref: "/edition",
    image: cdn("/qr/Ticket-2027.png"),
    filetype: "image",
    col1Links: [
      { label: "Theme",    href: "/edition/theme" },
      { label: "Brands",   href: "/edition/brands" },
      { label: "Core",     href: "/edition/core" },
      { label: "Schedule", href: "/edition/schedule" },
      { label: "Contact",  href: "/contact" },
      { label: "2027",     href: "/collaborate", type: "button" },
    ],
  },
  "2027 Edition": {
    mainHref: "/edition-2027/theme",
    // Served from /public, not the CDN.
    image: "/edition-2027-1.jpeg",
    filetype: "image",
    col1Links: [
      { label: "Theme",    href: "/edition-2027/theme" },
      // { label: "Brands",   href: "/edition-2027/brands",   disabled: true },
      { label: "Core",     href: "/edition-2027/core" },
      // { label: "Schedule", href: "/edition-2027/schedule", disabled: true },
    ],
  },
  Collaborate: {
    mainHref: "/collaborate",
    filetype: "none",
    col1Title: "Partnerships",
    col1Links: [
      { label: "Brands",   href: "/collaborate/brands" },
      { label: "Agencies", href: "/collaborate/agencies" },
      { label: "Creators", href: "/collaborate/creators" },
    ],
    col2Title: "Opportunities",
    col2Links: [
      { label: "Sponsorship", href: "/collaborate/sponsorship" },
      { label: "Exhibit",     href: "/collaborate/exhibit" },
      { label: "Press Kit",   href: "/collaborate/press" },
    ],
  },
  // Magazine now sits under Ecosystem (in its submenu above), not in the top bar.
  Gallery: {
    mainHref: "/gallery",
    filetype: "none",
  },
};

// Derived list of labels in insertion order
export const NAV_LABELS = Object.keys(NAV_DATA);

// Labels that actually have a submenu panel
export const SUBMENU_LABELS = NAV_LABELS.filter(
  (label) => NAV_DATA[label].filetype !== "none"
);