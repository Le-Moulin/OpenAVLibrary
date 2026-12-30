"""Validate manufacturer-backed projector batches before building the catalogue."""
from datetime import date
import json
from math import isclose, isfinite
import re
from urllib.parse import urlparse, urldefrag

if __package__:
    from .check_catalog import pixels, positive, source_url, text, vector
else:
    from check_catalog import pixels, positive, source_url, text, vector


DOMAINS = {
    "Sanyo": ("panasonic.com",),
    "Panasonic": ("panasonic.com",),
    "Christie": ("christiedigital.com",),
    "Epson": ("epson.com",),
    "NEC": ("sharp-nec-displays.com",),
    "Barco": ("barco.com",),
    "Digital Projection": ("digitalprojection.com",),
}
DOMAINS.update({
    "Appotronics": ("appotronics.com", "appotronicsusa.com"),
    "BenQ": ("benq.com",),
    "Epson": DOMAINS["Epson"] + ("epson.co.uk", "epson.co.kr", "epson.eu"),
    "Fujifilm": ("fujifilm.com",),
    "Optoma": ("optoma.co.uk", "optoma.com", "optoma.com.cn"),
    "Ricoh": ("ricoh.co.jp",),
    "Sony": ("pro.sony",),
    "VANKYO": ("ivankyo.com",),
    "ViewSonic": ("viewsonic.com",),
    "Vivitek": ("vivitek.eu",),
    "Yaber": ("yaber.com",),
    "soundcore": ("soundcore.com",),
})
DOMAINS["Appotronics"] += ("appotronicsglobal.com",)
DOMAINS["Epson"] += ("epson.com.sg", "epson.com.au")
DOMAINS.update({
    "Digital Projection": DOMAINS["Digital Projection"] + ("digitalprojection.co.uk",),
    "Optoma": DOMAINS["Optoma"] + ("optomausa.com",),
    "Sony": DOMAINS["Sony"] + ("sony.com",),
    "Aurzen": ("aurzen.com",),
    "HP": ("hp-projector.com",),
    "Kodak": ("kodakphotoplus.com",),
    "Magcubic": ("magcubic.com",),
    "Ultimea": ("ultimea.com",),
    "Wanbo": ("wanbo.cn",),
    "ASUS": ("asus.com",),
    "AWOL Vision": ("awolvision.com",),
    "Casio": ("casio.com", "casio.jp"),
    "Dangbei": ("dangbei.com",),
    "Emotn": ("dangbei.com",),
    "Formovie": ("formovie.com",),
    "Hisense": ("hisense.com", "hisense-usa.com"),
    "InFocus": ("infocus.com",),
    "JMGO": ("jmgo.com",),
    "LG": ("lg.com",),
    "Leica": ("leica-camera.com",),
    "NexiGo": ("nexigo.com",),
    "Philips": ("philips.com",),
    "TCL": ("tcl.com",),
    "Valerion": ("valerion.com",),
    "WEMAX": ("wemax.com",),
    "NEC": DOMAINS["NEC"] + ("sharpnecdisplays.us", "sharpnecdisplays.eu"),
    "JVC": ("jvc.com", "jvckenwood.com"),
    "XGIMI": ("xgimi.com",),
})
# Manufacturer-linked manual. Do not trust arbitrary files on a shared CDN.
YABER_MANUAL = ("https://cdn.shopifycdn.net/s/files/1/0277/1160/2768/files/"
                "Yaber_K2s____20231220.pdf?v=1703232938")
IDENTITY = {"id", "brand", "model", "url", "checked"}
OPTIONAL = {"resolution", "lifecycle", "lifecycleSource"}
METADATA = IDENTITY | {"kind", "source", "notesEn", "geometrySource", "factSources"}


def official(brand, url):
    if not source_url(url):
        return False
    if brand == "Yaber" and urldefrag(url).url == YABER_MANUAL:
        return urldefrag(url).fragment in ("page=6", "page=10")
    host = urlparse(url).hostname
    return any(host == d or host.endswith("." + d) for d in DOMAINS.get(brand, ()))


