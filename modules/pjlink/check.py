"""Offline validation for the PJLink comparison reference. Python 3.9+."""
from datetime import date
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
FEATURES = ("powerStatus", "hdmiSelection", "electricalSdiSelection", "videoOnlyMute",
            "freeze", "errorStatus", "lightSourceHours")

# Brand, exact models, source, class, class page and reviewed pages in FEATURES order.
# None means unknown. A negative page records an explicit exclusion.
SCOPES = {
    "epsonL20000u": ("Epson", "EB-L20000U", "epsonL20000u", 2, 51,
        (51, None, 51, -51, 52, 51, 51)),
    "epsonL30000u": ("Epson", "EB-L30000U", "epsonL30000u", 2, 47,
        (46, 46, 46, -46, 47, 46, 46)),
    "panasonicRz12k": ("Panasonic", "PT-RZ12K", "panasonicRz12k", 1, 192,
        (192, 192, 192, None, None, 192, 192)),
    "panasonicRz570": ("Panasonic", "PT-RZ570", "panasonicRz570", 1, 156,
        (156, 156, None, 156, None, 156, 156)),
    "panasonicRz670": ("Panasonic", "PT-RZ670", "panasonicRz670", 1, 165,
        (165, 165, 165, None, None, 165, 165)),
    "panasonicRz770": ("Panasonic", "PT-RZ770", "panasonicRz770", 1, 183,
        (183, 183, 183, None, None, 183, 183)),
    "rq": ("Panasonic", "PT-RQ25K PT-RZ24K PT-RQ18K PT-RZ17K", "panasonic", 2, 315,
           (315, 315, 315, None, 316, 315, 315)),
    "pu22": ("Epson", "EB-PU2220B EB-PU2216B EB-PU2213B", "epson", 2, 68,
             (67, 67, 67, -68, 70, 68, 68)),
    "pu21": ("Epson", "EB-PU2120W EB-PU2116W EB-PU2113W", "epson", 2, 68,
             (67, 67, -67, -68, 70, 68, 68)),
    "barcoUdx": ("Barco", "UDX-4K32 UDX-4K28 UDX-4K26 UDX-4K22 UDX-W32 UDX-W28 UDX-W26 UDX-W22 "
                 "UDX-U45LC UDX-U40 UDX-U32", "barcoUdx", 2, 131,
                 (131, None, None, 130, -130, 131, -131)),
    "christieD1": ("Christie", "LW401 LW551i", "christieD1", 1, 41,
                   (40, 40, None, 40, None, 41, 41)),
    "christieAp": ("Christie", "LWU502", "christieAp", 1, 42,
                   (41, 41, None, 41, None, 42, 42)),
    "benqLu960st2": ("BenQ", "LU960ST2", "benqLu960st2", 1, 83,
                     (83, 83, None, 83, None, 83, 83)),
    "benqLu960ust": ("BenQ", "LU960UST", "benqLu960ust", 1, 81,
                     (81, 81, None, 81, None, 81, 81)),
    "benqLu9800": ("BenQ", "LU9800", "benqLu9800", 1, 29,
                   (29, 29, None, 29, None, 29, 29)),
    "fujiZ8000": ("Fujifilm", "FP-Z8000", "fujiZ8000", 2, 91,
                  (90, 90, 90, 90, 92, 90, 90)),
}
SOURCES = {
    "epsonL20000u": ("https://files.support.epson.com/pdf/specs/specification_l20000useries_en.pdf",
        "413702000EN (2019-06)", 3),
    "epsonL30000u": ("https://files.support.epson.com/pdf/specs/specification_l30000useries_v120_en.pdf",
        "413986702EN (2022-08)", 3),
    "panasonicRz12k": ("https://www.projectorcentral.com/pdf/projector_manual_9144.pdf",
        "TQBJ0904-1 (English, mirrored PDF)", 1),
    "panasonicRz570": ("https://www.projectorcentral.com/pdf/projector_manual_9222.pdf",
        "TQBJ0945-1 (English, mirrored PDF)", 1),
    "panasonicRz670": ("https://www.cpl.tech/wp-content/uploads/2018/10/Panasonic-PT-RZ670-User-Guide.pdf",
        "TQBJ0712-1 (English, mirrored PDF)", 1),
    "panasonicRz770": ("https://www.projectorcentral.com/pdf/projector_manual_9492.pdf",
        "DPQP1064ZA (English, mirrored PDF)", 1),
    "panasonic": ("https://bizpartner.panasonic.net/public/ppr/file_view/208536",
        "DPQP1406ZF/X1", 1),
    "epson": ("https://files.support.epson.com/pdf/specs/specifications_ebpu2220series_en_r103.pdf",
        "Rev.D, 2024-10", 68),
    "barcoUdx": ("https://www.barco.com/manuals/R5906112/zweecd1065fw.html",
        "R5906112 /21 (2024-07), §D.1, also checked against /25 HTML", 75),
    "christieD1": ("https://www.christiedigital.com/globalassets/resources/public/020-000503-02-christie-lit-man-usr-d1-tech-guide.pdf",
        "020-000503-02 Rev. 1 (2012-06), PDF pp. 40–41, printed pp. 38–39", 1),
    "christieAp": ("https://www.christiedigital.com/globalassets/resources/public/020-001099-02-christie-lit-man-usr-ap-series-tech.pdf",
        "020-001099-02 Rev. 1 (2018-02), PDF pp. 41–42, printed pp. 39–40", 1),
    "benqLu960st2": ("https://esupportdownload.benq.com/esupport/PROJECTOR/UserManual/LU960ST2/LU960ST2_UM_EN_230119165703.pdf",
        "User Manual V1.10 (LU960ST2_UM_EN_230119165703)", 1),
    "benqLu960ust": ("https://esupportdownload.benq.com/esupport/PROJECTOR/UserManual/LU960UST/LU960UST_UM_EN_230926135331.pdf",
        "User Manual V3.00 (LU960UST_UM_EN_230926135331)", 1),
    "benqLu9800": ("https://esupportdownload.benq.com/esupport/PROJECTOR/UserManual/LU9800/LU9800_IG_EN_230414192456.pdf",
        "Installation Guide LU9800_IG_EN_230414192456, PDF p. 29, printed p. 28", 1),
    "fujiZ8000": ("https://asset.fujifilm.com/www/at/files/2025-01/50bdbbec348a68e477e7990451b088c2/z6000_en_manual.pdf",
        "Detailed Operating Instructions, PDF dated 2022-07-01, FP-Z8000 table", 91),
}


