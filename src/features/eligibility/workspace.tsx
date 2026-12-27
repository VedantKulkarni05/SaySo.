"use client";

import { useState } from "react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { LanguageSwitcher, type Locale } from "@/components/ui/language-switcher";
import { eligibilityHref, hasEligibilityGuide, listEligibilityPilots } from "./engine";
import { Questionnaire } from "./questionnaire";
import { eligibilityMessages } from "./messages.mjs";
import { schemesHref } from "@/features/schemes/navigation";
import type { Scheme } from "@/features/schemes";

type RecordSummary = Pick<Scheme, "id" | "source" | "eligibility">;

export function EligibilityWorkspace({ record, invalid, initialLocale }: {
  record?: RecordSummary;
  invalid: boolean;
  initialLocale: Locale;
}) {
  const [locale, setLocale] = useState(initialLocale);
  const copy = eligibilityMessages(locale);
  const language = <LanguageSwitcher locale={locale} onChange={setLocale} label={copy.language} />;
  const chooser = locale === "en" ? "/eligibility" : "/eligibility?lang=" + locale;
  if (!record) {
    const pilots = listEligibilityPilots();
    return (
      <section lang={locale} className="mx-auto max-w-3xl space-y-6 py-5 md:py-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-editorial-compact font-bold tracking-tight md:text-6xl">
            {locale === "en" ? <>Check <em className="font-editorial font-normal text-accent">eligibility</em></> : copy.heading}
          </h1>
          {language}
        </div>
        {invalid && <p role="alert" className="font-semibold text-accent">{copy.invalid}</p>}
        <p className="text-body-lg text-muted">{copy.choose(pilots.length)}</p>
        <ul className="space-y-3">
          {pilots.map(({ schemeId, title }) => (
            <li key={schemeId}>
              <Link href={eligibilityHref(schemeId, locale)}
                className="group flex items-center justify-between gap-4 rounded-card border border-border bg-surface p-5 font-bold hover:border-accent md:p-6 md:text-question">
                <span lang="en">{title}</span>
                <span className="shrink-0 rounded-full bg-subtle p-3 text-accent group-hover:bg-primary group-hover:text-white">
                  <Icon name="arrowRight" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <ButtonLink variant="secondary" href="/schemes">{copy.explore}</ButtonLink>
      </section>
    );
  }

  const { id, source } = record;
  return (
    <article lang={locale} className="mx-auto max-w-5xl space-y-6 pb-8 wrap-anywhere">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={chooser} className="inline-flex min-h-11 items-center gap-2 font-bold text-accent hover:underline">
          <Icon name="arrowRight" className="rotate-180" /> {copy.another}
        </Link>
        {language}
      </div>
      <header className="max-w-3xl space-y-2">
        <p className="font-semibold text-accent">{copy.guide}</p>
        <h1 lang="en" className="text-3xl leading-tight font-bold tracking-tight md:text-5xl">{source.title}</h1>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        {hasEligibilityGuide(id) ? <Questionnaire key={id} schemeId={id} locale={locale} /> : (
          <section className="space-y-3 rounded-card border border-border bg-surface p-6">
            <h2 className="text-card-title font-bold">{copy.unavailable}</h2>
            <p>{copy.outsidePilot}</p>
            {locale !== "en" && <p className="text-label text-muted">{copy.original}</p>}
            <ul lang="en" className="space-y-2">
              {record.eligibility.map((item, i) => <li key={i} className="whitespace-pre-line">{item}</li>)}
            </ul>
          </section>
        )}
        <aside className="space-y-4 rounded-card bg-subtle p-5 text-label">
          <h2 className="text-body font-bold">{copy.official}</h2>
          <p>{copy.finalDecision}</p>
          <p>{copy.source} · MahaDBT 2.0<br />{copy.retrieved} <time dateTime={source.retrievedOn}>
            {new Date(source.retrievedOn).toLocaleDateString(locale + "-IN", { dateStyle: "long", timeZone: "UTC" })}
          </time></p>
          <ButtonLink href={source.url} target="_blank" rel="noopener noreferrer" size="compact" className="w-full">
            {copy.visit} <Icon name="externalLink" /><span className="sr-only"> ({copy.newTab})</span>
          </ButtonLink>
          <ButtonLink variant="secondary" size="compact" className="w-full" href={schemesHref({}, id)}>{copy.details}</ButtonLink>
        </aside>
      </div>
    </article>
  );
}
