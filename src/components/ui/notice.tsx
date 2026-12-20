import type { ReactNode } from "react";

type NoticeProps = {
  title?: string;
  children: ReactNode;
  variant?: "neutral" | "verification" | "positive";
};

const variants = {
  neutral: "rounded-accordion bg-subtle p-3 text-foreground",
  verification: "rounded-control bg-notice px-3 py-2.5 text-composer-action",
  positive: "rounded-accordion bg-success-surface p-3 text-success",
};

/** Information and status blocks; the calling feature determines the message. */
export function Notice({ title, children, variant = "neutral" }: NoticeProps) {
  return (
    <div className={`flex flex-col gap-1.25 ${variants[variant]}`}>
      {title && <p className="text-body font-bold">{title}</p>}
      <div className={variant === "verification" ? "text-caption" : "text-label leading-[21px]"}>{children}</div>
    </div>
  );
}
