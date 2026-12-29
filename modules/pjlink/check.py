"""Offline checks for the small public PJLink reference. Python 3.9+."""
from datetime import date
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
FEATURES = set("powerStatus hdmiSelection electricalSdiSelection videoOnlyMute freeze errorStatus lightSourceHours".split())
SCOPES = {
    "rq": ("Panasonic", ("PT-RQ25K", "PT-RZ24K", "PT-RQ18K", "PT-RZ17K")),
    "pu22": ("Epson", ("EB-PU2220B", "EB-PU2216B", "EB-PU2213B")),
    "pu21": ("Epson", ("EB-PU2120W", "EB-PU2116W", "EB-PU2113W")),
}
SOURCES = {
    "panasonic": ("https://bizpartner.panasonic.net/public/ppr/file_view/208536", "DPQP1406ZF/X1", 1),
    "epson": ("https://files.support.epson.com/pdf/specs/specifications_ebpu2220series_en_r103.pdf", "Rev.D, 2024-10", 68),
}


def require(ok, label):
    if not ok:
        raise ValueError(label)


def unique(pairs):
    require(len(pairs) == len(dict(pairs)), "Duplicate JSON key")
    return dict(pairs)


def validate(data, hardware):
    require(set(data) == {"version", "checked", "evidence", "sources", "models", "profiles"}, "Unexpected fields")
    require(type(data["version"]) is int and data["version"] == 1, "Version")
    require(data["evidence"] == "manufacturerDocumentation", "Evidence")
    require(date.fromisoformat(data["checked"]).isoformat() == data["checked"], "Review date")
    require(data["sources"] == {k: dict(url=url, revision=rev, modelPage=page)
                                for k, (url, rev, page) in SOURCES.items()}, "Source revision or location changed")
    require(data["profiles"].keys() == SCOPES.keys(), "Profile list")
    rows = {r["id"]: r for r in hardware if r["kind"] == "projector"}
    require(len(data["models"]) == sum(len(names) for _, names in SCOPES.values()), "Model count")
    for group, (brand, names) in SCOPES.items():
        ids = [i for i, g in data["models"].items() if g == group]
        require(all(i in rows and rows[i]["brand"] == brand for i in ids), group)
        require(sorted(rows[i]["model"] for i in ids) == sorted(names), group + " scope")
        p = data["profiles"][group]
        require(set(p) == {"source", "manualFirmwareFrom", "class", "classPage", "capabilities"}, group)
        pan = group == "rq"
        require(p["source"] == brand.lower() and p["manualFirmwareFrom"] == ("4.00" if pan else None), group)
        require(p["class"] == 2 and p["classPage"] == (315 if pan else 68), group + " class")
        require(set(p["capabilities"]) == FEATURES, group + " capability list")
        for key, fact in p["capabilities"].items():
            status = "documented"
            if key == "electricalSdiSelection":
                status = {"rq": "conditional", "pu22": "documented", "pu21": "unsupported"}[group]
            if key == "videoOnlyMute":
                status = "unknown" if pan else "unsupported"
            fields = {"status": status}
            if status != "unknown":
                if pan:
                    fields["page"] = 316 if key == "freeze" else 315
                else:
                    fields["page"] = {"powerStatus": 67, "hdmiSelection": 67,
                                      "electricalSdiSelection": 67, "freeze": 70}.get(key, 68)
            if status == "conditional":
                fields.update(requiresBoard="TY-SB01QS", conditionPage=316)
            require(fact == fields, group + " / " + key)


if __name__ == "__main__":
    dataset = json.loads((HERE / "pjlink.json").read_text(), object_pairs_hook=unique)
    validate(dataset, json.loads((HERE.parents[1] / "site/data/hardware.json").read_text()))
    print("PJLink reference OK: 10 projector IDs, 3 scopes, 7 features each")
