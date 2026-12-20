import Link from "next/link";
import type { ComponentProps, ComponentPropsWithRef } from "react";

type ButtonVariant = "primary" | "secondary" | "soft";
type ButtonSize = "default" | "compact";

const base =
  "motion-action inline-flex items-center justify-center gap-2 text-center font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none [&:lang(mr)]:leading-6 [&:lang(hi)]:leading-6";

const variants: Record<ButtonVariant, string> = {
  primary: "rounded-pill bg-primary text-primary-foreground hover:bg-dark-surface",
  secondary:
    "rounded-pill border border-border bg-surface text-foreground hover:bg-subtle",
  soft: "rounded-accordion bg-subtle text-foreground hover:bg-border",
};

const sizes: Record<ButtonSize, string> = {
  default: "px-6 py-control-y text-control",
  compact: "min-h-11 px-4.5 py-3 text-nav leading-[1.4]",
};

function buttonClasses(variant: ButtonVariant, size: ButtonSize, className?: string) {
  return [base, variants[variant], sizes[size], className].filter(Boolean).join(" ");
}

type ButtonProps = ComponentPropsWithRef<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

/** Use for actions such as submitting a form or opening a dialog. */
export function Button({
  variant = "primary",
  size = "default",
  type = "button",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={buttonClasses(variant, size, className)}
    />
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

/** Use for navigation so links retain native browser behavior. */
export function ButtonLink({
  variant = "primary",
  size = "default",
  className,
  ...props
}: ButtonLinkProps) {
  return <Link {...props} className={buttonClasses(variant, size, className)} />;
}
