#!/usr/bin/env python3
"""Rebuild the GitHub catalog from the public Mint JSON and category CSVs."""

import argparse
import csv
import gzip
import io
import json
import re
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import Request, urlopen


REPO = Path(__file__).resolve().parents[1]
SITE = "https://mint.gg"
HUB = SITE + "/free-3d-models"
CC0 = "https://creativecommons.org/publicdomain/zero/1.0/"
CDN_OBJECT = re.compile(r"https://cdn\.mint\.gg/owned-artifacts/[0-9a-f]{64}")


def read_public(url):
    request = Request(url, headers={
        "User-Agent": "MintCatalog/1.0 (+https://github.com/mintdotgg/free-3d-models)",
        "Accept-Encoding": "gzip",
    })
    with urlopen(request, timeout=60) as response:
        if not response.geturl().startswith(SITE + "/"):
            raise ValueError(f"Expected a response from {SITE}: {url}")
        data = response.read()
        if response.headers.get("Content-Encoding") == "gzip":
            data = gzip.decompress(data)
    return data.decode("utf-8-sig")


def read_category(category):
    url = category["url"]
    if not re.fullmatch(re.escape(HUB) + r"/category/[a-z0-9-]+", url):
        raise ValueError(f"Unexpected category URL: {url}")
    rows = list(csv.DictReader(io.StringIO(read_public(url + "/catalog.csv"))))
    if len(rows) != category["modelCount"]:
        raise ValueError(f"CSV row count differs from the category listing: {url}")
    return url, rows


def preview_path(url):
    if not re.fullmatch(re.escape(HUB) + r"/[a-z0-9-]+\.webp", url):
        raise ValueError(f"Unexpected model preview URL: {url}")
    return url[len(SITE):]


def prepare_originals(feed):
    if feed["url"] != HUB or feed["license"]["url"] != CC0:
        raise ValueError("Expected Mint's public CC0 catalog")
    categories = feed["categories"]
    if len({c["url"] for c in categories}) != len(categories) or len(categories) != feed["categoryCount"]:
        raise ValueError("Duplicate or missing category in the public listing")
    if len(feed["models"]) != feed["modelCount"]:
        raise ValueError("Model count differs from the public listing")

    inventory = {}
    with ThreadPoolExecutor(max_workers=4) as pool:
        for category_url, rows in pool.map(read_category, categories):
            for row in rows:
                page = row["source_page"]
                if page in inventory or row["license_url"] != CC0:
                    raise ValueError(f"Duplicate page or unexpected license in category CSVs: {page}")
                inventory[page] = (category_url, row)

    originals = []
    asset_urls = set()
    # Preserve the root catalog's record order. Category CSVs are sorted by triangle count.
    for model in feed["models"]:
        slug = model["slug"]
        page = model["url"]
        if not re.fullmatch(r"[a-z0-9-]+", slug) or page != f"{HUB}/{slug}" or page not in inventory:
            raise ValueError(f"Invalid, duplicate or missing model page: {page}")
        category_url, row = inventory.pop(page)
        numbers = ("triangles", "meshes", "materials", "textures")
        if (
            category_url != model["categoryUrl"] or row["model"] != model["name"]
            or row["style"] != model["style"] or int(row["glb_bytes"]) != model["glbBytes"]
            or any(int(row[key]) != model[key] for key in numbers)
            or [float(row[key]) for key in ("width_x_m", "height_y_m", "depth_z_m")] != model["dimensionsMeters"]
        ):
            raise ValueError(f"CSV and JSON describe different models: {page}")
        if model.get("creator"):
            continue
        asset = row["glb_url"]
        if not CDN_OBJECT.fullmatch(asset) or asset in asset_urls:
            raise ValueError(f"Unexpected or duplicate original GLB URL: {asset}")
        asset_urls.add(asset)
        originals.append({
            "slug": slug, "name": model["name"], "category": category_url.rsplit("/", 1)[1],
            "categoryName": model["category"], "style": model["style"], "glbUrl": asset,
            **{key: model[key] for key in ("glbBytes", *numbers, "dimensionsMeters", "createdOn")},
            "image": preview_path(model["image"]["url"]),
            "frontImage": preview_path(
                model["frontImage"]["url"] if model.get("frontImage")
                else feed["frontImageUrlTemplate"].replace("{slug}", slug)
            ),
            "description": model["description"],
        })
    if inventory or not originals:
        raise ValueError("The public model list and category inventories do not match")
    return originals


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("out_dir", nargs="?", type=Path, default=REPO,
                        help="destination for generated files (default: repository root)")
    args = parser.parse_args()
    feed_json = read_public(HUB + "/catalog.json")
    originals = prepare_originals(json.loads(feed_json))
    with tempfile.TemporaryDirectory() as directory:
        source = Path(directory) / "originals.json"
        feed = Path(directory) / "full-production-feed.json"
        source.write_text(json.dumps(originals, ensure_ascii=False), encoding="utf-8")
        feed.write_text(feed_json, encoding="utf-8")
        subprocess.run(["node", REPO / "scripts/build.mjs", source, feed, args.out_dir.resolve()],
                       check=True)


if __name__ == "__main__":
    main()
