from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from pipeline.extract.directories import BASE, compare_directory, directory, discover
from pipeline.extract.tables import extract_pages


def snapshot(slug, content):
    return f'<!-- saved from url=(0065){BASE}{slug}?utm_source=test -->{content}'


class DirectoryTests(unittest.TestCase):
    def test_discover_ignores_names(self):
        with TemporaryDirectory() as folder:
            path = Path(folder) / "anything"
            path.write_text(snapshot("farmer", ""))
            (path.parent / "others.html").write_text(snapshot("others-extra", ""))
            self.assertEqual(discover(path.parent), {"farmer": [path], "others": []})

    def test_listing_only(self):
        html = snapshot("farmer", '<ul class="mt-3 mb-0"><li>Scheme A '
                        '<a class="apply-btn">Click here</a></li></ul>')
        self.assertEqual(directory(html, "farmer"), [("", "Scheme A")])

    def test_department_and_agency_labels(self):
        html = snapshot("others", '<ul class="mt-3 mb-0"><li><strong>Dept</strong>'
                        '<ul><li><strong>Agency</strong></li><ul><li>A</li><li>B</li>'
                        '</ul></ul></li></ul>')
        entries = directory(html, "others")
        self.assertEqual(entries, [("Dept", "A"), ("Dept", "B")])
        report = compare_directory(entries, [{"source": {"title": "a."}}])
        self.assertEqual(report["unresolved"], [{"department": "Dept", "title": "B"}])

    def test_empty_panel_is_incomplete(self):
        html = snapshot("others", """<table id="schemeTable"><tbody><tr data-index="1">
        <td>Dept</td><td>Apply</td><td>Scheme</td>
        <td><button class="details-btn" onclick="openModal('details-modal-1')"></button>
        </td></tr></tbody></table><div id="details-modal-1"><div class="modal-body">
        FAQ</div></div>""")
        records, report = extract_pages([html], "2026-12-24", category="others")
        self.assertEqual(records[0]["status"], "draft")
        self.assertEqual(len(report["review"][0]["missing"]), 4)
