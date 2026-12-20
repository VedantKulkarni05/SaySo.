import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { sourcesContent } from "../content";

/** Landing-specific source proof; individual scheme citations use SourceCard. */
export function SourcesSection() {
  const { heading, description, reminder, source } = sourcesContent;

  return (
    <section
      id="sources"
      data-scroll-target
      tabIndex={-1}
      aria-labelledby="sources-heading"
      className="mx-auto flex w-[calc(100%-3rem)] max-w-content flex-col items-start gap-6 rounded-dialog bg-subtle p-5.5 md:w-[calc(100%-6rem)] lg:grid lg:grid-cols-[minmax(0,574fr)_minmax(0,556fr)] lg:gap-10.5 lg:p-9.5"
    >
      <div className="flex min-w-0 flex-col gap-4">
        <h2 data-reveal="blur" id="sources-heading" className="text-source-heading-compact font-bold lg:text-source-heading">
          {heading}
        </h2>
        <p className="text-body lg:text-body-lg">{description}</p>
        <p className="text-nav leading-[1.42] font-medium text-muted">{reminder}</p>
      </div>
      <div data-reveal="rise" className="flex w-full min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5">
        <p className="text-label font-semibold text-success">{source.authority}</p>
        <h3 className="text-3xl leading-[1.42] font-bold">{source.title}</h3>
        <p className="text-body text-muted">{source.description}</p>
        <p className="text-label font-medium [overflow-wrap:anywhere] text-success">{source.domain}</p>
        <hr className="border-0 border-t border-border" />
        <p className="text-body font-semibold">{source.evidenceHeading}</p>
        <ul className="flex list-inside list-disc flex-col gap-4 text-nav leading-[1.42] text-muted">
          {source.evidence.map((item) => <li key={item}>{item}</li>)}
        </ul>
        <ButtonLink href={source.href} target="_blank" rel="noopener noreferrer" size="compact" className="w-full">
          {source.actionLabel} <Icon name="externalLink" size={16} />
          <span className="sr-only"> (opens in a new tab)</span>
        </ButtonLink>
      </div>
    </section>
  );
}
