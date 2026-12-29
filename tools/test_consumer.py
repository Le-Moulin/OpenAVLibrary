import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from zipfile import ZipFile
from examples.import_catalog import changes, load_catalog


class Consumer(unittest.TestCase):
    def test_release(self):
        data = Path(__file__).resolve().parents[1] / 'site/data'
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'data.zip'
            with ZipFile(path, 'w') as archive:
                for file in data.glob('*.json'):
                    archive.write(file, file.name)
            sha = hashlib.sha256(path.read_bytes()).hexdigest()
            version, records = load_catalog(path, sha)
            self.assertEqual(version, json.loads((data / 'manifest.json').read_text())['version'])
            self.assertIn('epson-elplu03s', records['epson-eb-pu2213b']['lenses'])
            self.assertRaises(ValueError, load_catalog, path, '0' * 64)
            for patch in [{'format':'unknown'}, {'license':'unknown'}, {'records':0},
                          {'sha256':{'hardware.json':'wrong'}}]:
                with ZipFile(path, 'w') as archive:
                    archive.writestr('manifest.json', json.dumps(dict(
                        json.loads((data / 'manifest.json').read_text()), **patch)))
                    archive.write(data / 'hardware.json', 'hardware.json')
                self.assertRaises(ValueError, load_catalog, path, hashlib.sha256(path.read_bytes()).hexdigest())

    def test_change_report(self):
        self.assertEqual(changes({'a':1,'b':2,'c':3},{'b':5,'c':3,'d':4}),
                         {'added':['d'],'removed':['a'],'modified':['b']})
