import hashlib
from io import BytesIO
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "examples"))
import fetch_catalog as mirror


class Mirrors(unittest.TestCase):
    def test_pins(self):
        pins = json.loads((root / "upstream/releases.json").read_text())
        self.assertEqual(pins[mirror.VERSION], mirror.SHA256)

    def test_failover(self):
        body = b'[{"id":"fixture"}]'
        buf = BytesIO()
        with ZipFile(buf, 'w') as archive:
            archive.writestr('old/site/data/manifest.json', json.dumps(dict(
                format='oavl-1', license='CC0-1.0', version=mirror.VERSION,
                records=1, sha256={'hardware.json':hashlib.sha256(body).hexdigest()})))
            archive.writestr('old/site/data/hardware.json', body)
        data = buf.getvalue()

        def fallback(url, timeout):
            return BytesIO(b'corrupt' if url == mirror.SOURCES[0] else data)

        def offline(url, timeout):
            raise OSError('Offline')

        with tempfile.TemporaryDirectory() as d, patch.object(mirror, 'SHA256', hashlib.sha256(data).hexdigest()):
            with self.assertRaises(OSError):
                mirror.fetch_catalog(d, offline)
            self.assertEqual(mirror.fetch_catalog(d, fallback)[1], mirror.SOURCES[1])
            self.assertEqual(mirror.fetch_catalog(d, offline)[1], 'cache')
            next(Path(d).glob('*.zip')).write_bytes(b'bad')
            with self.assertRaises(OSError):
                mirror.fetch_catalog(d, offline)
