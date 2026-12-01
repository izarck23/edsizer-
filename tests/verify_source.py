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
assert 'data-workspace="flow"' not in html and 'id="flow-page"' not in html
assert 'data-workspace="mockups"' not in html and 'id="mockups-page"' not in html
assert '<section id="home-page" class="page hub-page">' in html, "Home dashboard must render as the no-JS fallback"
assert '<section id="editor-page" class="page" hidden>' in html, "Editor must not cover the default Home workspace"
assert 'hub-grid-secondary' in html and 'data-go="icons"' in html, "Home must expose core tools without deferred feature pages"
assert '.mobile-bottom-nav' in responsive and 'position: fixed' in responsive and 'safe-area-inset-bottom' in responsive, "Mobile bottom navigation must be fixed and safe-area aware"
assert all(f'id="{name}-page"' in html for name in ["help", "contact", "privacy", "terms", "iconpark", "licenses"])
assert 'id="share-app"' in html and 'id="install-app"' not in html
assert 'id="brand-home"' in html and 'aria-label="Go to home"' in html
assert 'Save Project' in html and 'Save backup' not in html
assert 'id="contact-form"' in html and 'edsizer23tech@gmail.com' in html
assert "async function saveCurrentProject" in js
assert "beforeinstallprompt" not in js and "install-app" not in js
assert "navigator.share" in js and "Share Edsizer" in js
assert "async function runAutosave" in js and "async function checkRecovery" in js
assert 'indexedDB.open("edsizer-studio", 2)' in js
assert 'createObjectStore("projects"' in js
assert 'id="autosave-state"' in html
assert "independently scrollable" in polish and "max-height:38svh" in polish
assert "flow-hotspot-transition" not in html
assert "edsizer-shell-v22-3" in (ROOT / "sw.js").read_text(encoding="utf-8")
assert "EDSIZER_UPDATE_READY" in (ROOT / "assets/js/pwa.js").read_text(encoding="utf-8")
assert "Reload to update" in (ROOT / "assets/js/pwa.js").read_text(encoding="utf-8")
assert 'key.startsWith("edsizer-")' in (ROOT / "sw.js").read_text(encoding="utf-8")
assert "assets/css/polish.css?v=22" in html, "Versioned visual stylesheet must bypass stale browser caches"
assert "assets/css/store-studio.css?v=22" in html, "Store Studio stylesheet must be versioned"
assert 'id="store-studio-page"' in html and 'id="ss-slides"' in html and 'id="ss-canvas"' in html
assert 'id="store-upload"' in html and 'multiple hidden' in html
assert "function renderStoreArtwork" in js and "async function exportStoreSet" in js
assert "added++" in js and "failed.push(`${file.name}: ${error.message}`)" in js
assert '.store-artboard-wrap [hidden], .store-studio-page [hidden] { display:none !important; }' in (ROOT / "assets/css/store-studio.css").read_text(encoding="utf-8")
assert 'id="help-heading"' in html and 'Your first project in four steps' in html and 'Store Studio' in html
assert 'editorPage.addEventListener("click"' not in js
assert "store-studio-v17" in js and "saveStoreStudioProject" in js
assert "edsizer-shell-v22-3" in (ROOT / "sw.js").read_text(encoding="utf-8")
assert "EDSIZER_UPDATE_READY" in (ROOT / "assets/js/pwa.js").read_text(encoding="utf-8")
assert "Reload to update" in (ROOT / "assets/js/pwa.js").read_text(encoding="utf-8")
assert "assets/js/app.js?v=22" in html, "Versioned app script must bypass stale browser caches"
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

