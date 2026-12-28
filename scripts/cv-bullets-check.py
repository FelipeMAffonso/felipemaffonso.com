"""Are all the CV's letters and bullets drawn, also in a browser that is a year old? python scripts/cv-bullets-check.py <address> [picture.png]

The CV viewer draws the PDF with PDF.js in the visitor's own browser. Its newest build uses functions that only the newest browsers have; where one is
missing, a font fails quietly and its signs become empty boxes (the CV's bullets did, on the public site too, seen on Dec 27, 2026). This takes the
newest functions away from the page and from the worker, as an older browser would have them, opens /cv/, and refuses a warning of PDF.js or an error
of the page. With a picture's name it saves the first two pages. Exit 1 for a fault.
"""
import sys

from playwright.sync_api import sync_playwright

base = sys.argv[1].rstrip("/")
# what Chrome got after 2024, and Safari and Firefox at other times
OLDER = """(() => { const w = self; delete Math.sumPrecise; delete Uint8Array.prototype.toHex; delete Uint8Array.prototype.toBase64; delete Uint8Array.fromBase64;
  delete Map.prototype.getOrInsert; delete Map.prototype.getOrInsertComputed; delete WeakMap.prototype.getOrInsert; delete WeakMap.prototype.getOrInsertComputed;
  delete Promise.try; delete Iterator.prototype.join; if (w.Response) delete Response.prototype.bytes; })();\n"""

said = []
with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(viewport={"width": 1200, "height": 1000}, device_scale_factor=2)
    c.add_init_script(OLDER)
    g = c.new_page()

    def worker(route):  # an init script does not reach a worker, so its file gets the same lines first
        answer = route.fetch()
        route.fulfill(status=200, content_type="text/javascript", body=OLDER + answer.text())

    g.route("**/*", lambda r: r.continue_() if r.request.url.startswith((base, "data:", "blob:")) else r.abort())
    g.route("**/pdfjs/*worker*", worker)
    g.on("console", lambda m: said.append(m.text[:220]) if m.type in ("warning", "error") and "ERR_FAILED" not in m.text and "Failed to load resource" not in m.text else None)
    g.on("pageerror", lambda e: said.append("ERROR " + str(e)[:220]))
    g.goto(f"{base}/cv/", wait_until="load")
    g.wait_for_selector(".cv-page canvas", timeout=30000)
    g.wait_for_timeout(2500)
    pages = g.locator(".cv-page")
    for i in range(min(3, pages.count())):  # a page of the CV is drawn when it comes near
        pages.nth(i).scroll_into_view_if_needed()
        g.wait_for_timeout(1500)
    if len(sys.argv) > 2:
        g.locator(".cv-page").nth(1).screenshot(path=sys.argv[2])
    print("Chromium", b.version, "with the newest functions taken away;", pages.count(), "pages of the CV")
    b.close()
# PDF.js says this of a letter's own small program that it leaves out; the letter is drawn. The other is the browser's note about a style that waits
said = [t for t in said if "TT: undefined function" not in t and "preloaded using link preload" not in t]
for t in dict.fromkeys(said):
    print("FAULT", t)
print("FAIL" if said else "PASS", len(said), "warnings")
sys.exit(1 if said else 0)
