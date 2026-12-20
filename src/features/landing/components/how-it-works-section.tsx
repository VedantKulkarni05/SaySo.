import { guideContent } from "../content";

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      data-scroll-target
      tabIndex={-1}
      aria-labelledby="guide-heading"
      className="mx-auto flex w-[calc(100%-3rem)] max-w-content flex-col gap-3.5 py-7 md:w-[calc(100%-6rem)] lg:gap-6.5 lg:py-19.5"
    >
      <h2 data-reveal="blur" id="guide-heading" className="text-guide-heading-compact font-bold lg:text-guide-heading">
        {guideContent.heading}
      </h2>
      <ol className="grid gap-3.5 lg:grid-cols-3 lg:gap-6">
        {guideContent.steps.map(({ title, description }, index) => (
          <li
            key={title}
            data-reveal="rise"
            className="flex min-w-0 items-start gap-3 rounded-card border border-border bg-surface px-4 py-3.5 lg:flex-col lg:rounded-popover lg:p-5"
          >
            <span aria-hidden="true" className="shrink-0 text-label font-bold text-accent lg:text-nav">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1 lg:gap-3">
              <h3 className="text-guide-step-compact font-bold lg:text-guide-step">{title}</h3>
              <p className="text-nav leading-5.5 text-muted lg:text-body lg:leading-6">{description}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
