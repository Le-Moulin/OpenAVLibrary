# SPDX-License-Identifier: Apache-2.0
"""Cache one pinned release. No network request when the validated cache is available."""
import os
from pathlib import Path
import tempfile
from urllib.request import Request, urlopen
from http.client import HTTPException
from import_catalog import load_catalog

VERSION = "0.8.1"
SHA256 = "00e827627f948280ab8faaec38b7fdea8f30a5dc70e3d4312daf77525f75acb6"
SOURCES = (
    f"https://data.openavlibrary.org/releases/{VERSION}/data.zip",
    f"https://github.com/Le-Moulin/OpenAVLibrary/releases/download/v{VERSION}/OpenAVLibrary-{VERSION}-data.zip",
)


def download(url, timeout):
    request = Request(url, headers={"User-Agent": "OpenAVLibrary-Example/0.7 (+https://openavlibrary.org/docs)"})
    return urlopen(request, timeout=timeout)


def fetch_catalog(directory, opener=download):
    directory = Path(directory)
    directory.mkdir(parents=True, exist_ok=True)
    target = directory / f"{VERSION}-{SHA256}.zip"

    def validated(path):
        version, records = load_catalog(path, SHA256)
        if version != VERSION:
            raise ValueError("Unexpected catalogue version")
        return records

    if target.is_file():
        try:
            return validated(target), "cache"
        except (ValueError, OSError):
            pass
    for url in SOURCES:
        with tempfile.TemporaryDirectory(dir=directory) as work:
            temp = Path(work) / "download.zip"
            try:
                with opener(url, timeout=10) as response:
                    temp.write_bytes(response.read(16 * 1024 * 1024))
                records = validated(temp)
            except (OSError, ValueError, EOFError, HTTPException):
                continue
            os.replace(temp, target)
            return records, url
    raise OSError("No verified copy of the requested version. Existing projects are unchanged.")


if __name__ == "__main__":
    import sys
    records, source = fetch_catalog(sys.argv[1] if len(sys.argv)>1 else ".oavl-cache")
    print(VERSION, len(records), source)
