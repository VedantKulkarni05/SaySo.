import { Icon } from "@/components/ui/icon";
type SourceCardProps = {
  title: string;
  description?: string;
  href: string;
  label?: string;
  newTabLabel?: string;
  linkLabel?: string;
  variant?: "default" | "compact";
};

/** An official source supplied by the caller, not a generated citation. */
export function SourceCard({
  title,
  description,
  href,
  label = "Official source",
  newTabLabel = "opens in a new tab",
  linkLabel = "Visit portal",
  variant = "default",
}: SourceCardProps) {
  const compact = variant === "compact";
  const linkText = (
    <span className="text-label font-semibold text-success">
      {linkLabel} <Icon name="externalLink" size={16} className="inline-block align-middle" />
      <span className="sr-only"> ({newTabLabel})</span>
    </span>
  );
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={[
        "flex flex-col rounded-accordion bg-success-surface text-left text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success",
        compact ? "gap-1.25 p-3.5" : "gap-1 px-3 py-2.5",
      ].join(" ")}
    >
      {compact ? (
        <>
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 md:min-h-0">
            <span className="text-label font-semibold text-success">{label}</span>
            {linkText}
          </div>
          <span className="text-control font-bold">{title}</span>
          {description && <span className="text-label">{description}</span>}
        </>
      ) : (
        <>
          <span className="text-caption font-semibold text-success">{label}</span>
          <span className="text-body-emphasis font-bold">{title}</span>
          {description && <span className="text-label">{description}</span>}
          {linkText}
        </>
      )}
    </a>
  );
}
