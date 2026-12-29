"""Non-network checks for hardware submissions. SPDX-License-Identifier: Apache-2.0"""
from collections import Counter
from datetime import date, datetime
import json
from math import isfinite
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urlparse


def number(value):
    return type(value) in (float, int) and abs(value) < 1e15 and isfinite(value)


def positive(value):
    return number(value) and value > 0


def text(value):
    return isinstance(value, str) and bool(value.strip())


def vector(value, n, valid=positive):
    return isinstance(value, list) and len(value) == n and all(valid(i) for i in value)


def pixels(value):
    return vector(value, 2, lambda x: type(x) is int and 0 < x <= 1_000_000)


def ids(value):
    return (isinstance(value, list) and all(text(x) for x in value)
            and len(value) == len(set(value)))


def source_url(value):
    if not text(value) or any(c.isspace() for c in value) or "\\" in value:
        return False
    try:
        link = urlparse(value)
        return link.scheme == "https" and bool(link.hostname) and link.username is None
    except ValueError:
        return False


def shift_edge(data, limits):
    edge = data.get("shiftAtLimit")
    return (vector(edge, 2, number) and vector(limits, 4, number)
            and limits[0] <= 0 <= limits[1] and limits[2] <= edge[0] <= 0 <= edge[1] <= limits[3]
            and source_url(data.get("shiftSource")))


def shape_fields(row, need):
    for field in ("geometrySource", "cadUrl", "mountSource"):
        if field in row:
            need(source_url(row[field]), f"invalid {field}")
    if "lensDiameter" in row:
        need(row.get("kind")=="lens" and positive(row["lensDiameter"]) and vector(row.get("size"),3)
             and row["size"][:2]==[row["lensDiameter"]]*2,"inconsistent detached lens diameter")
    if "cadScope" in row:
        need(row["cadScope"]=="assembly" and source_url(row.get("cadUrl")), "invalid CAD scope")
    if "modelFiles" in row:
        files=row["modelFiles"]
        valid=(isinstance(files,list) and bool(files) and all(
            isinstance(f,dict) and set(f)=={"url","format","label","scope"}
            and source_url(f["url"]) and text(f["label"]) and len(f["label"])<=100
            and f["format"] in ("STEP","Revit","BIMobject")
            and f["scope"] in ("productModel","series","assembly") for f in files))
        need(valid and len({f["url"] for f in files})==len(files),"invalid external model reference")
    if "shiftAtLimit" in row or "shiftSource" in row:
        need(shift_edge(row, row.get("shiftRange")), "invalid vertical travel or missing source")
    if "shiftConvention" in row:
        need(row["shiftConvention"] in ("half", "full"), "unknown shift convention")
    if "shiftMode" in row:
        need(row["shiftMode"] in ("manual", "motorized", "locked", "none"), "unknown shift mode")
    if "shiftEnvelope" in row:
        need(row["shiftEnvelope"] in ("rectangle", "diamond"), "unknown shift envelope")
    if "anchorPoints" in row:
        anchors = row["anchorPoints"]
        valid = isinstance(anchors, list) and len(anchors) <= 128 and all(
            isinstance(p, dict) and text(p.get("name")) and vector(p.get("position"), 3, number)
            for p in anchors)
        need(valid and ids([p["name"] for p in anchors]), "invalid or duplicate anchor")
    if "geometryProfile" in row:
        profile, size = row["geometryProfile"], row.get("size")
        kind = row.get("kind")
        need(isinstance(profile, dict) and bool(profile), "invalid geometryProfile")
        need(vector(size, 3) and source_url(row.get("geometrySource")), "missing envelope or drawing source")
        if isinstance(profile, dict) and vector(size, 3):
            for key, value in profile.items():
                if key == "body":
                    need(kind == "projector" and value in (
                        "installation", "compact", "touring", "ust", "cylinder"), "unknown body")
                elif key == "lensCenter":
                    need(kind == "projector" and vector(value, 2, number)
                         and all(2 * abs(pos) <= axis for pos, axis in zip(value, size)), "invalid lensCenter")
                elif key in ("lensLength", "lensDiameter", "estimatedLensDiameter"):
                    need(kind == "projector" and positive(value), f"invalid {key}")
                elif key in ("footHeight", "frameDepth", "radius"):
                    limit = {"footHeight": size[1], "frameDepth": size[2], "radius": min(size) / 2}[key]
                    need(number(value) and 0 <= value <= limit, f"invalid {key}")
                else:
                    need(False, f"unrecognised shape field {key}")
    if "lensProfiles" in row:
        profiles, lenses = row["lensProfiles"], row.get("lenses", [])
        valid = (row.get("kind") == "projector" and isinstance(profiles, dict)
                 and bool(profiles) and ids(lenses))
        need(valid, "invalid lensProfiles or lens list")
        if valid:
            for lens, spec in profiles.items():
                need(lens in lenses, f"profile for incompatible lens {lens}")
                if not isinstance(spec, dict):
                    need(False, f"invalid profile for {lens}")
                    continue
                need(source_url(spec.get("source")), f"missing profile source for {lens}")
                values = {k: v for k, v in spec.items() if k not in ("source", "shiftAtLimit", "shiftSource")}
                need(values and values.keys() <= {"lensLength", "lensDiameter", "lumens", "weight"}
                     and all(positive(v) for v in values.values()), f"invalid optical data for {lens}")


