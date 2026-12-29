import unittest
from source_health import bucket,inventory
from find_archives import candidate

class SourceTests(unittest.TestCase):
    def test_inventory(self):
        items,records=inventory()
        self.assertTrue(set(records)<=set(items))
        self.assertTrue(all("&amp;" not in url for url in items))
        self.assertTrue(all(0<=bucket(url,4)<4 for url in items))
        self.assertTrue(any("epson-eb-pu2213b" in ids for ids in items.values()))

    def test_snapshot_matches_original(self):
        url="https://example.org/data.pdf"
        item={"available":True,"status":"200","url":"http://web.archive.org/web/20250102150000/"+url}
        data={"archived_snapshots":{"closest":item}}
        self.assertEqual(candidate(url,data)["captured"],"2025-01-02")
        self.assertIsNone(candidate(url+"2",data))
        item["status"]="404"
        self.assertIsNone(candidate(url,data))
