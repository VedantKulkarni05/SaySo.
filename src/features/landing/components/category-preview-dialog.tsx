"use client";

import { Button, ButtonLink } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { categoriesContent, type LandingCategory } from "../content";

type CategoryPreviewDialogProps = {
  selected: LandingCategory;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eligibilityHref?: string;
};

/** Loaded only on the first category selection, then retained for native focus restoration. */
export function CategoryPreviewDialog({ selected, open, onOpenChange, eligibilityHref }: CategoryPreviewDialogProps) {
  const { preview } = categoriesContent;

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={selected.title}>
      <p className="text-label leading-[1.42] font-semibold text-accent">{preview.questionLabel}</p>
      <p className="w-full rounded-accordion bg-subtle p-3.5 text-question leading-[1.42] font-medium">
        {selected.question}
      </p>
      <p className="text-nav leading-[1.42] text-muted">{preview.description}</p>
      <ButtonLink
        href={selected.officialHref}
        target="_blank"
        rel="noopener noreferrer"
        size="compact"
        className="w-full"
      >
        {preview.officialLabel} <Icon name="externalLink" size={16} />
        <span className="sr-only"> (opens in a new tab)</span>
      </ButtonLink>
      {eligibilityHref ? (
        <ButtonLink href={eligibilityHref} variant="soft" size="compact" className="w-full">
          {preview.eligibilityLabel}
        </ButtonLink>
      ) : (
        <Button
          disabled
          title="Eligibility checking is not available yet"
          variant="soft"
          size="compact"
          className="w-full"
        >
          {preview.eligibilityLabel}
        </Button>
      )}
    </Dialog>
  );
}
