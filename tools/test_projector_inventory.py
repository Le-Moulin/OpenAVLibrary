# SPDX-License-Identifier: Apache-2.0
import hashlib
import json
from pathlib import Path
import unittest

if __package__:
    from .projector_inventory import load_batches, validate_batch
else:
    from projector_inventory import load_batches, validate_batch


ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "site/data"
MINIMAL, FULL, LENSES = load_batches(ROOT / "additions")


class Inventory(unittest.TestCase):
    def test_inventory_is_separate_and_pinned(self):
        blob = (DATA / "projector-inventory.json").read_bytes()
        manifest = json.loads((DATA / "manifest.json").read_text())
        self.assertEqual(json.loads(blob), MINIMAL)
        self.assertEqual(manifest["extensions"]["projector-inventory.json"],
                         dict(records=len(MINIMAL), sha256=hashlib.sha256(blob).hexdigest()))
        hardware = {r["id"]: r for r in json.loads((DATA / "hardware.json").read_text())}
        self.assertFalse(set(hardware).intersection(r["id"] for r in MINIMAL))
        for row in FULL:
            self.assertEqual(hardware[row["id"]], row)

    def test_inventory_rejects_projection_defaults_and_bad_sources(self):
        for change in (dict(throwRange=[1, 2]), dict(lumens=100), dict(resolution=[0, 0]),
                       dict(lifecycle="active"), dict(checked="2026-02-30"),
                       dict(url="https://panasonic.com.example.org/test"),
                       dict(url="https://www.projectorcentral.com/model.htm")):
            with self.subTest(change=change), self.assertRaises(ValueError):
                validate_batch([], [dict(MINIMAL[0], **change)], [])

    def test_distinct_suffixes_and_cross_tier_collisions(self):
        row = dict(MINIMAL[0], brand="Christie", model="Solaria One",
                   url="https://www.christiedigital.com/", id="one")
        validate_batch([], [row, dict(row, model="Solaria One+", id="plus")], [])
        with self.assertRaises(ValueError):
            validate_batch([dict(row, kind="projector")], [dict(row, model="SOLARIA-ONE", id="two")], [])
        with self.assertRaises(ValueError):
            validate_batch([dict(row, kind="lens")], [row], [])

    def test_fact_sources_and_initial_ratio(self):
        row = next(r for r in FULL if r["model"] == "PT-RZ990")
        for change in (dict(factSources={}), dict(throwRatio=1.71),
                       dict(factSources=dict(row["factSources"], power="source")),
                       dict(factSources=dict(row["factSources"], size="https://example.org/"))):
            with self.subTest(change=change), self.assertRaises(ValueError):
                validate_batch([], [], [dict(row, **change)])
