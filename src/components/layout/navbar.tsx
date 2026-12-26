import { Icon } from "@/components/ui/icon";
import Link from "next/link";
import { Button, ButtonLink } from "@/components/ui/button";
import { LanguageSwitcher, type Locale } from "@/components/ui/language-switcher";

const sections = [
  { id: "explore-schemes", label: "Explore schemes", compactLabel: "Explore" },
  { id: "how-it-works", label: "How it works" },
  { id: "sources", label: "Sources", compactLabel: "Sources" },
  { id: "faq", label: "FAQ", compactLabel: "FAQ" },
] as const;

export type LandingSection = (typeof sections)[number]["id"];

type NavbarProps = {
  locale?: Locale;
  localeHrefs?: Partial<Record<Locale, string>>;
  /** Only expose destinations that have already been implemented. */
  availableSections?: readonly LandingSection[];
  askHref?: string;
  schemePage?: boolean;
  className?: string;
};

const focusClasses =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function SectionLink({
  id,
  label,
  compact,
  available,
}: {
  id: LandingSection;
  label: string;
  compact?: boolean;
  available: boolean;
}) {
  const classes = compact
    ? "flex min-h-11 w-full items-center justify-center rounded-control bg-subtle px-2 py-3.5 text-center text-label leading-4.5 font-medium"
    : "inline-flex items-center rounded-control text-nav font-medium whitespace-nowrap";

  if (!available) {
    return (
      <span
        role="link"
        aria-disabled="true"
        title="This section is not available yet"
        className={`${classes} cursor-not-allowed text-muted`}
      >
        {label}
      </span>
    );
  }

  const linkClasses = `${classes} ${focusClasses} text-foreground transition-colors hover:text-accent motion-reduce:transition-none`;
  if (id === "explore-schemes") {
    return <Link href="/schemes" className={linkClasses}>{label}</Link>;
  }

  return (
    <a href={`/#${id}`} className={linkClasses}>
      {label}
    </a>
  );
}

/**
 * Landing-page header. The desktop design is a floating pill; on tablet and
 * mobile the compact language header and section shortcuts form two rows.
 */
export function Navbar({
  locale = "en",
  localeHrefs,
  availableSections = [],
  askHref,
  schemePage = false,
  className = "",
}: NavbarProps) {
  return (
    <header data-landing-header className={`sticky top-0 z-50 bg-background px-3 pt-3 pb-1.5 md:px-6 md:pt-6 lg:bg-transparent lg:pt-11 ${className}`}>
      <div className="mx-auto flex w-full max-w-navbar items-center justify-between gap-2 rounded-pill border border-border bg-surface py-2.5 pr-2.5 pl-4 max-[360px]:gap-1 max-[360px]:pl-3 lg:gap-4 lg:border-0 lg:py-2.25 lg:pr-3 lg:pl-6 lg:shadow-nav">
        <Link
          href="/#top"
          lang="en"
          aria-label="SaySo home"
          className={`shrink-0 rounded-control font-sans text-wordmark-compact font-bold whitespace-nowrap text-foreground lg:text-wordmark ${focusClasses}`}
        >
          SaySo<span className="tracking-wordmark-dot text-accent">.</span>
        </Link>

        <nav aria-label="Page sections" className="hidden lg:block">
          <ul className="flex items-center gap-6.25">
            {sections.map(({ id, label }) => (
              <li key={id}>
                <SectionLink
                  id={id}
                  label={label}
                  available={availableSections.includes(id)}
                />
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-3.5">
          <LanguageSwitcher locale={locale} hrefs={localeHrefs} />

          <div className="hidden lg:block">
            {askHref ? (
              <ButtonLink href={askHref} className="whitespace-nowrap">
                Ask SaySo <Icon name="arrowRight" size={16} />
              </ButtonLink>
            ) : (
              <Button
                disabled
                title="Ask SaySo is not available yet"
                className="whitespace-nowrap"
              >
                Ask SaySo <Icon name="arrowRight" size={16} />
              </Button>
            )}
          </div>
        </div>
      </div>

      <nav
        aria-label="Page sections"
        hidden={schemePage}
        className="mx-3 md:mx-6 lg:hidden"
      >
        <ul className="grid grid-cols-3">
          {sections.map((section) =>
            "compactLabel" in section ? (
              <li key={section.id} className="min-w-0">
                <SectionLink
                  id={section.id}
                  label={section.compactLabel}
                  compact
                  available={availableSections.includes(section.id)}
                />
              </li>
            ) : null,
          )}
        </ul>
      </nav>
    </header>
  );
}
