import { Icon } from "@/components/ui/icon";
import Image from "next/image";
import Link from "next/link";
import { Button, ButtonLink } from "@/components/ui/button";
import type { LandingSection } from "@/components/layout/navbar";

const officialPortal = "https://mahadbt2.maharashtra.gov.in/";

type FooterProps = {
  availableSections?: readonly LandingSection[];
  askHref?: string;
  /** Original decorative artwork. Omit to preserve the empty artwork slot. */
  artworkSrc?: string;
};

type FooterItem = {
  label: string;
  href?: string;
  external?: boolean;
  backToTop?: boolean;
};

const linkClasses =
  "block rounded-control py-2.5 text-body lg:py-0.75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function FooterLink({ label, href, external, backToTop }: FooterItem) {
  if (!href) {
    return (
      <span role="link" aria-disabled="true" className={`${linkClasses} cursor-not-allowed text-muted`}>
        {label}
      </span>
    );
  }

  const classes = `${linkClasses} text-foreground hover:text-accent`;
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
      {label} <Icon name="externalLink" size={16} className="inline-block align-middle" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  ) : href.startsWith("/#") ? (
    <a href={href} className={classes}>
      {label} {backToTop && <Icon name="arrowUp" size={16} className="inline-block align-middle" />}
    </a>
  ) : (
    <Link href={href} className={classes}>{label}</Link>
  );
}

export function Footer({
  availableSections = [],
  askHref,
  artworkSrc,
}: FooterProps) {
  const sectionHref = (id: LandingSection) =>
    availableSections.includes(id) ? `/#${id}` : undefined;

  const groups: { title: string; items: FooterItem[] }[] = [
    {
      title: "Explore",
      items: [
        { label: "Ask SaySo", href: askHref },
        { label: "Explore schemes", href: sectionHref("explore-schemes") },
        { label: "How it works", href: sectionHref("how-it-works") },
      ],
    },
    {
      title: "Learn",
      items: [
        { label: "Sources", href: sectionHref("sources") },
        { label: "FAQ", href: sectionHref("faq") },
        { label: "Back to top", href: "/#top", backToTop: true },
      ],
    },
    {
      title: "Official source",
      items: [{ label: "MahaDBT 2.0", href: officialPortal, external: true }],
    },
  ];

  return (
    <footer className="mx-3 mb-3 overflow-hidden rounded-panel bg-subtle pt-7 md:mx-6 md:mb-6 lg:pt-10">
      <div className="mx-auto flex w-full max-w-250 flex-col items-center px-3 text-center">
        <h2 data-reveal="blur" className="font-bold text-footer-heading-compact lg:text-footer-heading">
          A little clarity can
          <span className="block font-editorial text-footer-accent-compact font-normal text-accent italic lg:text-footer-accent">
            change everything.
          </span>
        </h2>
        <p className="mt-2.5 max-w-162.5 px-2 text-body leading-6 lg:text-body-lg lg:leading-6.75 lg:font-medium">
          Explore government schemes and benefits with SaySo.
        </p>
        <div className="mt-3">
          {askHref ? (
            <ButtonLink href={askHref}>Ask SaySo <Icon name="arrowRight" size={16} /></ButtonLink>
          ) : (
            <Button disabled>Ask SaySo <Icon name="arrowRight" size={16} /></Button>
          )}
        </div>
      </div>

      <div className="mx-auto flex max-w-content flex-col gap-4 px-9 pt-6 pb-4 md:px-12 lg:px-10 lg:pt-8 lg:pb-4.5">
        <div className="flex flex-col gap-5 lg:flex-row lg:gap-6">
          <div className="flex flex-col gap-2.5 lg:w-[34%] lg:shrink-0">
            <Link
              href="/#top"
              className="w-fit rounded-control text-3xl leading-[1.42] font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:text-4xl"
              aria-label="SaySo home"
            >
              SaySo.
            </Link>
            <p className="text-body-emphasis font-medium text-muted lg:text-brand-purpose">
              Government schemes, made understandable.
            </p>
          </div>
          <nav aria-label="Footer navigation" className="grid min-w-0 flex-1 grid-cols-2 items-start gap-4 lg:grid-cols-3 lg:gap-6.5">
            {groups.map(({ title, items }, index) => (
              <div key={title} className={index === 2 ? "col-span-2 lg:col-span-1" : ""}>
                <h3 className="mb-3 text-nav font-bold text-accent">{title}</h3>
                <ul className="flex flex-col gap-3">
                  {items.map((item) => (
                    <li key={item.label}><FooterLink {...item} /></li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <p className="border-t border-border pt-4 text-label leading-[1.42] text-muted">
          Independent information guide · Not a government service. Verify requirements and apply on the official portal.
        </p>
      </div>

      <div className="relative h-47.5 overflow-hidden md:h-75 lg:h-97.5" aria-hidden="true">
        {artworkSrc && (
          <>
            <div className="absolute bottom-0 w-full aspect-video lg:aspect-[1392/676]">
              <Image src={artworkSrc} alt="" fill loading="lazy" sizes="(min-width: 768px) calc(100vw - 48px), calc(100vw - 24px)" className="object-cover" />
            </div>
            <div className="absolute inset-0 footer-artwork-fade" />
          </>
        )}
      </div>
    </footer>
  );
}
