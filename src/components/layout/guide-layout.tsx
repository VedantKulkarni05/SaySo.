import Link from "next/link";
import type { ReactNode } from "react";
import { Navbar } from "@/components/layout/navbar";
import { SmoothScroll } from "@/components/motion/smooth-scroll";

export function GuideLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SmoothScroll />
      <a href="#main-content" className="skip-link rounded-control bg-primary px-4 py-3 text-white">
        Skip to main content
      </a>
      <Navbar askHref="/ask" schemePage availableSections={["explore-schemes", "how-it-works", "sources", "faq"]} />
      <div className="px-5 md:px-6 lg:px-10 [&_:focus-visible]:scroll-mt-36 [&_:focus-visible]:outline-accent">
        <main data-scroll-target id="main-content" tabIndex={-1} className="mx-auto max-w-navbar py-7 wrap-anywhere md:py-10">
          {children}
        </main>
        <footer className="mx-auto flex max-w-navbar flex-wrap items-center justify-between gap-3 border-t border-border pt-6 pb-12">
          <Link href="/" className="text-xl font-bold tracking-tight">SaySo.</Link>
          <span className="text-caption text-muted md:text-nav">Independent guide · MahaDBT 2.0</span>
        </footer>
      </div>
    </>
  );
}
