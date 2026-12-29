import unittest
from source_health import bucket,inventory,review_plan
from find_archives import candidate

class SourceTests(unittest.TestCase):
    def test_inventory(self):
        items,records=inventory()
        self.assertTrue(set(records)<=set(items))
        self.assertTrue(all("&amp;" not in url for url in items))
        self.assertTrue(all(0<=bucket(url,4)<4 for url in items))
        self.assertTrue(any("epson-eb-pu2213b" in ids for ids in items.values()))

    def test_rotations_prioritize_single_sources_and_shared_references(self):
        items={"one":{"single","documentation"},"shared":set("abcde"),"other":set("abcde"),
               "minor":{"a"},"saved":{"only"},"doc":{"documentation"},"snap":{"archive"}}
        periods,sole=review_plan(items,{"saved":{}})
        self.assertEqual(periods,dict(one=4,shared=4,other=4,minor=8,saved=8,doc=12,snap=12))
        self.assertEqual(sole["one"],["single"])
        self.assertEqual(sole["saved"],["only"])
        for url,n in periods.items():
            self.assertEqual(sum(bucket(url,n)==week%n for week in range(24)),24//n)

    def test_optics_use_equipment_ids(self):
        items,_=inventory()
        self.assertFalse(any("optics" in ids for ids in items.values()))
        self.assertTrue(any("epson-eb-l890e" in ids and "pleb690e_" in url for url,ids in items.items()))

    def test_snapshot_matches_original(self):
        url="https://example.org/data.pdf"
        item={"available":True,"status":"200","url":"http://web.archive.org/web/20250102150000/"+url}
        data={"archived_snapshots":{"closest":item}}
        self.assertEqual(candidate(url,data)["captured"],"2025-01-02")
        self.assertIsNone(candidate(url+"2",data))
        item["status"]="404"
        self.assertIsNone(candidate(url,data))

    def test_release_guard(self):
        from pathlib import Path
        from check_distribution import requires_review
        self.assertTrue(requires_review(Path("manual.PDF"),b""))
        self.assertTrue(requires_review(Path("misnamed.txt"),b"%PDF-1.6"))
        self.assertTrue(requires_review(Path("model.dxf"),b""))
        self.assertFalse(requires_review(Path("links.json"),b'["https://example.org/a.pdf"]'))
