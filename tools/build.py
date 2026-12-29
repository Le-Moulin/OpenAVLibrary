"""Generate the portable OAVL release, without a network or project files."""
import argparse, hashlib, json
from pathlib import Path
import build_projectors_7
from build_projectors_6 import load_delta, validate_and_merge
from projector_inventory import batch_stages, validate_batch, check_lenses
from check_catalog import check, references, source_url, vector, positive, identifiers_ok

ROOT=Path(__file__).resolve().parents[1]
read=lambda p: json.loads(p.read_text(encoding="utf-8"))
def encode(data):
    return (json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False)+"\n").encode()
def build(verify):
    source=ROOT/"catalog"
    out=ROOT/"site"/"data"
    rows=read(source/"hardware.json")
    for path in sorted((ROOT/"additions").glob("*.json")):
        if path.name!="accessories.json" and not path.name.endswith("-inventory.json"):
            rows.extend(read(path))
    accessories=read(ROOT/"additions"/"accessories.json")
    try:
        for minimal, full, lenses in batch_stages(ROOT/"additions"):
            validate_batch(rows + accessories, minimal, full)
            check_lenses(rows + accessories, minimal, full, lenses)
            rows.extend(full)
            rows.extend(lenses)
        rows, minimal = validate_and_merge(rows, minimal, accessories, load_delta())
        rows, minimal, charts = build_projectors_7.merge(
            rows, minimal, accessories, read(source/"optics.json"), build_projectors_7.load_delta())
    except ValueError as error:
        raise SystemExit(str(error)) from error
    for path in sorted((ROOT/"additions"/"led-2").glob("*.json")):
        rows.extend(read(path))
    # Keep the 0.1 hardware contract readable by existing applications.
    known={r["id"]:r["kind"] for r in rows}
    for item in accessories:
        links=item["compatibleProjectors"]
        if (not identifiers_ok(item) or item["kind"]!="accessory" or item["accessoryType"] not in ("frame","enclosure")
                or not source_url(item.get("url")) or item["id"] in known
                or len(set(links))!=len(links) or any(known.get(k)!="projector" for k in links)
                or (links and not source_url(item.get("compatibilitySource")))
                or ("size" in item and not vector(item["size"],3))
                or ("weight" in item and not positive(item["weight"]))):
            raise SystemExit("Invalid accessory: "+item["id"])
        known[item["id"]]=item["kind"]
    errors=check(rows) or references(rows,read(source/"archives.json"),charts,accessories)
    if errors: raise SystemExit("\n".join(errors))
    def audit(obj):
        if isinstance(obj,dict):
            for key,v in obj.items():
                if key.lower() in {"price","amount","affiliate","cost","commission","seller","currency"}:
                    raise SystemExit("Commercial records belong outside the technical catalog")
                audit(v)
        elif isinstance(obj,list):
            for v in obj:audit(v)
    audit(rows+accessories+minimal)
    files={x.name:x.read_bytes() for x in sorted(source.glob("*.json"))}
    files["hardware.json"]=encode(rows)
    files["optics.json"]=encode(charts)
    frames=encode(accessories)
    manifest={"extensions":{"accessories.json":{"records":len(accessories),"sha256":hashlib.sha256(frames).hexdigest()}},
        "format":"oavl-1","version":"0.9.0-rc.4","license":"CC0-1.0","records":len(rows),
        "sha256":{k:hashlib.sha256(v).hexdigest() for k,v in files.items()}}
    systems=out/"systems.json"
    modules=read(systems)
    audit(modules)
    manifest["extensions"][systems.name]={"records":len(modules),"sha256":hashlib.sha256(systems.read_bytes()).hexdigest()}
    controls=read(ROOT/"modules/pjlink/pjlink.json")
    audit(controls)
    if any(known.get(k)!="projector" for k in controls["models"]):
        raise SystemExit("Unknown PJLink projector")
    files["pjlink.json"]=encode(controls)
    manifest["extensions"]["pjlink.json"]={
        "records":len(controls["models"]), "sha256":hashlib.sha256(files["pjlink.json"]).hexdigest()}
    inventory=encode(minimal)
    manifest["extensions"]["projector-inventory.json"]={
        "records":len(minimal), "sha256":hashlib.sha256(inventory).hexdigest()}
    files["projector-inventory.json"]=inventory
    files["manifest.json"]=encode(manifest)
    files["accessories.json"]=frames
    if not verify:out.mkdir(exist_ok=True,parents=True)
    notices=b"\n\n".join((ROOT/path).read_bytes() for path in ["NOTICE","LICENSE","licenses/CC0-1.0.txt"])
    outputs={out/k:data for k,data in files.items()}
    outputs[out.parent/"NOTICE.txt"]=notices
    for dest,data in outputs.items():
        if verify:
            if not dest.is_file() or dest.read_bytes()!=data: raise SystemExit("Stale output: "+dest.name)
        else: dest.write_bytes(data)
    print("OAVL",manifest["version"],len(rows),"records",sum(len(r.get("lenses",[])) for r in rows),"pairs")
if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--check", action="store_true")
    build(p.parse_args().check)
