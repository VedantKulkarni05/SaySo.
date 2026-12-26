type Table = { headers: string[]; rows: string[][] };
export type BenefitBlock = string | Table;

const cells = (line: string) => line.split("|").map(cell => cell.trim());

// The release contains consecutive tables, split fee headers and merged cells.
// Only align known layouts. Never copy an amount from a neighbouring row.
export function parseBenefits(benefits: string[]): BenefitBlock[] {
  const blocks: BenefitBlock[] = [];
  for (const benefit of benefits) {
    const lines = benefit.split("\n").map(line => line.trim()).filter(Boolean);
    let tuitionHeaders: string[] = [];
    let table: Table | undefined;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line.includes("|")) {
        table = undefined;
        blocks.push(line);
        continue;
      }
      const row = cells(line);
      if (row[0] === "Income Limit" && row[1] === "Courses" && lines[i + 1]?.startsWith("|")) {
        tuitionHeaders = [...row, ...cells(lines[++i]).filter(Boolean)];
        table = undefined;
        continue;
      }
      if (/^Sr\.?\s*No\.?$/i.test(row[0]) || row[0] === "Course Group") {
        table = { headers: row, rows: [] };
        blocks.push(table);
        continue;
      }
      if (!table) {
        table = { headers: row.length === tuitionHeaders.length ? tuitionHeaders : [], rows: [] };
        blocks.push(table);
      }
      const { headers } = table;
      if (row[0] === "Total Amount" && headers[1] === "Allowance" && row.length === headers.length - 1) {
        row.unshift("");
      } else if (row[0] === "Boy" && headers[0] === "Income Limit" && row.length === headers.length - 1) {
        row.unshift("");
      } else if (headers[4] === "Student" && /^(Male|Female)$/.test(row[1])) {
        row.splice(1, 0, "", "", "");
        while (row.length < headers.length) row.push("");
      } else if (headers[4] === "Student" && /^(Male|Female)$/.test(row[0])) {
        row.unshift("", "", "", "");
      }
      table.rows.push(row);
    }
  }
  return blocks;
}
