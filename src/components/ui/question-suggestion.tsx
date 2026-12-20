import type { ComponentPropsWithRef } from "react";

type QuestionSuggestionProps = ComponentPropsWithRef<"button">;

/** Reusable question chip from the Figma Question / Suggestion component. */
export function QuestionSuggestion({
  type = "button",
  className,
  ...props
}: QuestionSuggestionProps) {
  const classes = [
    "motion-action inline-flex items-center justify-center rounded-control border border-border bg-surface px-3.5 py-3 text-center text-label font-medium text-foreground transition-colors hover:bg-subtle aria-pressed:border-accent aria-pressed:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return <button {...props} type={type} className={classes} />;
}
