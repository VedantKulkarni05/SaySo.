"use client";

import { useState, type ReactNode } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";

export function FilterMenu({ title, label, active, children }: {
  title: string;
  label: string;
  active: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label={title + ": " + label}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={`flex min-h-11 min-w-0 cursor-pointer items-center justify-between gap-2 rounded-pill border px-4 text-label font-semibold lg:w-full lg:rounded-control lg:py-3 ${active ? "border-transparent bg-subtle text-accent" : "border-border bg-surface"}`}
      >
        <span className="truncate">{label}</span><Icon name="down" size={16} />
      </button>
      <Dialog open={open} onOpenChange={setOpen} title={title}>
        <nav aria-label={title} className="w-full" onClick={() => setOpen(false)}>
          {children}
        </nav>
      </Dialog>
    </>
  );
}