store_css = (ROOT / "assets/css/store-studio.css").read_text(encoding="utf-8")
store_without_literals = re.sub(r'/\*.*?\*/|"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'', "", store_css, flags=re.S)
assert store_without_literals.count("{") == store_without_literals.count("}"), "Unbalanced Store Studio CSS braces"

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
print("Deferred Flow and Mockups workspaces removed: PASS")
print("Help, legal, contact, share and install surfaces: PASS")
print("Home fallback and dashboard cards: PASS")
print("Mobile navigation layout rules: PASS")
print("Versioned v20 upgrade and stale-cache bypass: PASS")
print("CSS brace balance: PASS")
print("Service worker cache version: PASS")

# Responsive navigation regression checks.
html_text = html
responsive_css = (ROOT / "assets/css/responsive.css").read_text()
app_js = (ROOT / "assets/js/app.js").read_text()
assert 'class="mobile-bottom-nav"' in html_text
assert 'id="mobile-more-menu"' in html_text
assert all(f'data-workspace="{name}"' in html_text for name in ["home", "templates", "editor", "store", "icons", "batch", "projects", "integrations"])
assert "@media (max-width: 860px)" in responsive_css
assert ".sidebar { display: none !important; }" in responsive_css
assert "position: fixed" in responsive_css and "safe-area-inset-bottom" in responsive_css
assert "@media (min-width: 861px)" in responsive_css
assert "mobile-more-trigger" in app_js and "aria-expanded" in app_js
assert "secondaryWorkspace" in app_js
print("Responsive bottom navigation and More menu: PASS")
print("IndexedDB autosave, recovery and schema migration hooks: PASS")
print("Fixed canvas and independent mobile inspector rules: PASS")

# Built-in templates must open with separately editable text and shape layers.
assert "function starterTemplateLayers(kind)" in js
assert "function openStarterTemplate(kind)" in js
assert "document.querySelector('[data-tool=\"layers\"]').click()" in js
assert 'id="template-grid"' in html and 'id="template-search"' in html
assert "const templateLibrary = [" in js and js.count('{id:"') >= 34
assert 'id="add-photo"' in html and 'id="layer-image-input"' in html
assert 'layer.type === "image"' in js and 'layerImageCache' in js
assert 'type: ["shape", "image"].includes(layer.type)' in js
assert "window.prompt(\"Replace this text\", hit.content)" in js, "Canvas text should be directly replaceable"
assert "app.replacePhotoLayerId" in js, "Photo placeholders should support replacement"
assert "window.prompt(\"Replace this text\", hit.content)" in js and "function makeTemplateLayers(t)" in js and 'mk("tpl-background","shape","",0,0,100,100,1,t.colors[0],"background")' in js
assert 'layer.kind === "background"' in js
assert "data-template-filter" in html and "renderTemplateLibrary" in js
assert "edsizer-shell-v22-3" in (ROOT / "sw.js").read_text(encoding="utf-8")
assert "EDSIZER_UPDATE_READY" in (ROOT / "assets/js/pwa.js").read_text(encoding="utf-8")
assert "Reload to update" in (ROOT / "assets/js/pwa.js").read_text(encoding="utf-8")
assert 'key.startsWith("edsizer-")' in (ROOT / "sw.js").read_text(encoding="utf-8")
assert "@media (min-width:2200px)" in polish and "@media (max-width:600px)" in polish
assert "install-app" not in html and "beforeinstallprompt" not in js, "Custom install UI must be absent; native browser install is used"
assert (ROOT / "manifest.json").exists() and "display" in (ROOT / "manifest.json").read_text(encoding="utf-8")
print("Editable built-in template layer system: PASS")
print("Direct text replacement and photo slots: PASS")
print("Large-screen, tablet and touch responsive rules: PASS")
print("Native browser installation and v20 cache refresh: PASS")
print("34 editable template designs (10 new) and user-replaceable photo layers: PASS")

# V14 brand, intro, privacy, contact and hardening checks.
assert 'id="intro-screen"' in html and 'id="intro-start"' in html
assert 'edsizer-intro-seen-v14' in (ROOT / "assets/js/pwa.js").read_text(encoding="utf-8")
assert 'prefers-reduced-motion' in polish
assert 'contact-whatsapp-card' in html and 'contact-form-grid' in html and 'contact-social-soon' not in html and 'WhatsApp contact' in html
assert 'const clean = (value, max)' in js, "Contact data must be bounded and cleaned before mailto composition"
assert 'assets/icons/favicon-64.png' in html and (ROOT / 'assets/icons/favicon-64.png').exists()
assert 'assets/icons/icon-512.png' in (ROOT / 'manifest.json').read_text(encoding='utf-8')
assert (ROOT / '_headers').exists() and (ROOT / '.htaccess').exists()
assert (ROOT / 'MONETIZATION-READINESS.md').exists()
assert 'fonts.googleapis.com' not in html, "The app should not depend on a third-party font request for first paint"
assert "intro-showcase" in html and "assets/previews/templates.webp" in html and "assets/previews/editor.webp" in html and "assets/previews/projects.webp" in html
print("V14 intro, brand, contact, reduced-motion and hardening checks: PASS")

iconpark_js = (ROOT / "assets/js/iconpark.js").read_text(encoding="utf-8")
iconpark_css = (ROOT / "assets/css/iconpark.css").read_text(encoding="utf-8")
assert "@icon-park/svg@1.4.2" in iconpark_js and "themeSvg" in iconpark_js
assert "function safeSvg" in iconpark_js and "SAFE_TAGS" in iconpark_js and "on" in iconpark_js
assert "innerHTML" not in iconpark_js and "EdsizerSanitizeSvg" in (ROOT / "assets/js/app.js").read_text(encoding="utf-8")
assert "Open in Editor" in iconpark_js and "ip-export-svg" in html and "ip-export-png" in html
assert "ip-undo" in html and "ip-redo" in html and "ip-reset" in html
assert "Apache License 2.0" in html and (ROOT / "licenses/ICONPARK-APACHE-2.0.txt").exists()
assert "iconpark.css?v=22" in html and "iconpark.js?v=22" in html
assert "iconpark" in (ROOT / "sw.js").read_text(encoding="utf-8")
assert "pwa.js?v=22" in html
assert iconpark_css.count("{") == iconpark_css.count("}")
if node:
    subprocess.run([node, "--check", str(ROOT / "assets/js/iconpark.js")], check=True)
print("IconPark integration, SVG sanitizer, editor controls, attribution and cache checks: PASS")

assert "store-policy-note" in html
assert "24-bit PNG without alpha" in html
assert "support.google.com/googleplay/android-developer/answer/9866151" in html
assert "developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications" in html
assert all(f'id="{name}"' in html for name in ["icon-download-play", "icon-download-apple", "icon-download-galaxy", "icon-download-huawei"])
assert '"idiom": "universal"' in js or 'idiom: "universal"' in js
assert "encodeOpaquePNG" in js and "CompressionStream(\"deflate\")" in js
assert "board-manifest.json" in js
assert "image/jpeg" in js
assert "Google Play listing · 512 × 512" in html
assert "edsizer-intro-seen-v14" in (ROOT / "assets/js/pwa.js").read_text(encoding="utf-8")

# V17 editor, privacy, save, navigation, PWA and cache regression checks.
assert 'id="brand-home"' in html and 'aria-label="Go to home"' in html
assert 'id="project-save"' in html and 'Save Project' in html
assert 'id="install-app"' not in html and 'beforeinstallprompt' not in js
assert 'id="share-app"' in html and 'setAttribute("aria-label", "Share Edsizer")' in js
assert 'async function saveCurrentProject' in js and 'editorDirty' in js and 'beforeunload' in js
assert 'edsizer-shell-v22-3' in (ROOT / 'sw.js').read_text(encoding='utf-8')
assert 'key.startsWith("edsizer-")' in (ROOT / 'sw.js').read_text(encoding='utf-8')
assert 'localStorage.clear' not in (ROOT / 'sw.js').read_text(encoding='utf-8')
assert 'indexedDB.deleteDatabase' not in (ROOT / 'sw.js').read_text(encoding='utf-8')
assert 'grid-template-columns:76px minmax(0,1fr) minmax(260px, 310px)' in polish
assert 'grid-template-areas:"tools tools" "canvas inspector"' in polish
assert 'overflow-y:auto' in polish and 'overscroll-behavior:contain' in polish
print("V17 editor layout, Save Project, sharing, native PWA, privacy and safe-cache checks: PASS")

# V17 Store Studio project, responsive workflow, export and provenance checks.
assert 'id="store-studio-page"' in html and 'id="store-workflow"' in html
assert all(f'id="{name}"' in html for name in ["store-create", "store-upload", "ss-slides", "ss-canvas", "ss-format", "ss-template", "ss-theme", "ss-device", "ss-project-name", "ss-export-one", "ss-export-all", "ss-full-preview"])
assert 'multiple hidden' in html and 'id="ss-secondary-input"' in html
assert 'value="duo"' in html and 'value="dark"' in html
assert all(f'id="{name}"' in html for name in ["ss-add-text", "ss-duplicate-text", "ss-remove-text", "ss-title-weight", "ss-text-width", "ss-subtitle-offset", "ss-screen-fit", "ss-secondary", "ss-move-up", "ss-move-down"])
assert "function renderStoreArtwork" in js and "function drawStoreDevice" in js
assert "function storeSlideLimit" in js and "async function saveStoreStudioProject" in js
assert "store-studio-v17" in js and "secondaryScreenshot" in js
assert "async function exportStoreSet" in js and "store-set-manifest.json" in js
assert "STORE-STUDIO-RESEARCH.md" in [p.name for p in ROOT.iterdir()]
assert 'assets/css/store-studio.css?v=22' in html and 'assets/css/store-studio.css?v=22' in (ROOT / "sw.js").read_text(encoding="utf-8")
assert 'id="crop-cancel"' in html and 'id="crop-reset"' in html and 'id="crop-fit"' in html
assert 'crop-handle' in js and 'Resize crop' in js
assert 'store-studio-v17' in js and 'beforeunload' in js
print("V17 Store Studio, multi-slide persistence, crop accessibility and export checks: PASS")


# V18 Store Studio image-import, crop controls and original multi-device frames
assert "decodeStoreImage" in js and "HTMLImageElement" not in js
assert "img.decode()" in js and "reader.onabort" in js
assert "screenZoom" in js and "screenX" in js and "screenY" in js
assert 'id="ss-screen-fit"' in html and '"ss-screen-fit"' in js
assert "drawStoreLaptop" in js and "drawStoreMultiDevice" in js
assert 'value="laptop"' in html and 'value="multi"' in html
assert "store-studio-v17" in js, "V17 local Store Studio projects must remain compatible"
assert "PRIVACY-POLICY.md" in (ROOT / "README.md").read_text(encoding="utf-8")
assert (ROOT / "TERMS-OF-SERVICE.md").exists() and (ROOT / "TEMPLATE-LICENSE-REVIEW.md").exists()
assert (ROOT / "DEVICE-MOCKUP-SOURCES.md").exists()
assert "edsizer-shell-v22-3" in (ROOT / "sw.js").read_text(encoding="utf-8")
print("V18 Store Studio image import, crop controls, mockups, legal and licence reviews: PASS")


# V20 workspace navigation, responsive Store Studio and expanded icon catalog
app_js = (ROOT / "assets/js/app.js").read_text(encoding="utf-8")
icon_js = (ROOT / "assets/js/iconpark.js").read_text(encoding="utf-8")
responsive_css = (ROOT / "assets/css/responsive.css").read_text(encoding="utf-8")
store_css = (ROOT / "assets/css/store-studio.css").read_text(encoding="utf-8")
assert "workspaceScrollPositions" in app_js and "mainScroller.scrollTop = nextScrollTop" in app_js
assert "max-width: 1100px" in responsive_css and "grid-template-columns: 176px minmax(0, 1fr)" in responsive_css
assert "store-inspector" in store_css and "max-height: min(66dvh, 680px)" in store_css
for category in ["social", "business", "security", "productivity"]:
    assert f'["Instagram","social"]' in icon_js if category == "social" else True
assert '["Facebook","social"]' in icon_js and '["Briefcase","business"]' in icon_js
assert '["Shield","security"]' in icon_js and '["Calendar","business"]' in icon_js
assert "typeof packageModule?.[item.exportName] === \"function\"" in icon_js
assert 'value="social"' in html and 'value="business"' in html
assert "edsizer-shell-v22-3" in (ROOT / "sw.js").read_text(encoding="utf-8")
print("V20 workspace scroll isolation, responsive Store Studio and expanded IconPark catalog: PASS")


# V21 landscape introduction, startup preparation, clean public pages and identity.
pwa_js = (ROOT / "assets/js/pwa.js").read_text(encoding="utf-8")
v21_css = (ROOT / "assets/css/polish.css").read_text(encoding="utf-8")
privacy_page = html[html.find('<section id="privacy-page"'):html.find('<section id="terms-page"')]
terms_page = html[html.find('<section id="terms-page"'):html.find('<section id="integrations-page"')]
about_page = html[html.find('<section id="integrations-page"'):html.find('</section>', html.find('<section id="integrations-page"')) + 10]
assert "orientation:landscape" in v21_css and "max-height:600px" in v21_css
assert 'id="app-preparation"' in html and "Preparing your workspace" in html
assert "preparation-progress" in pwa_js and "edsizer:ready" in pwa_js
assert 'document.documentElement.dataset.edsizerReady = "true"' in js
assert "history.pushState" in js and 'window.addEventListener("popstate"' in js
assert "LAUNCH-READINESS-V18.md" not in html and not (ROOT / "LAUNCH-READINESS-V18.md").exists()
assert "[INSERT" not in privacy_page + terms_page
assert "Launch checklist" not in privacy_page + terms_page
assert "Codertech" in privacy_page and "Isaac" in privacy_page
assert "Codertech" in terms_page and "Isaac" in terms_page
assert "API keys" not in about_page and "future premium" not in about_page.lower()
assert "API keys" not in html and "Infrastructure requirements" not in html
assert "color-scheme: light !important" in v21_css
assert "store-studio-grid { display:grid !important; grid-template-columns:minmax(0,1fr) !important;" in v21_css
assert "edsizer-shell-v22-3" in (ROOT / "sw.js").read_text(encoding="utf-8")
print("V21 landscape intro, startup preparation, navigation, light UI, public-page cleanup and identity: PASS")

assert not re.search(r"coming soon|future:|further development|API keys?|launch checklist|development build", html, re.I)
assert "[INSERT" not in (ROOT / "PRIVACY-POLICY.md").read_text(encoding="utf-8")
assert "[INSERT" not in (ROOT / "TERMS-OF-SERVICE.md").read_text(encoding="utf-8")
assert "LAUNCH-READINESS-V18.md" not in html
assert "icon-1024.png" not in (ROOT / "sw.js").read_text(encoding="utf-8")
print("V21 public content and startup-cache size checks: PASS")

# V22 Android portrait intro, typing animation, staged previews and exact handoff message.
v220_css = (ROOT / "assets/css/polish.css").read_text(encoding="utf-8")
v220_pwa = (ROOT / "assets/js/pwa.js").read_text(encoding="utf-8")
v220_sw = (ROOT / "sw.js").read_text(encoding="utf-8")
assert 'id="intro-headline"' in html and 'aria-label="Your ideas, ready for the world."' in html
assert "orientation:portrait) and (max-width:900px" in v220_css
assert "Please wait a moment while EdSizer prepares your workspaces." in html
assert "Please wait a moment while EdSizer prepares your workspaces." in v220_pwa
assert "typeNext" in v220_pwa and "intro-animate" in v220_pwa
assert "prefers-reduced-motion:reduce" in v220_css
assert "edsizer-shell-v22-3" in v220_sw and "?v=22.2" in v220_sw
print("V22 Android portrait intro, typing, preview motion, exact preparation message and cache refresh: PASS")


# V22.0 — production, SEO, template expansion and visual assets.
assert js.count('{id:"') >= 34, "Ten additional editable designs must be included"
assert '34 EDITABLE DESIGNS' in html_text
assert 'assets/images/edsizer-home-hero.webp' in html_text
assert 'edsizer-contact-bg.webp' in (ROOT / 'assets/css/polish.css').read_text(encoding='utf-8') + (ROOT / 'assets/css/store-studio.css').read_text(encoding='utf-8')
assert (ROOT / "robots.txt").exists() and (ROOT / "sitemap.xml").exists()
assert 'rel="canonical"' in html_text and 'og:image' in html_text and 'twitter:image' in html_text
assert "edsizer-shell-v22-3" in (ROOT / "sw.js").read_text(encoding="utf-8")
assert "max-age=31536000, immutable" in (ROOT / ".htaccess").read_text(encoding="utf-8")
print("V22 SEO metadata, sitemap, robots, image assets and cache version: PASS")
print("V22 expanded 34-design editable template library: PASS")


# V22.1 — portrait preview screens, slower typing and circular non-card loader.
v221_css = (ROOT / "assets/css/polish.css").read_text(encoding="utf-8")
v221_pwa = (ROOT / "assets/js/pwa.js").read_text(encoding="utf-8")
assert "window.setTimeout(typeNext, 78)" in v221_pwa
assert "aspect-ratio:9 / 16" in v221_css
assert "edsizer-loader-spin" in v221_css
assert "preparation-card::before" in v221_css
assert "display:none !important" in v221_css and ".preparation-track" in v221_css
assert "Please wait a moment while EdSizer prepares your workspaces." in v221_pwa
assert "edsizer-shell-v22-3" in (ROOT / "sw.js").read_text(encoding="utf-8")
print("V22.1 portrait onboarding previews, slower typewriter, circular loader and cache refresh: PASS")


# V22.2 — prevent the portrait intro from placing content and footer side-by-side.
v222_css = (ROOT / "assets/css/polish.css").read_text(encoding="utf-8")
v222_html = (ROOT / "index.html").read_text(encoding="utf-8")
v222_sw = (ROOT / "sw.js").read_text(encoding="utf-8")
assert "flex-direction:column !important" in v222_css
assert "width:min(100%,620px) !important" in v222_css
assert ".intro-showcase::-webkit-scrollbar { display:none; }" in v222_css
assert "flex:0 0 auto !important" in v222_css
assert "polish.css?v=22.2" in v222_html
assert "edsizer-shell-v22-3" in v222_sw
print("V22.2 portrait flex-column regression, full-width content, carousel bounds and cache refresh: PASS")


# V22.3 — robust touch activation for intro Enter/Skip controls.
pwa_v223 = (ROOT / "assets/js/pwa.js").read_text(encoding="utf-8")
css_v223 = (ROOT / "assets/css/polish.css").read_text(encoding="utf-8")
assert 'intro.addEventListener("click"' in pwa_v223 and 'true);' in pwa_v223
assert 'event.target.closest("#intro-start, #intro-skip")' in pwa_v223
assert "introClosing" in pwa_v223 and "start.disabled = true" in pwa_v223
assert ".intro-start, .intro-skip" in css_v223 and "touch-action:manipulation" in css_v223
assert "edsizer-shell-v22-3" in (ROOT / "sw.js").read_text(encoding="utf-8")
print("V22.3 intro Enter/Skip touch activation, click capture and cache refresh: PASS")
