"use client";

import { useEffect } from "react";
import type Lenis from "lenis";

/**
 * Enhances native scrolling after hydration. No wrapper or transformed scroll
 * container, so sticky navigation, browser zoom and Server Components still work.
 */
export function SmoothScroll() {
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let instance: Lenis | undefined;
    let disposed = false;

    async function syncPreference() {
      if (preference.matches) {
        instance?.destroy();
        instance = undefined;
        return;
      }

      try {
        const { default: Lenis } = await import("lenis");
        if (disposed || preference.matches || instance) return;

        instance = new Lenis({
          autoRaf: true,
          lerp: 0.12,
          smoothWheel: true,
          syncTouch: false,
          smoothKeyboard: false,
          respectReducedMotion: true,
          autoToggle: true,
          stopInertiaOnNavigate: true,
        });
      } catch (error) {
        // The native CSS scrolling fallback remains usable if the chunk fails.
        console.warn("Could not initialize smooth scrolling.", error);
      }
    }

    function handleAnchor(event: MouseEvent) {
      if (
        !instance ||
        preference.matches ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        !(event.target instanceof Element)
      ) return;

      const anchor = event.target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute("download")) return;
      if (anchor.target && anchor.target !== "_self") return;

      const url = new URL(anchor.href, window.location.href);
      if (
        url.origin !== window.location.origin ||
        url.pathname !== window.location.pathname ||
        url.search !== window.location.search ||
        !url.hash
      ) return;

      let id: string;
      try {
        id = decodeURIComponent(url.hash.slice(1));
      } catch {
        return;
      }
      const target = document.getElementById(id);
      if (!target || !target.hasAttribute("data-scroll-target")) return;

      // Handle same-document anchors before Next Link starts a second scroll.
      // Preserve the fragment and browser history, and move keyboard focus.
      event.preventDefault();
      if (window.location.hash !== url.hash) window.history.pushState(null, "", url.hash);
      target.focus({ preventScroll: true });
      instance.scrollTo(id === "top" ? 0 : target);
    }

    function resetInertia() {
      instance?.reset();
    }

    document.addEventListener("click", handleAnchor, true);
    window.addEventListener("popstate", resetInertia);
    window.addEventListener("hashchange", resetInertia);
    preference.addEventListener("change", syncPreference);
    void syncPreference();

    return () => {
      disposed = true;
      document.removeEventListener("click", handleAnchor, true);
      window.removeEventListener("popstate", resetInertia);
      window.removeEventListener("hashchange", resetInertia);
      preference.removeEventListener("change", syncPreference);
      instance?.destroy();
    };
  }, []);

  return null;
}
