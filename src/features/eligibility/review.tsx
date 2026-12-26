import { Notice } from "@/components/ui/notice";
import { answerOptions, type Answers, type SupportedGuide } from "./engine";

export function Requirements({ guide }: { guide: SupportedGuide }) {
  const items = [...guide.manual, ...guide.notes];
  return (
    <>
      {guide.blocked.map(item => (
        <Notice key={item.evidence} title="Verify with MahaDBT" variant="verification">
          <blockquote className="mb-2">“{item.evidence}”</blockquote>
          {item.message}
        </Notice>
      ))}
      {items.length > 0 && (
        <Notice title="Check separately">
          <ul className="list-disc space-y-1 pl-4">
            {items.map(item => <li key={item.evidence}>{item.message}</li>)}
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
  return (
    <>
      <Notice variant={guide.status === "checked-criteria-met" ? "positive" : "neutral"}>
        <p className="text-question font-bold">{guide.summary}</p>
      </Notice>
      <Requirements guide={guide} />
      <h3 className="text-body-lg font-bold">Review your answers</h3>
      <ul className="divide-y divide-border">
        {guide.questions.map(({ id, prompt }, index) => {
          const check = guide.checks.find(item => item.id === id);
          const label = answerOptions.find(option => option.value === answers.values[id])?.label ?? "Skipped";
          return (
            <li key={id} className="space-y-2 py-4 first:pt-0">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold">{prompt}</p>
                <button type="button" aria-label={`Edit answer to “${prompt}”`} onClick={() => onEdit(index)}
                  className="min-h-11 min-w-11 font-semibold text-accent underline underline-offset-4">Edit</button>
              </div>
              <p className="text-label font-bold">Your answer · {label}</p>
              {check ? (
                <>
                  <p className={check.outcome === "met" ? "text-success" : "text-accent"}>{check.reason}</p>
                  <details className="text-label text-muted">
                    <summary className="cursor-pointer py-2 font-medium">MahaDBT wording</summary>
                    <blockquote>{check.evidence}</blockquote>
                  </details>
                </>
              ) : (
                <p className="text-muted">{guide.renewalPending
                  ? "Confirm whether you are renewing. The renewal requirements haven’t been checked."
                  : answers.values.renewal === "yes" ? "Renewal requirements included." : "New application."}</p>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
