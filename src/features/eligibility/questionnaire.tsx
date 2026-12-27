"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import { RadioGroup } from "@/components/ui/radio-group";
import { StepProgress } from "@/components/ui/step-progress";
import type { Locale } from "@/components/ui/language-switcher";
import { eligibilityMessages } from "./messages.mjs";
import { createAnswers, getEligibilityGuide, updateAnswer, type Answer } from "./engine";
import { GuideEvidence } from "./evidence";
import { Requirements, Review } from "./review";

export function Questionnaire({ schemeId, locale = "en" }: { schemeId: string; locale?: Locale }) {
  const [answers, setAnswers] = useState(() => createAnswers(schemeId));
  const [step, setStep] = useState<number | null>(0);
  const [editing, setEditing] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const copy = eligibilityMessages(locale);
  const guide = getEligibilityGuide(schemeId, answers, locale);
  if (guide.status === "unsupported") return null;

  const question = step === null ? undefined : guide.questions[step];
  const choice = question && answers.values[question.id];
  const total = guide.questions.length;

  const followUp = editing && question?.id === "renewal" && choice === "yes" && !answers.values.class11Percent;
  const next = followUp ? total - 1 : editing || step === null || step === total - 1 ? null : step + 1;

  function move(index: number | null, edit = false) {
    setStep(index);
    setEditing(edit);
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
    });
  }

  function choose(value?: Answer) {
    if (question) setAnswers(updateAnswer(schemeId, answers, question.id, value));
  }

  return (
    <section lang={locale} className="min-w-0 space-y-6 rounded-card border border-border bg-surface p-4 sm:p-8">
      <StepProgress steps={[copy.questions, copy.results]} label={copy.progress} currentStep={question ? 0 : 1} />
      <div className="flex items-center justify-between gap-2">
        <h2 ref={heading} tabIndex={-1} className="scroll-mt-36 font-bold text-accent focus-visible:outline-2 focus-visible:outline-offset-4">
          {step !== null ? copy.questionNumber(step + 1, total) : copy.yourResults}
        </h2>
        <button type="button" className="min-h-11 text-label font-semibold underline underline-offset-4"
          onClick={() => { setAnswers(createAnswers(schemeId)); move(0); }}>
          {copy.restart}
        </button>
      </div>
      {question && step !== null ? (
        <>
          {step === 0 && (
            <div className="space-y-3">
              <p className="text-label text-muted">{copy.local}</p>
              <Requirements guide={guide} />
            </div>
          )}
          <div className="[&_legend]:mb-5 [&_legend]:text-question sm:[&_legend]:text-2xl [&_label]:min-w-0">
            <RadioGroup key={question.id} name={question.id} legend={question.prompt}
              options={(["yes", "no", "unsure"] as const).map(value => ({ value, label: copy.options[value] }))} value={choice ?? ""} onChange={value => choose(value as Answer)} />
          </div>
          <GuideEvidence key={question.id} guide={guide} passage={question} />
          {question.id === "renewal" && (
            <Notice>{copy.renewalNote}</Notice>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 max-[420px]:[&>button:last-child]:w-full border-t border-border pt-5">
            {step > 0 && !editing && (
              <Button size="compact" variant="secondary" onClick={() => move(step - 1)}>{copy.back}</Button>
            )}
            <button type="button" className="min-h-11 text-label font-semibold text-muted hover:underline"
              onClick={() => {
                choose();
                move(editing ? null : next);
              }}>
              {copy.options.skip}
            </button>
            <Button size="compact" disabled={!choice} onClick={() => move(next, followUp)}>
              {next === null ? copy.viewResults : copy.continue} <Icon name="arrowRight" />
            </Button>
          </div>
        </>
      ) : (
        <Review guide={guide} answers={answers} onEdit={index => move(index, true)} />
      )}
    </section>
  );
}
