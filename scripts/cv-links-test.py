"""Presses every link of the CV with a real mouse and refuses one that does not answer.

    python scripts/cv-links-test.py http://127.0.0.1:4321

The CV is a PDF drawn on the page: a picture, its selectable words over it, and its links. When the words lie over a link, nobody can press it."""
import sys

from playwright.sync_api import sync_playwright

BASE = sys.argv[1].rstrip("/")
LOOKS = [a for a in sys.argv[2:] if a.isalpha()] or ["site"]
bad = 0
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
    page = b.new_context(viewport={"width": 1486, "height": 963}).new_page()
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith((BASE, "data:", "blob:")) else r.abort())
    for look in LOOKS:
        page.goto(f"{BASE}/cv/?look={look}", wait_until="networkidle")
        page.wait_for_timeout(1500)
        page.evaluate("""() => { window.__hit = null; document.addEventListener('click', (e) => { const a = e.target.closest('a'); window.__hit = a ? a.href : 'nothing: ' + e.target.tagName; e.preventDefault(); }, true); }""")
        links = page.locator("a.cv-page-link")
        dead = []
        for i in range(links.count()):
            a = links.nth(i)
            a.scroll_into_view_if_needed()
            page.wait_for_timeout(60)
            box = a.bounding_box()
            page.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
            got, want = page.evaluate("window.__hit"), a.evaluate("(e) => e.href")
            if got != want:
                dead.append(f"{a.get_attribute('aria-label') or want} -> {got}")
        bad += len(dead)
        print(f"{look:10} {links.count()} links, {len(dead)} do not answer", *dead[:4], sep="\n    ", flush=True)
    b.close()
print("PASS" if not bad else f"{bad} faults")
sys.exit(1 if bad else 0)
