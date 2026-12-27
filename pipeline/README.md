# Data preparation pipeline

This independent Python pipeline prepares the official MahaDBT 2.0 data for SaySo.

1. Save official pages locally in `work/raw/` and record their URLs and retrieval date.
2. `extract/`: extract structured information.
3. `clean/`: normalize records without changing the meaning of official rules.
4. `validate/`: validate structure, completeness, and source references.
5. `review/`: human verification of extracted data against official sources.
6. `publish/`: publish only verified records to `../data/schemes/`.

Use `work/` for raw and intermediate files (ignored by Git). Never publish raw or unverified records. Keep all scheme facts traceable to official sources.

## Source coverage

The December 2026 captures show how the six categories differ. Match each detail panel to its row by identifier and department. Verify document links separately and keep unresolved listings out of the release. Check the portal’s [copyright policy](https://mahadbt2.maharashtra.gov.in/copyright-policy) and access rules before collecting new pages.

| Page | Observed content | Collection decision |
| --- | --- | --- |
| [College students](https://mahadbt2.maharashtra.gov.in/college-student) | Searchable table with department, application route and scheme name. Marathi rows can have English details. Some eligibility text describes documents. | Keep original wording. Check each detail against its row and review documents separately. |
| [School students](https://mahadbt2.maharashtra.gov.in/school-student) | Institution-mediated applications, Marathi details, renewal information and durations in working days. | Preserve who applies and distinguish renewal from fresh applications. A duration alone gives no closing date. |
| [Farmers](https://mahadbt2.maharashtra.gov.in/farmer) | List of names with outbound links. The sampled page lacks the other categories' detail panels. | Capture draft names only where details are absent. Keep external destinations out of the evidence set. |
| [Pensioners](https://mahadbt2.maharashtra.gov.in/pensioner) | Department-mediated applications. One panel combines age, family income and previous receipt of benefits. Some renewal information is unavailable. | Preserve inclusive limits, Marathi numerals and prior-benefit conditions. Missing renewal information stays unknown. |
| [Divyang](https://mahadbt2.maharashtra.gov.in/divyang) | Grade-dependent monthly amounts, exceptions and residence exclusions. Some application periods are unavailable. | Keep benefit tiers and exceptions together. Never infer a flat benefit or a deadline. |
| [Others](https://mahadbt2.maharashtra.gov.in/others) | Department-grouped directory with outbound links plus a separate searchable table and detail panels. Application routes vary. | Inspect both sections. Flag matching names and departments for review before merging records. |

## Scheme contract

See the [JSON Schema](../data/scheme.schema.json). Use the final path segment of the source URL as the category. Keep a stable SaySo ID independent of the exact official title in `source.title`. Use the department and official ID when available to distinguish similar entries.

- A draft can start with ID, status and source. Omit unknown fields. Missing documents or conditions do not imply that none apply.
- Keep complete eligibility wording, including exceptions. Optional numeric conditions capture only explicit comparisons with supporting text. For example, `lte` includes the threshold and `lt` excludes it. These partial conditions cannot determine eligibility on their own.
- Only a human reviewer may set `verified` and `verifiedOn`. Check the source match, dates, amounts, exceptions and unresolved gaps first. The schema checks structure only. The dataset builder requires verified status, complete fields and valid review dates.

Run the contract tests from the repository root in a Python virtual environment.

```sh
python -m pip install -r pipeline/requirements-dev.txt
python -m unittest discover -s tests/unit -p 'test_scheme_schema.py'
```

## Offline college extraction

From the project root, install the dependencies above. Use a logged-out English Chrome save of the college page. Supply the actual capture date and filename.

```sh
python pipeline/extract/college.py pipeline/work/raw/college-page-*.html --retrieved-on 2026-12-24
python -m unittest discover -s tests/unit
```

Each run replaces the ignored file `pipeline/work/drafts/college-student.json`. Use saves from the same session. By default all visible rows are processed. Use `--limit 3` for a three-row pilot per page. Identical drafts are deduplicated and conflicting drafts stop the run. Check `college-student.review.json` alongside the drafts for unmatched panels, table layouts and missing sections. Only rows with matching Details buttons and unique panels are extracted. IDs derive from department and title and need review if either changes.

Each list field initially holds the full section as a single text block to preserve context. Check original table headers and merged cells manually. Review dates, numeric rules and document requirements before publishing. Do not put the draft array in `data/schemes/`.

## College draft checks

Run this after extraction for the four December 2026 saves. Change the expected count for a different source snapshot.

```sh
python pipeline/validate/drafts.py pipeline/work/drafts/college-student.json --expected 59
```

Empty datasets, duplicate IDs, incorrect counts, non-drafts and schema violations fail validation. Missing fields and past deadlines require review. Extraction checks the text of recognized sections against the HTML after ignoring whitespace and generated separators.

The review file records the one-based input position in `snapshot` and the detail dialog ID in `panel`. Use `layouts` to compare table rows and merged cells with the saved page. Nested tables retain their text within the parent cell and are flagged for manual inspection. All drafts still need human verification, including records without warnings.

## School student drafts

Use the same English table extractor with the school category. The December save contains all 15 rows in one file.

```sh
python pipeline/extract/students.py school "pipeline/work/raw/School Student - MahaDBT.html" --retrieved-on 2026-12-24
python pipeline/validate/drafts.py pipeline/work/drafts/school-student.json --expected 15
```

The extractor checks the saved host and category, drops query parameters from the source URL and accepts the Marathi renewal heading found in the English save. It preserves explicit statements about documents. Review the drafts and `school-student.review.json` before publication. Use `college` with the same command for college snapshots.

## Pensioner and Divyang drafts

Use the shared table extractor with the corresponding English save. Adjust the dates and expected counts for later snapshots.

```sh
python pipeline/extract/tables.py pensioner "pipeline/work/raw/Pensioner - MahaDBT.html" --retrieved-on 2026-12-24
python pipeline/extract/tables.py divyang "pipeline/work/raw/Divyang - MahaDBT.html" --retrieved-on 2026-12-24
python pipeline/validate/drafts.py pipeline/work/drafts/pensioner.json --expected 3
python pipeline/validate/drafts.py pipeline/work/drafts/divyang.json --expected 2
```

The accompanying review files flag missing document lists and benefit tables. An absent section or an unavailable value leaves the document requirements unknown. Preserve explicit statements that no documents are required.

## Farmer and Others snapshots

Keep one capture session in the top level of `pipeline/work/raw/`. The command identifies these two categories from the saved MahaDBT URL regardless of filename. Use the actual capture date.

```sh
python -m pipeline.extract.directories --retrieved-on 2026-12-24
```

Farmer drafts contain listing titles only. Others drafts come from visible table rows. The review file records incomplete panels, repeated fields, and directory titles without a table match. Matching ignores case and trailing periods. A title match alone does not verify identity. Review unresolved titles against the source before merging or adding records. External links are never fetched.

## Automated source comparison

Run `python -m pipeline.review.compare` from the project root after extraction. The command reads saved HTML and drafts offline and writes `pipeline/work/reviews/comparison.json`. It excludes Farmer listings and records already marked with missing fields in the extraction reports.

Filter for `"outcome": "check"` to see exceptions. Each result includes source filenames and panel IDs. The comparison checks the category, department, title, application route, recognized section text, ordered benefit cells and merged-cell spans. It recomputes supported allowance totals when the table layout is unambiguous. Nested tables and inconsistent widths require inspection.

A match means the checked draft fields agree with the saved snapshot after whitespace normalization. It does not establish that the source is current, that the official rules are complete, or that an eligibility interpretation is correct. This command never sets verified status or publishes data. Rerun after changes to drafts or snapshots.

## Release review

Run `python -m pipeline.publish.prepare` from the repository root. This reruns the offline comparison and writes local `pipeline/work/release/candidates.json` and `excluded.json`. Missing fields, missing evidence and unresolved comparisons block publication. A candidate remains a draft.

After checking a candidate against the official source, add its ID, exact digest and actual review date to the local file `pipeline/work/release/approvals.json`. The following is a format example only.

```json
{
  "example-id": {
    "digest": "copy the reviewed candidate digest here",
    "verifiedOn": "2026-12-24"
  }
}
```

Run `python -m pipeline.publish.prepare --publish` followed by `npm run data:build`. The publisher checks the full approval list before writing. A changed draft needs a new approval. Existing publications that differ from the approved set require explicit reconciliation. Only reviewed `data/schemes/<id>.json` files belong in Git. Inspect those diffs during PR review because the local evidence and approval file are unavailable to CI.

The build and runtime check verified status, dates, official category URLs, and complete fields including documents. Empty datasets are supported. An empty approval list makes no new records available. Dates and status are declarations by the reviewer, not proof of official accuracy.

### Prioritize candidate reviews

Run `python -m pipeline.publish.prepare` and then `python -m pipeline.review.triage` after any source or draft changes. Open `pipeline/work/release/exceptions.md` for paired evidence excerpts and `review-queue.json` in the same folder for the full queue.

- Investigate mismatched or unavailable tentative benefits first. Different numbers or wording require checking context. Agreement between two panels on the same portal is not independent confirmation.
- Focus on similar scheme names across departments, benefit tables, short criteria or benefit text, and year-specific document requirements.
- Standard records have no flags from these checks. They still require the usual human approval.

The queue is advisory. It never writes approvals or changes publication status.

### Freeze a candidate batch

After preparation and triage, run `python -m pipeline.review.finalize`. The local `pipeline/work/release/batch-*/` directory contains a digest manifest and a consolidated Markdown review with source references, review notes and draft text. Re-run preparation, triage and finalization after changes. A batch records the review state without granting approval.

Temporary holds in `data/release-policy.json` remain visible in the candidate batch. The publisher and runtime reject them until their specific source questions are resolved and the policy is updated. For the other records, use the human approval process above.

## Fact evidence review

Recheck the five published eligibility pilots against the saved December 2026 college captures.

```sh
python -m pipeline.review.fact_evidence pipeline/work/raw/college-page-*.html --retrieved-on 2026-12-24
```

This compares each field with the matching department and scheme detail panel using the same whitespace and table normalization as extraction. The command checks the existing public `data/evidence-review.json` manifest. Use `--write` after examining a changed audit. Missing or conflicting fields are listed as unmatched and never receive a capture-checked citation. The build drops capture labels when a release hash changes. Only hashes and matched field names are published; local raw captures stay ignored by Git.
