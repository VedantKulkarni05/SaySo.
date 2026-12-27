import { GuideEvidence } from "./evidence";
import { Notice } from "@/components/ui/notice";
import { eligibilityMessages } from "./messages.mjs";
import { type Answers, type SupportedGuide } from "./engine";

export function Requirements({ guide }: { guide: SupportedGuide }) {
  const copy = eligibilityMessages(guide.locale);
  const items = [...guide.manual, ...guide.notes];
  return (
    <>
      {guide.blocked.map(item => (
        <Notice key={item.evidence} title={copy.verify} variant="verification">
          <p className="mb-2">{item.message}</p>
          <GuideEvidence guide={guide} passage={item} />
        </Notice>
      ))}
      {items.length > 0 && (
        <Notice title={copy.separate}>
          <ul className="space-y-3">
            {items.map(item => <li className="space-y-2" key={item.section + item.evidence}>
              <p>{item.message}</p>
              <GuideEvidence guide={guide} passage={item} />
            </li>)}
          </ul>
        </Notice>
      )}
    </>
  );
}

type ReviewProps = {
  guide: SupportedGuide;
  answers: Answers;
  onEdit: (index: number) => void;
};

export function Review({ guide, answers, onEdit }: ReviewProps) {
  const copy = eligibilityMessages(guide.locale);
  const met = guide.checks.filter(c => c.outcome === "met").length;
  const mismatches = guide.checks.filter(c => c.outcome === "not-met");
  const unresolved = guide.checks.length - met - mismatches.length;
  return (
    <>
      <Notice variant={guide.status === "checked-criteria-met" ? "positive" : "neutral"}>
        <p className="text-question font-bold">{guide.summary}</p>
        <p className="mt-2 font-semibold">{copy.counts(met, mismatches.length, unresolved)}</p>
        {!!mismatches.length && <ul className="mt-2 list-disc space-y-1 pl-4">
          {mismatches.map(check => <li key={check.id}>{check.reason}</li>)}
        </ul>}
        {guide.renewalPending && <p className="mt-2">{copy.renewalPending}</p>}
      </Notice>
      <Requirements guide={guide} />
      <h3 className="text-body-lg font-bold">{copy.review}</h3>
      <ul className="divide-y divide-border">
        {guide.questions.map((question, index) => {
          const { id, prompt } = question;
          const check = guide.checks.find(item => item.id === id);
          const value = answers.values[id];
          const label = value ? copy.options[value] : copy.skipped;
          return (
            <li key={id} className="space-y-2 py-4 first:pt-0">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold">{prompt}</p>
                <button type="button" aria-label={copy.editLabel(prompt)} onClick={() => onEdit(index)}
                  className="min-h-11 min-w-11 font-semibold text-accent underline underline-offset-4">{copy.edit}</button>
              </div>
              <p className="text-label font-bold">{copy.yourAnswer} · {label}</p>
              {check ? (
                <>
                  <p className={check.outcome === "met" ? "text-success" : "text-accent"}>{check.reason}</p>
                  <GuideEvidence guide={guide} passage={check} />
                </>
              ) : (
                <>
                  <p className="text-muted">{guide.renewalPending
                    ? copy.renewalUnanswered
                    : answers.values.renewal === "yes" ? copy.renewalIncluded : copy.newApplication}</p>
                  <GuideEvidence guide={guide} passage={question} />
                </>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
