from datetime import datetime, timezone
from pathlib import Path
import sqlite3

from test_oal import MarketFixture
from publication import publications

class PublicationTests(MarketFixture):
    def test_expiry_and_private_data(self):
        for key,price in [('dealer-a',500),('dealer-b',600),('dealer-c',620)]:
            self.approve(key,price)
        jobs=list(publications(self.market,'FR'))
        self.assertEqual(len(jobs),1)
        self.assertNotIn('dealer-',str(jobs))
        job=jobs[0]
        self.assertEqual(job['params'][-1],datetime(2027,1,13,tzinfo=timezone.utc).timestamp())
        db=sqlite3.connect(':memory:')
        self.addCleanup(db.close)
        db.executescript((Path(__file__).resolve().parents[1]/'edge/schema.sql').read_text())
        self.assertEqual(db.execute(job['sql'],job['params']).rowcount,1)
        self.assertEqual(db.execute(job['sql'],job['params']).rowcount,0)
        self.assertEqual(db.execute('SELECT median FROM published_price_indices').fetchone()[0],600)
