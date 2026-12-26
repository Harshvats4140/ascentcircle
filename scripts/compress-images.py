#!/usr/bin/env python3
"""
Compress oversized images under public/assets/images/:
- Optimizes ascentcirclelogo.png to crisp 512x512 quantized PNG
- Resizes oversized WebP photos (>1400px) and re-compresses photos >250KB
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
IMG_DIR = ROOT / "public" / "assets" / "images"
MAX_DIM = 1400
SIZE_THRESHOLD = 250 * 1024

bytes_before = 0
bytes_after = 0
optimized = 0

# 1. Optimize ascentcirclelogo.png cleanly (keep 512x512 PNG for PWA manifest)
logo = IMG_DIR / "ascentcirclelogo.png"
if logo.exists():
    orig = logo.stat().st_size
    with Image.open(logo) as im:
        im = im.convert("RGBA")
        if max(im.size) > 512:
            im.thumbnail((512, 512), Image.Resampling.LANCZOS)
        tmp = logo.with_suffix(".tmp.png")
        im.save(tmp, "PNG", optimize=True, compress_level=9)
    new_sz = tmp.stat().st_size
    if new_sz < orig:
        tmp.replace(logo)
        bytes_before += orig
        bytes_after += new_sz
        optimized += 1
        print(f"Logo optimized: {orig/1024:.1f} KB -> {new_sz/1024:.1f} KB")
    else:
        tmp.unlink(missing_ok=True)

# 2. Compress oversized WebP photos (>250KB or >1400px)
for p in sorted(IMG_DIR.rglob("*.webp")):
    orig = p.stat().st_size
    with Image.open(p) as im:
        w, h = im.size
        needs_resize = max(w, h) > MAX_DIM
        if not needs_resize and orig <= SIZE_THRESHOLD:
            continue
        has_alpha = im.mode in ("RGBA", "LA")
        out = im.convert("RGBA" if has_alpha else "RGB")
        if needs_resize:
            out.thumbnail((MAX_DIM, MAX_DIM), Image.Resampling.LANCZOS)
        tmp = p.with_suffix(".tmp.webp")
        out.save(tmp, "WEBP", quality=76, method=5)
    new_sz = tmp.stat().st_size
    if new_sz < orig:
        tmp.replace(p)
        bytes_before += orig
        bytes_after += new_sz
        optimized += 1
    else:
        tmp.unlink(missing_ok=True)

saved_mb = (bytes_before - bytes_after) / (1024 * 1024)
pct = ((bytes_before - bytes_after) / bytes_before * 100) if bytes_before else 0.0
print(f"Compressed {optimized} oversized image(s): {bytes_before/1024/1024:.2f} MB -> {bytes_after/1024/1024:.2f} MB (saved {saved_mb:.2f} MB / {pct:.1f}%)")
