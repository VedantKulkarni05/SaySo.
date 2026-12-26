import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import { QuestionSuggestion } from "@/components/ui/question-suggestion";
import { SourceCard } from "@/components/ui/source-card";
import { Benefits } from "@/features/schemes/components/benefits";
import { schemesHref } from "@/features/schemes/navigation";
import type { AskResult } from "@/lib/server/ask/handler";

import type { Locale } from "@/components/ui/language-switcher";
import { messages } from "./messages";

type Props = {
  result: AskResult;
  locale: Locale;
  choose?: (question: string, id?: string) => void;
  question: string;
};

export function ChatResponse({ result, choose, question, locale }: Props) {
  const copy = messages(locale);
  const sourceLabels = { label: copy.source, linkLabel: copy.portal, newTabLabel: copy.newTab };
  if (result.kind === "discover" || result.kind === "clarify") {
    const category = result.kind === "clarify" && !result.schemes.length;
    return (
      <>
        <h2 className="text-question font-bold">
          {result.kind === "discover" ? copy.discover
            : result.reason === "department" ? copy.department
            : category ? copy.category : copy.scheme}
        </h2>
        {result.kind === "discover" && <p>{copy.matches(result.schemes.length, result.total)}</p>}
        {category && <div className="flex flex-wrap gap-2">
          {copy.categories.map(text => <QuestionSuggestion key={text} disabled={!choose}
            onClick={() => choose?.(text)}>{text}</QuestionSuggestion>)}
          <ButtonLink href="/schemes?category=others" size="compact" variant="secondary">{copy.others}</ButtonLink>
        </div>}
        {result.schemes.map(({ id, source, department }) => (
          <button type="button" key={id} disabled={!choose} onClick={() => choose?.(
            result.kind === "clarify" && result.reason === "department" ? question : source.title, id)}
            className="flex w-full items-center justify-between gap-3 rounded-card border border-border p-4 text-left enabled:hover:bg-subtle disabled:text-muted">
            <span><span className="block font-semibold">{source.title}</span>
              <span className="text-label text-muted">{department}</span></span>
            <Icon name="arrowRight" className="text-accent" />
          </button>
        ))}
      </>
    );
  }

  const { scheme, missing } = result;
  return (
    <>
      {scheme && <h2 className="text-card-title font-bold tracking-tight">{scheme.source.title}</h2>}
      {result.kind === "unavailable" && result.reason !== "field" && (
        <>
          <p>{result.reason === "coverage" ? copy.coverage
            : result.reason === "selection" ? copy.selection : copy.unknown}</p>
          {result.url && <SourceCard {...sourceLabels} title="MahaDBT 2.0" description={copy.categories[2]} href={result.url} />}
          <ButtonLink href="/schemes" size="compact" variant="secondary">{copy.explore}</ButtonLink>
        </>
      )}
      {result.kind === "answer" && (
        <>
          {result.explanation ? <div>
            <p className="mb-1 text-caption font-semibold text-accent">{copy.ai} · {copy.fields[result.explanation.field]}</p>
            <p>{result.explanation.text}</p>
          </div> : !result.evidence.eligibility && !result.missing.length && <p className="text-label text-muted">{copy.fallback}{result.diagnostic && " (" + result.diagnostic + ")"}</p>}
          {locale !== "en" && <p className="text-label font-semibold text-muted">{copy.original} · MahaDBT 2.0</p>}
          {Object.entries(result.evidence).map(([key, value]) => key === "benefits" && Array.isArray(value)
            ? <Benefits key={key} benefits={value} heading={copy.fields.benefits} />
            : <section key={key} className="space-y-2">
              <h3 className="font-bold">{copy.fields[key]}</h3>
              {(Array.isArray(value) ? value : [value]).map((item, i) =>
                <p key={i} lang="en" className="whitespace-pre-line">{item}</p>)}
            </section>)}
        </>
      )}
      {!!missing?.length && <Notice variant="verification">
        {missing.map(field => copy.fields[field]).join(", ")} · {copy.missing}
      </Notice>}
      {scheme && (
        <>
          <Notice variant="verification">{copy.verify}</Notice>
          <SourceCard {...sourceLabels} variant="compact" title="MahaDBT 2.0" href={scheme.source.url}
            description={scheme.department + " · " + copy.retrieved + " " + new Date(scheme.source.retrievedOn).toLocaleDateString(locale + "-IN", { dateStyle: "long", timeZone: "UTC" })} />
          <div className="flex flex-wrap gap-2">
            <ButtonLink href={schemesHref({}, scheme.id)} size="compact" variant="secondary">{copy.view}</ButtonLink>
            {result.kind === "answer" && result.guide &&
              <ButtonLink href={"/eligibility?scheme=" + encodeURIComponent(scheme.id)} size="compact" variant="soft">
                {copy.check} <Icon name="arrowRight" />
              </ButtonLink>}
          </div>
        </>
      )}
    </>
  );
}
