#!/usr/bin/env python3
"""Exercise the real Tourflight guide renderer against a catalogue fixture."""
import argparse
import csv
import gzip
from html.parser import HTMLParser
import json
from pathlib import Path
from subprocess import PIPE, Popen
from tempfile import TemporaryDirectory
from urllib.request import urlopen
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
RENDERER = """
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const guides = require(path.join(process.cwd(), 'hotel-guides.js'));
const root = path.join(process.cwd(), 'public');
const fixture = process.argv[1];
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/hotel-guide-images/')) {
    const name = path.basename(url.pathname);
    const file = path.join(root, 'hotel-guide-images', name);
    if (!fs.existsSync(file)) {
      res.writeHead(404);
      return res.end();
    }
    return fs.createReadStream(file).pipe(res);
  }
  return guides(url, res, fixture, () => Promise.resolve(['Editorial inventory fixture']));
}).listen(0, '127.0.0.1', function () { console.log(this.address().port); });
"""


class GuidePage(HTMLParser):
    def __init__(self, document):
        super().__init__()
        self.canonical = None
        self.alternates = {}
        self.sections = 0
        self.images = set()
        self.feed(document)

    def handle_starttag(self, tag, pairs):
        fields = dict(pairs)
        if tag == "link" and fields.get("rel") == "canonical":
            self.canonical = fields["href"]
        if tag == "link" and fields.get("rel") == "alternate":
            self.alternates[fields["hreflang"]] = fields["href"]
        if tag == "section" and fields.get("class") == "history-feature":
            self.sections += 1
        if tag == "img" and fields.get("src", "").startswith("/hotel-guide-images/"):
            self.images.add(fields["src"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("slug", nargs="+", help="Bengali guide filenames without .json")
    args = parser.parse_args()
    with (ROOT / "HISTORY_COVERAGE.csv").open(encoding="utf-8-sig", newline="") as stream:
        rows = list(csv.DictReader(stream))
    with TemporaryDirectory() as tmp:
        with gzip.open(Path(tmp) / "cities.json.gz", "wt", encoding="utf-8") as fixture:
            json.dump({
                "cities": [[r["destination"], r["country_code"]] for r in rows],
                "countries": {r["country_code"]: r["country_or_territory"] for r in rows}
            }, fixture, ensure_ascii=False)
        service = Popen(["node", "-e", RENDERER, tmp], cwd=ROOT, stdout=PIPE, text=True)
        try:
            port = int(service.stdout.readline())
            local = f"http://127.0.0.1:{port}"
            def get(path):
                with urlopen(local + path, timeout=15) as response:
                    if response.status != 200:
                        raise ValueError(f"Unavailable: {path}")
                    return response.read()
            sitemap = ET.fromstring(get("/hotels/sitemap-guides.xml"))
            locations = {el.text for el in sitemap.findall(".//{*}loc")}
            domain = "https://tourflight.fly"
            for slug in args.slug:
                entry = json.loads((ROOT / "hotel-heritage" / "localized" / "bn" / f"{slug}.json").read_text())
                en, bn = entry["original"], f"/hotels/lang/bn/{slug}/"
                expected = {"en": domain + en, "bn": domain + bn, "x-default": domain + en}
                for route in [en, bn]:
                    page = GuidePage(get(route).decode())
                    if page.canonical != domain + route or domain + route not in locations:
                        raise ValueError(f"Canonical URL missing from sitemap: {route}")
                    if any(page.alternates.get(k) != v for k, v in expected.items()):
                        raise ValueError(f"Missing paired locale for {route}")
                    if page.sections < 2 or not page.images:
                        raise ValueError(f"Article text or pictures missing from {route}")
                    for source in page.images:
                        if not get(source):
                            raise ValueError(f"Empty image: {source}")
                    print(f"{route}: {page.sections} sections, {len(page.images)} distinct image URLs")
        finally:
            service.terminate()
            service.wait(timeout=10)


if __name__ == "__main__":
    main()
