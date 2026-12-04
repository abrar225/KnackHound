"""Seeded film-grain tile (512x512 greyscale PNG). Usage: python3 tools/make_grain.py"""
import numpy as np, zlib, struct
rng = np.random.default_rng(20261204)
g = np.clip(128 + rng.standard_normal((512, 512)) * 42, 0, 255).astype(np.uint8)
raw = b"".join(b"\x00" + row.tobytes() for row in g)
def chunk(t, d): return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", 512, 512, 8, 0, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
open("assets/img/grain.png", "wb").write(png)
