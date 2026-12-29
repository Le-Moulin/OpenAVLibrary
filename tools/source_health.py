"""Bounded public link checks. No contributor URL, API credential or downloaded document is retained."""
import argparse
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date
import hashlib
import html
from email.utils import parsedate_to_datetime
import ipaddress
import json
from pathlib import Path
import re
import socket
import subprocess
import time
from urllib.parse import urldefrag, urlsplit

ROOT = Path(__file__).resolve().parents[1]

def urls(value):
    if isinstance(value, dict):
        for v in value.values():
            yield from urls(v)
    elif isinstance(value, list):
        for v in value:
            yield from urls(v)
    elif isinstance(value, str) and value.startswith("https://"):
        yield urldefrag(value)[0]

def inventory():
    data = ROOT / "site/data"
    items = defaultdict(set)
    for name in ("hardware", "accessories", "optics", "systems", "projector-inventory", "pjlink"):
        doc = json.loads((data / (name+".json")).read_text())
        records = ((r["id"], r) for r in doc) if isinstance(doc,list) else doc.items()
        for equipment_id, row in records:
            for url in urls(row):
                items[url].add(equipment_id)
    archives = json.loads((data/"archives.json").read_text())
    for original, info in archives.items():
        items[info["archive"]].add("archive")
    for path in [ROOT/"README.md", *ROOT.glob("docs/*.md"), *ROOT.glob("site/guide/*/*.md"), *ROOT.glob("site/*.html")]:
        for url in re.findall(r'(?:\]\(|href=")(https://[^)"\s]+)', path.read_text()):
            items[urldefrag(html.unescape(url))[0]].add("documentation")
    return items,archives

def probe(url, stamps):
    u = urlsplit(url)
    if not u.hostname or u.scheme!="https" or u.username or u.password or u.port not in (443,None):
        return "skip"
    try:
        hosts = [addr[4][0] for addr in socket.getaddrinfo(u.hostname,443,type=socket.SOCK_STREAM)]
        if not hosts or any(not ipaddress.ip_address(a).is_global for a in hosts):
            return "skip"
        address = next((a for a in hosts if ':' not in a), '['+hosts[0]+']')
        cmd = ["curl","-q","--silent","--proto","=https","--resolve",u.hostname+":443:"+address,
               "--connect-timeout","4","--max-time","9","--max-filesize","65536","-o","/dev/null",
               "-A","OpenAVLibrary-SourceCheck/1 (+https://github.com/Le-Moulin/OpenAVLibrary)",
               "-w","%{http_code}","-D","-"]
        result = subprocess.run(cmd+["--head","--",url],capture_output=True,text=True,errors="replace")
        if result.stdout[-3:] in ("404","405","501"):
            result = subprocess.run(cmd+["--range","0-1023","--",url],capture_output=True,text=True,errors="replace")
        status=result.stdout[-3:]
        stamp=re.findall(r"(?im)^last-modified: *(.+)$",result.stdout)
        if stamp and status in ("200","206"):
            try:
                stamps[url]=parsedate_to_datetime(stamp[-1]).date().isoformat()
            except (TypeError,ValueError,OverflowError):
                pass
        return status if status.isdigit() and status!="000" else "unreachable"
    except (OSError,ValueError):
        return "unreachable"

def bucket(url, count):
    return int(hashlib.sha256(url.encode()).hexdigest()[:8],16)%count

def review_plan(items, archives):
    """Count distinct original documents per model. A snapshot is not a second source."""
    linked = {u: uses - {"archive","documentation"} for u,uses in items.items()}
    counts = Counter(k for ids in linked.values() for k in ids)
    sole = {u: sorted(k for k in ids if counts[k]==1) for u,ids in linked.items()}
    periods = {}
    for url, ids in linked.items():
        if not ids:
            periods[url] = 12
        elif url not in archives and (sole[url] or len(ids)>=5):
            periods[url] = 4
        else:
            periods[url] = 8
    return periods, sole

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--online",action="store_true")
    rotation=parser.add_mutually_exclusive_group()
    rotation.add_argument("--weeks",type=int,choices=(1,4,8,12),default=1)
    rotation.add_argument("--prioritize",action="store_true",help="Weekly run with 4, 8 and 12 week rotations")
    parser.add_argument("--output",type=Path,required=True)
    args=parser.parse_args()
    items,archives=inventory()
    sources={u for u,k in items.items() if k-{"archive","documentation"}}
    today=date.today()
    week=today.toordinal()//7
    periods, sole=review_plan(items,archives)
    jobs=defaultdict(list)
    for url in sorted(items):
        interval=periods[url] if args.prioritize else args.weeks
        if bucket(url,interval)==week%interval:
            jobs[urlsplit(url).hostname].append(url)
    stamps={}
    records=[row for part in ("hardware","accessories") for row in json.loads((ROOT/"site/data"/(part+".json")).read_text())]
    dates={row["id"]:row["checked"] for row in records}
    def check(group):
        blocked=False
        for url in group:
            code="deferred" if blocked else probe(url,stamps)
            if code=="429":blocked=True
            yield url,code
            if not blocked:time.sleep(1.1)
    statuses={}
    if args.online:
        with ThreadPoolExecutor(max_workers=5) as pool:
            for result in pool.map(lambda g:list(check(g)),sorted(jobs.values(),key=len,reverse=True)):
                statuses.update(result)
    summary=dict(date=str(today),technical=len(sources),archived=len(sources&archives.keys()),
                 total=len(items),selected=sum(map(len,jobs.values())),status=Counter(statuses.values()))
    summary["soleUnarchivedRecords"]=sum(len(sole[u]) for u in sources-archives.keys())
    summary["weeklyPlan"]=dict(Counter(periods.values()))
    report=[dict(url=u,uses=sorted(k),soleFor=sole[u],periodWeeks=periods[u] if args.prioritize else args.weeks,
                 archive=archives.get(u,{}).get("archive"),status=statuses.get(u)) for u,k in sorted(items.items())]
    for row in report:
        stamp=stamps.get(row["url"])
        if stamp:
            row["lastModified"]=stamp
            row["reviewIds"]=[k for k in row["uses"] if k in dates and dates[k]<stamp]
        if row["status"] in ("404","410") and row["url"] in sources:
            row["action"]="verify original and archive" if row["archive"] else "find replacement source"
    summary["reviewMissing"]=sum("action" in r for r in report)
    summary["newerHeaders"]=sum(bool(r.get("reviewIds")) for r in report)
    args.output.write_text(json.dumps(dict(summary=summary,links=report),indent=2)+"\n")
    print(json.dumps(summary))
if __name__=="__main__":
    main()
