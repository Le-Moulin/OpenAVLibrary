"""Generate the portable OAVL release, without a network or project files."""
import argparse, hashlib, json
from pathlib import Path
from check_catalog import check, references

ROOT=Path(__file__).resolve().parents[1]
read=lambda p: json.loads(p.read_text(encoding="utf-8"))
def encode(data):
    return (json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False)+"\n").encode()
def build(verify):
    source=ROOT/"catalog"
    out=ROOT/"site"/"data"
    rows=read(source/"hardware.json")
    for path in sorted((ROOT/"additions").glob("*.json")):
        rows.extend(read(path))
    errors=check(rows) or references(rows,read(source/"archives.json"),read(source/"optics.json"))
    if errors: raise SystemExit("\n".join(errors))
    def audit(obj):
        if isinstance(obj,dict):
            for key,v in obj.items():
                if key.lower() in {"price","amount","affiliate","cost","commission","seller","currency"}:
                    raise SystemExit("Commercial records belong outside the technical catalog")
                audit(v)
        elif isinstance(obj,list):
            for v in obj:audit(v)
    audit(rows)
    files={x.name:x.read_bytes() for x in sorted(source.glob("*.json"))}
    files["hardware.json"]=encode(rows)
    manifest={"format":"oavl-1","version":"0.1.0","license":"CC0-1.0","records":len(rows),
        "sha256":{k:hashlib.sha256(v).hexdigest() for k,v in files.items()}}
    files["manifest.json"]=encode(manifest)
    if not verify:out.mkdir(exist_ok=True,parents=True)
    for k,data in files.items():
        dest=out/k
        if verify:
            if not dest.is_file() or dest.read_bytes()!=data: raise SystemExit("Stale output: "+k)
        else: dest.write_bytes(data)
    print("OAVL",manifest["version"],len(rows),"records",sum(len(r.get("lenses",[])) for r in rows),"pairs")
if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--check", action="store_true")
    build(p.parse_args().check)
