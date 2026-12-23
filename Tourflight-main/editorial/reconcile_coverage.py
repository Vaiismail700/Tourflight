#!/usr/bin/env python3
"""Validate Tourflight guide identities and synchronize the editorial catalogue."""
import argparse
import csv
import hashlib
import json
import re
from collections import Counter
from pathlib import Path
from urllib.parse import quote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
HERITAGE = ROOT / "hotel-heritage"
COVERAGE = ROOT / "HISTORY_COVERAGE.csv"
PHOTO_DIR = ROOT / "public" / "hotel-guide-images"


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def catalog_path(region, country, destination):
    return f"/hotels/{region}/{country.lower()}/{quote(destination, safe='!*()')}.html"


def verify_article(article, label, check_photo=False):
    for field in ("summary", "historyTitle"):
        if not isinstance(article.get(field), str) or not article[field].strip():
            raise ValueError(f"{label}: missing {field}")
    for field in ("walk", "stay"):
        if not article.get(field, {}).get("title") or not article[field].get("text"):
            raise ValueError(f"{label}: missing {field}")
    if not article.get("history") or len(article.get("chapters", [])) < 2:
        raise ValueError(f"{label}: missing historical sections")
    if not article.get("sources"):
        raise ValueError(f"{label}: sources missing")
    ids = [chapter.get("id") for chapter in article["chapters"] if chapter.get("id")]
    if len(ids) != len(set(ids)):
        raise ValueError(f"{label}: repeated section ID")
    for chapter in article["chapters"]:
        if not chapter.get("title") or not chapter.get("text"):
            raise ValueError(f"{label}: empty historical section")
    for name, url in article["sources"]:
        if not name or urlsplit(url).scheme != "https" or not urlsplit(url).netloc:
            raise ValueError(f"{label}: incomplete source {url}")
    if check_photo:
        for photo in [article.get("photo"), *(chapter.get("photo") for chapter in article["chapters"])]:
            if not photo:
                continue
            fields = ("file", "w", "h", "caption", "alt", "author", "license", "licenseUrl", "source")
            if any(not photo.get(field) for field in fields):
                raise ValueError(f"{label}: incomplete photo credit")
            name = photo["file"]
            if Path(name).name != name or not (PHOTO_DIR / name).is_file():
                raise ValueError(f"{label}: missing local image {name}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="Update coverage after validation.")
    parser.add_argument("--country", help="Show a country or territory’s pending rows.")
    parser.add_argument("--limit", type=int, default=10)
    args = parser.parse_args()
    regions = {
        code: region for region, record in load(HERITAGE / "regions.json").items()
        for code in record["countries"].split()
    }

    with COVERAGE.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream)
        fields = reader.fieldnames
        rows = list(reader)
    destinations = {(row["country_code"], row["destination"]): row for row in rows}
    if len(destinations) != len(rows):
        raise ValueError("Duplicate catalogue destination")
    for (country, destination), row in destinations.items():
        if catalog_path(regions[country], country, destination) != row["destination_path"]:
            raise ValueError(f"Invalid catalogue path for {country} {destination}")

    guides = {}
    for file in sorted(HERITAGE.glob("*/*/*.json")):
        if file.parent.parent.name not in set(regions.values()):
            continue
        article = load(file)
        country = file.parent.name.upper()
        identity = (country, article["city"])
        if identity not in destinations or regions[country] != file.parent.parent.name or identity in guides:
            raise ValueError(f"Guide with unknown or duplicate identity: {file}")
        guides[identity] = file
    bengali = {}
    for file in sorted((HERITAGE / "localized" / "bn").glob("*.json")):
        record = load(file)
        path = record["original"]
        if path in bengali:
            raise ValueError(f"Repeated Bengali guide: {path}")
        bengali[path] = (file, record["article"])

    for identity, row in destinations.items():
        status = "article_in_package" if identity in guides else "history_pending"
        previous = row["history_status"]
        if previous == "article_in_package" and status == "history_pending":
            raise ValueError(f"Previously covered destination disappeared: {identity}")
        if status != previous:
            if not args.write:
                raise ValueError(f"Save the validated new guide with --write: {identity}")
            original = row["destination_path"]
            if original not in bengali:
                raise ValueError(f"Bengali edition missing for {identity}")
            english = load(guides[identity])
            local_path, localized = bengali[original]
            verify_article(english, guides[identity], check_photo=True)
            verify_article(localized, local_path)
            if [c.get("id") for c in english["chapters"]] != [c.get("id") for c in localized["chapters"]]:
                raise ValueError(f"Historical section identities differ in translations: {identity}")
            if not english.get("photo") or not localized.get("caption"):
                raise ValueError(f"Missing licensed cover or its translated caption: {identity}")
            row["history_status"] = status
    if args.write:
        staged = COVERAGE.with_suffix(".tmp")
        with staged.open("w", encoding="utf-8-sig", newline="") as stream:
            writer = csv.DictWriter(stream, fieldnames=fields)
            writer.writeheader()
            writer.writerows(rows)
        staged.replace(COVERAGE)
    counts = Counter(row["history_status"] for row in rows)
    print(f"{len(rows):,} destinations, {counts['article_in_package']:,} in package, {counts['history_pending']:,} pending")
    print(f"Catalogue identity checksum: {hashlib.sha256(json.dumps(sorted(destinations), ensure_ascii=False).encode()).hexdigest()}")
    if args.country:
        code = args.country.upper()
        pending = [row for row in rows if row["country_code"] == code and row["history_status"] == "history_pending"]
        for row in pending[:args.limit]:
            print(f"{row['destination']}\t{row['destination_path']}")


if __name__ == "__main__":
    main()
