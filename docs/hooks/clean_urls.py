"""Clean page addresses: /concepts, not /concepts.html.

Cloudflare Pages serves every page at its address without .html and answers the .html address with a 308 redirect. With
use_directory_urls: false, MkDocs writes the .html addresses everywhere, so search engines were handed only redirects
(Search Console: "Page with redirect"). This hook writes the address Pages serves into:
  - every link from one documentation page to another (anchors kept),
  - each page's <link rel="canonical">,
  - sitemap.xml and sitemap.xml.gz.
The files on disk keep their .html names; only the addresses change.
"""
import gzip
import os
import posixpath
import re

_pages = set()  # every documentation page's url, e.g. "concepts.html", "visualli-sdk/index.html"
_HREF = re.compile(r'href="([^"#?:]*\.html)((?:#[^"]*)?)"')
_CANONICAL = re.compile(r'<link rel="canonical"[^>]*>\s*')


def clean(url):
    """concepts.html -> concepts; index.html -> ""; visualli-sdk/index.html -> visualli-sdk/."""
    if url == "index.html" or url.endswith("/index.html"):
        return url[: -len("index.html")]
    return url[: -len(".html")] if url.endswith(".html") else url


def on_files(files, config):
    _pages.clear()
    _pages.update(f.url for f in files.documentation_pages())
    return files


def on_post_page(output, page, config):
    here = posixpath.dirname(page.url)

    def link(match):
        href, anchor = match.group(1), match.group(2)
        target = posixpath.normpath(posixpath.join(here, href))
        if target not in _pages:
            return match.group(0)  # not a documentation page (an asset, or outside the site): leave it
        base = clean(href)
        if base == "" or base.endswith("/"):
            base = base or "./"
        return f'href="{base}{anchor}"'

    output = _HREF.sub(link, output)
    canonical = f'<link rel="canonical" href="{config["site_url"].rstrip("/")}/{clean(page.url)}">\n'
    output = _CANONICAL.sub("", output)
    return output.replace("</title>", "</title>\n    " + canonical.rstrip("\n"), 1)


def on_post_build(config):
    site = config["site_dir"]
    path = os.path.join(site, "sitemap.xml")
    if not os.path.exists(path):
        return
    root = config["site_url"].rstrip("/") + "/"
    with open(path, encoding="utf-8") as f:
        xml = f.read()
    xml = re.sub(r"<loc>" + re.escape(root) + r"([^<]*)</loc>", lambda m: f"<loc>{root}{clean(m.group(1))}</loc>", xml)
    with open(path, "w", encoding="utf-8") as f:
        f.write(xml)
    with gzip.open(path + ".gz", "wb") as f:
        f.write(xml.encode("utf-8"))
