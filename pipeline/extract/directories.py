"""Process local Farmer and Others saves by embedded source URL."""

import argparse
from datetime import date
import hashlib
import re

from bs4 import BeautifulSoup

from pipeline.extract.tables import ROOT, clean, extract_pages, write_results
from pipeline.validate.drafts import validate_drafts

BASE = "https://mahadbt2.maharashtra.gov.in/"
HEADER = re.compile(r"<!-- saved from url=\(\d+\)" + re.escape(BASE)
                    + r"(farmer|others)(?:\?[^\s]*)?\s*-->")


def discover(folder):
    groups = {"farmer": [], "others": []}
    for path in sorted(folder.iterdir()):
        if not path.is_file():
            continue
        with path.open("rb") as stream:
            match = HEADER.search(stream.read(512).decode("utf-8", errors="ignore"))
        if match:
            groups[match[1]].append(path)
    return groups


def directory(html, category):
    match = HEADER.search(html[:512])
    if not match or match[1] != category:
        raise ValueError("Unexpected source URL")
    page = BeautifulSoup(html, "html.parser")
    listing = page.select_one("ul.mt-3.mb-0")
    if not listing:
        raise ValueError("Missing scheme directory")
    for link in listing.select("a.apply-btn"):
        link.decompose()
    entries = []
    for group in listing.find_all("li", recursive=False):
        if category == "farmer":
            entries.append(("", clean(group)))
            continue
        department = clean(group.find("strong", recursive=False))
        for item in group.select("li"):
            # The portal mixes nested lists and standalone agency labels.
            if not item.find(["strong", "ul"]):
                entries.append((department, clean(item)))
    if not entries or any(not title for _, title in entries):
        raise ValueError("Empty directory or scheme title")
    return entries


def compare_directory(entries, records):
    titles = {record["source"]["title"].casefold().rstrip(".") for record in records}
    unresolved = [{"department": dept, "title": title} for dept, title in entries
                  if title.casefold().rstrip(".") not in titles]
    return {"listed": len(entries), "title_matches": len(entries) - len(unresolved),
            "unresolved": unresolved}


def process(paths, category, captured):
    entries = directory(paths[0].read_text(encoding="utf-8"), category)
    for path in paths[1:]:
        if directory(path.read_text(encoding="utf-8"), category) != entries:
            raise ValueError("Directory changed across saves. Review before combining.")
    if category == "farmer":
        records = []
        for _, title in entries:
            key = hashlib.sha256(title.encode()).hexdigest()[:16]
            records.append({"id": f"farmer-{key}", "status": "draft",
                            "source": {"title": title, "url": BASE + category,
                                       "retrievedOn": captured}})
        report = {"listing_only": True, "listed": len(entries)}
    else:
        records, report = extract_pages(
            (p.read_text(encoding="utf-8") for p in paths), captured, category=category)
        report["directory"] = compare_directory(entries, records)
    report["snapshots"] = [p.name for p in paths]
    report["warnings"] = validate_drafts(records)
    write_results(category, records, report)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--retrieved-on", required=True, type=date.fromisoformat)
    args = parser.parse_args()
    for category, paths in discover(ROOT / "pipeline/work/raw").items():
        if not paths:
            raise SystemExit(f"Missing {category} save")
        process(paths, category, args.retrieved_on.isoformat())
