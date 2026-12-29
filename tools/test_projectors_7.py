"""Offline rejection tests for the seventh projector delta."""
from copy import deepcopy
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

with patch.object(sys, "path", [str(Path(__file__).resolve().parent), *sys.path]):
    from build_projectors_7 import load_delta, merge


class AppendOnly(unittest.TestCase):
    def setUp(self):
        self.delta = load_delta()
        ref = self.delta["designations"][0]
        self.base = [dict(id=k, url=ref["url"], checked=ref["checked"], **v) for k, v in self.delta["requires"]["hardware"].items()]
        self.base.extend(dict(id=d["relatedId"], brand=d["brand"], model=d["relatedId"],
                              kind="projector", resolution=[1920,1200], lumens=10000,
                              lumensBasis="ISO 21118", throwRange=[1,2], throwRatio=1,
                              url=d["url"], checked=d["checked"])
                         for d in self.delta["designations"] if not d["relatedId"].endswith("mz10kl"))

    def test_existing_rows_unchanged(self):
        before = deepcopy(self.base)
        rows, minimal, charts = merge(self.base, [], [], {}, self.delta)
        self.assertEqual(self.base, before)
        self.assertEqual(rows[:len(before)], before)
        self.assertEqual(len(minimal), 11)
        self.assertEqual(len(charts), 31)
        with self.assertRaises(ValueError):
            merge(rows, minimal, [], charts, self.delta)

    def test_dependencies(self):
        self.base[0]["throwRange"] = [1, 10]
        with self.assertRaisesRegex(ValueError, "precondition"):
            merge(self.base, [], [], {}, self.delta)

    def test_reject_collisions(self):
        with self.assertRaisesRegex(ValueError, "hardware conflict"):
            merge(self.base + self.delta["projectors"][:1], [], [], {}, self.delta)
        with self.assertRaisesRegex(ValueError, "duplicate projector"):
            merge(self.base, self.delta["inventory"][:1], [], {}, self.delta)

    def test_evidence(self):
        self.delta["projectors"][0]["factSources"].pop("lumens")
        with self.assertRaisesRegex(ValueError, "incomplete projector evidence"):
            merge(self.base, [], [], {}, self.delta)

    def test_misapplied_or_invalid_charts(self):
        chart = next(iter(self.delta["optics"].values()))
        chart["tele"] = [0.01, -100]
        with self.assertRaisesRegex(ValueError, "throw interval"):
            merge(self.base, [], [], {}, self.delta)
        chart["bodies"] = ["other"]
        with self.assertRaisesRegex(ValueError, "optical evidence"):
            merge(self.base, [], [], {}, self.delta)

    def test_photometry(self):
        row = next(r for r in self.delta["projectors"] if "lensProfiles" in r)
        next(iter(row["lensProfiles"].values()))["source"] = "https://example.org/"
        with self.assertRaisesRegex(ValueError, "measured pair"):
            merge(self.base, [], [], {}, self.delta)


if __name__ == "__main__":
    unittest.main()