def require(ok, label):
    if not ok:
        raise ValueError(label)


def unique(pairs):
    require(len(pairs) == len(dict(pairs)), "Duplicate JSON key")
    return dict(pairs)


def equal(a, b):
    # JSON booleans must never pass as integer classes or pages.
    return json.dumps(a, sort_keys=True) == json.dumps(b, sort_keys=True)


def validate(data, hardware):
    require(set(data) == {"version", "checked", "evidence", "sources", "models", "profiles"}, "Unexpected fields")
    require(equal(data["version"], 1), "Version")
    require(data["evidence"] == "manufacturerDocumentation", "Evidence")
    require(date.fromisoformat(data["checked"]).isoformat() == data["checked"], "Review date")
    sources = {k: dict(url=url, revision=rev, modelPage=page) for k, (url, rev, page) in SOURCES.items()}
    require(equal(data["sources"], sources), "Source revision or location changed")
    require(data["profiles"].keys() == SCOPES.keys(), "Profile list")
    rows = {r["id"]: r for r in hardware}
    require(len(rows) == len(hardware), "Duplicate hardware ID")
    udx = rows.get("barco-udx-4k22", {})
    require(udx.get("notesEn", "").startswith("R9008605 only."), "UDX-4K22 article scope")
    require(data["models"].get("barco-udx-4k22") == "barcoUdx", "UDX-4K22 profile")
    require(len(data["models"]) == sum(len(s[1].split()) for s in SCOPES.values()), "Model count")
    for group, (brand, names, source, level, class_page, pages) in SCOPES.items():
        ids = [i for i, g in data["models"].items() if g == group]
        require(all(i in rows and rows[i]["kind"] == "projector" and rows[i]["brand"] == brand for i in ids), group)
        require(sorted(rows[i]["model"] for i in ids) == sorted(names.split()), group + " scope")
        require(len(pages) == len(FEATURES), "Feature count")
        expected = {}
        for key, page in zip(FEATURES, pages):
            if page is None:
                expected[key] = {"status": "unknown"}
            elif group == "rq" and key == "electricalSdiSelection":
                expected[key] = dict(status="conditional", page=page, requiresBoard="TY-SB01QS", conditionPage=316)
            else:
                expected[key] = dict(status="documented" if page > 0 else "unsupported", page=abs(page))
        profile = {"source": source, "class": level, "classPage": class_page,
                   "manualFirmwareFrom": "4.00" if group == "rq" else None, "capabilities": expected}
        require(equal(data["profiles"][group], profile), group + " evidence")


if __name__ == "__main__":
    dataset = json.loads((HERE / "pjlink.json").read_text(encoding="utf-8"), object_pairs_hook=unique)
    validate(dataset, json.loads((HERE.parents[1] / "site/data/hardware.json").read_text(encoding="utf-8")))
    print(f"PJLink reference OK: {len(dataset['models'])} projector IDs, {len(SCOPES)} scopes, {len(FEATURES)} features each")
