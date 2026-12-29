# SPDX-License-Identifier: Apache-2.0
"""Mechanical and optical validation, independent of the current catalogue."""
import copy
import unittest

if __package__:
    from .check_catalog import check, references
else:
    from check_catalog import check, references

URL = "https://example.org/drawing.pdf#page=8"


def fixture():
    common = dict(brand="Reference", checked="2026-01-11", url=URL,
                  throwRange=[1, 1.8], throwRatio=1.2)
    return [
        dict(**common, kind="projector", id="p", model="Reference A", size=[.4, .2, .5],
             lumens=12000, lumensBasis="ISO", lenses=["l"], resolution=[1920, 1200],
             shiftConvention="full", geometrySource=URL,
             geometryProfile=dict(body="touring", footHeight=.03, lensCenter=[-.03, .003]),
             anchorPoints=[{"name":"A", "position":[.1, -.02, .17]}],
             lensProfiles={"l":dict(source=URL, weight=2.1, lensLength=.042, lumens=11500)}),
        dict(**common, kind="lens", id="l", model="L", shiftRange=[-.1,.1,-.4,.4]),
    ]


class CatalogueTests(unittest.TestCase):
    def test_combined_travel_needs_a_source_and_must_fit_the_lens(self):
        rows = fixture()
        pair = rows[0]["lensProfiles"]["l"]
        pair["shiftAtLimit"] = [-.12, .28]
        self.assertIn("travel", " ".join(check(rows)))
        pair["shiftSource"] = URL
        self.assertEqual(check(rows), [])
        for bad in ([.1, .2], [-.3, .46], [0, "0"], [0], [False, .2]):
            pair["shiftAtLimit"] = bad
            self.assertIn("travel", " ".join(check(rows)))

    def test_sourced_led_records_require_documented_luminance(self):
        tile=dict(kind="led", id="screen", brand="Example", model="Studio",
                  panelSize=[.5,.5], pitch=2.5,resolution=[200,200],
                  checked="2026-01-11",url=URL)
        self.assertIn("luminance"," ".join(check([tile])))
        self.assertEqual(check([dict(tile,nits=800)]),[])

    def test_cabinet_power_scan_and_axes(self):
        item=dict(kind="led", id="panel", brand="Example", model="Wall", panelSize=[.5,1],
                  size=[.5,1,.08], pitch=2.5,resolution=[200,400], nits=1500,
                  power=250, powerBasis="maximum", averagePower=125, scanRatio="1/16",
                  checked="2026-01-11",url=URL)
        self.assertEqual(check([item]), [])
        for bad in [dict(averagePower=260),dict(powerBasis="typical"),dict(scanRatio=["1/16"]),
                    dict(scanRatio="1/0"),dict(size=[.5,.08,1])]:
            self.assertTrue(check([dict(item,**bad)]),bad)

    def test_archive_has_same_original_and_known_capture_date(self):
        source = "https://example.org/drawing.pdf"
        row = dict(archive="https://web.archive.org/web/20250123113000/"+source,
                   captured="2025-01-23", verified="2025-01-24")
        self.assertEqual(references(fixture(), {source: row}, {}), [])
        self.assertTrue(references(fixture(), {source: dict(row, archive=row["archive"]+"x")}, {}))
        self.assertTrue(references(fixture(), {source: dict(row, captured="2024-01-23")}, {}))
        self.assertTrue(references(fixture(), {source: dict(row, verified="2025-01-21")}, {}))
        self.assertTrue(references(fixture(), {"https://example.org/other": row}, {}))
        self.assertTrue(references(fixture(), {source: None}, {}))

    def test_throw_chart_is_scoped_to_compatible_models(self):
        chart = dict(wide=[1, -3.1], tele=[2, 0], source=URL, bodies=["p"])
        self.assertEqual(references(fixture(), {}, {"l": chart}), [])
        self.assertTrue(references(fixture(), {}, {"l": dict(chart, aspect=[16,9])}))
        self.assertTrue(references(fixture(), {}, {"l": dict(chart, aspect=[0,0])}))
        self.assertTrue(references(fixture(), {}, {"l": dict(chart, aspect="auto")}))
        for invalid in (dict(wide=[0,1]), dict(tele=[2,float("nan")]), dict(source="file://x"),
                        dict(bodies=["p","p"]), dict(bodies=["l"]), dict(bodies=[])):
            self.assertTrue(references(fixture(), {}, {"l": dict(chart, **invalid)}))
        self.assertTrue(references(fixture(), {}, {"p":chart}))
        rows = fixture()
        del chart["bodies"]
        self.assertTrue(references(rows, {}, {"l": chart}))
        self.assertTrue(references(rows, {}, {"p": chart}))
        del rows[0]["lenses"]
        self.assertEqual(references(rows, {}, {"p": chart}), [])

    def invalid(self, field, value, reason):
        rows = fixture()
        rows[0][field] = value
        self.assertIn(reason, "\n".join(check(rows)))

    def test_pair_and_shape(self):
        rows = fixture()
        self.assertEqual(check(rows), [])
        second = copy.deepcopy(rows[0])
        second.update(id="p2", model="Reference B")
        second["lensProfiles"]["l"]["lumens"] = 9400
        self.assertEqual(check([*rows, second]), [])

    def test_envelope_and_axes(self):
        for key, value in (("lensCenter", [.35,0]), ("footHeight", .3),
                           ("lensCenter", "two"), ("radius", -.1), ("frameDepth", 1.6)):
            self.invalid("geometryProfile", {key:value}, key)
        self.invalid("shiftConvention", "inches", "convention")
        self.invalid("shiftMode", "locked?", "shift mode")
        self.invalid("shiftEnvelope", "circle", "shift envelope")
        self.invalid("anchorPoints", fixture()[0]["anchorPoints"] * 2, "anchor")
        self.invalid("anchorPoints", [None], "anchor")

    def test_profiles_and_sources(self):
        self.invalid("lensProfiles", {"q":{"source":URL, "lumens":2000}}, "incompatible")
        for value in ({"weight":1}, {"source":URL,"weight":-3}, {"source":URL,"lensLength":True},
                      {"source":URL, "lumens":float("nan")}, {"source":URL, "barrel":.044}, []):
            self.invalid("lensProfiles", {"l":value}, " l")
        for value in ("http://example.org/x", "file:///asset", "https://name@example.org",
                      "https://example.org/space here", "https://[bad", None):
            self.invalid("cadUrl", value, "cadUrl")
