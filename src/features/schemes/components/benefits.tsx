import { parseBenefits } from "../benefits";

export function Benefits({ benefits, heading = "Benefits" }: { benefits: string[]; heading?: string }) {
  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-bold tracking-tight">{heading}</h2>
      {parseBenefits(benefits).map((block, i) => {
        if (typeof block === "string") {
          const highlight = i === 0 || /government hostel/i.test(block);
          return <p key={i} className={highlight ? "rounded-card bg-subtle p-5 font-medium" : ""}>{block}</p>;
        }
        const { headers, rows } = block;
        const compact = headers[0] === "Course Group";
        const incomplete = rows.some(row => row.length !== headers.length || row.includes(""));
        if (!headers.length) {
          return <ul key={i} className="divide-y divide-border rounded-card border border-border bg-surface">
            {rows.map((row, j) => <li key={j} className="p-4">{row.join(" · ")}</li>)}
          </ul>;
        }
        return (
          <div key={i}>
            {headers.length > 3 && <p className="mb-2 text-label text-muted">Scroll across the table to see all columns.</p>}
            <div role="region" aria-label={`Benefits table ${i + 1}, ${headers[1]}`} tabIndex={0} data-lenis-prevent-horizontal
              className="max-w-full overflow-x-auto rounded-card border border-border bg-surface focus-visible:outline-accent">
              <table className={`w-full text-left text-label tabular-nums md:text-body ${compact ? "table-fixed [&_tr>*:not(:first-child)]:text-right" : "[&_tr>*:not(:first-child)]:min-w-36"}`}>
                <caption className="sr-only">MahaDBT benefit amounts and conditions</caption>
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
            {incomplete && <p className="mt-2 text-label text-muted">Some cells are merged or missing in the source. A dash does not mean zero. Confirm the applicable rate on MahaDBT.</p>}
          </div>
        );
      })}
    </section>
  );
}
