"""Suggest rules from known MahaDBT wording. Never modify reviewed files."""
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PILOT = {
    "college-4812f979cca7fcb8": ("summary", "Confirm institutional recognition and merit selection with the department."),
    "college-e94e1c05b07e8ca8": ("summary", "Confirm institutional recognition and merit selection with the department."),
    "college-a98f7c6a6e52ca15": ("summary", "Confirm the recognised college and location criteria with MahaDBT."),
    "college-925991566d7fcbf4": ("benefits", "Confirm whether a new application in Class 12 is accepted."),
    "college-a67f7636bfb59ee6": ("summary", "Confirm postgraduate admission requirements with MahaDBT."),
}


def check(field, operator, value):
    return {"field": field, "operator": operator, "value": value}


def suggest(line):
    """Only complete recognised sentences can produce a proposed check."""
    if line == "Student must be pursuing Undergraduation in Physics/Maths":
        return {"checks": [check("physicsOrMathsUndergraduate", "eq", True)]}
    if line == "Need to passed 10th standard exam from The State Government Vidyanikethan only.":
        return {"checks": [check("stateVidyaniketanClass10", "eq", True)]}
    if line == "Need to get 60% marks in 10th standard.":
        return {"blocked": "Confirm whether 60% in Class 10 is a minimum."}
    if line == "Need to get in 12th std with atleast 60% in science exam and more than 60% in Maths & Physics.":
        return {"blocked": "Class 12 requires at least 60% in Science and more than 60% in Maths and Physics. Confirm how the subject marks are calculated."}
    if line in ("Applicant must be studying in Class 11 or 12.",
                "Students must be Studying in 11th or 12th"):
        return {"checks": [check("currentClass", "in", [11, 12])]}
    if line in ("Student should be resident of Maharashtra",
                "The applicant must be a resident of the Maharashtra State",
                "The applicant must be a resident of the Maharashtra State.",
                "The applicant must be a resident of Maharashtra State."):
        return {"checks": [check("maharashtraResident", "eq", True)]}
    if line == "Student should belong to SC":
        return {"manual": "Show the SC requirement for private self-verification. Do not request caste."}
    if line == "There is no income limit for the Scholarship":
        return {"note": "No income question."}
    if line == "The beneficiary should not do a part-time or full-time job anywhere.":
        return {"checks": [check("hasPartOrFullTimeJob", "eq", False)]}
    if line == "Maharashtrian Students studying Out of Maharashtra cannot apply for this scheme.":
        return {"checks": [check("studiesInMaharashtra", "eq", True)]}
    match = re.fullmatch(
        r"Applicant must have secured a minimum of (\d+) percent marks in the SSC examination in First Attempt\.", line)
    if match:
        return {"checks": [check("firstAttemptSscPercent", "gte", int(match[1]))]}
    match = re.fullmatch(
        r"The continuance of scholarships is subject to satisfactory progress and securing at least (\d+) % marks at the end of the first year of Junior College Beneficary Category - All Categories", line)
    if match:
        return {"when": "renewal", "checks": [check("class11Percent", "gte", int(match[1]))],
                "manual": "Satisfactory progress needs confirmation beyond the marks check."}
    match = re.fullmatch(r"Students should secure (\d+)% and above in 10th", line)
    if match:
        return {"checks": [check("class10Percent", "gte", int(match[1]))]}
    match = re.fullmatch(
        r"Annual income of the applicant's parents should be less than/equal to Rs\. (\d{1,3}(?:,\d{3})*)/- limit\.", line)
    if match:
        return {"checks": [check("annualParentsIncomeInr", "lte", int(match[1].replace(",", "")))]}
    if "Law, Commerce & Arts" in line and "Science" in line:
        return {"blocked": "Confirm whether marks are inclusive minimums and how other streams are treated."}
    return {"blocked": "Check the full wording and exceptions before defining a comparison."}


def draft(raw):
    scheme = json.loads(raw)
    field, reason = PILOT[scheme["id"]]
    if scheme["status"] != "verified":
        raise ValueError("Expected a verified record")
    criteria = []
    for section in ("eligibility", "renewal"):
        values = scheme.get(section, [])
        for text in [values] if isinstance(values, str) else values:
            for line in text.splitlines():
                if line.strip():
                    criteria.append({"section": section, "evidence": line, **suggest(line)})
    if scheme["id"] == "college-e94e1c05b07e8ca8":
        for line in ("• Beneficiary Category: all category (only UG students)", "• 11-12th Rs. 100 per month."):
            if line not in scheme["benefits"][0].splitlines():
                raise ValueError("Review Vidyaniketan study levels again")
        criteria.append({"section": "benefits", "evidence": "• Beneficiary Category: all category (only UG students)",
                         "blocked": "The record says undergraduate students only but also lists Classes 11 and 12. Confirm the eligible study level."})
        criteria.append({"section": "benefits", "evidence": "• 11-12th Rs. 100 per month.",
                         "manual": "The benefit for Classes 11 and 12 needs confirmation."})
    context = scheme[field]
    criteria.append({"section": field, "evidence": context if isinstance(context, str) else context[0].splitlines()[0],
                     "manual": reason})
    return {"schemeId": scheme["id"], "status": "draft", "source": scheme["source"],
            "sourceSha256": hashlib.sha256(raw).hexdigest(), "criteria": criteria}


if __name__ == "__main__":
    output = ROOT / "pipeline/work/eligibility"
    output.mkdir(parents=True, exist_ok=True)
    for scheme_id in PILOT:
        filename = f"{scheme_id}.json"
        proposal = draft((ROOT / "data/schemes" / filename).read_bytes())
        (output / filename).write_text(json.dumps(proposal, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"{filename}: {len(proposal['criteria'])} source entries for review")
