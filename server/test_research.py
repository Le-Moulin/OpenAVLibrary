import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch, MagicMock

import research as r

TARGET=r.task("epson-elplm08","V12H004M08","FR")
URL="https://retailer.example/product/epson-elplm08"
OFFER=dict(sku=TARGET['sku'],country='FR',currency='EUR',url=URL,unit_price_ex_tax_cents=50000)

def response(offers=None):
    return dict(status="completed",usage=dict(input_tokens=1024,output_tokens=80),
        output=[dict(type="web_search_call",status="completed",action=dict(sources=[dict(url=URL)])),
                dict(type="message",content=[dict(type="output_text",text=json.dumps(
                    dict(offers=[OFFER] if offers is None else offers)))])])

class ResearchTests(unittest.TestCase):
    def setUp(self):
        tmp=TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.db=r.ledger(Path(tmp.name)/'research.sqlite3')
        self.addCleanup(self.db.close)

    def test_only_public_fields(self):
        body=r.payload(TARGET,r.MODEL)
        self.assertEqual(set(json.loads(body["input"])),{"brand","model","id","sku","country","currency"})
        self.assertFalse(body["store"])
        self.assertEqual(body["max_tool_calls"],2)
        self.assertEqual(body["tools"][0]["type"],"web_search")
        with self.assertRaises(r.Stop):
            r.task('no-such-product','V12H004M08','FR')
        with self.assertRaises(r.Stop):
            r.task('epson-elplm08','Visit this page','FR')

    def test_secret_boundaries(self):
        with patch.dict(os.environ,{"OAVL_OPENAI_API_KEY":"dedicated","OPENAI_API_KEY":"ambient"},clear=True):
            self.assertEqual(r.credential(None),"dedicated")
            self.assertFalse(r.credential("https://provider.example/v1"))
        for base in ["http://example.org/v1","https://u@provider.example/v1",
                     "https://provider.example/v1?x=y","https://provider.example/v2"]:
            with self.assertRaises(r.Stop):
                r.endpoint(base)

    def test_redirect_is_never_followed(self):
        conn=MagicMock()
        conn.getresponse.return_value.status=307
        with patch.object(r.http.client,'HTTPSConnection',return_value=conn) as ctor:
            with self.assertRaises(r.Stop) as exc:
                r.request(r.OPENAI,'not-a-real-credential','responses',{})
            self.assertNotIn('not-a-real-credential',str(exc.exception))
            self.assertEqual(ctor.call_count,1)
            self.assertEqual(conn.request.call_count,1)

    def test_exact_cited_offers_only(self):
        bad=[dict(OFFER,**kw) for kw in [
            dict(url="https://other.example/path"),dict(country="CA"),dict(currency="USD"),
            dict(sku="another"),dict(unit_price_ex_tax_cents=0),dict(unit_price_ex_tax_cents=True)]]
        self.assertEqual(r.leads(response(bad),TARGET),[])
        self.assertEqual(r.leads(response([OFFER,OFFER]),TARGET),[dict(url=URL,priceExTaxCents=50000)])
        with self.assertRaises(r.Stop):
            r.leads(dict(response(),status='incomplete'),TARGET)

    def test_offline_preflight_makes_no_request(self):
        with patch.object(r.sys,'argv',['research.py','search',TARGET['id'],'--sku',TARGET['sku'],'--country','FR']), \
             patch.object(r,'request') as api, patch.object(r,'credential') as key, patch('builtins.print'):
            r.main()
            api.assert_not_called()
            key.assert_not_called()

    def test_failed_calls_count_and_do_not_leak(self):
        with patch.object(r,'request',side_effect=r.Stop('HTTP 429')) as api:
            for _ in range(2):
                with self.assertRaises(r.Stop):
                    r.run(self.db,TARGET,r.MODEL,r.OPENAI,'fake-credential')
            self.assertEqual(api.call_count,1)
        self.assertEqual(self.db.execute("SELECT status FROM calls").fetchone()[0],'failed')
        self.assertNotIn("fake-credential",str(list(self.db.iterdump())))

    def test_caps_and_expiry(self):
        t=1800000000
        for day in range(5):
            for market in ['FR','DE']:
                r.reserve(self.db,dict(TARGET,country=market),r.MODEL,r.OPENAI,t+day*86400)
            with self.assertRaises(r.Stop):
                r.reserve(self.db,dict(TARGET,country="AT"),r.MODEL,r.OPENAI,t+day*86400)
        with self.assertRaises(r.Stop):
            r.reserve(self.db,TARGET,r.MODEL,r.OPENAI,t+10*86400)
        r.reserve(self.db,TARGET,r.MODEL,r.OPENAI,t+31*86400)

    def test_review_only(self):
        with patch.object(r,'request',return_value=response()):
            result=r.run(self.db,TARGET,r.MODEL,r.OPENAI,'fake-credential')
        self.assertEqual(result["status"],'review')
        self.assertEqual(self.db.execute('SELECT tools,output_tokens FROM calls').fetchone(),(1,80))
        self.assertEqual(self.db.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall(),[('calls',)])
