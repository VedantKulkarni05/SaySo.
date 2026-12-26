"""Check local draft datasets without changing their review status."""

import argparse
from datetime import date
import json
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker

ROOT = Path(__file__).resolve().parents[2]


def validate_drafts(records, expected=None):
    if not isinstance(records, list) or not records:
        raise ValueError("Expected a non-empty array of drafts")
    if expected is not None and len(records) != expected:
        raise ValueError(f"Expected {expected} drafts, found {len(records)}")
    schema = json.loads((ROOT / "data/scheme.schema.json").read_text())
    validator = Draft202012Validator(schema, format_checker=FormatChecker())
    seen = set()
    gaps = {}
    for record in records:
        validator.validate(record)
        key = record["id"]
        if record["status"] != "draft" or key in seen:
            raise ValueError(f"Non-draft or duplicate ID: {key}")
        seen.add(key)
        if "deadline" in record and date.fromisoformat(record["deadline"]) < date.fromisoformat(
            record["source"]["retrievedOn"]
        ):
            gaps.setdefault(key, []).append("check expired deadline")
        for field in ("department", "application", "summary", "benefits", "eligibility", "documents"):
            if field not in record:
                gaps.setdefault(key, []).append(f"missing {field}")
    return gaps


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dataset", type=Path)
    parser.add_argument("--expected", type=int)
    args = parser.parse_args()
    records = json.loads(args.dataset.read_text(encoding="utf-8"))
    gaps = validate_drafts(records, args.expected)
    print(f"{len(records)} valid drafts, {len(gaps)} with missing fields or date warnings")
    for key, issues in gaps.items():
        print(key, ", ".join(issues))
