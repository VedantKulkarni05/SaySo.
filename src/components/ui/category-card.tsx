import { Icon } from "@/components/ui/icon";
import Link from "next/link";

type CategoryCardProps = {
  title: string;
  description: string;
  actionLabel?: string;
  className?: string;
  href: string;
};

/** Desktop card / compact mobile list row; the parent owns the category data. */
export function CategoryCard({
  title,
  description,
  actionLabel = "Explore category",
  className = "",
  href,
}: CategoryCardProps) {
  const classes = `motion-action motion-category flex min-h-15.5 w-full items-center gap-3 bg-surface px-4 py-2 text-left text-foreground transition-colors hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none md:flex-col md:items-start md:gap-2.5 md:rounded-card md:border md:border-border md:px-6 md:py-5.5 ${className}`;
  return (
    <Link href={href} className={classes}>
      <span className="min-w-0 flex-1 text-body-emphasis leading-5.5 font-bold md:flex-none md:text-card-title md:leading-[1.42]">{title}</span>
      <span className="hidden text-body text-muted md:block">{description}</span>
      <span className="hidden items-center gap-1 text-nav leading-[1.42] font-semibold text-accent md:flex">
        {actionLabel} <Icon name="arrowRight" size={16} />
      </span>
      <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-subtle text-xl font-semibold text-accent md:hidden">
        <Icon name="arrowRight" size={20} />
      </span>
    </Link>
  );
}
