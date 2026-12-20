"use client";

import { Icon } from "@/components/ui/icon";
import { useEffect, useId, useRef, type ReactNode } from "react";

type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  closeLabel?: string;
};

/** Native modal with browser focus management and Escape-to-close behavior. */
export function Dialog({ open, onOpenChange, title, children, closeLabel = "Close" }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      data-lenis-prevent
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onOpenChange(false);
      }}
      onClose={() => {
        if (open && !ref.current?.open) onOpenChange(false);
      }}
      className="motion-dialog m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-86 overflow-y-auto overscroll-contain rounded-dialog border border-border bg-surface p-5.5 text-foreground backdrop:bg-primary/40"
    >
      <div className="flex flex-col items-start gap-4">
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="inline-flex items-center gap-2 rounded-pill bg-subtle px-4.5 py-3 text-nav font-semibold hover:bg-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {closeLabel} <Icon name="close" size={16} />
        </button>
        <h2 id={titleId} className="text-2xl leading-[1.42] font-bold">{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
