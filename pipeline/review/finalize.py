"""Snapshot a reviewed candidate batch separately from human approvals."""

from collections import Counter
from hashlib import sha256

from pipeline.publish.prepare import POLICY, encode, read
from pipeline.review.compare import WORK
from pipeline.validate.drafts import validate_drafts

# Findings apply only to the exact source text reviewed in this batch.
NOTES = {
    "0ea7b58043b0e7574221652bb776e58aef8026076054337cf468da3f07a6840b":
        "ITI stipend: Details and the older MahaDBT scheme page agree on ₹500/month. The tentative panel repeats a department name.",
    "11f5f6b0e42e773cf497d5035b747500c136ce93cca9007790a28b130e1ac37b":
        "Open Merit: Details and the older MahaDBT scheme page agree on ₹50 × 10 months. Tentative panel empty.",
    "bf515d2badad34a4cad6494758d81db6c3015ac57fe5c91d5536cc55f961c76a":
        "Balsangopan: both panels give ₹2,250 per child per month. Also supported by the 30 May 2023 resolution.",
    "f8722dd2bd7250fcbaffd0fe8e36ff38fcc26115a50fc638db7a4643d274a101":
        "VJNT/SBC ZP: project preference is MahaDBT 2.0 Details. ₹500/year for classes 5–7 and ₹1,000/year for 8–10. UMANG differs.",
}


def finalize(folder):
    candidates = read(folder / "candidates.json")
    queue = read(folder / "review-queue.json")
    excluded = read(folder / "excluded.json")
    if candidates.keys() != queue.keys() or candidates.keys() & excluded.keys():
        raise ValueError("Inconsistent review inputs")
    if validate_drafts([item["record"] for item in candidates.values()]):
        raise ValueError("Incomplete candidate")
    manifest = {}
    for key, item in queue.items():
        entry = candidates[key]
        record = entry["record"]
        digest = sha256(encode(record).encode()).hexdigest()
        if (key != record["id"] or key in POLICY["excluded"] or not entry["evidence"]
                or digest != entry["digest"] or digest != item["digest"]):
            raise ValueError(f"Stale or excluded candidate: {key}")
        reasons = list(item["focus"])
        if digest in NOTES:
            reasons.append(NOTES[digest])
        if key in POLICY["holds"]:
            reasons.insert(0, POLICY["holds"][key])
            decision = "hold"
        elif item["priority"] == "investigate" and digest not in NOTES:
            raise ValueError(f"Unresolved source discrepancy: {key}")
        else:
            decision = "pending human approval"
        manifest[key] = dict(digest=digest, decision=decision, notes=reasons)
    return manifest


if __name__ == "__main__":
    folder = WORK / "release"
    manifest = finalize(folder)
    fingerprint = sha256(encode(manifest).encode()).hexdigest()
    output = folder / f"batch-{fingerprint[:12]}"
    output.mkdir(exist_ok=True)
    (output / "manifest.json").write_text(encode(manifest), encoding="utf-8")
    candidates = read(folder / "candidates.json")
    lines = ["# SaySo candidate review", "", f"Batch `{fingerprint}`", ""]
    for key in sorted(manifest, key=lambda k: (manifest[k]["decision"], not manifest[k]["notes"], k)):
        item = manifest[key]
        record = candidates[key]["record"]
        lines.extend([f"## {record['source']['title']}", "", record["department"],
                      "", f"{item['decision']} · `{key}`", ""])
        lines.extend(f"- {note}" for note in item["notes"])
        lines.extend(["", record["source"]["url"], ""])
        for ref in candidates[key]["evidence"]:
            lines.append(f"- {ref['file']} / {ref['panel']}")
        for field in ("summary", "benefits", "eligibility", "documents", "application", "renewal"):
            if field in record:
                value = record[field]
                lines.extend(["", f"**{field.title()}**", "", "~~~text",
                              value if isinstance(value, str) else "\n".join(value), "~~~"])
        lines.append("")
    (output / "review.md").write_text("\n".join(lines), encoding="utf-8")
    print(output, Counter(item["decision"] for item in manifest.values()))
