import { Footer } from "@/components/layout/footer";
import { Navbar, type LandingSection } from "@/components/layout/navbar";
import { CategoriesSection } from "@/features/landing/components/categories-section";
import { ProductPreview } from "@/features/landing/components/product-preview";
import { CoverageStrip } from "@/features/landing/components/coverage-strip";
import { HeroSection } from "@/features/landing/components/hero-section";
import { HowItWorksSection } from "@/features/landing/components/how-it-works-section";
import { SourcesSection } from "@/features/landing/components/sources-section";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { LandingMotion } from "@/features/landing/components/landing-motion";
import { FaqSection } from "@/features/landing/components/faq-section";

const availableSections: readonly LandingSection[] = ["explore-schemes", "how-it-works", "sources", "faq"];

export default function Home() {
  return (
    <div id="top" data-scroll-target tabIndex={-1} className="min-h-dvh lg:grid lg:grid-cols-1">
      <SmoothScroll />
      <LandingMotion />
      <a href="#main-content" className="skip-link rounded-control bg-primary px-4 py-3 text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
        Skip to main content
      </a>
      {/* On desktop, the sticky header shares the content grid cell so it floats over the hero. */}
      <Navbar askHref="/ask" availableSections={availableSections} className="lg:col-start-1 lg:row-start-1 lg:self-start" />
      <div className="min-w-0 lg:col-start-1 lg:row-start-1">
        <main id="main-content" data-scroll-target tabIndex={-1} className="min-w-0 lg:pt-6">
          <HeroSection askHref="/ask" eligibilityHref="/eligibility" suggestionHref="/ask?starter=discovery" />
          <CoverageStrip />
          <CategoriesSection />
          <ProductPreview />
          <HowItWorksSection />
          <SourcesSection />
          <FaqSection />
        </main>
        <Footer askHref="/ask" availableSections={availableSections} artworkSrc="/artwork/HalftoneTajmahal.png" />
      </div>
    </div>
  );
}
