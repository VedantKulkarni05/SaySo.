import { Icon } from "@/components/ui/icon";
import Image from "next/image";
import Link from "next/link";
import { Button, ButtonLink } from "@/components/ui/button";
import { heroContent } from "../content";

type HeroSectionProps = {
  /** Supply destinations only once their respective pages exist. */
  askHref?: string;
  eligibilityHref?: string;
  /** Link to the product preview, or the future Ask flow with a prefilled question. */
  suggestionHref?: string;
};

function SuggestedQuestion({ href }: { href?: string }) {
  const { suggestion } = heroContent;
  const actionClasses =
    "inline-flex w-fit items-center gap-2 rounded-control text-nav font-semibold text-accent";
  const action = (
    <>
      {suggestion.actionLabel} <Icon name="arrowRight" size={16} />
    </>
  );

  const SuggestionLink = href?.startsWith("/#") ? "a" : Link;

  return (
    <div className="relative z-10 hidden justify-end pt-20 lg:mt-auto lg:flex">
      <aside className="motion-suggested-question flex w-full max-w-94 flex-col gap-2.25 rounded-popover border border-border bg-surface p-5 text-left shadow-popover">
        <p className="text-label leading-4.5 font-medium text-muted">{suggestion.label}</p>
        <p className="text-question font-semibold text-foreground">{suggestion.question}</p>
        {href ? (
          <SuggestionLink
            href={href}
            className={`${actionClasses} hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}
          >
            {action}
          </SuggestionLink>
        ) : (
          <span
            role="link"
            aria-disabled="true"
            title="Ask SaySo is not available yet"
            className={`${actionClasses} cursor-not-allowed opacity-60`}
          >
            {action}
          </span>
        )}
      </aside>
    </div>
  );
}

/** The original Mumbai artwork is a desktop backdrop and a compact image below the CTAs. */
export function HeroSection({
  askHref,
  eligibilityHref,
  suggestionHref,
}: HeroSectionProps) {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative mx-3 flex flex-col items-center overflow-hidden pt-6 pb-4 md:mx-6 lg:w-[calc(100%-3rem)] lg:aspect-video lg:min-h-[48.9375rem] lg:items-stretch lg:rounded-hero lg:px-10 lg:pt-30.25 lg:pb-21"
    >
      <div
        aria-hidden="true"
        className="relative order-last mt-4 aspect-video w-full overflow-hidden rounded-popover lg:absolute lg:inset-0 lg:mt-0 lg:aspect-auto lg:rounded-none"
      >
        <Image
          src="/artwork/HalftoneMumbai.png"
          alt=""
          fill
          preload
          sizes="(min-width: 768px) calc(100vw - 48px), calc(100vw - 24px)"
          className="object-cover lg:object-left-bottom"
        />
        <div className="hero-readability-fade absolute inset-0 hidden lg:block" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-260 flex-col items-center px-3 text-center lg:px-0">
        <p className="text-label leading-4.75 font-semibold text-accent lg:text-nav lg:leading-5 lg:text-hero-foreground">
          {heroContent.coverage}
        </p>
        <h1
          id="hero-heading"
          className="mt-2.5 text-display-compact max-[360px]:text-[2.375rem] max-[360px]:leading-[2.625rem] font-bold text-foreground lg:mt-0 lg:text-display lg:text-hero-foreground"
        >
          {heroContent.heading}
          <span className="block font-editorial text-editorial-compact max-[360px]:text-[2rem] max-[360px]:leading-[2.5rem] font-normal text-accent italic lg:text-editorial lg:text-hero-foreground">
            {heroContent.emphasis}
          </span>
        </h1>
        <p className="mt-3 w-full px-1 text-body leading-6 text-muted lg:max-w-162.5 lg:px-0 lg:text-hero-description lg:leading-7.25 lg:font-medium lg:text-hero-foreground">
          {heroContent.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 lg:mt-6 lg:gap-3">
          {askHref ? (
            <ButtonLink href={askHref} className="whitespace-nowrap">
              {heroContent.askLabel} <Icon name="arrowRight" size={16} />
            </ButtonLink>
          ) : (
            <Button disabled title="Ask SaySo is not available yet" className="whitespace-nowrap">
              {heroContent.askLabel} <Icon name="arrowRight" size={16} />
            </Button>
          )}
          {eligibilityHref ? (
            <ButtonLink href={eligibilityHref} variant="secondary" className="whitespace-nowrap">
              {heroContent.eligibilityLabel}
            </ButtonLink>
          ) : (
            <Button disabled variant="secondary" title="Eligibility checking is not available yet" className="whitespace-nowrap">
              {heroContent.eligibilityLabel}
            </Button>
          )}
        </div>
      </div>

      <SuggestedQuestion href={suggestionHref} />
    </section>
  );
}
