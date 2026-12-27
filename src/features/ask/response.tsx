import { Button, ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import { QuestionSuggestion } from "@/components/ui/question-suggestion";
import { FactEvidence, FactSource } from "@/components/ui/fact-evidence";
import { hasCaptureEvidence } from "@/features/eligibility/engine";
import { SourceCard } from "@/components/ui/source-card";
import { Benefits } from "@/features/schemes/components/benefits";
import { schemesHref } from "@/features/schemes/navigation";
import type { AskResult } from "@/lib/server/ask/handler";

import type { Locale } from "@/components/ui/language-switcher";
import { messages } from "./messages";

type Props = {
  result: AskResult;
  locale: Locale;
  explanationLocale?: Locale;
  start?: (id: string) => void;
  choose?: (question: string, id?: string) => void;
};

export function ChatResponse({ result, choose, locale, explanationLocale = locale, start }: Props) {
  const copy = messages(locale);
  const sourceLabels = { label: copy.source, linkLabel: copy.portal, newTabLabel: copy.newTab };
  if (result.kind === "discover" || result.kind === "clarify") {
    const category = result.kind === "clarify" && result.reason === "category";
    return (
      <>
        <h2 className="text-question font-bold">
          {result.kind === "discover" ? copy.discover
            : result.reason === "department" ? copy.department
            : category ? copy.category : copy.scheme}
        </h2>
        {result.kind === "discover" && <p>{result.study ? copy.studyExamples : copy.matches(result.schemes.length, result.total)}</p>}
        {!category && !result.schemes.length && <ButtonLink href="/schemes" size="compact" variant="secondary">{copy.explore}</ButtonLink>}
        {category && <div className="flex flex-wrap gap-2">
          {copy.categories.map(text => <QuestionSuggestion key={text} disabled={!choose}
            onClick={() => choose?.(text)}>{text}</QuestionSuggestion>)}
          <ButtonLink href="/schemes?category=others" size="compact" variant="secondary">{copy.others}</ButtonLink>
        </div>}
        {result.schemes.map(({ id, source, department, reason, reasonField }, index) => (
          <div key={id} className="rounded-card border border-border">
            <button type="button" disabled={!choose} onClick={() => choose?.(source.title, id)}
              className="flex w-full items-center justify-between gap-3 rounded-card p-4 text-left enabled:hover:bg-subtle disabled:text-muted">
              <span lang="en"><span className="block font-semibold">{index + 1}. {source.title}</span>
                <span className="text-label text-muted">{department}</span>
                {reason && <span className="mt-2 block text-nav">“{reason}”</span>}
              </span>
              <Icon name="arrowRight" className="shrink-0 text-accent" />
            </button>
            {reason && reasonField && <div className="border-t border-border px-4 py-2">
              <FactSource source={source} field={copy.fields[reasonField]} locale={locale}
                captureChecked={hasCaptureEvidence(id, source, reasonField)} />
            </div>}
          </div>
        ))}
      </>
    );
  }

  const { scheme, missing } = result;
  return (
    <>
      {scheme && <h2 lang="en" className="text-card-title font-bold tracking-tight">{scheme.source.title}</h2>}
      {result.kind === "unavailable" && result.reason !== "field" && (
        <>
          <p>{result.reason === "coverage" ? copy.coverage
            : result.reason === "selection" ? copy.selection : result.reason === "offTopic" ? copy.offTopic : copy.unknown}</p>
          {result.url && <SourceCard {...sourceLabels} title="MahaDBT 2.0" description={copy.categories[2]} href={result.url} />}
          <ButtonLink href="/schemes" size="compact" variant="secondary">{copy.explore}</ButtonLink>
        </>
      )}
      {result.kind === "answer" && (
        <>
          {result.explanation ? <div>
            <p className="mb-1 text-caption font-semibold text-accent">{copy.ai} · {copy.fields[result.explanation.field]}</p>
            <p lang={explanationLocale} className="mb-3">{result.explanation.text}</p>
            <FactEvidence source={result.scheme.source} field={copy.fields[result.explanation.field]} quote={result.explanation.quote}
              captureChecked={hasCaptureEvidence(result.scheme.id, result.scheme.source, result.explanation.field)} locale={locale} />
          </div> : null}
          {locale !== "en" && <p className="text-label font-semibold text-muted">{copy.original} · MahaDBT 2.0</p>}
          {Object.entries(result.evidence).map(([key, value]) => {
            const items = Array.isArray(value) ? value : [value];
            const evidence = key === "benefits"
              ? <Benefits locale={locale} headingLevel={3} benefits={items} heading={copy.fields.benefits} />
              : <section className="space-y-2">
                  <h3 className="font-bold">{copy.fields[key]}</h3>
                  {items.length === 1 ? <p lang="en" className="whitespace-pre-line">{items[0]}</p>
                    : <ul lang="en" className="list-disc space-y-2 pl-5 marker:text-accent">
                        {items.map((item, i) => <li key={i} className="whitespace-pre-line">{item}</li>)}
                      </ul>}
                </section>;
            const cited = <div className="space-y-3">
              {evidence}
              <FactSource source={result.scheme.source} field={copy.fields[key]} locale={locale}
                captureChecked={hasCaptureEvidence(result.scheme.id, result.scheme.source, key)} />
            </div>;
            if (result.explanation?.field === key) return (
              <details key={key} className="rounded-card border border-border px-4 pb-2">
                <summary className="cursor-pointer py-3 font-semibold text-accent">{copy.more} · {copy.fields[key]}</summary>
                {cited}
              </details>
            );
            return <div key={key}>{cited}</div>;
          })}
        </>
      )}
      {!!missing?.length && <Notice variant="verification">
        {missing.map(field => copy.fields[field]).join(", ")} · {copy.missing}
      </Notice>}
      {scheme && (
        <>
          {result.kind === "answer" && result.evidence.eligibility && !result.guide &&
            <Notice>{copy.noGuideAvailable}</Notice>}
          <p className="text-label text-muted">{copy.verify}</p>
          <SourceCard {...sourceLabels} variant="compact" title="MahaDBT 2.0" href={scheme.source.url}
            description={scheme.department + " · " + copy.retrieved + " " + new Date(scheme.source.retrievedOn).toLocaleDateString(locale + "-IN", { dateStyle: "long", timeZone: "UTC" })} />
          <div className="flex flex-wrap gap-2">
            {result.kind === "answer" && result.guide && start
              ? <Button size="compact" onClick={() => start(scheme.id)}>{copy.check} <Icon name="arrowRight" /></Button>
              : <ButtonLink href={schemesHref({}, scheme.id)} size="compact" variant="secondary">{copy.view}</ButtonLink>}
          </div>
        </>
      )}
    </>
  );
}
