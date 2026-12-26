"""Extract draft records from locally saved English MahaDBT scheme tables."""

import argparse
from datetime import date
import hashlib
import json
from pathlib import Path
import re
import sys

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from pipeline.clean.sections import clean, section

from bs4 import BeautifulSoup
from jsonschema import Draft202012Validator, FormatChecker

ROOT = Path(__file__).resolve().parents[2]
SLUGS = {
    "college": "college-student",
    "school": "school-student",
    "pensioner": "pensioner",
    "divyang": "divyang",
    "others": "others",
}
SOURCES = {name: f"https://mahadbt2.maharashtra.gov.in/{slug}" for name, slug in SLUGS.items()}
FIELDS = {
    "Description": "summary",
    "Benefits": "benefits",
    "Eligibility": "eligibility",
    "Documents Required": "documents",
    "Documents": "documents",
    "Documents Name": "documents",
    "Document Required": "documents",
    "Required Documents Name": "documents",
    "Renewal Policy": "renewal",
    "नूतनीकरण धोरण": "renewal",
}


def parse_page(html, category):
    if not re.search(r"saved from url=\(\d+\)" + re.escape(SOURCES[category]) + r"(?:\?[^\s]*)?\s*-->", html[:512]):
        raise ValueError(f"Expected a Chrome save of the MahaDBT {category} page")
    page = BeautifulSoup(html, "html.parser")
    rows = page.select("#schemeTable tbody tr[data-index]")
    if not rows:
        raise ValueError("No named scheme rows found")
    return page, rows


def extract(html, retrieved_on, limit=3):
    return extract_pages([html], retrieved_on, limit)[0]


def extract_pages(snapshots, retrieved_on, limit=None, *, category="college"):
    schema = json.loads((ROOT / "data/scheme.schema.json").read_text())
    validator = Draft202012Validator(schema, format_checker=FormatChecker())
    drafts = {}
    expected = set()
    matched = {}
    review = []
    for page_number, html in enumerate(snapshots, 1):
        page, rows = parse_page(html, category)
        expected.update(panel["id"] for panel in page.select('[id^="details-modal-"]'))
        for row in rows[:limit]:
            record, target, tables, repeated = parse_row(page, row, retrieved_on, category)
            validator.validate(record)
            key = record["id"]
            if target in matched and matched[target] != key:
                raise ValueError(f"Conflicting titles for {target}")
            matched[target] = key
            if key in drafts:
                if drafts[key] != record:
                    raise ValueError(f"Conflicting drafts for {key}")
                continue
            drafts[key] = record
            missing = [f for f in ("summary", "eligibility", "benefits", "documents")
                       if f not in record]
            if tables or missing or repeated:
                review.append({"id": key, "title": record["source"]["title"],
                               "panel": target, "tables": sorted(tables), "missing": missing,
                               "layouts": tables, "snapshot": page_number,
                               **({"repeated": repeated} if repeated else {})})
    if not drafts:
        raise ValueError("No schemes extracted")
    return list(drafts.values()), {
        "matched": len(matched), "unmatched": sorted(expected - matched.keys()), "review": review
    }


def parse_row(page, row, retrieved_on, category):
    cells = row.find_all("td", recursive=False)
    department, application, title = map(clean, cells[:3])
    target = f"details-modal-{row['data-index']}"
    button = row.select_one("button.details-btn")
    panels = page.find_all(id=target)
    if (not button or button.get("onclick") != f"openModal('{target}')"
            or len(panels) != 1):
        raise ValueError(f"Ambiguous detail link for {title}")
    # Page indices change across saves. Scope the draft ID to the department.
    key = hashlib.sha256(f"{department}\n{title}".encode()).hexdigest()[:16]
    record = {
        "id": f"{category}-{key}", "status": "draft",
        "source": {"url": SOURCES[category], "title": title, "retrievedOn": retrieved_on},
        "department": department, "application": application,
    }
    tables = {}
    repeated = {}
    for label in panels[0].select(".modal-body p.fw-bold"):
        field = FIELDS.get(clean(label))
        if not field:
            continue
        body = label.parent.select_one(".card-body")
        if not body:
            raise ValueError(f"Missing section body for {title}: {field}")
        value, layouts = section(body)
        if value is None:
            continue
        if layouts:
            tables.setdefault(field, []).extend(layouts)
        if field in record and category == "others":
            repeated.setdefault(field, []).append(value)
            continue
        if field in record:
            raise ValueError(f"Repeated section for {title}: {field}")
        record[field] = [value] if field in ("documents", "benefits", "eligibility") else value
    if category != "others" and not any(field in record for field in FIELDS.values()):
        raise ValueError(f"No recognized details for {title}")
    return record, target, tables, repeated


def main(category=None):
    parser = argparse.ArgumentParser(description=__doc__)
    if category is None:
        parser.add_argument("category", choices=SOURCES)
    parser.add_argument("snapshots", type=Path, nargs="+")
    parser.add_argument("--retrieved-on", required=True, type=date.fromisoformat)
    parser.add_argument("--limit", type=int, choices=range(1, 16), help="Rows per page (default: all)")
    args = parser.parse_args()
    category = category or args.category
    records, report = extract_pages(
        (path.read_text(encoding="utf-8") for path in args.snapshots),
        args.retrieved_on.isoformat(), args.limit, category=category,
    )
    write_results(SLUGS[category], records, report)


def write_results(slug, records, report):
    output = ROOT / f"pipeline/work/drafts/{slug}.json"
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(records, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(records)} drafts to {output}")
    output.with_suffix(".review.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if "matched" in report:
        print(f"Matched {report['matched']} panels, {len(report['unmatched'])} unmatched")


if __name__ == "__main__":
    main()
