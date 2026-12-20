import { Fragment } from "react";
import { coverageContent } from "../content";

/** Phase-one geographic scope and target language coverage, not scheme statistics. */
export function CoverageStrip() {
  return (
    <div className="mx-auto flex w-[calc(100%-3rem)] max-w-content flex-col items-center gap-3 border-b border-border py-3 text-center text-label leading-[1.42] md:w-[calc(100%-6rem)] lg:flex-row lg:justify-between lg:py-6 lg:text-left">
      <p className="font-semibold lg:text-body">{coverageContent.summary}</p>
      <p className="font-medium text-muted lg:text-nav lg:leading-[1.42]">
        <span className="sr-only">Target language coverage: </span>
        {coverageContent.languages.map(({ locale, label }, index) => (
          <Fragment key={locale}>
            {index > 0 && <span aria-hidden="true"> · </span>}
            <span lang={locale}>{label}</span>
          </Fragment>
        ))}
      </p>
    </div>
  );
}
