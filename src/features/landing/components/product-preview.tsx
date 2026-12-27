"use client";

import { useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { QuestionSuggestion } from "@/components/ui/question-suggestion";
import { SourceCard } from "@/components/ui/source-card";
import { previewExamples, productPreviewContent, type PreviewExampleId } from "../content";

const exampleIds = Object.keys(previewExamples) as PreviewExampleId[];

/** An interactive, local demonstration. No question is sent to an AI or stored. */
export function ProductPreview() {
  const [selected, setSelected] = useState<PreviewExampleId>("postgraduate");
  const example = previewExamples[selected];
  const copy = productPreviewContent;
  const continuation = "continuation" in example ? example.continuation : undefined;

  return (
    <section
      id="product-preview"
      data-scroll-target
      tabIndex={-1}
      aria-labelledby="product-preview-heading"
      className="mx-3 flex flex-col gap-4.5 rounded-preview bg-subtle p-3 md:mx-6 lg:mx-auto lg:grid lg:w-[calc(100%-6rem)] lg:max-w-content lg:grid-cols-[minmax(0,480fr)_minmax(0,652fr)] lg:items-center lg:gap-11 lg:rounded-preview-desktop lg:p-9"
    >
      <div className="flex min-w-0 flex-col items-start gap-3 p-2 lg:gap-4.5 lg:p-0">
        <h2 data-reveal="blur" id="product-preview-heading" className="text-preview-heading-compact font-bold lg:text-preview-heading">
          {copy.heading}
        </h2>
        <p className="max-w-[27.8125rem] text-body leading-6 text-muted md:max-w-none lg:max-w-[27.8125rem] lg:text-body-lg lg:leading-6.75">
          <span className="lg:hidden">{copy.compactDescription}</span>
          <span className="hidden lg:inline">{copy.description}</span>
        </p>
        <p className="text-label leading-4.75 font-semibold">{copy.examplesLabel}</p>
        <div role="group" aria-label={copy.examplesLabel} className="flex max-w-full flex-col items-start gap-3 lg:gap-4.5">
          {exampleIds.map((id) => (
            <QuestionSuggestion
              key={id}
              lang={previewExamples[id].locale}
              aria-pressed={selected === id}
              aria-controls="example-conversation"
              onClick={() => setSelected(id)}
              className="max-w-full [&:lang(mr)]:text-nav [&:lang(mr)]:leading-[23px]"
            >
              {previewExamples[id].label}
            </QuestionSuggestion>
          ))}
        </div>
      </div>

      <div data-reveal="rise" className="flex min-w-0 flex-col gap-3.5 rounded-card border border-border bg-surface p-4 lg:gap-4 lg:rounded-dialog lg:p-6 lg:shadow-preview">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5 lg:pb-4">
          <p className="text-preview-wordmark-compact font-bold lg:text-preview-wordmark">
            SaySo<span className="tracking-wordmark-dot text-accent">.</span>
          </p>
          <p className="text-label leading-4.5 font-medium text-muted">{copy.conversationLabel}</p>
        </div>

        <div id="example-conversation" aria-live="polite" aria-atomic="true">
          <div key={selected} className="motion-example-change flex min-w-0 flex-col gap-3.5 lg:gap-4">
            <div lang={example.locale} className="w-full rounded-accordion bg-subtle p-3.5 text-nav leading-5.5 font-medium lg:max-w-112 lg:self-end lg:rounded-card lg:p-4 lg:text-body lg:leading-[23px]">
              <span className="sr-only">Example question: </span>{example.question}
            </div>
            <div lang={example.locale} className="space-y-1.5">
              <p className="text-preview-answer-compact font-bold lg:text-preview-answer">{example.heading}</p>
              <p className="text-nav leading-[23px] text-muted lg:text-body lg:leading-6">{example.answer}</p>
            </div>
            {continuation && (
              <>
                <p className="ml-auto w-fit max-w-full rounded-card bg-subtle px-4 py-2.5 text-nav font-medium">
                  <span className="sr-only">Example reply: </span>{continuation.reply}
                </p>
                <p className="text-nav font-medium leading-6 lg:text-body">{continuation.offer}</p>
                <p className="ml-auto w-fit rounded-card bg-subtle px-4 py-2.5 text-nav font-medium">
                  <span className="sr-only">Example reply: </span>{continuation.consent}
                </p>
                <div className="space-y-2 rounded-card border border-border bg-subtle p-3.5">
                  <p className="text-label font-semibold text-accent">Private eligibility check</p>
                  <p className="font-semibold">{continuation.question}</p>
                  <p className="text-label text-muted">{continuation.note}</p>
                </div>
              </>
            )}
          </div>
        </div>

        <SourceCard variant="compact" title={copy.source.title} href={example.href} description="Retrieved 24 December 2026" />

        <ButtonLink href={"/ask?starter=" + selected} size="compact" className="w-full">
          Try this question in Ask SaySo <Icon name="arrowRight" size={16} />
        </ButtonLink>
      </div>
    </section>
  );
}
