import json
import unittest

from pipeline.review.eligibility import PILOT, ROOT, draft, suggest


class EligibilityTests(unittest.TestCase):
    def test_pilot_suggestions_match_review_files(self):
        for scheme_id in PILOT:
            with self.subTest(scheme=scheme_id):
                raw = (ROOT / f"data/schemes/{scheme_id}.json").read_bytes()
                saved = (ROOT / f"data/eligibility/{scheme_id}.json").read_text(encoding="utf-8")
                self.assertEqual(draft(raw), json.loads(saved))

    def test_unknown_or_modified_wording_is_blocked(self):
        for line in ["Students should secure 75% and above in 10th except for renewals",
                     "Student should not be resident of Maharashtra",
                     "Annual income certificate required.", "Score 60% or 70%"]:
            self.assertIn("blocked", suggest(line))