def model_key(row):
    # Preserve + and model suffixes. Punctuation collisions require human review.
    return tuple(re.sub(r"[^a-z0-9+]", "", row[k].casefold()) for k in ("brand", "model"))


def validate_batch(existing, minimal, full):
    ids = {r["id"] for r in existing}
    models = {model_key(r) for r in existing if r.get("kind") == "projector"}
    for row in [*minimal, *full]:
        if not isinstance(row, dict) or not all(text(row.get(k)) for k in IDENTITY):
            raise ValueError("Incomplete projector identity")
        key, brand = row["id"], row["brand"]
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", key) or key in ids or model_key(row) in models:
            raise ValueError(f"{key}: invalid or duplicate projector")
        ids.add(key)
        models.add(model_key(row))
        if date.fromisoformat(row["checked"]).isoformat() != row["checked"]:
            raise ValueError(f"{key}: invalid review date")
        for field in ("url", "source", "geometrySource", "lifecycleSource"):
            if field in row and not official(brand, row[field]):
                raise ValueError(f"{key}: expected manufacturer {field}")
    for row in minimal:
        if (set(row) - IDENTITY - OPTIONAL
                or ("resolution" in row and not pixels(row["resolution"]))
                or ("lifecycle" in row and row["lifecycle"] != "discontinued")
                or ("lifecycleSource" in row and "lifecycle" not in row)):
            raise ValueError(f"{row['id']}: invalid inventory-only facts")
    for row in full:
        if "includesLens" in row and (row["includesLens"] is not True or not row.get("lenses")):
            raise ValueError(f"{row['id']}: supplied kit needs explicit optical profiles")
        refs = row.get("factSources")
        if (row.get("kind") != "projector" or not isinstance(refs, dict)
                or set(refs) != set(row) - METADATA):
            raise ValueError(f"{row['id']}: incomplete projector evidence")
        for field, ref in refs.items():
            if field == "throwRatio" and ref == "midpoint":
                if (positive(row[field]) and vector(row.get("throwRange"), 2)
                        and isclose(row[field], sum(row["throwRange"]) / 2)):
                    continue
            elif official(row["brand"], row.get(ref) if ref in ("url", "source") else ref):
                continue
            raise ValueError(f"{row['id']}: invalid evidence for {field}")


def promote(inventory, eligible, bodies):
    by_id = {r["id"]: r for r in inventory}
    promoted = set()
    for row in bodies:
        key = row["id"]
        original = by_id.get(key)
        if key in promoted or key not in eligible or not original:
            raise ValueError(f"{key}: expected a unique inventory identity")
        for field in ("brand", "model", "lifecycle", "lifecycleSource"):
            if row.get(field) != original.get(field):
                raise ValueError(f"{key}: changed {field}")
        if "resolution" in original and original["resolution"] not in (
                row.get("matrixResolution"), row.get("resolution")):
            raise ValueError(f"{key}: lost the previously verified native resolution")
        if row.get("lenses") and row.get("lensConfiguration") == "supplied":
            raise ValueError(f"{key}: ambiguous supplied lens")
        promoted.add(key)
    return [r for r in inventory if r["id"] not in promoted]


def check_lenses(hardware, inventory, bodies, lenses):
    ids = {r["id"] for r in hardware + inventory + bodies}
    models = {model_key(r) for r in hardware if r["kind"] == "lens"}
    linked = {key for row in bodies for key in row.get("lenses", [])}
    for lens in lenses:
        key = lens["id"]
        if lens.get("kind") != "lens" or key in ids or model_key(lens) in models or key not in linked:
            raise ValueError(f"{key}: duplicate, invalid or unused lens profile")
        ids.add(key)
        models.add(model_key(lens))
        if date.fromisoformat(lens["checked"]).isoformat() != lens["checked"]:
            raise ValueError(f"{key}: invalid date")
        for field in ("url", "source", "geometrySource"):
            if field in lens and not official(lens["brand"], lens[field]):
                raise ValueError(f"{key}: expected manufacturer {field}")
        refs = lens.get("factSources")
        if not isinstance(refs, dict) or set(refs) != set(lens) - METADATA:
            raise ValueError(f"{key}: incomplete lens evidence")
        for field, ref in refs.items():
            url = lens.get(ref) if ref in ("url", "source") else ref
            if not official(lens["brand"], url):
                raise ValueError(f"{key}: invalid source for {field}")


