"use client";

import { useEffect } from "react";

/** Observe below-fold content once; the initial/server render is always visible. */
export function LandingMotion() {
  useEffect(() => {
    const root = document.getElementById("top");
    const header = root?.querySelector<HTMLElement>("[data-landing-header]");
    if (!root) return;

    let resizeObserver: ResizeObserver | undefined;
    if (header) {
      const measure = () => root.style.setProperty("--landing-header-height", `${header.getBoundingClientRect().height}px`);
      measure();
      if ("ResizeObserver" in window) {
        resizeObserver = new ResizeObserver(measure);
        resizeObserver.observe(header);
      }
    }

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const targets = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    let observer: IntersectionObserver | undefined;

    function updateMotion() {
      observer?.disconnect();
      if (preference.matches || !("IntersectionObserver" in window)) return;

      observer = new IntersectionObserver((entries, currentObserver) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          currentObserver.unobserve(entry.target);
          entry.target.setAttribute("data-revealed", "");
        }
      }, { rootMargin: "0px 0px 40px 0px", threshold: 0.05 });

      for (const target of targets) {
        if (target.hasAttribute("data-revealed")) continue;
        // Don't replay entrance animations on content already visible or passed.
        if (target.getBoundingClientRect().top > window.innerHeight + 40) observer.observe(target);
      }
    }

    updateMotion();
    preference.addEventListener("change", updateMotion);

    return () => {
      preference.removeEventListener("change", updateMotion);
      observer?.disconnect();
      resizeObserver?.disconnect();
      root.style.removeProperty("--landing-header-height");
    };
  }, []);

  return null;
}
