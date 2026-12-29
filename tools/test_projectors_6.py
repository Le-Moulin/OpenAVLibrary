"""Offline conflict tests for the portable projector delta."""
from copy import deepcopy
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

with patch.object(sys, "path", [str(Path(__file__).resolve().parent), *sys.path]):
    from build_projectors_6 import load_delta, validate_and_merge


class DeltaChecks(unittest.TestCase):
    def setUp(self):
        self.delta = load_delta()
        self.pending = [dict(id=k, **r) for k, r in self.delta["requires"]["inventory"].items()]
        self.hardware = [dict(id=k, **r) for k, r in self.delta["requires"]["hardware"].items()]

        for row in self.hardware:
            if "article" in row:
                row["model"] = "Lens " + row.pop("article")

    def test_refuse_colliding_hardware(self):
        self.hardware.append(next(r for r in self.delta["projectors"] if r["id"] not in self.delta["requires"]["inventory"]))
        with self.assertRaisesRegex(ValueError, "hardware conflict"):
            validate_and_merge(self.hardware, self.pending, [], self.delta)

    def test_reject_changed_lens_or_missing_identity(self):
        original = deepcopy(self.hardware)
        lens = next(r for r in self.hardware if r["kind"] == "lens")
        lens["throwRange"] = [.15, .16]
        with self.assertRaisesRegex(ValueError, "precondition"):
            validate_and_merge(self.hardware, self.pending, [], self.delta)
        with self.assertRaisesRegex(ValueError, "precondition"):
            validate_and_merge(original, self.pending[:-1], [], self.delta)

    def test_no_photometry_from_center_lumens(self):
        row = next(r for r in self.delta["projectors"] if r["lumensBasis"] == "center")
        del row["lenses"]
        with self.assertRaisesRegex(ValueError, "reference flux"):
            validate_and_merge(self.hardware, self.pending, [], self.delta)

    def test_links_cannot_be_applied_twice(self):
        host = next(r for r in self.hardware if r["kind"] == "projector")
        host["lenses"] = [self.delta["links"][0]["lens"]]
        with self.assertRaisesRegex(ValueError, "duplicate lens"):
            validate_and_merge(self.hardware, self.pending, [], self.delta)