def identifiers_ok(row):
    if "photoPage" in row and not source_url(row["photoPage"]):
        return False
    ids=row.get("identifiers",[])
    if not isinstance(ids,list):return False
    seen=set()
    for c in ids:
        if not isinstance(c,dict) or set(c)!={"type","value","issuer","market","source","checked"}:return False
        if not all(text(v) for v in c.values()) or c["type"] not in ("mpn","gtin","sku"):return False
        if not source_url(c["source"]) or not re.fullmatch("[A-Z]{2}",c["market"]):return False
        try:date.fromisoformat(c["checked"])
        except ValueError:return False
        k=(c["type"],c["issuer"],c["market"],c["value"])
        if k in seen:return False
        seen.add(k)
        v=c["value"]
        if c["type"]=="gtin":
            if not (v.isascii() and v.isdigit() and len(v) in (8,12,13,14) and int(v)):return False
            if sum(int(n)*(3 if i%2 else 1) for i,n in enumerate(reversed(v)))%10:return False
    return True


def check(rows):
    if not isinstance(rows, list) or not rows:
        return ["Expected a non-empty array of hardware"]
    by_id, errors = {}, []
    for index, row in enumerate(rows):
        if not isinstance(row, dict):
            errors.append(f"row {index} must be an object")
            continue
        key = row.get("id", "")
        if not text(key) or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", key) or key in by_id:
            errors.append(f"row {index} invalid or duplicate id {key!r}")
            continue
        by_id[key] = row

        def need(ok, what):
            if not ok:
                errors.append(f"{key} — {what}")

        need(identifiers_ok(row),"invalid identifier or photo page")
        kind = row.get("kind")
        need(kind in ("projector","lens","led","truss","camera","light","base"), "unknown kind")
        need(all(text(row.get(k)) for k in ("brand", "model")), "missing product name")
        try:
            need(source_url(row.get("url")), "invalid source")
            date.fromisoformat(row.get("checked", ""))
        except (ValueError,TypeError):
            need(False, "invalid URL or date")
        if "fluxReference" in row:
            ref=row["fluxReference"]
            need(kind=="projector" and isinstance(ref,dict) and text(ref.get("mode"))
                 and text(ref.get("lensId")) and ref.get("lensId") in row.get("lenses",[])
                 and row.get("lensProfiles",{}).get(ref["lensId"],{}).get("lumens")==row.get("lumens")
                 and vector(ref.get("voltage"),2,positive) and ref["voltage"][0]<=ref["voltage"][1],
                 "invalid flux reference")
        if "nitsRange" in row:
            bounds=row["nitsRange"]
            need(kind=="led" and vector(bounds,2,positive) and bounds[0]<=bounds[1] and bounds[1]==row.get("nits"),"invalid brightness range")
        for field in ("power","weight","nits","lumens","pitch","throwRatio","massPerMeter",
                      "declaredLoad","refreshRate","tubeDiameter","aperture","sensorWidth"):
            if field in row:
                need(positive(row[field]), f"invalid {field}")
        for field in ("size","nodalOffset","lensFold","fixedShift","viewingAngle"):
            if field in row:
                valid = positive if field in ("size","viewingAngle") else number
                n = 2 if field in ("fixedShift","viewingAngle") else 3
                need(vector(row[field], n, valid), f"invalid {field}")
        for field in ("throwDistance","wideThrowDistance","diagonalRange"):
            if field in row:
                v = row[field]
                need(vector(v,2) and v[0] <= v[1], f"invalid {field}")
        if "shiftRange" in row:
            v = row["shiftRange"]
            need(vector(v,4,number) and v[0] <= v[1] and v[2] <= v[3], "invalid H/V shift limits")
        if "braceDiameter" in row:
            need(kind=="truss" and positive(row.get("tubeDiameter")) and positive(row["braceDiameter"])
                 and row["braceDiameter"]<=row["tubeDiameter"],"invalid truss diagonal diameter")
        if "powerBasis" in row:
            need(positive(row.get("power")) and row["powerBasis"] in ("typical","maximum"), "invalid power basis")
        if "averagePower" in row:
            need(kind=="led" and positive(row.get("power")) and positive(row["averagePower"])
                 and row["averagePower"]<=row["power"] and row.get("powerBasis")=="maximum",
                 "expected average and maximum cabinet power in W")
        if "scanRatio" in row:
            need(kind=="led" and text(row["scanRatio"]) and re.fullmatch(r"1/[1-9][0-9]*",row["scanRatio"]), "invalid scan ratio")
        if kind in ("projector","led"):
            need(pixels(row.get("resolution")), "invalid resolution")
        if "matrixResolution" in row:
            need(pixels(row["matrixResolution"]), "invalid matrix resolution")
        if "resolutionModes" in row:
            v = row["resolutionModes"]
            need(kind=="projector" and isinstance(v,list) and bool(v) and all(pixels(m) for m in v)
                 and len(set(map(tuple,v)))==len(v), "invalid alternate resolutions")
        if "processingResolution" in row:
            need(kind=="projector" and pixels(row["processingResolution"]), "invalid processing resolution")
        if "inputModes" in row:
            modes=row["inputModes"]
            need(kind=="projector" and source_url(row.get("inputSource")) and isinstance(modes,list)
                 and bool(modes) and all(isinstance(m,dict) and pixels(m.get("resolution"))
                 and positive(m.get("maxHz")) for m in modes), "invalid input modes")
        if kind in ("projector","lens"):
            z, ratio = row.get("throwRange"), row.get("throwRatio")
            need(vector(z,2) and positive(ratio) and z[0] <= ratio <= z[1], "invalid zoom or initial ratio")
        if kind == "projector":
            need(positive(row.get("lumens")) and text(row.get("lumensBasis")), "missing flux or basis")
        if "lenses" in row:
            need(kind == "projector" and ids(row["lenses"]), "invalid lens references")
        shape_fields(row, need)
        if kind == "led":
            panel, pitch, res = row.get("panelSize"), row.get("pitch"), row.get("resolution")
            need(positive(row.get("nits")), "missing LED luminance")
            need(positive(pitch) and vector(panel,2), "missing LED pitch or panel dimensions")
            if vector(row.get("size"),3) and vector(panel,2):
                need(row["size"][:2]==panel, "cabinet dimensions disagree with panel size")
            if vector(panel,2) and positive(pitch) and pixels(res):
                for size, px in zip(panel,res):
                    need(abs(1000*size/px-pitch) <= .025, "LED size, pitch and pixels disagree")
    for key, row in by_id.items():
        lenses = row.get("lenses", [])
        if not lenses or not ids(lenses):
            continue
        for lens in lenses:
            target = by_id.get(lens,{})
            profiles = row.get("lensProfiles")
            pair = profiles.get(lens) if isinstance(profiles, dict) else None
            if (isinstance(pair, dict) and ("shiftAtLimit" in pair or "shiftSource" in pair)
                    and not shift_edge(pair, target.get("shiftRange", row.get("shiftRange")))):
                errors.append(f"{key} — invalid vertical travel or missing source for {lens}")
            if target.get("kind") != "lens" or target.get("brand") != row.get("brand"):
                errors.append(f"{key} — invalid lens {lens}")
        if row.get("throwRange") != by_id.get(lenses[0],{}).get("throwRange"):
            errors.append(f"{key} — zoom range differs from first lens")
    return errors


