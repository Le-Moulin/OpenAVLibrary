"""Offline safeguards for fourth-batch chart and manual provenance."""
from copy import deepcopy
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

with patch.object(sys, "path", [str(Path(__file__).resolve().parent), *sys.path]):
    from projector_inventory import YABER_MANUAL, check_chart, official as verified_url
    BATCH = Path(__file__).resolve().parents[1] / "additions/projectors-4"
    from build import read


class ChartEvidence(unittest.TestCase):
    def test_scoped_hosted_manual(self):
        self.assertTrue(verified_url("Yaber", YABER_MANUAL + "#page=6"))
        self.assertFalse(verified_url("Yaber", YABER_MANUAL.replace("K2s", "K2s-Pro") + "#page=6"))
        self.assertFalse(verified_url("Yaber", YABER_MANUAL + "#page=7"))
        self.assertFalse(verified_url("NEC", YABER_MANUAL + "#page=6"))

    def test_reject_unsupported_distance_rules(self):
        original = read(BATCH / "full/nec.json")[0]
        check_chart(original)
        for key, value in (("wide", [0, 0]), ("tele", [1, -999]),
                           ("aspect", [1, 1]), ("source", "https://example.org/"),
                           ("tele", [float("inf"), 0])):
            row = deepcopy(original)
            row["throwChart"][key] = value
            with self.subTest(key=key), self.assertRaises(ValueError):
                check_chart(row)
        for key in ("throwRangeBasis", "throwChart"):
            row = deepcopy(original)
            del row[key]
            with self.assertRaises(ValueError):
                check_chart(row)
