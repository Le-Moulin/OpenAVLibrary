from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from http.client import HTTPConnection
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import threading
import unittest

from market import Catalog, Market, MarketError
from oal import Server


class MarketFixture(unittest.TestCase):
    def setUp(self):
        working = TemporaryDirectory()
        self.addCleanup(working.cleanup)
        self.root = Path(working.name)
        self.site = self.root / "site"
        (self.site / "data").mkdir(parents=True)
        (self.site / "data" / "hardware.json").write_text('[{"id": "test-item"}]')
        (self.site / "index.html").write_text("<h1>Open AV Library</h1>")
        self.today = date(2026, 12, 29)
        self.clock = datetime(2026, 12, 29, tzinfo=timezone.utc)
        self.market = Market(
            self.root / ".private" / "market.sqlite3",
            Catalog(self.site / "data" / "hardware.json"),
            today=lambda: self.today, now=lambda: self.clock.timestamp(),
        )
        self.market.init()

    def payload(self, **overrides):
        body = {
            "type": "price", "id": "test-item", "country": "FR", "kind": "new",
            "currency": "EUR", "tax": "excl", "amount": Decimal("1000.00"),
            "sourceUrl": "https://shop.example/item", "date": self.today.isoformat(),
        }
        body.update(overrides)
        return body

    def approve(self, group, amount, **overrides):
        host = f"{group}.example"
        url = f"https://{host}/item"
        body = self.payload(amount=Decimal(str(amount)), sourceUrl=url)
        body.update(overrides)
        self.market.add_source(group, [host])
        token = self.market.submit(body)
        with self.market.connect() as conn:
            number = conn.execute("SELECT max(number) FROM contributions").fetchone()[0]
        self.market.decide(number, "approved", group)
        return token


class MarketTests(MarketFixture):
    def test_sparse_aggregate_does_not_publish_thin_or_expired_series(self):
        self.assertEqual(self.market.export_country("FR"), [dict(id="test-item", country="FR", indices=[])])
        for org, amount in [("alpha",400),("bravo",510)]:
            self.approve(org,amount)
        self.assertEqual(self.market.export_country("FR",True), [])
        self.approve("charlie",550)
        self.assertEqual(self.market.export_country("FR",True)[0]["indices"][0]["median"],510)
        self.assertEqual(self.market.export_country("US",True), [])
        self.today += timedelta(days=15)
        self.assertEqual(self.market.export_country("FR",True), [])

    def test_requires_moderation_and_matching_commercial_source(self):
        token = self.market.submit(self.payload(sourceUrl="https://shop.example/item?uid=private#tracking"))
        self.assertEqual(self.market.show(1)["payload"]["sourceUrl"], "https://shop.example/item")
        self.assertEqual(self.market.track(token), "pending")
        self.assertEqual(self.market.prices("test-item", "FR")["indices"], [])
        self.market.add_source("brand-one", ["other.example"])
        with self.assertRaises(MarketError):
            self.market.decide(1, "approved", "brand-one")
        self.market.add_source("brand-one", ["shop.example"])
        self.market.decide(1, "approved", "brand-one")
        self.assertEqual(self.market.show(1)["payload"], {})
        self.assertEqual(self.market.track(token), "approved")
        with self.assertRaises(MarketError):
            self.market.add_source("brand-two", ["reseller.shop.example"])
        self.market.decide(1, "rejected")
        self.assertEqual(self.market.track(token), "rejected")

    def test_deduplicates_group_aliases_and_filters_large_outlier(self):
        self.approve("first", 900)
        self.market.add_source("first", ["alias.example"])
        self.approve("first", 1050, sourceUrl="https://alias.example/item")
        self.approve("second", 1000)
        self.approve("extreme", 99000)
        self.assertEqual(self.market.prices("test-item", "FR")["indices"], [])
        self.approve("third", 1010)
        index, = self.market.prices("test-item", "FR")["indices"]
        self.assertEqual(index["nSources"], 3)
        self.assertEqual(index["median"], 1010)
        self.assertNotIn("q1", index)
        self.assertEqual(self.market.prices("test-item", "BE")["indices"], [])

    def test_embargo_staleness_quartiles_and_tax_series(self):
        old = self.today - timedelta(days=14)
        public = [self.approve(f"public-{i}", 4100 + i * 50, date=old.isoformat()) for i in range(10)]
        for kind, tax, amount in (("quote", "excl", 950), ("paid", "excl", 860), ("used", "incl", 600)):
            for i in range(5):
                self.approve(f"{kind}-{i}", amount + i * 10, sourceUrl=None, kind=kind, tax=tax)
        index, = self.market.prices("test-item", "FR")["indices"]
        self.assertEqual(index["kind"], "new")
        self.assertEqual(index["nSources"], 10)
        self.assertEqual(index["oldest"], old.isoformat())
        self.assertEqual(index["asOf"], old.isoformat())
        self.assertLess(index["q1"], index["median"])
        self.assertLess(index["median"], index["q3"])
        self.assertEqual(self.market.track(public[0]), "approved")
        self.today += timedelta(days=14)
        self.clock += timedelta(days=14)
        indices = self.market.prices("test-item", "FR")["indices"]
        self.assertEqual({(index["kind"], index["tax"]) for index in indices},
                         {("paid", "excl"), ("quote", "excl"), ("used", "incl")})
        self.assertEqual({index["median"] for index in indices}, {880, 970, 620})
        self.today += timedelta(days=77)
        self.assertEqual({index["kind"] for index in self.market.prices("test-item", "FR")["indices"]}, {"paid", "used"})

    def test_public_equipment_document(self):
        spec = "https://example.org/public/spec%20sheet.pdf#page=42"
        self.market.submit(dict(type="equipment",manufacturer="Test",model="AV",category="projector",sourceUrl=spec))
        self.assertIn(spec,str(self.market.show(1)))
        with self.assertRaises(MarketError):
            self.market.submit(self.payload(sourceUrl=spec))

    def test_denies_unsafe_unused_and_malformed_fields(self):
        for body in (
            self.payload(attachment="invoice.pdf"),
            self.payload(sourceUrl="https://shop.example/invoice/123"),
            self.payload(sourceUrl="https://shop.example/%ff"),
            self.payload(sourceUrl="https://a@shop.example/"),
            self.payload(sourceUrl="https://127.0.0.1/"),
            self.payload(sourceUrl=None),
            self.payload(date=(self.today + timedelta(days=1)).isoformat()),
            self.payload(date=(self.today - timedelta(days=15)).isoformat()),
            self.payload(kind="paid", tax="incl"),
            self.payload(kind="quote", currency="eur"),
            self.payload(amount=Decimal("101.999")),
            self.payload(amount=True),
            self.payload(country="ZZ"),
            self.payload(id="unknown-item"),
            {"type": "equipment", "manufacturer": "Exemple", "model": "XYZ", "category": "projector",
             "sourceUrl": "https://shop.example/product", "notes": "person@example.com"},
        ):
            with self.subTest(body=body), self.assertRaises(MarketError):
                self.market.submit(body)

    def test_rate_limit_has_one_bucket_for_an_ipv6_network(self):
        for i in range(12):
            self.market.charge(f"2001:4860:1:2::{i+1}")
        with self.assertRaises(MarketError) as caught:
            self.market.charge("2001:4860:1:2::99")
        self.assertEqual(caught.exception.status, 429)
        self.market.charge("2001:4860:1:3::99")


