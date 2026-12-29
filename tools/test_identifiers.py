import unittest
from check_catalog import identifiers_ok
class Identity(unittest.TestCase):
    def test_scoped(self):
        item=dict(type="gtin",value="8715946614427",issuer="Epson",market="FR",source="https://www.epson.fr/",checked="2026-12-29")
        self.assertTrue(identifiers_ok(dict(identifiers=[item])))
        for patch in [dict(value="8715946614426"),dict(value="00000000"),dict(issuer=""),dict(market=""),dict(checked="invalid"),{}]:
            self.assertFalse(identifiers_ok(dict(identifiers=[item,dict(item,**patch)])))
