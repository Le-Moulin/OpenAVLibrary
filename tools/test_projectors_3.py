"""Regression tests for isolated promotions. SPDX-License-Identifier: Apache-2.0"""
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

with patch.object(sys, "path", [str(Path(__file__).resolve().parent), *sys.path]):
    from projector_inventory import check_lenses, promote


class PromotionTests(unittest.TestCase):
    def setUp(self):
        self.original = dict(id="sample", brand="Panasonic", model="Sample",
                             resolution=[1920, 1200], lifecycle="discontinued")
        self.body = dict(self.original, kind="projector", matrixResolution=[1920, 1200],
                         resolution=[3840, 2400], lenses=["optic"])
        self.lens = dict(id="optic", kind="lens", brand="Panasonic", model="Sample optic",
                         checked="2026-12-29", url="https://docs.connect.panasonic.com/",
                         throwRange=[1, 2], throwRatio=1,
                         factSources=dict(throwRange="url", throwRatio="url"))

    def test_native_raster_may_be_preserved_separately(self):
        self.assertEqual(promote([self.original], {"sample"}, [self.body]), [])

    def test_reject_identity_and_raster_changes(self):
        for change in (dict(id="new"), dict(brand="Other"), dict(model="Sample+"),
                       dict(lifecycle="unknown"), dict(matrixResolution=[1280, 800])):
            with self.subTest(change=change), self.assertRaises(ValueError):
                promote([self.original], {"sample"}, [dict(self.body, **change)])
        with self.assertRaises(ValueError):
            promote([self.original], set(), [self.body])
        with self.assertRaises(ValueError):
            promote([self.original], {"sample"}, [self.body, self.body])

    def test_lens_requires_link_and_evidence(self):
        check_lenses([], [], [self.body], [self.lens])
        for change in (dict(id="orphan"), dict(factSources={}),
                       dict(url="https://panasonic.com.example.org/")):
            with self.subTest(change=change), self.assertRaises(ValueError):
                check_lenses([], [], [self.body], [dict(self.lens, **change)])
        with self.assertRaises(ValueError):
            check_lenses([self.lens], [], [self.body], [self.lens])
