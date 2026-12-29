"""Flag accidental inclusion of third-party document formats before publishing."""
from pathlib import Path
import subprocess
import sys

REVIEW = {".pdf", ".doc", ".docx", ".ppt", ".pptx", ".dwg", ".dxf", ".rfa", ".step",
          ".stp", ".obj", ".fbx", ".glb", ".gltf", ".3ds", ".zip", ".rar", ".7z",
          ".tar", ".gz", ".warc", ".mhtml", ".xlsx", ".xls", ".sqlite", ".sqlite3", ".db"}

def requires_review(path, prefix):
    return (path.suffix.lower() in REVIEW or prefix.lstrip().startswith(b"%PDF-") or
            prefix.startswith((b"PK\x03\x04", b"SQLite format 3\0", b"glTF")))

def main():
    root=Path(__file__).resolve().parents[1]
    files=subprocess.check_output(["git","ls-files","-z"],cwd=root).decode().split("\0")
    flagged=[]
    for name in filter(None,files):
        path=root/name
        if path.is_symlink() or not path.is_file():
            flagged.append(name)
            continue
        with path.open("rb") as stream:
            if requires_review(path,stream.read(1024)):
                flagged.append(name)
    if flagged:
        sys.exit("Review redistribution rights and keep third-party files out of the release: "+repr(flagged))
    print("No tracked document, model, archive or database matched the distribution guard.")

if __name__=="__main__":
    main()
