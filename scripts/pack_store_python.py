"""Pack a pinned CPython WASI build. Only needed when rebuilding the runtime."""
import gzip
import hashlib
import io
from pathlib import Path
import struct
import zipfile

ROOT = Path(__file__).resolve().parents[1]
archive = ROOT / "dist/python-3.14.11-wasi_sdk-24.zip"
if hashlib.sha256(archive.read_bytes()).hexdigest() != "b14b2a33a64ab8b48cc21ab0fcc87d6164de8b60edb174d75a031ccea5112a81":
    raise ValueError("Unexpected upstream archive")
dest = ROOT / "design"


def module(raw):
    # Strip custom debug sections. Keep the initial 640 pages and set a hard
    # 1024-page (64 MiB) maximum for this single-memory command module.
    result = bytearray(raw[:8])
    i = 8
    while i < len(raw):
        start = i
        kind = raw[i]
        i += 1
        length = shift = 0
        while True:
            b = raw[i]
            i += 1
            length |= (b & 127) << shift
            if b < 128:
                break
            shift += 7
        if kind == 5:
            if raw[i:i+length] != b"\x01\x00\x80\x05":
                raise ValueError("Memory layout changed")
            result.extend(b"\x05\x06\x01\x01\x80\x05\x80\x08")
        elif kind:
            result.extend(raw[start:i+length])
        i += length
    return result


with zipfile.ZipFile(archive) as src:
    lib = io.BytesIO()
    with zipfile.ZipFile(lib, "w") as out:
        for name in sorted(src.namelist()):
            if name.startswith("lib/python3.14/") and name.endswith(".py"):
                out.writestr(zipfile.ZipInfo(name[15:]), src.read(name))
    wasm = module(src.read("python.wasm"))
    with (dest / "python.gz").open("wb") as f:
        with gzip.GzipFile(fileobj=f, mode="wb", filename="", mtime=0) as bundle:
            bundle.write(struct.pack("<I", len(wasm)))
            bundle.write(wasm)
            bundle.write(lib.getvalue())
    (dest / "PYTHON-LICENSE.txt").write_bytes(src.read("LICENSE"))
