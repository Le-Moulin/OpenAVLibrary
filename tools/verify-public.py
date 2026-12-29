"""Public smoke checks. No credentials, writes, personal URLs or customer data."""
import hashlib
import json
from pathlib import Path
import sys
from urllib.request import Request, urlopen
from urllib.error import HTTPError

pins = json.loads((Path(__file__).resolve().parents[1] / 'upstream/releases.json').read_text())
main = 'https://openavlibrary.org'
data = 'https://data.openavlibrary.org'
api = 'https://api.openavlibrary.org'
errors = []


def read(url, sha=None, target=None, contains=None, status=200):
    try:
        try:
            r = urlopen(Request(url, headers={'User-Agent':'OpenAVLibrary-Checks/1.0 (+https://openavlibrary.org/docs)'}), timeout=15)
        except HTTPError as e:
            if e.code != status:
                raise
            r = e
        with r:
            body = r.read(16 * 1024 * 1024)
            if r.status != status or (target and r.url != target):
                raise ValueError(f'Unexpected HTTP {r.status} at {r.url}')
            if sha and hashlib.sha256(body).hexdigest() != sha:
                raise ValueError('Digest mismatch')
            if contains and contains not in body:
                raise ValueError('Content mismatch')
            print('OK',url)
            return body
    except Exception as e:
        print('FAIL',url,str(e))
        errors.append(url)


def check_urllib():
    # Keep this probe independent of the named smoke-test client.
    paths = (main + '/equipment/panasonic-pt-rq25k?lang=fr',
             main + '/equipment/phocea-media-gemini-p3-9-indoor-500-500-mm?lang=fr',
             data + '/v1/manifest.json', api + '/v1/equipment/panasonic-pt-rq25k')
    for url in paths:
        try:
            with urlopen(url, timeout=15) as response:
                if response.status != 200:
                    raise ValueError(f'HTTP {response.status}')
                print('OK urllib', url)
        except HTTPError as exc:
            with exc:
                code = '1010' if b'error code: 1010' in exc.read(256) else 'unknown'
                print('FAIL urllib', url, exc.code, code, exc.headers.get('CF-Ray', '-'))
            errors.append(url)
        except (OSError, ValueError) as exc:
            print('FAIL urllib', url, str(exc))
            errors.append(url)


if '--urllib-default' in sys.argv:
    check_urllib()
    if errors:
        raise SystemExit(f'{len(errors)} default urllib checks failed')
    raise SystemExit(0)

read(main+'/',contains=b'Open AV Library')
read('https://www.openavlibrary.org/tools', target=main+'/tools')
for host in ('oavl.org','www.oavl.org'):
    read('https://'+host+'/epson-eb-pu2213b?lang=fr&discard=1',target=main+'/equipment/epson-eb-pu2213b?lang=fr',contains=b'EB-PU2213B')
read('https://oavl.org/no-such-record',status=404)
read(api+'/v1/equipment/epson-eb-pu2213b',contains=b'EB-PU2213B')
read('https://oavl.moulin-club.workers.dev/v1',contains=b'Open AV Library')
live=read(data+'/v1/manifest.json')
if live:
    m=json.loads(live)
    if m['version'] not in pins:
        errors.append('Unpinned live version')
    for name,digest in {**m['sha256'],**{n:i['sha256'] for n,i in m['extensions'].items()}}.items():
        if '/' in name or not name.endswith('.json'):
            raise ValueError('Unexpected file')
        read(data+'/v1/'+name,sha=digest)
    read('https://le-moulin.github.io/OpenAVLibrary/data/manifest.json',sha=hashlib.sha256(live).hexdigest())
for v,sha in pins.items():
    if '--all' not in sys.argv and live and v!=m['version']:
        continue
    read(f'{data}/releases/{v}/data.zip',sha=sha,target=f'{data}/releases/{v}/data.zip')
    read(f'https://github.com/Le-Moulin/OpenAVLibrary/releases/download/v{v}/OpenAVLibrary-{v}-data.zip',sha=sha)
if errors:
    raise SystemExit(f'{len(errors)} checks failed')
