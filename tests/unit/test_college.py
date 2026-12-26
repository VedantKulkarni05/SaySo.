import unittest

from pipeline.extract.college import URL, extract, extract_pages


def panel(index, description):
    return f"""<div id="details-modal-{index}"><div class="modal-body">
    <div><p class="fw-bold">Description</p><div class="card-body">{description}</div></div>
    <div><p class="fw-bold">Benefits</p><div class="card-body">
    <table><tr><td>Group A</td><td>Amount A</td></tr></table></div></div>
    <div><p class="fw-bold">Renewal Policy</p><div class="card-body">Data not Available</div></div>
    </div></div>"""


HTML = f"""<!-- saved from url=(0051){URL} -->
<table id="schemeTable"><tbody><tr data-index="7">
<td>Department</td><td>Apply online</td><td>Sample</td>
<td><button class="details-btn" onclick="openModal('details-modal-7')"></button></td>
</tr></tbody></table>{panel(2, 'Unrelated')}{panel(7, 'Correct')}"""


class CollegeTests(unittest.TestCase):
    def test_matches_target_and_preserves_table_row(self):
        record, = extract(HTML, "2026-12-24")
        self.assertEqual(record["summary"], "Correct")
        self.assertEqual(record["status"], "draft")
        self.assertEqual(record["benefits"], ["Group A | Amount A"])
        self.assertNotIn("renewal", record)
        self.assertNotIn("deadline", record)

    def test_rejects_ambiguous_or_unrelated_sources(self):
        for html in (HTML + panel(7, "Duplicate"), HTML.replace(URL, "https://example.org"),
                     HTML.replace('data-index="7"', 'data-index="2"')):
            with self.assertRaises(ValueError):
                extract(html, "2026-12-24")

    def test_overlap_and_missing_panel_coverage(self):
        drafts, report = extract_pages([HTML, HTML], "2026-12-24")
        self.assertEqual(len(drafts), 1)
        self.assertEqual(report["unmatched"], ["details-modal-2"])
        self.assertEqual(report["review"][0]["tables"], ["benefits"])

    def test_missing_summary_is_reported(self):
        drafts, report = extract_pages([HTML.replace("Correct", "")], "2026-12-24")
        self.assertNotIn("summary", drafts[0])
        self.assertIn("summary", report["review"][0]["missing"])

    def test_conflicting_overlap(self):
        with self.assertRaises(ValueError):
            extract_pages([HTML, HTML.replace("Correct", "Different")], "2026-12-24")

    def test_nested_table_and_merged_headers(self):
        table = """<tr><th colspan="2">Group A</th></tr>
        <tr><td rowspan="2">Category</td><td><table><tr><td>Amount A</td></tr></table></td></tr>
        <tr><td>Amount B</td></tr>"""
        html = HTML.replace("<tr><td>Group A</td><td>Amount A</td></tr>", table)
        drafts, report = extract_pages([html], "2026-12-24")
        layout = report["review"][0]["layouts"]["benefits"][0]
        self.assertTrue(layout["nested"])
        self.assertEqual(layout["rows"][0][0]["colspan"], 2)
        self.assertEqual(layout["rows"][1][0]["rowspan"], 2)
        self.assertEqual(drafts[0]["benefits"][0].count("Amount A"), 1)

    def test_draft_dataset_checks(self):
        from pipeline.validate.drafts import validate_drafts

        drafts = extract(HTML, "2026-12-24")
        self.assertIn("missing eligibility", validate_drafts(drafts)[drafts[0]["id"]])
        with self.assertRaises(ValueError):
            validate_drafts(drafts * 2)
        with self.assertRaises(ValueError):
            validate_drafts(drafts, expected=2)

    def test_school_source_and_mixed_language_heading(self):
        school = URL.replace("college-student", "school-student")
        html = (HTML.replace(URL, school + "?utm_source=chatgpt.com")
                .replace("Renewal Policy", "नूतनीकरण धोरण")
                .replace("Data not Available", "Same criteria"))
        records, report = extract_pages([html], "2026-12-24", category="school")
        self.assertEqual(records[0]["source"]["url"], school)
        self.assertTrue(records[0]["id"].startswith("school-"))
        self.assertEqual(records[0]["renewal"], "Same criteria")
        self.assertEqual(report["matched"], 1)
        with self.assertRaises(ValueError):
            extract_pages([html], "2026-12-24", category="college")
        with self.assertRaises(ValueError):
            extract_pages([HTML], "2026-12-24", category="school")

    def test_pensioner_and_divyang_sources(self):
        ids = set()
        for category in ("pensioner", "divyang"):
            url = URL.replace("college-student", category)
            for documents in ("", "Data not Available", "No documents required."):
                section = (f'<div><p class="fw-bold">Documents Required</p>'
                           f'<div class="card-body">{documents}</div></div>')
                html = HTML.replace(URL, url + "?utm_source=chatgpt.com")
                if documents:
                    html = html.replace('<div class="modal-body">',
                                        '<div class="modal-body">' + section)
                records, report = extract_pages([html], "2026-12-24", category=category)
                self.assertEqual(records[0]["source"]["url"], url)
                self.assertEqual("documents" in report["review"][0]["missing"],
                                 documents != "No documents required.")
                ids.add(records[0]["id"])
        self.assertEqual(len(ids), 2)
