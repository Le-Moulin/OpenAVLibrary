"""Read-only check of deduplicated image URLs. Never store or relay image bytes."""
from pathlib import Path
import json
from urllib.parse import urlsplit
from urllib.request import build_opener, HTTPRedirectHandler, Request
from urllib.error import HTTPError
import time

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None

allowed = {"artixium.com", "www.digitalprojection.com", "asset.fujifilm.com",
           "www.phocealight.fr", "theatrixx.com", "i8.amplience.net", "image.benq.com", "www.christiedigital.com",
           "docs.connect.panasonic.com", "www.viewsonic.com", "region-resource.optoma.com"}
opener = build_opener(NoRedirect)
def check(url):
    u = urlsplit(url)
    if u.scheme != 'https' or u.netloc not in allowed:
        return 'unexpected origin'
    req = Request(url, method='HEAD', headers={'User-Agent':'OpenAVLibrary-Checks/1.0 (+https://openavlibrary.org/docs)'})
    try:
        with opener.open(req, timeout=7) as r:
            return 'ok' if r.info().get_content_maintype() == 'image' else 'unexpected MIME'
    except HTTPError as exc:
        exc.close()
        return str(exc.code)
    except OSError:
        return 'network'

if __name__ == '__main__':
    registry=json.loads((Path(__file__).resolve().parents[1]/'site/official-photos.json').read_text())
    rows=registry['records']
    blocked=registry['excluded']
    statuses={}
    for key,entry in rows.items():
        if key in blocked['ids'] or any(u in blocked['urls'] or urlsplit(u).hostname in blocked['hosts'] for u in [entry['source'],*entry['urls']]):
            continue
        for url in entry['urls']:
            if url not in statuses and url not in blocked['urls'] and urlsplit(url).hostname not in blocked['hosts']:
                statuses[url]=check(url)
                time.sleep(.25)
    for key,entry in rows.items():
        results=[statuses.get(url,'excluded') for url in entry['urls']]
        if any(s!='ok' for s in results):
            print(key,' / '.join(results))
    print(sum(s=='ok' for s in statuses.values()),'of',len(statuses),'image URLs answered HEAD. Verify failed checks in a browser before making changes.')
