"""Compare reviewed pilot fields against their saved MahaDBT detail panels.

The published manifest contains hashes and field names only. HTML stays in work/raw.
"""
import argparse
import hashlib
import json
from pathlib import Path

from pipeline.extract.tables import parse_page, parse_row

ROOT = Path(__file__).resolve().parents[2]
FIELDS = ("summary", "eligibility", "benefits", "documents", "application", "renewal", "deadline")


def digest(data):
    return hashlib.sha256(data).hexdigest()


def audit(snapshots, retrieved_on):
    pilot_ids = json.loads((ROOT / "data/eligibility-review.json").read_text())["pilots"]
    captures = {key: [] for key in pilot_ids}
    # Resolve rows by the same department/title identity as extraction. Never
    # search an entire HTML page for a quote from an unrelated scholarship.
    for path in snapshots:
        raw = path.read_bytes()
        page, rows = parse_page(raw.decode("utf-8"), "college")
        for row in rows:
            record, _, _, _ = parse_row(page, row, retrieved_on, "college")
            if record["id"] in captures:
                captures[record["id"]].append((digest(raw), record))

    result = {}
    for key in pilot_ids:
        raw = (ROOT / "data/schemes" / f"{key}.json").read_bytes()
        record = json.loads(raw)
        matches = captures[key]
        same_source = bool(matches) and all(
            d["source"] == record["source"] and d["department"] == record["department"]
            for _, d in matches
        )
        checked = [
            field for field in FIELDS
            if field in record and same_source
            and all(d.get(field) == record[field] for _, d in matches)
        ]
        result[key] = {
            "sourceSha256": digest(raw),
            "captureSha256": sorted({sha for sha, _ in matches}),
            "fields": checked,
            "unmatchedFields": [field for field in FIELDS if field in record and field not in checked],
        }
    return {"version": 1, "pilots": result}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("captures", type=Path, nargs="+")
    parser.add_argument("--retrieved-on", required=True)
    parser.add_argument("--write", action="store_true", help="Update the public audit manifest")
    args = parser.parse_args()
    report = audit(args.captures, args.retrieved_on)
    for key, item in report["pilots"].items():
        print(key, f'{len(item["fields"])} fields matched, {len(item["unmatchedFields"])} unmatched')
    target = ROOT / "data/evidence-review.json"
    if args.write:
        target.write_text(json.dumps(report, indent=2) + "\n")
    elif json.loads(target.read_text()) != report:
        raise SystemExit("Evidence review changed. Inspect captures and re-run with --write after review.")
    if any(item["unmatchedFields"] for item in report["pilots"].values()):
        raise SystemExit("Unmatched fields cannot receive a capture-checked citation.")


if __name__ == "__main__":
    main()
