"""Sample dominant colours from reference images.

Method: open image, crop optional region (fractions x0,y0,x1,y1), downscale to
max 200 px, optionally drop pixels below a saturation or value floor (HSV,
0..1) so shadows and grey haze do not swamp the subject, quantize the rest with
Pillow median cut to 6 colours, report each colour as hex with its pixel share.
Run: python sample_palette.py <refs_dir> <spec.json>
spec.json: [{"file": "ref-41-...jpg", "region": [0,0,1,0.25], "min_sat": 0.25,
"min_val": 0.2, "label": "..."}]
"""
import json
import sys
from pathlib import Path

from PIL import Image

N_COLOURS = 6
MAX_SIDE = 200


def keep_pixels(im: Image.Image, min_sat: float, min_val: float) -> Image.Image:
    hsv = im.convert("HSV").get_flattened_data()
    px = [p for p, (_, s, v) in zip(im.get_flattened_data(), hsv) if s >= min_sat * 255 and v >= min_val * 255]
    if not px:
        raise ValueError("filter removed every pixel")
    out = Image.new("RGB", (len(px), 1))
    out.putdata(px)
    return out


def sample(path: Path, region: list[float] | None, min_sat: float = 0.0,
           min_val: float = 0.0) -> list[tuple[str, float]]:
    im = Image.open(path).convert("RGB")
    if region:
        w, h = im.size
        x0, y0, x1, y1 = region
        im = im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))
    im.thumbnail((MAX_SIDE, MAX_SIDE))
    if min_sat or min_val:
        im = keep_pixels(im, min_sat, min_val)
    q = im.quantize(colors=N_COLOURS, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette()[: N_COLOURS * 3]
    counts = sorted(q.getcolors(), reverse=True)
    total = sum(c for c, _ in counts)
    out = []
    for c, idx in counts:
        r, g, b = pal[idx * 3 : idx * 3 + 3]
        out.append((f"#{r:02X}{g:02X}{b:02X}", round(c / total, 3)))
    return out


def main() -> None:
    refs = Path(sys.argv[1])
    for s in json.load(open(sys.argv[2])):
        res = sample(refs / s["file"], s.get("region"), s.get("min_sat", 0.0), s.get("min_val", 0.0))
        flt = f"sat>={s.get('min_sat', 0)} val>={s.get('min_val', 0)}"
        print(s["label"], "|", s["file"], s.get("region"), flt, "|",
              "  ".join(f"{h} {p:.0%}" for h, p in res))


if __name__ == "__main__":
    main()
