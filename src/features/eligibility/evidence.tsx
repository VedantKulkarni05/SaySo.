import { FactEvidence } from "@/components/ui/fact-evidence";
import { hasCaptureEvidence, type SupportedGuide } from "./engine";

import { eligibilityMessages } from "./messages.mjs";

type Passage = Pick<SupportedGuide["questions"][number], "section" | "evidence">;

export function GuideEvidence({ guide, passage }: { guide: SupportedGuide; passage: Passage }) {
  return (
    <FactEvidence source={guide.source} quote={passage.evidence} field={eligibilityMessages(guide.locale).sections[passage.section]} locale={guide.locale}
      captureChecked={hasCaptureEvidence(guide.schemeId, guide.source, passage.section)} />
  );
}