def references(rows, archives, optics, accessories=()):
    """Verify provenance links and throw tables without contacting a publisher."""
    if not isinstance(archives, dict) or not isinstance(optics, dict):
        return ["Expected archive and optics maps"]
    parts = {r["id"]: r for r in rows if isinstance(r, dict) and text(r.get("id"))}
    def source_links(value):
        if isinstance(value, dict):
            for entry in value.values():
                yield from source_links(entry)
        elif isinstance(value, (list, tuple)):
            for entry in value:
                yield from source_links(entry)
        elif source_url(value):
            yield value.split("#")[0]
    published = set(source_links([rows, optics, accessories]))
    errors = []
    for source, record in archives.items():
        try:
            snapshot = record["archive"]
            stamp, target = re.fullmatch(
                r"https://web\.archive\.org/web/([0-9]{14})/(https://.+)", snapshot
            ).groups()
            captured = datetime.strptime(stamp, "%Y%m%d%H%M%S").date()
            if (source in published and source_url(snapshot) and unquote(target) == unquote(source)
                    and captured.isoformat() == record["captured"]
                    and captured <= date.fromisoformat(record["verified"])):
                continue
        except (AttributeError, TypeError, ValueError, KeyError):
            pass
        errors.append(f"{source} — invalid archive target or date")
    for key, chart in optics.items():
        kind = parts.get(key, {}).get("kind")
        if (kind not in ("lens", "projector") or not isinstance(chart, dict)
                or not source_url(chart.get("source"))
                or not all(vector(chart.get(limit), 2, number) and chart[limit][0] > 0
                           for limit in ("wide", "tele"))):
            errors.append(f"{key} — invalid throw chart")
            continue
        bodies = chart.get("bodies")
        if kind == "lens":
            if not (bodies and ids(bodies) and all(
                    parts.get(b, {}).get("kind") == "projector"
                    and ids(parts[b].get("lenses")) and key in parts[b]["lenses"]
                    for b in bodies)):
                errors.append(f"{key} — incompatible or missing chart bodies")
        elif "bodies" in chart or parts[key].get("lenses"):
            errors.append(f"{key} — chart must identify a built-in lens or explicit pairs")
        aspect = chart.get("aspect", [16,10])
        targets = bodies if kind == "lens" and ids(bodies) else [key]
        if not pixels(aspect):
            errors.append(f"{key} — invalid aspect ratio")
            continue
        x, y = aspect
        for target in targets:
            res = parts.get(target, {}).get("resolution")
            if not pixels(res) or res[0]*y != res[1]*x:
                errors.append(f"{key} — chart aspect differs from {target}")
    return errors


if __name__ == "__main__":
    path = Path(__file__).resolve().parents[1] / "catalog" / "hardware.json"
    records = json.loads(path.read_text(encoding="utf-8"))
    archives = json.loads(path.with_name("archives.json").read_text(encoding="utf-8"))
    optics = json.loads(path.with_name("optics.json").read_text(encoding="utf-8"))
    additions = path.parents[1]/"additions"
    for extra in sorted(additions.glob("*.json")):
        if extra.name != "accessories.json":
            records.extend(json.loads(extra.read_text(encoding="utf-8")))
    supplemental = json.loads((additions/"accessories.json").read_text(encoding="utf-8"))
    problems = check(records)
    if not problems:
        problems += references(records, archives, optics, supplemental)
    if problems:
        sys.exit("\n".join(problems))
    print(len(records), "entries", dict(Counter(r["kind"] for r in records)))
    print(len(archives), "archived sources,", len(optics), "throw charts")
    print(sum(len(r.get("lensProfiles", {})) for r in records), "lens pair profiles,",
          sum("geometrySource" in r for r in records), "dimensional references,",
          sum("cadUrl" in r for r in records), "CAD source links")