def check_chart(row):
    if "throwChart" not in row and "throwRangeBasis" not in row:
        return
    chart = row.get("throwChart", {})
    if (not row.get("throwRangeBasis") or row.get("lenses")
            or not isinstance(chart, dict) or set(chart) != {"source", "aspect", "wide", "tele"}
            or chart["source"] != row.get("source") or not pixels(chart["aspect"])
            or not pixels(row.get("resolution"))):
        raise ValueError(f"{row['id']}: missing chart evidence or format")
    w, h = row["resolution"]
    x, y = chart["aspect"]
    if w * y != h * x or not vector(row.get("diagonalRange"), 2):
        raise ValueError(f"{row['id']}: incompatible chart aspect or diagonal")
    for end in ("wide", "tele"):
        if (not vector(chart[end], 2, lambda v: type(v) in (float, int) and isfinite(v))
                or chart[end][0] <= 0):
            raise ValueError(f"{row['id']}: invalid distance rule")
    for diagonal in row["diagonalRange"]:
        near, far = (chart[end][0] * diagonal + chart[end][1] for end in ("wide", "tele"))
        if not 0 < near <= far:
            raise ValueError(f"{row['id']}: invalid distance interval")


def merge_identities(existing, bodies, additions):
    old_ids = {row["id"] for row in existing}
    upgrades = [row for row in bodies if row["id"] in old_ids]
    remaining = promote(existing, old_ids, upgrades)
    prior_names = {model_key(row) for row in existing}
    for row in additions:
        if row["id"] in old_ids or model_key(row) in prior_names:
            raise ValueError(f"{row['id']}: existing inventory identity cannot be replaced")
    return remaining + additions, len(upgrades)


def batch_stages(directory):
    def collect(paths):
        rows = []
        for path in sorted(paths):
            batch = json.loads(path.read_text(encoding="utf-8"))
            if not isinstance(batch, list) or not batch:
                raise ValueError(f"{path.name}: expected a non-empty array")
            rows.extend(batch)
        return rows
    second=directory / "projectors-2"
    third=directory / "projectors-3"
    eligible=collect((second / "minimal").glob("*.json"))
    promoted=collect((third / "full").glob("*.json"))
    remaining=promote(eligible, {r['id'] for r in eligible}, promoted)
    minimal = collect((directory / "inventory").glob("*.json")) + remaining
    full = collect(directory.glob("*-inventory.json")) + collect((second / "full").glob("*.json")) + promoted
    yield minimal, full, collect((third / "lenses").glob("*.json"))
    for number in (4, 5):
        folder = directory / f"projectors-{number}"
        bodies = collect((folder / "full").glob("*.json"))
        lenses = collect((folder / "lenses").glob("*.json"))
        if not bodies or not lenses:
            raise ValueError(f"Missing projector batch {number}")
        for row in bodies:
            check_chart(row)
        if number == 4:
            minimal = promote(minimal, {r["id"] for r in minimal}, bodies)
        else:
            minimal, _ = merge_identities(minimal, bodies, collect((folder / "minimal").glob("*.json")))
        yield minimal, bodies, lenses


def load_batches(directory):
    full, lenses = [], []
    for minimal, bodies, profiles in batch_stages(directory):
        full.extend(bodies)
        lenses.extend(profiles)
    sixth = directory / "projectors-6"
    def part(key):
        return json.loads((sixth / (key + ".json")).read_text(encoding="utf-8"))
    promotions = part("requires")["inventory"]
    minimal = [row for row in minimal if row["id"] not in promotions] + part("inventory")
    by_id = {row["id"]: row for row in full}
    for edge in part("links"):
        by_id[edge["projector"]]["lenses"].append(edge["lens"])
    seventh = directory / "projectors-7"
    def appended(key):
        return json.loads((seventh / (key + ".json")).read_text(encoding="utf-8"))
    return (minimal + appended("inventory"), full + part("projectors") + appended("projectors"),
            lenses + part("lenses") + appended("lenses"))
