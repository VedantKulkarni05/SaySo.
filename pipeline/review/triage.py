"""Prioritize human review of source-matched candidates. Never grant approvals."""

from collections import Counter, defaultdict
import json
import re

from bs4 import BeautifulSoup

from pipeline.publish.prepare import read
from pipeline.review.compare import WORK, text


def compare_benefits(details, tentative):
    # Compare body content only. Some headings are misspelled or absent.
    def normalize(value):
        return re.sub(r"[\s|\u200b\u200d]+", "", value).strip('"')

    def numbers(value):
        return re.findall(r"\d+(?:\.\d+)?", re.sub(r"(?<=\d),(?=\d{3}\b)", "", value))

    if not tentative.strip():
        return "empty panel"
    if normalize(details) == normalize(tentative):
        return "match"
    if numbers(details) != numbers(tentative):
        return "different numbers"
    return "different wording"


def panel_text(page, record, panel):
    index = panel.removeprefix("details-modal-")
    rows = page.select(f'#schemeTable tr[data-index="{index}"]')
    if len(rows) != 1:
        return None
    cells = rows[0].find_all("td", recursive=False)
    target = f"benefit-modal-{index}"
    button = rows[0].select_one(".benefit-btn")
    panels = page.find_all(id=target)
    if (len(cells) < 3 or text(cells[0]) != record["department"]
            or text(cells[2]) != record["source"]["title"]
            or not button or button.get("onclick") != f"openModal('{target}')"
            or len(panels) != 1):
        return None
    return "\n".join(text(body) for body in panels[0].select(".modal-body .card-body"))


def triage(work):
    candidates = read(work / "release/candidates.json")
    titles = Counter(v["record"]["source"]["title"].casefold() for v in candidates.values())
    pages = defaultdict(list)
    results = {}
    for key, entry in candidates.items():
        record = entry["record"]
        title = record["source"]["title"]
        reasons = []
        if titles[title.casefold()] > 1:
            reasons.append("same title in multiple departments")
        if any("|" in line for line in record["benefits"]):
            reasons.append("check table headings and rates")
        if len(" ".join(record["eligibility"]).split()) < 5:
            reasons.append("brief eligibility wording")
        if len(" ".join(record["benefits"]).split()) < 4:
            reasons.append("brief benefit wording")
        if any(re.search(r"\b20\d{2}[-–]\d{2}\b", doc) for doc in record["documents"]):
            reasons.append("year-specific documents")
        results[key] = {"title": title, "department": record["department"],
                        "digest": entry["digest"], "focus": reasons, "checks": []}
        if "sourcePreference" in entry:
            results[key]["sourcePreference"] = entry["sourcePreference"]
        for ref in entry["evidence"]:
            pages[ref["file"]].append((key, ref["panel"]))
    for filename, refs in pages.items():
        path = work / "raw" / filename
        html = path.read_text(encoding="utf-8")
        page = BeautifulSoup(html, "html.parser")
        for key, panel in refs:
            record = candidates[key]["record"]
            details = "\n".join(record["benefits"])
            tentative = panel_text(page, record, panel)
            if not re.search(r"\)" + re.escape(record["source"]["url"]) + r"[?\s]", html[:512]):
                tentative = None
            status = "unmatched panel" if tentative is None else compare_benefits(details, tentative)
            check = {"file": filename, "panel": panel, "status": status}
            if status != "match":
                check.update(details=details, tentative=tentative)
            results[key]["checks"].append(check)
    for result in results.values():
        checks = result["checks"]
        if not checks or any(c["status"] != "match" for c in checks):
            result["priority"] = "investigate"
        elif result["focus"]:
            result["priority"] = "focused"
        else:
            result["priority"] = "standard"
    order = ["investigate", "focused", "standard"]
    return dict(sorted(results.items(), key=lambda item: order.index(item[1]["priority"])))


if __name__ == "__main__":
    queue = triage(WORK)
    output = WORK / "release/review-queue.json"
    output.write_text(json.dumps(queue, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(Counter(v["priority"] for v in queue.values()))
    print(Counter(reason for v in queue.values() for reason in v["focus"]))
    for result in queue.values():
        if result["priority"] == "investigate":
            print(result["title"], [i["status"] for i in result["checks"]])
    lines = ["# Benefit comparisons requiring review", "",
             "These are saved source excerpts. No values have been approved.", ""]
    for key, item in queue.items():
        if item["priority"] != "investigate":
            continue
        lines.extend([f"## {item['title']}", "", item["department"], "", f"`{key}`", ""])
        if "sourcePreference" in item:
            lines.extend([item["sourcePreference"]["note"], ""])
        seen = set()
        for check in item["checks"]:
            if check["status"] == "match":
                continue
            lines.extend([f"- {check['file']} / {check['panel']} ({check['status']})", ""])
            pair = check["details"], check["tentative"]
            if pair in seen:
                continue
            seen.add(pair)
            for name, value in zip(("Details", "Tentative benefits"), pair):
                lines.extend([f"**{name}**", ""])
                lines.extend("    " + line for line in (value or "(No comparison text)").splitlines())
                lines.append("")
    output.with_name("exceptions.md").write_text("\n".join(lines), encoding="utf-8")
