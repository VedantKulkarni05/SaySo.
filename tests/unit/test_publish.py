import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from pipeline.publish.prepare import partition, publish


class PublishTests(unittest.TestCase):
    def setUp(self):
        self.record = dict(id="sample", status="draft", summary="Example",
                           eligibility=["Example"], benefits=["Example"], documents=["Example"],
                           application="Example", department="Example",
                           source=dict(title="Example", retrievedOn="2025-01-01",
                                       url="https://mahadbt2.maharashtra.gov.in/others"))
        self.checks = {"sample": {"outcome": "match", "evidence": [{"panel": "test"}]}}
        self.ready, _ = partition([self.record], self.checks)
        self.approved = {"sample": {"digest": self.ready["sample"]["digest"],
                                    "verifiedOn": "2025-01-02"}}
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name)

    def test_only_explicit_approval_publishes(self):
        self.assertEqual(publish(self.ready, {}, self.path), 0)
        self.assertEqual(publish(self.ready, self.approved, self.path), 1)
        result = json.loads((self.path / "sample.json").read_text())
        self.assertEqual(result["status"], "verified")
        self.assertEqual(self.record["status"], "draft")

    def test_block_exclusions_and_stale_reviews(self):
        for checks in ({}, {"sample": {"outcome": "check", "issues": ["nested"]}}):
            ready, excluded = partition([self.record], checks)
            self.assertIn("sample", excluded)
            with self.assertRaises(ValueError):
                publish(ready, self.approved, self.path)
        self.record["summary"] = "Changed"
        ready, _ = partition([self.record], self.checks)
        with self.assertRaises(ValueError):
            publish(ready, self.approved, self.path)
        del self.record["documents"]
        self.assertFalse(partition([self.record], self.checks)[0])
        self.assertFalse(list(self.path.iterdir()))

    def test_launch_policy(self):
        fish = "others-31f7766e29954bb6"
        school = "school-96494298776be843"
        checks = {key: self.checks["sample"] for key in (fish, school)}
        records = [dict(self.record, id=fish), dict(self.record, id=school)]
        ready, excluded = partition(records, checks)
        self.assertEqual(set(excluded), {fish, school})
        records[1]["source"] = dict(self.record["source"],
                                    url="https://mahadbt2.maharashtra.gov.in/school-student")
        ready, excluded = partition(records, checks)
        self.assertEqual(set(excluded), {fish})
        self.assertEqual(ready[school]["sourcePreference"]["section"], "Details")

    def test_holds_block_even_matching_approvals(self):
        from pipeline.publish.prepare import POLICY
        for key in POLICY["holds"]:
            ready, _ = partition([dict(self.record, id=key)], {key: self.checks["sample"]})
            approval = dict(digest=ready[key]["digest"], verifiedOn="2025-01-02")
            with self.assertRaisesRegex(ValueError, "Publication hold"):
                publish(ready, {key: approval}, self.path)
        self.assertFalse(list(self.path.iterdir()))

    def test_finalize_rejects_changes_after_review(self):
        from pipeline.review.finalize import finalize
        folder = self.path
        queue = {"sample": dict(priority="standard", focus=[],
                                digest=self.ready["sample"]["digest"])}
        for name, values in [("review-queue", queue), ("excluded", {}), ("candidates", self.ready)]:
            (folder / f"{name}.json").write_text(json.dumps(values))
        self.assertEqual(finalize(folder)["sample"]["decision"], "pending human approval")
        self.record["summary"] = "New"
        (folder / "candidates.json").write_text(json.dumps(self.ready))
        with self.assertRaisesRegex(ValueError, "Stale"):
            finalize(folder)
