#!/usr/bin/env python3
"""Phase 7: Search Console fixes (Nov 2026). Re-runnable; run from the repo root.

    python3 _transform/phase7-gsc-fixes.py

What it does
1. Deletes the duplicate French copies under /fr/ that already have a real page:
   - Quebec towns + hub: /fr/<x-qc>/ duplicated /<x-qc>/ (French) and /<x-qc>/en/.
   - New Brunswick towns + hub: /fr/<x-nb>/ duplicated /<x-nb>/fr/.
   Their URLs are 301'd in vercel.json (written by this script).
   The other /fr/<town>/ pages stay live for French visitors. They keep their
   canonical to the English page and are left out of the sitemap.
2. Fixes lang="en-CA" on Quebec town pages whose content is French.
3. Rewrites internal links from .../index.html to the clean folder URL, and
   points any link at a redirected /fr/ path straight to its destination.
4. Writes vercel.json redirects (duplicates, index.html, known 404s).
5. Rewrites sitemap.xml with only self-canonical, indexable pages.
6. Rewrites the title and meta description on the province hub pages.
"""
import json, os, re, shutil, glob

BASE = "https://www.acreageseptic.ca"
ROOT = os.getcwd()
assert os.path.exists("sitemap.xml") and os.path.isdir("fr"), "run from the repo root"

def html_files():
    for f in glob.glob("**/*.html", recursive=True):
        if f.startswith((".git/", "_")) or "Portable-Preview" in f:
            continue
        yield f

# ---------- 1. duplicate /fr/ copies ----------
def has_real_counterpart(slug):
    if slug.endswith("-qc") or slug == "quebec":
        return os.path.exists(f"{slug}/index.html")
    if slug.endswith("-nb") or slug == "new-brunswick":
        return os.path.exists(f"{slug}/fr/index.html")
    return False

dup = sorted(d for d in os.listdir("fr") if os.path.isdir(f"fr/{d}") and has_real_counterpart(d))
for d in dup:
    shutil.rmtree(f"fr/{d}")
print(f"removed {len(dup)} duplicate /fr/ folders")

def fr_target(slug, rest):
    """Where a /fr/<slug>/<rest> URL should go now."""
    if slug.endswith("-qc") or slug == "quebec":
        return f"/{slug}/en/" if rest.startswith("en/") else f"/{slug}/"
    if slug.endswith("-nb") or slug == "new-brunswick":
        return f"/{slug}/fr/"
    return None

# ---------- 2/3. per-page fixes ----------
HREF = re.compile(r'(href=")([^"]*)(")')

def clean_href(url):
    absolute = url.startswith(BASE)
    path = url[len(BASE):] if absolute else url
    if path.startswith(("http:", "https:", "mailto:", "tel:", "#", "data:", "javascript:")):
        return url
    frag = ""
    if "#" in path:
        path, frag = path.split("#", 1)
        frag = "#" + frag
    if path.endswith("index.html"):
        path = path[: -len("index.html")] or "./"
    m = re.match(r"^/fr/([a-z0-9-]+)/(.*)$", path)
    if m:
        t = fr_target(m.group(1), m.group(2))
        if t:
            path = t
    return (BASE + path if absolute else path) + frag

changed = lang_fixed = 0
for f in html_files():
    h = open(f, encoding="utf-8").read()
    new = HREF.sub(lambda m: m.group(1) + clean_href(m.group(2)) + m.group(3), h)
    # The current town's own chip pointed at the homepage
    new = new.replace('<a class="chip current" href="/">', '<a class="chip current" href="./">')
    # Quebec town pages: French content served with lang="en-CA"
    if re.fullmatch(r"[a-z0-9-]+-qc/index\.html", f) and re.search(r"<title>Vidange", new):
        new2 = re.sub(r'<html([^>]*) lang="en-CA"', r'<html\1 lang="fr-CA"', new, count=1)
        if new2 != new:
            lang_fixed += 1
            new = new2
    if new != h:
        open(f, "w", encoding="utf-8").write(new)
        changed += 1
print(f"rewrote links in {changed} pages; fixed lang on {lang_fixed} Quebec pages")

# ---------- 6. province hub titles ----------
PROVINCES = {
    "alberta": "Alberta", "british-columbia": "British Columbia", "manitoba": "Manitoba",
    "new-brunswick": "New Brunswick", "newfoundland-labrador": "Newfoundland and Labrador",
    "nova-scotia": "Nova Scotia", "ontario": "Ontario", "prince-edward-island": "PEI",
    "saskatchewan": "Saskatchewan",
}
TOWN_LINK = re.compile(r'href="[^"]*?([a-z0-9-]+-(?:sk|ab|bc|mb|on|qc|nb|ns|pe|nl))/"')
for slug, name in PROVINCES.items():
    f = f"{slug}/index.html"
    h = open(f, encoding="utf-8").read()
    towns = len(set(TOWN_LINK.findall(h)))
    title = f"Septic Pumping in {name} | {towns} Rural Towns"
    desc = (f"Find a septic pumping contact for your {name} town or acreage. Pumping, inspections and repairs "
            f"in {towns} rural communities, plus {name}'s septic rules. Call (866) 204-4777.")
    h = re.sub(r"<title>[^<]*</title>", f"<title>{title}</title>", h, count=1)
    h = re.sub(r'<meta content="[^"]*" name="description"/>', f'<meta content="{desc}" name="description"/>', h, count=1)
    h = re.sub(r'<meta content="[^"]*" property="og:title"/>', f'<meta content="{title}" property="og:title"/>', h, count=1)
    h = re.sub(r'<meta content="[^"]*" property="og:description"/>', f'<meta content="{desc}" property="og:description"/>', h, count=1)
    open(f, "w", encoding="utf-8").write(h)
    print(f"  /{slug}/  {len(title)} chars: {title}")

