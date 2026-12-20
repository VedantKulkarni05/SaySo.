import { Icon } from "@/components/ui/icon";
import type { ReactNode } from "react";

type FaqItemProps = {
  question: string;
  children: ReactNode;
  defaultOpen?: boolean;
};

/** Native disclosure: no client-side state or JavaScript required. */
export function FaqItem({ question, children, defaultOpen = false }: FaqItemProps) {
  return (
    <details open={defaultOpen || undefined} className="group rounded-accordion border border-border bg-surface px-5 py-2">
      <summary className="flex min-h-11.75 cursor-pointer list-none items-center gap-3 rounded-control py-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1 text-body-lg font-semibold">{question}</span>
        <Icon name="plus" size={22} className="text-accent group-open:hidden" />
        <Icon name="minus" size={22} className="hidden text-accent group-open:block" />
      </summary>
      <div className="motion-faq-answer pt-3 pb-2 text-body text-muted">{children}</div>
    </details>
  );
}
