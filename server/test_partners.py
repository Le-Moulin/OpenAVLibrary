import http.client
import json
import tempfile
import threading
import unittest
from urllib.parse import parse_qs, urlsplit
from pathlib import Path
from unittest.mock import patch

import partners as p


class Partners(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.db = p.connect(Path(tmp.name) / "test.sqlite")
        self.addCleanup(self.db.close)
        self.base = dict(source="https://example.org/spec.pdf#page=1", reference="Rev A", confirm=True)
        self.answer = dict(self.base, answers=[dict(choice="correct", note="910 mm")])

    def invite(self, scope="correction"):
        case = p.draft(self.db, scope, "Epson", None if scope == "new" else "epson-eb-pu2213b",
                       "Rev A", ["Dimension"] if scope == "correction" else [])
        token, code = p.activate(self.db, case, "internal-check-1", 1)
        return case, dict(token=token, code=code)

    def test_draft_no_access(self):
        with patch.object(p.secrets, "token_urlsafe") as generate:
            p.draft(self.db, "new", "Example", None, "A", [])
            generate.assert_not_called()
        self.assertIsNone(self.db.execute("SELECT digest FROM cases").fetchone()[0])
        with self.assertRaises(ValueError):
            p.draft(self.db, "media", "Other", "epson-eb-pu2213b", "A", [])

    def test_one_time(self):
        case, access = self.invite()
        self.assertNotIn(access["token"], str(dict(self.db.execute("SELECT * FROM cases").fetchone())))
        for _ in range(2):
            self.assertEqual(p.process(self.db, "open", access)["brief"]["brand"], "Epson")
        with self.assertRaises(ValueError):
            p.process(self.db, "open", dict(access, code=access["code"].translate(str.maketrans("0123456789","1234567890"))))
        result = p.process(self.db, "submit", dict(access, proposal=self.answer))
        self.assertEqual(result["status"], "pending")
        self.assertTrue(result["receipt"])
        with self.assertRaises(ValueError):
            p.process(self.db, "submit", dict(access, proposal=self.answer))
        with self.assertRaises(ValueError):
            p.activate(self.db, case, "again", 1)

    def test_closed(self):
        case, access = self.invite()
        with patch.object(p.time, "time", return_value=p.time.time()+p.DAY):
            with self.assertRaises(ValueError):
                p.process(self.db, "open", access)
        p.revoke(self.db, case)
        with self.assertRaises(ValueError):
            p.process(self.db, "submit", dict(access, proposal=self.answer))

    def test_scopes(self):
        _, access = self.invite("new")
        product = dict(self.base, model="Example Q", category="projector", specs="3 kg")
        for bad in [self.answer, dict(product, price=1), dict(product, brand="Other"),
                    dict(product, confirm=False), dict(product, model="EB-PU2213B"),
                    dict(product, source="http://example.org"), dict(product, category="other")]:
            with self.assertRaises(ValueError):
                p.process(self.db, "submit", dict(access, proposal=bad))
        p.process(self.db, "submit", dict(access, proposal=product))
        _, access = self.invite("media")
        media = dict(self.base, holder="Example", terms="Link only", uses=[])
        with self.assertRaises(ValueError):
            p.process(self.db, "submit", dict(access, proposal=dict(media, uses=["all"])))
        p.process(self.db, "submit", dict(access, proposal=media))

    def test_decision_is_private_and_final(self):
        for outcome in ("accepted", "declined"):
            case, access = self.invite()
            with self.assertRaises(ValueError):
                p.decide(self.db, case, outcome, "operator", "early")
            p.process(self.db, "submit", dict(access, proposal=self.answer))
            p.decide(self.db, case, outcome, "operator", "reference-verified")
            row = self.db.execute("SELECT * FROM cases WHERE id=?", (case,)).fetchone()
            self.assertEqual(row["state"], outcome)
            self.assertEqual(json.loads(row["review"])["reviewer"], "operator")
            self.assertTrue(row["submitted"])
            self.assertIsNone(row["digest"])
            with self.assertRaises(ValueError):
                p.decide(self.db, case, outcome, "operator", "again")

    def test_preview_and_public_boundary(self):
        case = p.draft(self.db, "new", "Epson", None, "PRIVATE-REV", [], "TEST-X")
        row = self.db.execute("SELECT * FROM cases").fetchone()
        with tempfile.TemporaryDirectory() as tmp:
            output = Path(tmp) / "preview.html"
            p.export_preview(self.db, output, [case])
            html = output.read_text()
            self.assertIn("PRIVATE-REV", html)
            self.assertNotIn("<script", html)
            self.assertNotIn("<form", html)
            self.assertIsNone(self.db.execute("SELECT digest FROM cases").fetchone()[0])
            token, code = p.activate(self.db, case, "internal-check", 1)
            with self.assertRaises(ValueError):
                p.export_preview(self.db, Path(tmp) / "active.html", [case])
        access = dict(token=token, code=code)
        invitation = p.process(self.db, "open", access)
        issue = urlsplit(invitation["issue"])
        self.assertEqual(issue.netloc, "github.com")
        self.assertEqual(parse_qs(issue.query), {"template": ["equipment.yml"],
                         "title": ["[Catalog] Epson · New product · " + row["public_ref"]]})
        self.assertIsNone(p.issue_link(dict(brand="PRIVATE-BRAND"), row["public_ref"]))
        product = dict(self.base, model="OTHER", category="projector", specs="3 kg")
        with self.assertRaises(ValueError):
            p.process(self.db, "submit", dict(access, proposal=product))
        p.process(self.db, "submit", dict(access, proposal=dict(product, model="TEST-X")))

    def test_http(self):
        _, access = self.invite()
        with p.Inbox(0, self.db) as server:
            def request(path, origin=server.origin, data=None):
                conn = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=3)
                worker = threading.Thread(target=lambda: conn.request(
                    "GET" if data is None else "POST", path, json.dumps(data),
                    {"Origin": origin, "Content-Type": "application/json"}))
                worker.start()
                server.handle_request()
                worker.join()
                response = conn.getresponse()
                self.assertEqual(response.getheader("Cache-Control"), "no-store")
                response.read()
                conn.close()
                return response.status
            self.assertEqual(request("/"), 200)
            self.assertEqual(request("/partners.js"), 200)
            self.assertEqual(request("/partners.py"), 404)
            self.assertEqual(request("/open", "https://example.org", access), 403)
            self.assertEqual(request("/open", data=access), 200)
            self.assertEqual(request("/submit", data=dict(access, proposal=self.answer)), 202)
            while server.allow():
                pass
            self.assertEqual(request("/open", data=access), 429)


if __name__ == "__main__":
    unittest.main()
