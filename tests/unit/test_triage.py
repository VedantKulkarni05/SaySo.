import unittest
from bs4 import BeautifulSoup

from pipeline.review.triage import compare_benefits, panel_text


class TriageTests(unittest.TestCase):
    def test_formatting_does_not_hide_changed_amounts(self):
        self.assertEqual(compare_benefits("A | 50%", 'A 50%"'), "match")
        self.assertEqual(compare_benefits("Rs 2250 per month", "₹2,250 monthly"),
                         "different wording")
        self.assertEqual(compare_benefits("₹24 lakh", "₹2500"), "different numbers")
        self.assertEqual(compare_benefits("₹24 lakh", "₹24 thousand"), "different wording")
        self.assertEqual(compare_benefits("₹24 lakh", " "), "empty panel")

    def test_source_identity_and_panel_link(self):
        html = """<table id="schemeTable"><tr data-index="1">
        <td>Dept</td><td>Apply</td><td>Example</td>
        <td><button class="benefit-btn" onclick="openModal('benefit-modal-1')"></button></td>
        </tr></table><div id="benefit-modal-1"><div class="modal-body">
        <div class="card-body">Example benefit</div></div></div>"""
        record = {"department": "Dept", "source": {"title": "Example"}}
        page = BeautifulSoup(html, "html.parser")
        self.assertEqual(panel_text(page, record, "details-modal-1"), "Example benefit")
        self.assertIsNone(panel_text(page, dict(record, department="Other"), "details-modal-1"))
        page.button["onclick"] = "openModal('benefit-modal-2')"
        self.assertIsNone(panel_text(page, record, "details-modal-1"))
