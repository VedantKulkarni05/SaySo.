import { Icon } from "@/components/ui/icon";
import type { FormEvent } from "react";

type QuestionComposerProps = {
  variant?: "default" | "preview";
  placeholder?: string;
  inputLabel?: string;
  inputId?: string;
  speakLabel?: string;
  sendLabel?: string;
} & (
  | {
      value: string;
      onChange: (value: string) => void;
      onSubmit: (question: string) => void;
      onSpeak?: () => void;
      disabled?: boolean;
    }
  | {
      /** The landing example displays the composer without accepting real questions. */
      disabled: true;
      value?: never;
      onChange?: never;
      onSubmit?: never;
      onSpeak?: never;
    }
);

/** Controlled question input, with a compact presentation variant for the landing example. */
export function QuestionComposer({
  value = "",
  onChange,
  onSubmit,
  onSpeak,
  disabled,
  variant = "default",
  placeholder = "Ask your question…",
  inputLabel = "Your question",
  inputId,
  speakLabel = "Speak",
  sendLabel = "Send",
}: QuestionComposerProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = value.trim();
    if (!disabled && question) onSubmit?.(question);
  }

  const preview = variant === "preview";
  const actionClasses = preview
    ? "min-h-8 shrink-0 rounded-pill px-2 py-1.5 text-label font-semibold lg:p-2.25"
    : "min-h-11 min-w-11 rounded-card px-3 text-nav font-semibold text-primary-foreground sm:px-6";
  const focusClasses =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <form
      onSubmit={handleSubmit}
      className={
        preview
          ? "flex min-h-13 w-full items-center gap-2 rounded-accordion border border-border bg-background p-2 lg:min-h-16 lg:p-3"
          : "flex min-h-15 w-full items-center gap-2 rounded-panel border border-composer-border bg-composer p-1.75 sm:flex-nowrap"
      }
    >
      {(preview || onSpeak) && <button
        type="button"
        disabled={disabled || !onSpeak}
        onClick={onSpeak}
        className={`${actionClasses} ${focusClasses} inline-flex items-center justify-center gap-1.5 ${preview ? "order-2 border border-border bg-surface text-foreground" : "order-1 shrink-0 bg-composer-action"}`}
      >
        {!preview && <Icon name="microphone" size={18} />}
        <span className={preview ? undefined : "max-sm:sr-only"}>{speakLabel}</span>
      </button>}
      <input
        id={inputId}
        maxLength={500}
        autoComplete="off"
        type="text"
        aria-label={inputLabel}
        placeholder={placeholder}
        value={value}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        disabled={disabled}
        className={
          preview
            ? "order-1 min-w-0 flex-1 rounded-control bg-transparent text-label outline-none placeholder:text-muted focus-visible:outline-2 focus-visible:outline-accent lg:text-nav"
            : "order-1 min-h-11 w-full min-w-0 flex-1 rounded-control bg-transparent px-2 text-control outline-none placeholder:text-muted focus-visible:outline-2 focus-visible:outline-accent sm:order-2 sm:basis-auto"
        }
      />
      <button
        type="submit"
        disabled={disabled || !value.trim()}
        className={`${actionClasses} ${focusClasses} inline-flex items-center justify-center gap-1.5 order-3 ml-auto shrink-0 whitespace-nowrap bg-dark-surface text-primary-foreground`}
      >
        <span className={preview ? undefined : "max-sm:sr-only"}>{sendLabel}</span>
        {!preview && <Icon name="send" size={18} />}
      </button>
    </form>
  );
}
