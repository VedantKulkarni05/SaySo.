"""Separate review candidates from exclusions and publish only explicit approvals."""

import argparse
from datetime import date
from hashlib import sha256
import json

from jsonschema import Draft202012Validator, FormatChecker

from pipeline.review.compare import WORK, audit
from pipeline.validate.drafts import ROOT, validate_drafts


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def encode(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, indent=2) + "\n"


POLICY = read(ROOT / "data/release-policy.json")


def partition(records, comparisons):
    gaps = validate_drafts(records)
    candidates, excluded = {}, {}
    for record in records:
        key = record["id"]
        check = comparisons.get(key, {})
        reasons = gaps.get(key, []) + check.get("issues", [])
        preference = POLICY["sourcePreferences"].get(key)
        if key in POLICY["excluded"]:
            reasons.append(POLICY["excluded"][key])
        if preference and record["source"]["url"] != preference["url"]:
            reasons.append("Unexpected source for selected scheme")
        if not reasons and (check.get("outcome") != "match" or not check.get("evidence")):
            reasons.append("no confirmed source match")
        if reasons:
            excluded[key] = {"record": record, "reasons": reasons}
        else:
            digest = sha256(encode(record).encode()).hexdigest()
            candidates[key] = {"record": record, "digest": digest, "evidence": check["evidence"]}
            if preference:
                candidates[key]["sourcePreference"] = preference
    return candidates, excluded


def publish(candidates, approvals, destination):
    validator = Draft202012Validator(read(ROOT / "data/scheme.schema.json"),
                                     format_checker=FormatChecker())
    staged = {}
    for key, approval in approvals.items():
        entry = candidates.get(key)
        if key in POLICY["holds"]:
            raise ValueError(f"Publication hold: {key}: {POLICY['holds'][key]}")
        if key in POLICY["excluded"] or not entry or approval["digest"] != entry["digest"]:
            raise ValueError(f"Excluded or changed since review: {key}")
        record = entry["record"]
        verified = approval["verifiedOn"]
        if not record["source"]["retrievedOn"] <= verified <= date.today().isoformat():
            raise ValueError(f"Invalid verification date for {key}")
        final = dict(record, status="verified", verifiedOn=verified)
        validator.validate(final)
        staged[destination / f"{key}.json"] = encode(final)
    # Never silently delete or overwrite an existing release.
    for path in destination.glob("*.json"):
        if path not in staged or read(path) != json.loads(staged[path]):
            raise ValueError(f"Review existing publication before replacing: {path.name}")
    for path, content in staged.items():
        if not path.exists():
            with path.open("x", encoding="utf-8") as output:
                output.write(content)
    return len(staged)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--publish", action="store_true")
    args = parser.parse_args()
    records = [record for path in sorted((WORK / "drafts").glob("*.json"))
               if not path.name.endswith(".review.json") for record in read(path)]
    candidates, excluded = partition(records, audit(WORK))
    folder = WORK / "release"
    folder.mkdir(exist_ok=True)
    for name, data in (("candidates", candidates), ("excluded", excluded)):
        (folder / f"{name}.json").write_text(encode(data), encoding="utf-8")
    print(f"{len(candidates)} candidates, {len(excluded)} excluded")
    if args.publish:
        approvals = folder / "approvals.json"
        count = publish(candidates, read(approvals) if approvals.exists() else {},
                        ROOT / "data/schemes")
        print(f"{count} approved records published")
