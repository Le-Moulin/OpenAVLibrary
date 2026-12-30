"""Validate the append-only seventh projector batch. SPDX-License-Identifier: Apache-2.0"""
import json
from pathlib import Path
import build_projectors_6 as sixth
from projector_inventory import official

BATCH = Path(__file__).resolve().parents[1] / "additions/projectors-7"
FILES = ("projectors", "inventory", "lenses", "optics", "requires", "designations")


def load_delta():
    return {name: json.loads((BATCH / (name + ".json")).read_text(encoding="utf-8")) for name in FILES}


def merge(hardware, minimal, accessories, charts, delta):
    """Reuse the previous validator with no promotions or edits to earlier records."""
    if set(delta) != set(FILES) or delta["requires"]["inventory"]:
        raise ValueError("Expected an append-only batch")
    dependencies = delta["requires"]["hardware"]
    if any(fields.get("kind") != "lens" for fields in dependencies.values()):
        raise ValueError("Expected lens dependencies")
    extra = delta["optics"]
    lenses = sixth.index(delta["lenses"])
    if extra.keys() & charts.keys() or not extra.keys() <= lenses.keys():
        raise ValueError("Conflicting or unrelated optical rule")
    for key, rule in extra.items():
        lens = lenses[key]
        if (not official(lens["brand"], rule["source"])
                or rule["bodies"] != [r["id"] for r in delta["projectors"] if key in r.get("lenses", [])]):
            raise ValueError(f"{key}: inconsistent optical evidence")
        for size in lens["diagonalRange"]:
            near, far = (rule[end][0] * size + rule[end][1] for end in ("wide", "tele"))
            if not 0 < near <= far:
                raise ValueError(f"{key}: invalid throw interval")
    for row in delta["projectors"]:
        for key, pair in row.get("lensProfiles", {}).items():
            if (not official(row["brand"], pair["source"]) or key not in extra
                    or pair["source"] != row["factSources"]["lensProfiles"]):
                raise ValueError(f"{key}: invalid measured pair")
    merged, remaining = sixth.validate_and_merge(
        hardware, minimal, accessories, dict(delta, links=[], pending=[]))
    return merged, remaining, {**charts, **extra}
