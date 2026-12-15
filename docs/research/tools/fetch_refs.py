"""Search Wikimedia Commons / en.wikipedia for reference images, download thumbs, write manifest.

Usage: python fetch_refs.py <refs_dir> <manifest.json> <queries.json>
queries.json: list of {id, slug, q, site ("commons"|"openverse"|"enwiki-file"), area, tags, take}
See ref-queries.json for the queries used. Some refs were then hand-replaced or renamed after a
visual check; refs-manifest.json is the final record.
For site=enwiki-file, q is an exact File: title on en.wikipedia.
"""
import json
import re
import sys
import time
import urllib.parse
import urllib.request

UA = "Mozilla/5.0 (compatible; gloss-research/1.0)"
THUMB_W = 1280
MIN_W = {"en.wikipedia.org": 300}


def api(host: str, params: dict) -> dict:
    params = {**params, "format": "json", "formatversion": "2"}
    url = f"https://{host}/w/api.php?" + urllib.parse.urlencode(params)
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read())
        except Exception as e:  # noqa: BLE001
            time.sleep(3 * (attempt + 1))
            last = e
    raise RuntimeError(f"api failed {url}: {last}")


def strip_html(s: str) -> str:
    return re.sub(r"<[^>]+>", "", s or "").strip()


def pick(host: str, params: dict, used: set) -> dict | None:
    d = api(host, params)
    pages = d.get("query", {}).get("pages", [])
    pages.sort(key=lambda p: p.get("index", 0))
    for p in pages:
        ii = (p.get("imageinfo") or [None])[0]
        if not ii:
            continue
        mime = ii.get("mime", "")
        if mime not in ("image/jpeg", "image/png"):
            continue
        if ii.get("width", 0) < MIN_W.get(host, 640) or p["title"] in used:
            continue
        md = ii.get("extmetadata", {})
        return {
            "title": p["title"],
            "image_url": ii.get("url"),
            "thumb_url": ii.get("thumburl") or ii.get("url"),
            "source_page": ii.get("descriptionurl"),
            "license": strip_html(md.get("LicenseShortName", {}).get("value", "")) or "unknown",
            "artist": strip_html(md.get("Artist", {}).get("value", ""))[:80],
            "mime": mime,
        }
    return None


def openverse(q: str, used: set) -> dict | None:
    url = "https://api.openverse.org/v1/images/?" + urllib.parse.urlencode({"q": q, "page_size": 20})
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        d = json.loads(r.read())
    for x in d.get("results", []):
        w = x.get("width") or 0
        if (w and w < 800) or x["foreign_landing_url"] in used:
            continue
        if not re.search(r"\.(jpe?g|png)(\?|$)", x["url"], re.I):
            continue
        lic = f"CC {x['license'].upper()} {x.get('license_version') or ''}".strip()
        if x["license"] in ("cc0", "pdm"):
            lic = "CC0" if x["license"] == "cc0" else "Public domain mark"
        return {"title": x.get("title") or q, "image_url": x["url"], "thumb_url": x["url"],
                "source_page": x["foreign_landing_url"], "license": lic,
                "license_url": x.get("license_url"), "artist": (x.get("creator") or "")[:80],
                "mime": "image/png" if x["url"].lower().endswith(".png") else "image/jpeg"}
    return None


def main() -> None:
    refs_dir, manifest_path, queries_path = sys.argv[1:4]
    queries = json.load(open(queries_path))
    try:
        out = json.load(open(manifest_path))
    except FileNotFoundError:
        out = []
    done = {e["id"] for e in out}
    used = {e["title"] for e in out} | {e["source_page"] for e in out}
    iiprops = {"prop": "imageinfo", "iiprop": "url|mime|size|extmetadata", "iiurlwidth": THUMB_W}
    for q in queries:
        if q["id"] in done:
            continue
        if q["site"] == "openverse":
            try:
                hit = openverse(q["q"], used)
            except Exception as e:  # noqa: BLE001
                print("ERR", q["id"], e)
                continue
            host = params = None
        elif q["site"] == "commons":
            host = "commons.wikimedia.org"
            params = {"action": "query", "generator": "search", "gsrsearch": q["q"] + " filetype:bitmap",
                      "gsrnamespace": 6, "gsrlimit": 12, **iiprops}
        else:
            host = "en.wikipedia.org"
            params = {"action": "query", "titles": q["q"], **iiprops}
        try:
            if host:
                hit = pick(host, params, used)
        except RuntimeError as e:
            print("ERR", q["id"], e)
            continue
        if not hit:
            print("MISS", q["id"], q["q"])
            continue
        ext = ".png" if hit["mime"] == "image/png" else ".jpg"
        fname = f"ref-{q['id']:02d}-{q['slug']}{ext}"
        req = urllib.request.Request(hit["thumb_url"], headers={"User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=60) as r, open(f"{refs_dir}/{fname}", "wb") as f:
                f.write(r.read())
        except Exception as e:  # noqa: BLE001
            print("DLERR", q["id"], e)
            continue
        used.add(hit["title"]); used.add(hit["source_page"])
        out.append({**q, **hit, "file": f"refs/{fname}"})
        json.dump(out, open(manifest_path, "w"), indent=1)
        print("OK", fname, "|", hit["license"], "|", hit["title"])
        time.sleep(1.2)


if __name__ == "__main__":
    main()
