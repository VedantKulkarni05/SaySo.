import unittest

from bs4 import BeautifulSoup

from pipeline.review.compare import compare, inspect_table


def html(markup):
    return BeautifulSoup(markup, "html.parser")


TABLE = """<table><tr><th>No</th><th>Type</th><th>A</th><th>B</th></tr>
<tr><td>1</td><td>Food</td><td>100</td><td>200</td></tr>
<tr><td>2</td><td>Rent</td><td>50</td><td>30</td></tr>
<tr><td colspan="2">Total Amount</td><td>150</td><td>230</td></tr></table>"""


class ComparisonTests(unittest.TestCase):
    def test_totals_and_spans(self):
        _, issues, count = inspect_table(html(TABLE).table)
        self.assertEqual((issues, count), ([], 2))
        _, issues, count = inspect_table(html(TABLE.replace("150", "155")).table)
        self.assertEqual((issues, count), (["total mismatch in column 3"], 1))
        _, issues, count = inspect_table(html(TABLE.replace('colspan="2"', '')).table)
        self.assertTrue(issues)
        self.assertEqual(count, 0)

    def test_moved_cells_and_saved_header_change(self):
        source = f'<div class="modal-body"><p>Benefits</p><div><div class="card-body">{TABLE}</div></div></div>'
        layout, _, _ = inspect_table(html(TABLE).table)
        saved = {"layouts": {"benefits": [layout]}}
        draft = {"benefits": ["No | Type | A | B\n1 | Food | 100 | 200\n2 | Rent | 50 | 30\nTotal Amount | 150 | 230"]}
        self.assertFalse(compare(draft, html(source), saved)[0])
        draft["benefits"][0] = draft["benefits"][0].replace("100 | 200", "200 | 100")
        self.assertTrue(compare(draft, html(source), saved)[0])
        layout["rows"][0][2]["text"] = "C"
        self.assertIn("saved cell values or spans differ", compare(draft, html(source), saved)[0])

    def test_eligibility_changes(self):
        source = '<div class="modal-body"><p>Eligibility</p><div><div class="card-body">Age 18 or above</div></div></div>'
        for value in ["Age 18 or below", "Age 19 or above", "Age 1 8 or above"]:
            self.assertTrue(compare({"eligibility": [value]}, html(source), {})[0])
        self.assertFalse(compare({"eligibility": ["Age  18\nor above"]}, html(source), {})[0])
