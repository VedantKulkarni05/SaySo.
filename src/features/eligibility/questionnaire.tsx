"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import { RadioGroup } from "@/components/ui/radio-group";
import { StepProgress } from "@/components/ui/step-progress";
import { answerOptions, createAnswers, getEligibilityGuide, updateAnswer, type Answer } from "./engine";
import { Requirements, Review } from "./review";

export function Questionnaire({ schemeId }: { schemeId: string }) {
  const [answers, setAnswers] = useState(() => createAnswers(schemeId));
  const [step, setStep] = useState<number | null>(0);
  const [editing, setEditing] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const guide = getEligibilityGuide(schemeId, answers);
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
    <section className="min-w-0 space-y-6 rounded-card border border-border bg-surface p-4 sm:p-8">
      <StepProgress steps={["Questions", "Results"]} currentStep={question ? 0 : 1} />
      <div className="flex items-center justify-between gap-2">
        <h2 ref={heading} tabIndex={-1} className="scroll-mt-36 font-bold text-accent focus-visible:outline-2 focus-visible:outline-offset-4">
          {step !== null ? `Question ${step + 1} of ${total}` : "Your results"}
        </h2>
        <button type="button" className="min-h-11 text-label font-semibold underline underline-offset-4"
          onClick={() => { setAnswers(createAnswers(schemeId)); move(0); }}>
          Start over
        </button>
      </div>
      {question && step !== null ? (
        <>
          {step === 0 && (
            <div className="space-y-3">
              <p className="text-label text-muted">This guide checks selected requirements. Answers stay on this page and disappear on refresh.</p>
              <Requirements guide={guide} />
            </div>
          )}
          <div className="[&_legend]:mb-5 [&_legend]:text-question sm:[&_legend]:text-2xl [&_label]:min-w-0">
            <RadioGroup key={question.id} name={question.id} legend={question.prompt}
              options={answerOptions} value={choice ?? ""} onChange={value => choose(value as Answer)} />
          </div>
          {question.id === "renewal" && (
            <Notice>Renewals include an extra Class 11 marks check and a progress requirement.</Notice>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 max-[420px]:[&>button:last-child]:w-full border-t border-border pt-5">
            {step > 0 && !editing && (
              <Button size="compact" variant="secondary" onClick={() => move(step - 1)}>Back</Button>
            )}
            <button type="button" className="min-h-11 text-label font-semibold text-muted hover:underline"
              onClick={() => {
                choose();
                move(editing ? null : next);
              }}>
              Skip
            </button>
            <Button size="compact" disabled={!choice} onClick={() => move(next, followUp)}>
              {next === null ? "View results" : "Continue"} <Icon name="arrowRight" />
            </Button>
          </div>
        </>
      ) : (
        <Review guide={guide} answers={answers} onEdit={index => move(index, true)} />
      )}
    </section>
  );
}
