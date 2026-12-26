#!/usr/bin/env python3
"""
Convert photo assets under public/assets/images/ to WebP format.
Preserves EXIF orientation, alpha channels, and skips PWA brand icons
(ascentcirclelogo.png) and SVG vector assets.
"""
import os
import sys
from pathlib import Path
from PIL import Image, ImageOps

try:
    import pillow_heif
    pillow_heif.register_heif_opener()
    HEIF_ENABLED = True
except ImportError:
    HEIF_ENABLED = False

ROOT = Path(__file__).resolve().parent.parent
IMAGES_DIR = ROOT / "public" / "assets" / "images"
SKIP_FILES = {"ascentcirclelogo.png"}
CONVERT_EXTS = {".jpg", ".jpeg", ".png"} | ({".heic"} if HEIF_ENABLED else set())


def convert_all() -> None:
    converted = 0
    skipped_heic = 0
    errors = []
    bytes_before = 0
    bytes_after = 0

    for path in sorted(IMAGES_DIR.rglob("*")):
        if not path.is_file():
            continue
        ext = path.suffix.lower()
        if path.name.lower() in SKIP_FILES:
            continue
        if ext == ".heic" and not HEIF_ENABLED:
            skipped_heic += 1
            continue
        if ext not in CONVERT_EXTS:
            continue

        target = path.with_suffix(".webp")
        orig_size = path.stat().st_size

        try:
            with Image.open(path) as img:
                img = ImageOps.exif_transpose(img)
                has_alpha = img.mode in ("RGBA", "LA") or (
                    img.mode == "P" and "transparency" in img.info
                )
                out_img = img.convert("RGBA" if has_alpha else "RGB")
                out_img.save(target, "WEBP", quality=82, method=4)

            if target.exists() and target.stat().st_size > 0:
                new_size = target.stat().st_size
                bytes_before += orig_size
                bytes_after += new_size
                path.unlink()
                converted += 1
            else:
                errors.append(f"{path}: output WebP empty")
        except Exception as exc:
            errors.append(f"{path}: {exc}")

    mb_before = bytes_before / (1024 * 1024)
    mb_after = bytes_after / (1024 * 1024)
    saved_pct = ((bytes_before - bytes_after) / bytes_before * 100) if bytes_before else 0.0
    print(f"Converted {converted} photo(s) to WebP.")
    print(f"Size: {mb_before:.2f} MB -> {mb_after:.2f} MB (saved {saved_pct:.1f}%)")
    if skipped_heic:
        print(f"Skipped {skipped_heic} .heic file(s) (pillow-heif not installed).")
    if errors:
        print("Errors:", file=sys.stderr)
        for err in errors:
            print("  -", err, file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    convert_all()
