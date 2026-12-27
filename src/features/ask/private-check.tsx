import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/components/ui/language-switcher";
import { QuestionComposer } from "@/components/ui/question-composer";
import { SourceCard } from "@/components/ui/source-card";
import { advanceGuide, guideStep, type GuideSession } from "@/features/eligibility/engine";
import { eligibilityMessages } from "@/features/eligibility/messages.mjs";
import { GuideEvidence } from "@/features/eligibility/evidence";
import { Review } from "@/features/eligibility/review";
import { messages } from "./messages";
import { privateReply } from "./private-reply";

type Props = {
  session: GuideSession;
  locale: Locale;
  update: (next: GuideSession) => void;
  pause: () => void;
  end: () => void;
};

// This component owns its own draft. Unmounting discards even an unsent
// message, so switching back to public chat cannot forward a private answer.
export function PrivateCheck({ session, locale, update, pause, end }: Props) {
  const [draft, setDraft] = useState("");
  const [invalid, setInvalid] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const copy = messages(locale);
  const guideCopy = eligibilityMessages(locale);
  const step = guideStep(session, locale);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start" });
  }, [session]);
  if (!step) return null;
  const { guide, question } = step;
  const position = guide.questions.findIndex(q => q.id === question?.id);
  const completed = guide.questions.filter(q => session.answers.values[q.id] || session.skipped.includes(q.id));

  function submit(text: string) {
    const reply = privateReply(text);
    setDraft("");
    setInvalid(!reply);
    if (reply) update(advanceGuide(session, reply));
  }

  function edit(index: number) {
    setDraft("");
    setInvalid(false);
    update({ ...session, editing: guide.questions[index].id });
  }

  return (
    <article className="mx-auto my-4 max-w-2xl space-y-4 rounded-panel border border-border bg-surface p-4 leading-relaxed sm:p-6">
      <h1 ref={heading} tabIndex={-1} className="scroll-mt-6 text-label font-semibold text-accent">
        {copy.privateCheck} · <span lang="en">{guide.source.title}</span>
      </h1>
      <p className="text-label text-muted">{copy.local}</p>
      {question ? <>
        <div className="space-y-2 rounded-card bg-subtle p-4" aria-live="polite" aria-atomic="true">
          <p className="text-label font-semibold text-accent">{position + 1} / {guide.questions.length}</p>
          <h2 className="text-question font-bold">{question.prompt}</h2>
          <GuideEvidence key={question.id} guide={guide} passage={question} />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {Object.entries(copy.options).map(([value, label]) =>
            <Button key={value} size="compact" variant="secondary" onClick={() => submit(value)}>{label}</Button>)}
        </div>
        <QuestionComposer inputId="private-answer" value={draft} onChange={setDraft} onSubmit={submit}
          inputLabel={copy.privateCheck} sendLabel={copy.send} placeholder={copy.privateAnswerPlaceholder} />
        {invalid && <p role="alert" className="text-accent">{copy.invalidReply}</p>}
        {!!completed.length && <details key={question.id}>
          <summary className="cursor-pointer py-2 font-semibold">{guideCopy.reviewOrChange} ({completed.length})</summary>
          {completed.map(q => <button type="button" key={q.id} onClick={() => edit(guide.questions.indexOf(q))}
            className="flex w-full justify-between gap-3 border-t border-border py-3 text-left">
            {q.prompt}<span lang={locale} className="shrink-0 font-semibold text-accent underline">
              {copy.options[session.answers.values[q.id] ?? "skip"]}
            </span>
          </button>)}
        </details>}
      </> : <section className="space-y-4">
        <Review guide={guide} answers={session.answers} onEdit={edit} />
        <p className="text-label text-muted">{guideCopy.finalDecision}</p>
      </section>}
      <SourceCard variant="compact" title="MahaDBT 2.0" href={guide.source.url} label={copy.source}
        linkLabel={copy.portal} newTabLabel={copy.newTab}
        description={copy.retrieved + " " + new Date(guide.source.retrievedOn).toLocaleDateString(locale + "-IN", { dateStyle: "long", timeZone: "UTC" })} />
      <div className="flex flex-wrap gap-2">
        <Button variant="soft" size="compact" onClick={pause}>{copy.pause}</Button>
        <Button variant="secondary" size="compact" onClick={end}>{copy.end}</Button>
      </div>
    </article>
  );
}
