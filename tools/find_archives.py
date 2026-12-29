"""Look up existing captures only. Write review candidates outside the catalogue."""
from datetime import date, datetime
import argparse
import json
import re
import subprocess
import time
from urllib.parse import quote, unquote
from source_health import inventory

def candidate(original, data):
    item=data.get("archived_snapshots",{}).get("closest",{})
    if not item.get("available") or str(item.get("status"))!="200":
        return
    match=re.fullmatch(r"https?://web\.archive\.org/web/(\d{14})/(https://.+)",item.get("url",""))
    if not match or unquote(match[2])!=unquote(original):
        return
    captured=datetime.strptime(match[1],"%Y%m%d%H%M%S").date()
    if captured<=date.today():
        return dict(archive="https://web.archive.org/web/"+match[1]+"/"+match[2],captured=str(captured))

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output",required=True)
    parser.add_argument("--limit",type=int,default=20)
    parser.add_argument("--start",type=int,default=0)
    args=parser.parse_args()
    items,archives=inventory()
    targets=sorted(u for u,uses in items.items() if uses-{"archive","documentation"} and u not in archives)
    with open(args.output,"x") as out:
        for original in targets[args.start:args.start+min(200,max(0,args.limit))]:
            r=subprocess.run(["curl","-q","-sS","--max-time","8","-w","\n%{http_code}",
                "https://archive.org/wayback/available?url="+quote(original,safe="")],capture_output=True,text=True)
            data,_,status=r.stdout.rpartition("\n")
            if status in ("429","403"):break
            try:
                entry=candidate(original,json.loads(data))
            except (ValueError,TypeError):
                entry=None
            print(json.dumps(dict(original=original,candidate=entry,status=status)),file=out,flush=True)
            time.sleep(1.25)
if __name__=="__main__":
    main()
