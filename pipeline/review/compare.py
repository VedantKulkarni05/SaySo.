"""Compare complete drafts with local evidence. Never modify or publish drafts."""

from collections import Counter
from difflib import unified_diff
import json
from pathlib import Path
import re

from bs4 import BeautifulSoup

from pipeline.extract.tables import FIELDS, SOURCES
from pipeline.validate.drafts import validate_drafts

WORK = Path(__file__).resolve().parents[1] / "work"


def norm(text):
    return " ".join(text.split())


def text(node):
    return norm(node.get_text(" ", strip=True))


def inspect_table(table):
    """Read physical cells separately from the extractor and check logical widths."""
    rows, issues = [], []
    occupied = set()
    widths = []
    nested = bool(table.find("table"))
    if nested:
        issues.append("nested table")
    for tr in table.select("tr"):
        if tr.find_parent("table") is not table:
            continue
        row = []
        y, x = len(rows), 0
        for cell in tr.find_all(["td", "th"], recursive=False):
            while (y, x) in occupied:
                x += 1
            item = {"text": text(cell)}
            for key in ("rowspan", "colspan"):
                if key in cell.attrs:
                    item[key] = int(cell[key])
            height, width = item.get("rowspan", 1), item.get("colspan", 1)
            if not (1 <= height <= 256 and 1 <= width <= 256):
                raise ValueError("Unsupported table span")
            for i in range(y, y + height):
                for j in range(x, x + width):
                    if (i, j) in occupied:
                        issues.append("overlapping spans")
                    occupied.add((i, j))
            x += width
            row.append(item)
        if row:
            rows.append(row)
            widths.append(sum(i == y for i, _ in occupied))
    if len(set(widths)) != 1 or any(i >= len(rows) for i, _ in occupied):
        issues.append(f"irregular grid widths {widths}")
    totals = 0
    if rows and rows[-1][0]["text"].casefold() == "total amount":
        amounts = rows[-1][1:]
        components = rows[1:-1]
        if nested or not components or not amounts or any(
            len(row) != len(amounts) + 2 for row in components
        ) or issues:
            issues.append("cannot reliably align total columns")
        else:
            for index, amount in enumerate(amounts):
                values = [row[index + 2] for row in components] + [amount]
                numbers = [re.sub(r"[₹,\s]", "", v["text"]) for v in values]
                if not all(n.isdecimal() for n in numbers):
                    issues.append(f"unrecognized amount in column {index + 3}")
                elif sum(map(int, numbers[:-1])) != int(numbers[-1]):
                    issues.append(f"total mismatch in column {index + 3}")
                else:
                    totals += 1
    layout = {"rows": rows}
    if nested:
        layout["nested"] = True
    return layout, issues, totals


def compare(record, panel, saved):
    fields, layouts, issues = {}, {}, []
    totals = 0
    for body in panel.select(".modal-body .card-body"):
        header = body.parent.find_previous_sibling("p")
        field = FIELDS.get(text(header)) if header else None
        if not field or not text(body) or text(body).casefold() == "data not available":
            continue
        if field in fields:
            issues.append(f"repeated {field}")
        for table in list(body.select("table")):
            if table.find_parent("table") or not text(table):
                continue
            layout, warnings, count = inspect_table(table)
            totals += count
            group = layouts.setdefault(field, [])
            group.append(layout)
            issues.extend(f"{field} table {len(group)}: {w}" for w in warnings)
            lines = [" | ".join(c["text"] for c in row) for row in layout["rows"]]
            table.replace_with("\n" + "\n".join(lines) + "\n")
        for br in body.select("br"):
            br.replace_with("\n")
        for block in body.select("li,p,div"):
            block.append("\n")
        fields[field] = body.get_text()
    if layouts != saved.get("layouts", {}):
        issues.append("saved cell values or spans differ")
    for field in sorted(set(FIELDS.values()) | {"conditions", "deadline"}):
        actual = record.get(field, "")
        if isinstance(actual, list):
            actual = "\n".join(map(str, actual))
        expected = fields.get(field, "")
        if field in layouts:
            left, right = ([norm(line) for line in value.splitlines() if line.strip()]
                           for value in (expected, actual))
        else:
            left, right = norm(expected).split(), norm(actual).split()
        if left != right:
            delta = list(unified_diff(left, right, fromfile="source", tofile="draft", n=1, lineterm=""))
            issues.append(f"{field} differs: " + " ".join(delta[:12]))
    return issues, totals, sum(map(len, layouts.values()))


def audit(work):
    queue, results = {}, {}
    for url in SOURCES.values():
        slug = url.split("/")[-1]
        path = work / "drafts" / f"{slug}.json"
        report = json.loads(path.with_suffix(".review.json").read_text())
        flags = {item["id"]: item for item in report["review"]}
        for rec in json.loads(path.read_text()):
            key = rec["id"]
            flag = flags.get(key, {})
            if flag.get("missing"):
                continue
            identity = (url, rec["department"], rec["source"]["title"])
            if identity in queue or key in results:
                raise ValueError(f"Duplicate draft: {key}")
            queue[identity] = (rec, flag)
            results[key] = {"title": identity[2], "category": slug, "evidence": [],
                            "group": "complex" if flag.get("tables") else "quick",
                            "issues": [], "totals": 0, "tables": 0}
            if rec["source"]["url"] != url:
                results[key]["issues"].append("source URL mismatch")
    gaps = validate_drafts([rec for rec, _ in queue.values()])
    for key, reasons in gaps.items():
        results[key]["issues"].extend(reasons)
    for path in sorted((work / "raw").iterdir()):
        if not path.is_file():
            continue
        with path.open("rb") as stream:
            header = stream.read(512).decode(errors="ignore")
        match = re.search(r"saved from url=\(\d+\)(https://[^?\s]+)(?:\?[^\s]*)?\s*-->", header)
        if not match or match[1] not in SOURCES.values():
            continue
        page = BeautifulSoup(path.read_text(encoding="utf-8"), "html.parser")
        for row in page.select("#schemeTable tbody tr"):
            cells = row.find_all("td", recursive=False)
            if len(cells) < 4:
                continue
            identity = (match[1], text(cells[0]), text(cells[2]))
            if identity not in queue:
                continue
            record, flag = queue[identity]
            result = results[record["id"]]
            target = "details-modal-" + row.get("data-index", "")
            panels = page.find_all(id=target)
            button = row.select_one(".details-btn")
            if (len(panels) != 1 or not button or
                    button.get("onclick") != f"openModal('{target}')" or
                    flag.get("panel", target) != target):
                result["issues"].append("ambiguous detail panel")
                continue
            if norm(record.get("application", "")) != text(cells[1]):
                result["issues"].append("application differs")
            issues, totals, tables = compare(record, panels[0], flag)
            result["issues"].extend(issues)
            result["evidence"].append({"file": path.name, "panel": target})
            result["totals"], result["tables"] = totals, tables
    for result in results.values():
        if not result["evidence"]:
            result["issues"].append("no matching source row")
        result["issues"] = sorted(set(result["issues"]))
        result["outcome"] = "check" if result["issues"] else "match"
    return results


if __name__ == "__main__":
    results = audit(WORK)
    output = WORK / "reviews" / "comparison.json"
    output.parent.mkdir(exist_ok=True)
    output.write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n")
    print(Counter((r["group"], r["outcome"]) for r in results.values()))
    print("Tables:", sum(r["tables"] for r in results.values()))
    print("Totals matched:", sum(r["totals"] for r in results.values()))
    for r in results.values():
        if r["issues"]:
            print(r["title"][:45], str(r["issues"])[:175])
