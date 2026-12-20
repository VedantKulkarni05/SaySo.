"use client";

import dynamic from "next/dynamic";
import { useState, useTransition } from "react";
import { CategoryCard } from "@/components/ui/category-card";
import {
  categories,
  categoriesContent,
  type LandingCategory,
  type LandingCategoryId,
} from "../content";

const CategoryPreviewDialog = dynamic(() =>
  import("./category-preview-dialog").then((module) => module.CategoryPreviewDialog),
);

type CategoriesSectionProps = {
  /** Future eligibility pages may supply a destination for each category. */
  eligibilityHrefs?: Partial<Record<LandingCategoryId, string>>;
};

export function CategoriesSection({ eligibilityHrefs }: CategoriesSectionProps) {
  const [selected, setSelected] = useState<LandingCategory | null>(null);
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [requestedId, setRequestedId] = useState<LandingCategoryId | null>(null);

  function openCategory(category: LandingCategory) {
    setRequestedId(category.id);
    startTransition(() => {
      setSelected(category);
      setOpen(true);
    });
  }

  return (
    <section
      id="explore-schemes"
      data-scroll-target
      tabIndex={-1}
      aria-labelledby="categories-heading"
      className="mx-auto flex w-[calc(100%-3rem)] max-w-content flex-col gap-3.5 py-7 md:w-[calc(100%-6rem)] md:gap-4.5 md:py-9 lg:gap-7 lg:py-section"
    >
      <h2 data-reveal="blur" id="categories-heading" className="text-heading-compact font-bold lg:text-heading">
        <span className="md:hidden">{categoriesContent.compactHeading}</span>
        <span className="hidden md:inline">{categoriesContent.heading}</span>
      </h2>
      <p className="text-body text-muted lg:text-body-lg">
        <span className="md:hidden">{categoriesContent.compactDescription}</span>
        <span className="hidden md:inline">{categoriesContent.description}</span>
      </p>

      <ul className="grid grid-cols-1 rounded-card border border-border bg-surface py-0.5 md:grid-cols-2 md:gap-3 md:rounded-none md:border-0 md:bg-transparent md:py-0 lg:grid-cols-3 lg:gap-4">
        {categories.map((category, index) => (
          <li
            key={category.id}
            data-reveal="rise"
            className="relative min-w-0 pb-px after:absolute after:inset-x-4 after:bottom-0 after:h-px after:bg-border last:pb-0 last:after:hidden md:pb-0 md:after:hidden"
          >
            <CategoryCard
              title={category.title}
              description={category.description}
              actionLabel={categoriesContent.actionLabel}
              onSelect={() => openCategory(category)}
              pending={isPending && requestedId === category.id}
              className={`md:h-full md:min-h-35.25 ${index === 0 ? "max-md:rounded-t-card" : ""} ${index === categories.length - 1 ? "max-md:rounded-b-card" : ""}`}
            />
          </li>
        ))}
      </ul>

      <p role="status" className="sr-only">{isPending ? "Opening category…" : ""}</p>
      {selected && (
        <CategoryPreviewDialog
          selected={selected}
          open={open}
          onOpenChange={setOpen}
          eligibilityHref={eligibilityHrefs?.[selected.id]}
        />
      )}
    </section>
  );
}
