"""Build the portable static mirror from independently pinned release assets."""
import hashlib
import json
from pathlib import Path
import re
import sys
import urllib.request
from zipfile import ZipFile
from io import BytesIO

root = Path(__file__).resolve().parents[1]
pins = json.loads((root / "upstream/releases.json").read_text())
out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
if any(out.iterdir()):
    raise SystemExit("Use an empty staging directory")
for version, digest in pins.items():
    assert re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", version)
    name = f"OpenAVLibrary-{version}-data.zip"
    url = f"https://github.com/Le-Moulin/OpenAVLibrary/releases/download/v{version}/{name}"
    with urllib.request.urlopen(url, timeout=30) as f:
        data = f.read(16 * 1024 * 1024)
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f"{version} changed, stop and investigate")
    dest = out / "releases" / version
    dest.mkdir(parents=True)
    (dest / "data.zip").write_bytes(data)
    (dest / "SHA256SUMS.txt").write_text(f"{digest}  data.zip\n")
    with ZipFile(BytesIO(data)) as archive:
        paths = [name for name in archive.namelist() if Path(name).name == "manifest.json"]
        if len(paths) != 1:
            raise ValueError("Expected one catalogue manifest")
        prefix = paths[0][:-len("manifest.json")]
        manifest = json.loads(archive.read(paths[0]))
        if manifest["version"] != version or archive.testzip() is not None:
            raise ValueError(version)
        if version == json.loads((root / "site/data/manifest.json").read_text())["version"]:
            live = out / "v1"
            live.mkdir()
            for item in (root / "site/data").glob("*.json"):
                source = archive.read(item.name)
                if source != item.read_bytes():
                    raise ValueError("Unreleased changes to " + item.name)
                (live / item.name).write_bytes(source)
    print(version, len(data))
if not (out / "v1/manifest.json").exists():
    raise ValueError("Pin a release matching the working tree")
(out / "releases/index.json").write_bytes((root / "upstream/releases.json").read_bytes())
