# SPDX-License-Identifier: Apache-2.0
"""Read only hardware from an OAVL data ZIP, without unpacking or installing packages."""
import argparse
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile


def load_catalog(path, expected_sha256):
    # Pin a digest obtained from a trusted release separately from this input.
    payload = Path(path).read_bytes()
    if hashlib.sha256(payload).hexdigest() != expected_sha256.lower():
        raise ValueError("Unexpected archive digest")
    from io import BytesIO
    with ZipFile(BytesIO(payload)) as archive:
        paths = [name for name in archive.namelist() if Path(name).name == "manifest.json"]
        if len(paths) != 1:
            raise ValueError("Expected one catalogue manifest")
        prefix = paths[0][:-len("manifest.json")]
        manifest = json.loads(archive.read(paths[0]))
        if manifest["format"] != "oavl-1" or manifest["license"] != "CC0-1.0":
            raise ValueError("Review format or licence before importing")
        hardware = archive.read(prefix + "hardware.json")
    if hashlib.sha256(hardware).hexdigest() != manifest["sha256"]["hardware.json"]:
        raise ValueError("Unexpected hardware digest")
    rows = json.loads(hardware)
    index = {row["id"]: row for row in rows}
    if len(index) != len(rows) or len(index) != manifest["records"]:
        raise ValueError("Duplicate ID or incorrect record count")
    return manifest["version"], index


def changes(old, new):
    return {
        "added": sorted(new.keys() - old.keys()),
        "removed": sorted(old.keys() - new.keys()),
        "modified": sorted(key for key in old.keys() & new.keys() if old[key] != new[key]),
    }


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("archive")
    cli.add_argument("sha256")
    cli.add_argument("--previous", nargs=2, metavar=("ZIP", "SHA256"))
    args = cli.parse_args()
    version, records = load_catalog(args.archive, args.sha256)
    result = {"version": version, "records": len(records)}
    if args.previous:
        previous, old = load_catalog(*args.previous)
        result.update(previous=previous, changes=changes(old, records))
    print(json.dumps(result, indent=2))
