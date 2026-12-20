import { Icon } from "@/components/ui/icon";
import Link from "next/link";
import type { ReactNode } from "react";

type ChoiceButtonProps = {
  children: ReactNode;
} & (
  | { href: string; onClick?: never; disabled?: never }
  | { href?: never; onClick: () => void; disabled?: boolean }
);

/** Single full-width choice, for navigation or selecting a category. */
export function ChoiceButton({ children, href, onClick, disabled }: ChoiceButtonProps) {
  const classes = "flex min-h-17 w-full items-center justify-between gap-3 rounded-accordion border border-border bg-background px-3 py-3 text-left text-body font-semibold hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50";
  const content = (
    <>
      <span className="min-w-0 flex-1">{children}</span>
      <Icon name="arrowRight" className="text-accent" />
    </>
  );

  return href !== undefined ? (
    <Link href={href} className={classes}>{content}</Link>
  ) : (
    <button type="button" onClick={onClick} disabled={disabled} className={classes}>{content}</button>
  );
}