class ApiTests(MarketFixture):
    def setUp(self):
        super().setUp()
        self.server = Server(("127.0.0.1", 0), self.market, self.site)
        worker = threading.Thread(target=self.server.serve_forever)
        worker.start()
        self.addCleanup(worker.join)
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)

    def request(self, method, path, body=None, headers=None):
        client = HTTPConnection("127.0.0.1", self.server.server_port, timeout=5)
        try:
            client.request(method, path, body, headers or {})
            response = client.getresponse()
            return response.status, response.headers, response.read()
        finally:
            client.close()

    def test_http_contribution_and_private_status(self):
        body = json.dumps(self.payload(amount=1250))
        status, headers, raw = self.request("POST", "/api/contributions", body, {"Content-Type": "application/json"})
        self.assertEqual(status, 202)
        self.assertEqual(headers["Cache-Control"], "no-store")
        self.assertEqual(headers["Referrer-Policy"], "no-referrer")
        response = json.loads(raw)
        self.assertTrue(response["trackingUrl"].startswith("/api/contributions/"))
        self.assertEqual(json.loads(self.request("GET", response["trackingUrl"])[2]), {"status": "pending"})
        self.assertEqual(self.request("GET", "/api/contributions/1")[0], 404)
        self.assertEqual(self.request("GET", "/api/contributions")[0], 404)
        status, _, raw = self.request("GET", "/api/prices?id=test-item&country=FR")
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(raw), {"id": "test-item", "country": "FR", "indices": []})
        self.assertEqual(self.request("GET", "/api/prices?id=test-item&id=test-item&country=FR")[0], 400)

    def test_static_paths_and_mime(self):
        outside = self.root / "private.txt"
        outside.write_text("sensitive")
        (self.site / "leak.txt").symlink_to(outside)
        (self.site / "optics.mjs").write_text("export {};")
        (self.site / "mock.glb").write_bytes(b"glTF")
        for path in ("/../private.txt", "/%2e%2e/private.txt", "/leak.txt",
                     "/.private/market.sqlite3", "/data/%2e%2e/index.html", "/server/oal.py"):
            self.assertEqual(self.request("GET", path)[0], 404, path)
        self.assertIn(b"Open AV Library", self.request("GET", "/")[2])
        self.assertEqual(self.request("HEAD", "/")[2], b"")
        self.assertEqual(self.request("GET", "/optics.mjs")[1]["Content-Type"], "text/javascript; charset=utf-8")
        self.assertEqual(self.request("GET", "/mock.glb")[1]["Content-Type"], "model/gltf-binary")

    def test_denies_oversize_cross_origin_and_wrong_content(self):
        json_headers = {"Content-Type": "application/json"}
        route = "/api/contributions"
        self.assertEqual(self.request("POST", route, "{}", {"Content-Type": "text/plain"})[0], 415)
        self.assertEqual(self.request("POST", route, " " * 4097, json_headers)[0], 413)
        self.assertEqual(self.request("POST", route, "{}", {**json_headers, "Origin": "https://evil.example"})[0], 403)
        self.assertEqual(self.request("POST", route, "{}", {**json_headers, "Sec-Fetch-Site": "cross-site"})[0], 403)
        self.assertEqual(self.request("POST", route, '{"type":"price","type":"equipment"}', json_headers)[0], 400)


if __name__ == "__main__":
    unittest.main()
