"""Dependency-free structural smoke checks for the Edsizer source tree.
Run from the project root with: python tests/verify_source.py
If Node.js is installed, the script also runs `node --check` on app.js.
"""
from collections import Counter
from pathlib import Path
from html.parser import HTMLParser
import re
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]

class DocumentParser(HTMLParser):
    pass

html_path = ROOT / "index.html"
js_path = ROOT / "assets/js/app.js"
css_path = ROOT / "assets/css/style.css"
responsive_path = ROOT / "assets/css/responsive.css"
polish_path = ROOT / "assets/css/polish.css"
html = html_path.read_text(encoding="utf-8")
js = js_path.read_text(encoding="utf-8")
css = css_path.read_text(encoding="utf-8")
responsive = responsive_path.read_text(encoding="utf-8")
polish = polish_path.read_text(encoding="utf-8")

parser = DocumentParser()
parser.feed(html)
parser.close()
ids = re.findall(r'\bid="([^"]+)"', html)
duplicates = [key for key, count in Counter(ids).items() if count > 1]
assert not duplicates, f"Duplicate HTML IDs: {duplicates}"
refs = set(re.findall(r'\$\("([^"]+)"\)', js))
missing = sorted(refs - set(ids))
assert not missing, f"Missing DOM IDs referenced by app.js: {missing}"
assert 'data-workspace="flow"' in html and 'id="flow-page"' in html
assert '<section id="home-page" class="page hub-page">' in html, "Home dashboard must render as the no-JS fallback"
assert '<section id="editor-page" class="page" hidden>' in html, "Editor must not cover the default Home workspace"
assert 'hub-grid-secondary' in html and 'data-go="flow"' in html, "Home must expose the App Flow Builder card"
assert '.mobile-bottom-nav' in responsive and 'position: fixed' in responsive and 'safe-area-inset-bottom' in responsive, "Mobile bottom navigation must be fixed and safe-area aware"
assert all(f'id="{name}-page"' in html for name in ["help", "contact", "privacy", "terms"])
assert 'id="share-app"' in html and 'id="install-app"' in html
assert 'id="contact-form"' in html and 'edsizer23tech@gmail.com' in html
assert "async function exportFlowScreenSet" in js
assert "function renderFlowBuilder" in js
assert "async function runAutosave" in js and "async function checkRecovery" in js
assert 'indexedDB.open("edsizer-studio", 2)' in js
assert 'createObjectStore("projects"' in js
assert 'id="autosave-state"' in html
assert "independently scrollable" in polish and "max-height:38svh" in polish
assert "flow-hotspot-transition" in html
assert "edsizer-shell-v8" in (ROOT / "sw.js").read_text(encoding="utf-8")
assert "assets/css/polish.css?v=8" in html, "Versioned visual stylesheet must bypass stale browser caches"
assert "assets/js/app.js?v=8" in html, "Versioned app script must bypass stale browser caches"
assert "body[data-workspace=\"home\"] .page-heading" in polish
assert ".sidebar { display: none !important; }" in polish
assert ".mobile-bottom-nav { position: fixed" in polish
assert ".hub-card { position: relative" in polish and "background: #fff" in polish

# Basic CSS brace balance after removing comments and quoted strings.
css_without_literals = re.sub(
    r'/\*.*?\*/|"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'',
    "", css, flags=re.S
)
assert css_without_literals.count("{") == css_without_literals.count("}"), "Unbalanced CSS braces"
responsive_without_literals = re.sub(r'/\*.*?\*/|"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'', "", responsive, flags=re.S)
assert responsive_without_literals.count("{") == responsive_without_literals.count("}"), "Unbalanced responsive CSS braces"

polish_without_literals = re.sub(r'/\*.*?\*/|"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'', "", polish, flags=re.S)
assert polish_without_literals.count("{") == polish_without_literals.count("}"), "Unbalanced polish CSS braces"

node = shutil.which("node")
if node:
    subprocess.run([node, "--check", str(js_path)], check=True)
    print("JavaScript syntax: PASS")
else:
    print("JavaScript syntax: SKIPPED (Node.js not installed)")

print(f"HTML parse: PASS; {len(ids)} unique IDs")
print(f"DOM reference check: PASS; {len(refs)} literal references")
print("Flow workspace and export hooks: PASS")
print("Help, legal, contact, share and install surfaces: PASS")
print("Home fallback and dashboard cards: PASS")
print("Mobile navigation layout rules: PASS")
print("Versioned v8 upgrade and stale-cache bypass: PASS")
print("CSS brace balance: PASS")
print("Service worker cache version: PASS")

# Responsive navigation regression checks.
html_text = html
responsive_css = (ROOT / "assets/css/responsive.css").read_text()
app_js = (ROOT / "assets/js/app.js").read_text()
assert 'class="mobile-bottom-nav"' in html_text
assert 'id="mobile-more-menu"' in html_text
assert all(f'data-workspace="{name}"' in html_text for name in ["home", "templates", "mockups", "flow", "editor", "store", "icons", "batch", "projects", "integrations"])
assert "@media (max-width: 860px)" in responsive_css
assert ".sidebar { display: none !important; }" in responsive_css
assert "position: fixed" in responsive_css and "safe-area-inset-bottom" in responsive_css
assert "@media (min-width: 861px)" in responsive_css
assert "mobile-more-trigger" in app_js and "aria-expanded" in app_js
assert "secondaryWorkspace" in app_js
print("Responsive bottom navigation and More menu: PASS")
print("IndexedDB autosave, recovery and schema migration hooks: PASS")
print("Fixed canvas and independent mobile inspector rules: PASS")