# ---------- 4. vercel.json ----------
SLUG = "[a-z0-9-]+"
redirects = [
    # Quebec: /fr/<town>/en/... -> /<town>/en/ and /fr/<town>/... -> /<town>/
    {"source": f"/fr/:slug({SLUG}-qc|quebec)/en/:rest*", "destination": "/:slug/en/", "permanent": True},
    {"source": f"/fr/:slug({SLUG}-qc|quebec)/en/", "destination": "/:slug/en/", "permanent": True},
    {"source": f"/fr/:slug({SLUG}-qc|quebec)/en", "destination": "/:slug/en/", "permanent": True},
    {"source": f"/fr/:slug({SLUG}-qc|quebec)/:rest*", "destination": "/:slug/", "permanent": True},
    {"source": f"/fr/:slug({SLUG}-qc|quebec)/", "destination": "/:slug/", "permanent": True},
    {"source": f"/fr/:slug({SLUG}-qc|quebec)", "destination": "/:slug/", "permanent": True},
    # New Brunswick: /fr/<town>/... -> /<town>/fr/
    {"source": f"/fr/:slug({SLUG}-nb|new-brunswick)/:rest*", "destination": "/:slug/fr/", "permanent": True},
    {"source": f"/fr/:slug({SLUG}-nb|new-brunswick)/", "destination": "/:slug/fr/", "permanent": True},
    {"source": f"/fr/:slug({SLUG}-nb|new-brunswick)", "destination": "/:slug/fr/", "permanent": True},
    # Broken language-switch pattern on any other /fr/ copy: /fr/<town>/fr/... -> /<town>/fr/ if it exists, else /fr/<town>/
    {"source": f"/fr/:slug({SLUG})/fr/:rest*", "destination": "/fr/:slug/", "permanent": True},
    # Known 404s from Search Console
    {"source": "/septic-tank-installation/:rest*", "destination": "/septic-installation/", "permanent": True},
    {"source": "/septic-tank-installation/", "destination": "/septic-installation/", "permanent": True},
    {"source": "/septic-tank-installation", "destination": "/septic-installation/", "permanent": True},
    {"source": "/septic-tank-replacement/:rest*", "destination": "/septic-installation/", "permanent": True},
    {"source": "/septic-tank-replacement/", "destination": "/septic-installation/", "permanent": True},
    {"source": "/septic-tank-replacement", "destination": "/septic-installation/", "permanent": True},
    {"source": "/saskatchewan-septic-regulations/:rest*", "destination": "/saskatchewan/", "permanent": True},
    {"source": "/saskatchewan-septic-regulations/", "destination": "/saskatchewan/", "permanent": True},
    {"source": "/saskatchewan-septic-regulations", "destination": "/saskatchewan/", "permanent": True},
    # .../index.html -> .../
    {"source": "/index.html", "destination": "/", "permanent": True},
    {"source": "/index.htm", "destination": "/", "permanent": True},
    {"source": "/:path*/index.html", "destination": "/:path*/", "permanent": True},
]
cfg = json.load(open("vercel.json"))
cfg["redirects"] = redirects
json.dump(cfg, open("vercel.json", "w"), indent=2)
print(f"vercel.json: {len(redirects)} redirect rules")

# ---------- 5. sitemap ----------
urls = []
for f in sorted(html_files()):
    if not f.endswith("index.html"):
        continue
    h = open(f, encoding="utf-8").read()
    if re.search(r'name="robots" content="[^"]*noindex', h) or re.search(r'content="[^"]*noindex[^"]*" name="robots"', h):
        continue
    m = re.search(r'<link href="([^"]+)" rel="canonical"', h) or re.search(r'<link rel="canonical" href="([^"]+)"', h)
    own = BASE + "/" + f[: -len("index.html")]
    if m and m.group(1) == own:
        urls.append(own)
urls.sort(key=lambda u: (u != BASE + "/", u))
with open("sitemap.xml", "w", encoding="utf-8") as s:
    s.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
    for u in urls:
        s.write(f"  <url>\n    <loc>{u}</loc>\n  </url>\n")
    s.write("</urlset>\n")
print(f"sitemap.xml: {len(urls)} URLs")
