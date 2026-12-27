import type { Locale } from "./language-switcher";

type Props = {
  source: { url: string; retrievedOn: string };
  field: string;
  captureChecked: boolean;
  locale?: Locale;
};

const labels = {
  en: { retrieved: "Retrieved", checked: "Matched to saved capture", record: "Published record · capture not rechecked", wording: "Source wording", newTab: "opens in a new tab" },
  mr: { retrieved: "माहिती घेतल्याची तारीख", checked: "जतन केलेल्या पृष्ठाशी जुळले", record: "प्रकाशित नोंद · जतन केलेले पृष्ठ पुन्हा तपासलेले नाही", wording: "मूळ मजकूर", newTab: "नवीन टॅबमध्ये उघडेल" },
  hi: { retrieved: "जानकारी प्राप्त करने की तारीख", checked: "सहेजे गए पृष्ठ से मेल खाता है", record: "प्रकाशित रिकॉर्ड · सहेजा गया पृष्ठ दोबारा नहीं जाँचा गया", wording: "मूल शब्द", newTab: "नए टैब में खुलेगा" },
};

export function FactSource({ source, field, captureChecked, locale = "en" }: Props) {
  const copy = labels[locale];
  const date = new Date(source.retrievedOn).toLocaleDateString(locale + "-IN", { dateStyle: "long", timeZone: "UTC" });
  return (
    <div lang={locale} className="space-y-1 text-caption leading-relaxed text-muted">
      <p>
        <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent underline underline-offset-2">
          MahaDBT 2.0 · {field}<span className="sr-only"> ({copy.newTab})</span>
        </a>
        {" · "}{copy.retrieved} {date}
      </p>
      <p>{captureChecked ? copy.checked : copy.record}</p>
    </div>
  );
}

export function FactEvidence({ quote, ...props }: Props & { quote: string }) {
  const copy = labels[props.locale ?? "en"];
  return (
    <details className="space-y-2 rounded-card border border-border bg-surface p-3">
      <summary className="cursor-pointer text-label font-semibold text-accent">{copy.wording} · {props.field}</summary>
      <blockquote lang="en" className="border-l-2 border-border pl-3 text-nav leading-relaxed whitespace-pre-line">{quote}</blockquote>
      <FactSource {...props} />
    </details>
  );
}
