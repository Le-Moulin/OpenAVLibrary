"""Validate the sixth optical batch against its exact dependencies. SPDX-License-Identifier: Apache-2.0"""
import json
import re
from datetime import date
from pathlib import Path
import projector_inventory as inventory
from check_catalog import vector

BATCH = Path(__file__).resolve().parents[1] / "additions/projectors-6"
FILES = ("projectors", "lenses", "inventory", "links", "requires", "designations", "pending")


def load_delta():
    return {name: json.loads((BATCH / (name + ".json")).read_text(encoding="utf-8")) for name in FILES}


def index(rows):
    by_id = {r["id"]: r for r in rows}
    if len(by_id) != len(rows):
        raise ValueError("Duplicate input IDs")
    return by_id


def check_evidence(delta, records):
    seen = set()
    for item in delta["designations"] + delta["pending"]:
        if date.fromisoformat(item["checked"]).isoformat() != item["checked"]:
            raise ValueError("Invalid evidence date")
    for note in delta["designations"]:
        key = (note["brand"], note["designation"])
        target = records.get(note["relatedId"])
        if (key in seen or not target or target.get("kind") != "projector"
                or target["brand"] != note["brand"] or not inventory.official(note["brand"], note["url"])
                or note["scope"] not in ("searchHint", "familyOnly", "manualReview")):
            raise ValueError(f"{key}: invalid designation")
        seen.add(key)
    identities = index(delta["inventory"])
    for item in delta["pending"]:
        row = identities.get(item["projector"])
        pair = (item["projector"], item["model"])
        bounds = item.get("throwRange")
        if (pair in seen or not row or not inventory.official(row["brand"], item["source"])
                or not vector(bounds, 2) or bounds[0] > bounds[1]
                or not inventory.pixels(row.get("resolution")) or not inventory.pixels(item.get("aspect"))
                or row["resolution"][0] * item["aspect"][1] != row["resolution"][1] * item["aspect"][0]):
            raise ValueError(f"{pair}: invalid pending evidence")
        seen.add(pair)


def matches(row, fields):
    for name, value in fields.items():
        if name == "article":
            # Reuse an existing Barco optical profile across translated display labels.
            if value not in re.findall(r"\bR[0-9]{7}\b", row["model"]):
                return False
        elif row.get(name) != value:
            return False
    return True


def validate_and_merge(hardware, identities, accessories, delta):
    """Return new lists. Only explicitly named identities and lens lists may change."""
    before = index(hardware)
    pending = index(identities)
    index(hardware + identities + accessories)
    bodies, lenses = delta["projectors"], delta["lenses"]
    new_ids = index(bodies + lenses + delta["inventory"])
    if before.keys() & new_ids.keys():
        raise ValueError("Existing hardware conflict: " + str(sorted(before.keys() & new_ids.keys())))
    required = delta["requires"]
    for group, records in (("hardware", before), ("inventory", pending)):
        for key, fields in required[group].items():
            if key not in records or not matches(records[key], fields):
                raise ValueError(f"{key}: {group} precondition failed")
    promoted = pending.keys() & index(bodies).keys()
    if promoted != required["inventory"].keys():
        raise ValueError("Unexpected promotion or missing inventory identity")
    for row in bodies:
        if row.get("lumensBasis") == "center" or row["id"] == "barco-udx-4k22":
            if not row.get("lenses") or row.get("lensProfiles"):
                raise ValueError(f"{row['id']}: reference flux requires explicit unmeasured pairs")
        if row["id"] in promoted:
            old = pending[row["id"]]
            for k in ("brand", "model", "lifecycle", "lifecycleSource", "resolution"):
                if k in old and old[k] != row.get(k):
                    raise ValueError(f"{row['id']}: conflicting {k}")
        inventory.check_chart(row)
    retained = [r for r in identities if r["id"] not in promoted]
    updated = before.copy()
    new_lenses = index(lenses)
    dependencies = {key for r in bodies for key in r.get("lenses", []) if key not in new_lenses}
    for edge in delta["links"]:
        target, key = edge["projector"], edge["lens"]
        host = updated.get(target)
        if (not host or host["kind"] != "projector" or not host.get("lenses")
                or key not in new_lenses or key in host["lenses"]
                or new_lenses[key]["brand"] != host["brand"]
                or new_lenses[key]["url"] != edge["source"]
                or date.fromisoformat(edge["checked"]).isoformat() != edge["checked"]):
            raise ValueError(f"{target}/{key}: invalid or duplicate lens attachment")
        dependencies.add(target)
        updated[target] = dict(host, lenses=[*host["lenses"], key])
    if dependencies != required["hardware"].keys():
        raise ValueError("Incomplete or unused dependencies")
    check_evidence(delta, {**before, **new_ids})
    # Older identities were already validated by their source release.
    inventory.validate_batch(hardware + accessories + [dict(r, kind="projector") for r in retained],
                             delta["inventory"], bodies)
    inventory.check_lenses(hardware + accessories, identities + delta["inventory"],
                 bodies + [updated[k] for k in dependencies if updated[k]["kind"] == "projector"],
                 lenses)
    merged = list(updated.values()) + lenses + bodies
    return merged, retained + delta["inventory"]
