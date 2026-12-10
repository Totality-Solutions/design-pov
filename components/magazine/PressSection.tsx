"use client";

import React, { useEffect, useState } from "react";
import SectionHeading from "../common/SectionHeading";
import BlogsCarousel from "../common/BlogsCarousel";
import MagazineNav from "./MagazineNav";
import SubmissionForm from "./SubmissionForm";
import { NormalizedBlog } from "@/lib/blog";
import ProjectsCarousel from "./projects/ProjectsCarousel";
import type { Project } from "@/lib/projects";

export default function PressSection({ allBlogs, projects = [] }: { allBlogs?: NormalizedBlog[]; projects?: Project[] }) {
  const [isHovered, setIsHovered] = useState(false);
  const [activeCategory, setActiveCategory] = useState("All");

  // While the "View all" grid is open, the tabs stay pinned just under the
  // site header, so another category is one click away anywhere in the grid.
  const [gridOpen, setGridOpen] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(0);
  useEffect(() => {
    if (!gridOpen) return;
    const header = document.querySelector("header");
    const measure = () => setHeaderHeight(header?.getBoundingClientRect().height ?? 0);
    measure();
    // The header changes size (and becomes fixed) as the page scrolls.
    const ro = header ? new ResizeObserver(measure) : null;
    if (header) ro?.observe(header);
    window.addEventListener("scroll", measure, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener("scroll", measure);
    };
  }, [gridOpen]);

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="bg-white"
    >
      <SectionHeading
        titleMain={activeCategory === "Submit" ? "Collaborate" : "Latest"}
        isSectionHovered={isHovered}
      />

      <div
        className={gridOpen ? "sticky z-30 bg-white" : undefined}
        style={gridOpen ? { top: headerHeight } : undefined}
      >
        <MagazineNav
          activeCategory={activeCategory}
          setActiveCategory={setActiveCategory}
        />
      </div>

      <div className="w-full">
        {activeCategory === "Submit" ? (
          <SubmissionForm />
        ) : activeCategory === "Project" ? (
          <ProjectsCarousel projects={projects} />
        ) : (
          <BlogsCarousel filter={activeCategory} allBlogs={allBlogs} onViewAllChange={setGridOpen} />
        )}
      </div>
    </div>
  );
}
