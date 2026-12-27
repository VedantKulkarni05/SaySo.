import { FactEvidence } from "@/components/ui/fact-evidence";
import { getEligibilityGuide, hasCaptureEvidence } from "@/features/eligibility/engine";
import { QuestionSuggestion } from "@/components/ui/question-suggestion";
import type { Locale } from "@/components/ui/language-switcher";
import { streams, type Prompt } from "./conversation";
import { messages } from "./messages";

export function FollowUp({ prompt, locale, reply }: {
  prompt: Prompt;
  locale: Locale;
  reply?: (text: string) => void;
}) {
  const copy = messages(locale);
  const offer = prompt.kind === "offer";
  const guide = offer ? getEligibilityGuide(prompt.scheme.id, undefined, locale) : undefined;
  const passage = guide && guide.status !== "unsupported" ? guide.blocked[0] : undefined;
  const labels = offer ? [copy.yesGuide, copy.noGuide]
    : [...streams.map(key => copy.streams[key]), copy.otherStream];

  return (
    <section lang={locale} className="space-y-3 rounded-card bg-subtle p-4">
      <h2 className="text-question font-bold">
        {offer ? copy.offerGuide(copy.streams[prompt.stream]) : copy.streamQuestion}
      </h2>
      {offer && <>
        <p className="text-nav text-muted">{copy.marksNote}</p>
        {passage && <FactEvidence quote={passage.evidence} source={prompt.scheme.source}
          field={copy.fields[passage.section]} locale={locale}
          captureChecked={hasCaptureEvidence(prompt.scheme.id, prompt.scheme.source, passage.section)} />}
      </>}
      {reply && <div className="flex flex-wrap gap-2">
        {labels.map(label => <QuestionSuggestion className="bg-surface" key={label}
          onClick={() => reply(label)}>{label}</QuestionSuggestion>)}
      </div>}
    </section>
  );
}
