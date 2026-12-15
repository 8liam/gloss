"""Build moodboard.md and moodboard.html from refs-manifest.json.

Run from anywhere: python build_moodboard.py
Images live in docs/research/refs/ (gitignored). Only the generated text is committed.
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
AREAS = {
    "lagoon-key": "Lagoon Key",
    "aquarium-plaza": "Aquarium Plaza",
    "skyrail-heights": "Skyrail Heights",
    "greenhouse-arcology": "Greenhouse Arcology",
    "media-district": "Media District",
    "the-cloud": "The Cloud",
}
RESTRICTED = ("NC", "ND", "Fair use")


def usage(lic: str) -> str:
    if any(k in lic for k in RESTRICTED):
        return "reference only"
    return "reference only (could be used with attribution)"


def build_md(refs: list[dict]) -> str:
    lines = [
        "# GLOSS moodboard",
        "",
        f"{len(refs)} reference images for Halcyon Bay. Files are in `docs/research/refs/`, which is gitignored:",
        "run `python docs/research/tools/fetch_refs.py` to fetch them again, or open `moodboard.html` for the contact sheet.",
        "",
        "Sources: Wikimedia Commons and English Wikipedia (API metadata) and Openverse (`api.openverse.org`,",
        "mostly Flickr). Licences come from that metadata and were not checked by hand on each page.",
        "",
        "Licence rule: no ref is shipped as a texture or asset. Fair use, NC and ND images are study material only.",
        "We take colour, light, material and composition from them, never pixels. Screenshots of real operating",
        "systems are here to study glass and gloss treatments. The game must parody them, never copy them.",
        "",
        "Ref ids (`ref-NN`) are cited in `docs/style-guide.md`.",
        "",
    ]
    for key, label in AREAS.items():
        group = [r for r in refs if r["area"] == key]
        lines += [f"## {label}", ""]
        for r in group:
            fname = Path(r["file"]).name
            lines += [
                f"### ref-{r['id']:02d} {r['slug']}",
                "",
                f"- File: `{fname}`",
                f"- Take: {r['take']}",
                f"- Tags: {', '.join(r['tags'])}",
                f"- Source page: {r['source_page']}",
                f"- Image URL: {r['image_url']}",
                f"- Licence: {r['license']}" + (f" ({r['license_url']})" if r.get("license_url") else "")
                + f", {usage(r['license'])}",
                f"- Original title: {r['title']}" + (f", by {r['artist']}" if r.get("artist") else ""),
                "",
            ]
    return "\n".join(lines).rstrip() + "\n"


HTML_HEAD = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>GLOSS moodboard</title>
<style>
:root {
  --bg: #F4F8FC; --panel: #FFFFFF; --ink: #0C2B5F; --muted: #4E6A86;
  --accent: #0082C3; --aqua: #36C0BB; --lime: #A6B61D; --line: #D0E0EC;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --bg: #07122E; --panel: #0C1E40; --ink: #E2EBF6; --muted: #9EBAD6;
    --accent: #2B9DD4; --aqua: #73DED7; --lime: #BBCA2E; --line: #1C3460;
  }
}
:root[data-theme="dark"] {
  --bg: #07122E; --panel: #0C1E40; --ink: #E2EBF6; --muted: #9EBAD6;
  --accent: #2B9DD4; --aqua: #73DED7; --lime: #BBCA2E; --line: #1C3460;
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--ink);
  font: 15px/1.45 "Open Sans", "Noto Sans", system-ui, sans-serif; }
header { padding: 24px 16px 8px; max-width: 1400px; margin: 0 auto; }
h1 { margin: 0 0 4px; font-size: 26px; }
header p { margin: 0 0 12px; color: var(--muted); }
.filters { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
.filters span { color: var(--muted); margin-right: 4px; align-self: center; font-size: 13px; }
button { font: inherit; font-size: 13px; padding: 4px 12px; border-radius: 999px; cursor: pointer;
  border: 1px solid var(--line); background: var(--panel); color: var(--ink); }
button[aria-pressed="true"] { background: var(--accent); border-color: var(--accent); color: #fff; }
main { max-width: 1400px; margin: 0 auto; padding: 8px 16px 40px;
  display: grid; gap: 14px; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); }
figure { margin: 0; background: var(--panel); border: 1px solid var(--line); border-radius: 12px; overflow: hidden; }
figure img { display: block; width: 100%; height: 190px; object-fit: cover; background: var(--line); }
figcaption { padding: 10px 12px 12px; font-size: 13px; }
figcaption b { display: block; font-size: 14px; margin-bottom: 2px; }
.meta { color: var(--muted); margin-top: 6px; }
.meta a { color: var(--accent); }
.chip { display: inline-block; font-size: 11px; padding: 1px 7px; border-radius: 999px;
  background: var(--bg); border: 1px solid var(--line); margin: 4px 4px 0 0; }
.count { color: var(--muted); font-size: 13px; }
</style>
</head>
<body>
<header>
<h1>GLOSS moodboard</h1>
<p>Reference contact sheet for Halcyon Bay. Study material only: take colour, light and material, never pixels.</p>
<div class="filters" id="areas"><span>Area</span></div>
<div class="filters" id="tags"><span>Tag</span></div>
<div class="count" id="count"></div>
</header>
<main id="grid"></main>
"""

