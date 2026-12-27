const languages = [
  { locale: "en", label: "English" },
  { locale: "mr", label: "मराठी" },
  { locale: "hi", label: "हिंदी" },
] as const;

export type Locale = (typeof languages)[number]["locale"];

type LanguageSwitcherProps = {
  locale: Locale;
  onChange: (locale: Locale) => void;
  label?: string;
};

const optionClasses =
  "inline-flex min-w-11 shrink-0 items-center justify-center whitespace-nowrap rounded-pill px-2 py-3.25 text-label font-medium leading-4.75 max-[360px]:px-1.5 lg:px-2.5 lg:py-3 lg:leading-5.25";

const focusClasses =
  "transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none";

export function LanguageSwitcher({
  locale,
  onChange,
  label: groupLabel = "Choose language",
}: LanguageSwitcherProps) {
  return (
    <div
      role="group"
      aria-label={groupLabel}
      className="inline-flex shrink-0 items-center gap-0.5 rounded-pill border border-border bg-background p-0.75"
    >
      {languages.map(({ locale: language, label }) => (
        <button key={language} type="button" lang={language} aria-pressed={language === locale}
          onClick={() => onChange(language)}
          className={`${optionClasses} ${focusClasses} ${language === locale
            ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-subtle"}`}>
          {label}
        </button>
      ))}
    </div>
  );
}
