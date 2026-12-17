#!/usr/bin/env python3
"""Convert local PNG/JPEG and camera RAW photos to WebP gallery assets."""

from __future__ import annotations

import argparse
import sys
from collections import defaultdict
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_INPUT = ROOT / "src" / "assets" / "raw_gallery"
DEFAULT_OUTPUT = ROOT / "src" / "assets" / "gallery"
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".JPG", ".JPEG", ".PNG"}
RAW_EXTENSIONS = {
    ".3fr",
    ".ari",
    ".arw",
    ".bay",
    ".cap",
    ".cr2",
    ".cr3",
    ".crw",
    ".dcs",
    ".dcr",
    ".dng",
    ".drf",
    ".eip",
    ".erf",
    ".fff",
    ".gpr",
    ".iiq",
    ".k25",
    ".kdc",
    ".mdc",
    ".mef",
    ".mos",
    ".mrw",
    ".nef",
    ".NEF",
    ".nrw",
    ".obm",
    ".orf",
    ".pef",
    ".ptx",
    ".pxn",
    ".raf",
    ".raw",
    ".rwl",
    ".rw2",
    ".rwz",
    ".sr2",
    ".srf",
    ".srw",
    ".x3f",
}


def output_names(sources: list[Path]) -> dict[Path, str]:
    """Assign stable output names, disambiguating sources with the same stem."""
    groups: dict[str, list[Path]] = defaultdict(list)
    for source in sources:
        groups[source.stem.casefold()].append(source)

    reserved = {stem for stem, group in groups.items() if len(group) == 1}
    assigned: set[str] = set()
    result: dict[Path, str] = {}

    for stem, group in sorted(groups.items()):
        group.sort(key=lambda path: path.name.casefold())
        if len(group) == 1:
            result[group[0]] = f"{group[0].stem}.webp"
            assigned.add(stem)
            continue

        for source in group:
            base = f"{source.stem}__{source.suffix[1:].casefold()}"
            candidate = base
            suffix_number = 2
            while candidate.casefold() in reserved or candidate.casefold() in assigned:
                candidate = f"{base}__{suffix_number}"
                suffix_number += 1
            assigned.add(candidate.casefold())
            result[source] = f"{candidate}.webp"
    return result


def convert_image(source: Path, destination: Path) -> None:
    from PIL import Image, ImageOps

    with Image.open(source) as image:
        image.load()
        image = ImageOps.exif_transpose(image)
        has_alpha = image.mode in {"RGBA", "LA"} or "transparency" in image.info
        image = image.convert("RGBA" if has_alpha else "RGB")
        image.save(destination, format="WEBP", quality=85, method=6)


def convert_raw(source: Path, destination: Path) -> None:
    import rawpy
    from PIL import Image

    with rawpy.imread(str(source)) as raw:
        pixels = raw.postprocess(
            use_camera_wb=True,
            output_bps=8,
            output_color=rawpy.ColorSpace.sRGB,
        )
    Image.fromarray(pixels).save(destination, format="WEBP", quality=85, method=6)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description=(
            "Convert PNG/JPG/JPEG and camera RAW files in "
            "src/assets/raw_gallery/ "
            "to WebP files in src/assets/gallery/."
        )
    )
    parser.add_argument(
        "--input-dir",
        type=Path,
        default=DEFAULT_INPUT,
        help=f"source directory (default: {DEFAULT_INPUT})",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=DEFAULT_OUTPUT,
        help=f"WebP destination directory (default: {DEFAULT_OUTPUT})",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    input_dir = args.input_dir.resolve()
    output_dir = args.output_dir.resolve()
    input_dir.mkdir(parents=True, exist_ok=True)

    files = sorted(
        (path for path in input_dir.iterdir() if path.is_file()),
        key=lambda path: path.name.casefold(),
    )
    sources = [
        path
        for path in files
        if path.suffix.casefold() in IMAGE_EXTENSIONS | RAW_EXTENSIONS
    ]
    unsupported = [
        path
        for path in files
        if path not in sources and not path.name.startswith(".")
    ]
    if unsupported:
        print(
            "Unsupported file types (not converted): "
            + ", ".join(path.name for path in unsupported),
            file=sys.stderr,
        )

    if not sources:
        print(f"No supported photos found in {input_dir}.")
        return 0

    output_dir.mkdir(parents=True, exist_ok=True)
    destinations = output_names(sources)
    succeeded = 0
    skipped = 0
    failed = 0

    for source in sources:
        destination = output_dir / destinations[source]
        try:
            if destination.exists() and destination.stat().st_mtime >= source.stat().st_mtime:
                print(f"Skipped (up to date): {source.name} -> {destination.name}")
                skipped += 1
                continue
            if source.suffix.casefold() in IMAGE_EXTENSIONS:
                convert_image(source, destination)
            else:
                convert_raw(source, destination)
            print(f"Converted: {source.name} -> {destination.name}")
            succeeded += 1
        except Exception as error:
            print(f"Failed to convert {source.name}: {error}", file=sys.stderr)
            failed += 1

    print(f"Done: {succeeded} converted, {skipped} up to date, {failed} failed.")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