HTML_SCRIPT = """<script>
const REFS = __DATA__;
const AREAS = __AREAS__;
const state = { area: "all", tag: "all" };
function el(tag, attrs, text) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}
function button(group, value, label) {
  const b = el("button", { type: "button", "aria-pressed": String(state[group] === value) }, label);
  b.addEventListener("click", () => { state[group] = value; render(); });
  return b;
}
function render() {
  const areaBox = document.getElementById("areas");
  const tagBox = document.getElementById("tags");
  areaBox.querySelectorAll("button").forEach(b => b.remove());
  tagBox.querySelectorAll("button").forEach(b => b.remove());
  areaBox.append(button("area", "all", "All"));
  for (const [k, v] of Object.entries(AREAS)) areaBox.append(button("area", k, v));
  const tags = [...new Set(REFS.flatMap(r => r.tags))].sort();
  tagBox.append(button("tag", "all", "All"));
  for (const t of tags) tagBox.append(button("tag", t, t));
  const grid = document.getElementById("grid");
  grid.replaceChildren();
  const shown = REFS.filter(r => (state.area === "all" || r.area === state.area)
    && (state.tag === "all" || r.tags.includes(state.tag)));
  document.getElementById("count").textContent = shown.length + " of " + REFS.length + " refs";
  for (const r of shown) {
    const f = el("figure");
    const id = "ref-" + String(r.id).padStart(2, "0");
    const img = el("img", { src: r.file, alt: id + " " + r.slug, loading: "lazy" });
    const cap = el("figcaption");
    cap.append(el("b", {}, id + " " + r.slug));
    cap.append(document.createTextNode(r.take));
    const chips = el("div");
    chips.append(el("span", { class: "chip" }, AREAS[r.area]));
    for (const t of r.tags) chips.append(el("span", { class: "chip" }, t));
    cap.append(chips);
    const meta = el("div", { class: "meta" });
    const a = el("a", { href: r.source_page, target: "_blank", rel: "noopener" }, "source");
    meta.append(a, document.createTextNode(" | " + r.license + (r.artist ? " | " + r.artist : "")));
    cap.append(meta);
    f.append(img, cap);
    grid.append(f);
  }
}
render();
</script>
</body>
</html>
"""


def build_html(refs: list[dict]) -> str:
    data = json.dumps(refs, ensure_ascii=False).replace("</", "<\\/")
    return HTML_HEAD + HTML_SCRIPT.replace("__DATA__", data).replace("__AREAS__", json.dumps(AREAS))


def main() -> None:
    refs = json.load(open(HERE / "refs-manifest.json", encoding="utf-8"))
    refs.sort(key=lambda r: r["id"])
    (ROOT / "moodboard.md").write_text(build_md(refs), encoding="utf-8")
    (ROOT / "moodboard.html").write_text(build_html(refs), encoding="utf-8")
    print(f"wrote {len(refs)} refs")


if __name__ == "__main__":
    main()
