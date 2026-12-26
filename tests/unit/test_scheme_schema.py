import json
from pathlib import Path
import unittest

from jsonschema import Draft202012Validator, FormatChecker


SCHEMA = Path(__file__).resolve().parents[2] / "data/scheme.schema.json"
PORTAL = "https://mahadbt2.maharashtra.gov.in/"


class SchemeContractTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
        Draft202012Validator.check_schema(schema)
        cls.validator = Draft202012Validator(schema, format_checker=FormatChecker())

    def setUp(self):
        self.draft = {
            "id": "test-only",
            "status": "draft",
            "source": {
                "url": PORTAL + "farmer",
                "title": "चाचणी योजना",
                "retrievedOn": "2026-12-20",
            },
        }

    def test_category_listings(self):
        for category in ("college-student", "school-student", "farmer",
                         "pensioner", "divyang", "others"):
            with self.subTest(category=category):
                self.draft["source"]["url"] = PORTAL + category
                self.validator.validate(self.draft)

    def test_unverified_listing(self):
        self.assertFalse(self.validator.is_valid(dict(self.draft, verifiedOn="2026-12-21")))
        self.assertFalse(self.validator.is_valid(dict(
            self.draft, status="verified", verifiedOn="2026-12-21"
        )))

    def test_reject_invalid_fields(self):
        for patch in ({"deadline": "30 working days"}, {"deadline": "2026-02-30"},
                      {"documents": []}, {"department": "  "}, {"unknown": True}):
            with self.subTest(patch=patch):
                self.assertFalse(self.validator.is_valid(self.draft | patch))

    def test_external_source(self):
        self.draft["source"]["url"] = "https://example.org/farmer"
        self.assertFalse(self.validator.is_valid(self.draft))

    def test_numeric_evidence(self):
        condition = {"field": "ageYears", "operator": "gte", "value": 20,
                     "evidence": "At least 20 years old"}
        record = dict(self.draft, status="verified", verifiedOn="2026-12-21",
                      department="Test department", summary="Synthetic example",
                      benefits=["Test benefit"], application="Test process",
                      eligibility=["At least 20 years old"], conditions=[condition])
        self.validator.validate(record)
        for patch in ({"operator": "approx"}, {"value": -1}, {"evidence": ""}):
            with self.subTest(patch=patch):
                self.assertFalse(self.validator.is_valid(
                    dict(record, conditions=[condition | patch])
                ))
