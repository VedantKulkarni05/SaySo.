import type { Locale } from "@/components/ui/language-switcher";
import { parseBenefits } from "../benefits";

export function Benefits({ benefits, heading = "Benefits", headingLevel = 2, locale = "en" }: {
  benefits: string[];
  heading?: string;
  headingLevel?: 2 | 3;
  locale?: Locale;
}) {
  const t = (en: string, mr: string, hi: string) => ({ en, mr, hi })[locale];
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <section className="space-y-4">
      <Heading className="text-2xl font-bold tracking-tight">{heading}</Heading>
      {parseBenefits(benefits).map((block, i) => {
        if (typeof block === "string") {
          const highlight = i === 0 || /government hostel/i.test(block);
          return <p key={i} lang="en" className={highlight ? "rounded-card bg-subtle p-5 font-medium" : ""}>{block}</p>;
        }
        const { headers, rows } = block;
        const compact = headers[0] === "Course Group";
        const incomplete = rows.some(row => row.length !== headers.length || row.includes(""));
        if (!headers.length) {
          return <ul key={i} lang="en" className="divide-y divide-border rounded-card border border-border bg-surface">
            {rows.map((row, j) => <li key={j} className="p-4">{row.join(" · ")}</li>)}
          </ul>;
        }
        return (
          <div key={i} lang={locale}>
            {headers.length > 3 && <p className="mb-2 text-label text-muted">{t("Scroll across the table to see all columns.", "सर्व स्तंभ पाहण्यासाठी तक्ता आडवा स्क्रोल करा.", "सभी कॉलम देखने के लिए तालिका को आड़ा स्क्रॉल करें।")}</p>}
            <div role="region" aria-label={t("Benefits table", "लाभांचा तक्ता", "लाभों की तालिका") + " " + (i + 1)} tabIndex={0} data-lenis-prevent-horizontal
              className="max-w-full overflow-x-auto rounded-card border border-border bg-surface focus-visible:outline-accent">
              <table lang="en" className={`w-full text-left text-label tabular-nums md:text-body ${compact ? "table-fixed [&_tr>*:not(:first-child)]:text-right" : "[&_tr>*:not(:first-child)]:min-w-36"}`}>
                <caption lang={locale} className="sr-only">{t("MahaDBT benefit amounts and conditions", "महाडीबीटी लाभांची रक्कम आणि अटी", "MahaDBT लाभ राशि और शर्तें")}</caption>
                <thead className="bg-subtle text-caption text-accent md:text-nav">
                  <tr>{headers.map((header, j) =>
                    <th key={j} scope="col" className="px-2 py-4 align-top md:px-4">{header}</th>)}</tr>
                </thead>
                <tbody>
                  {rows.map((row, j) => (
                    <tr key={j} className="border-t border-border">
                      {row.length !== headers.length
                        ? <td colSpan={headers.length} className="p-4">{row.join(" · ")}</td>
                        : row.map((cell, k) => {
                          const Cell = k === 0 ? "th" : "td";
                          return <Cell key={k} scope={k === 0 ? "row" : undefined} className="px-2 py-4 md:px-4">
                            {cell || "—"}
                          </Cell>;
                        })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {incomplete && <p className="mt-2 text-label text-muted">{t("Some cells are merged or missing in the source. A dash does not mean zero. Confirm the applicable rate on MahaDBT.", "मूळ तक्त्यात काही रकाने एकत्र आहेत किंवा उपलब्ध नाहीत. डॅश म्हणजे शून्य नव्हे. लागू दर महाडीबीटीवर तपासा.", "मूल तालिका में कुछ खाने जुड़े हैं या उपलब्ध नहीं हैं। डैश का अर्थ शून्य नहीं है। लागू दर MahaDBT पर जाँचें।")}</p>}
          </div>
        );
      })}
    </section>
  );
}
