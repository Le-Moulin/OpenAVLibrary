"""Regression tests for mixing promotions with new identities."""
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

with patch.object(sys, "path", [str(Path(__file__).resolve().parent), *sys.path]):
    from projector_inventory import merge_identities
    from projector_inventory import validate_batch


class FifthBatch(unittest.TestCase):
    def setUp(self):
        self.row = dict(id="old", brand="InFocus", model="IN123", url="https://infocus.com/",
                        checked="2026-12-29", resolution=[1024, 768], lifecycle="discontinued")

    def test_promotions_and_new_models_are_distinct(self):
        existing = dict(self.row, id="retained", model="IN124")
        new = dict(self.row, id="new", model="IN123+")
        remaining, count = merge_identities([existing, self.row], [self.row], [new])
        self.assertEqual(remaining, [existing, new])
        self.assertEqual(count, 1)

    def test_deny_relabeling_or_replacing_inventory(self):
        for updated in [dict(self.row, id="alternate", model="in 123"),
                        dict(self.row, model="IN123ST")]:
            with self.assertRaises(ValueError):
                merge_identities([self.row], [], [updated])
        with self.assertRaises(ValueError):
            merge_identities([self.row], [dict(self.row, lifecycle="active")], [])

    def test_brand_specific_sources(self):
        with self.subTest(brand="InFocus"):
            validate_batch([], [self.row], [])
            for url in ["https://infocus.com.example.org/", "https://www.benq.com/"]:
                with self.assertRaises(ValueError):
                    validate_batch([], [dict(self.row, url=url)], [])
