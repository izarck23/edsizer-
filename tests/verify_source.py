"""Dependency-free structural smoke checks for the Edsizer source tree.
Run from the project root with: python tests/verify_source.py
If Node.js is installed, the script also runs `node --check` on app.js.
"""
from collections import Counter
from pathlib import Path
from html.parser import HTMLParser
import re
import json
import xml.etree.ElementTree as ET
import shutil
import subprocess
import tempfile
import zipfile
import zlib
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
assert "edsizer-shell-v23-5" in (ROOT / "sw.js").read_text(encoding="utf-8")
assert 'type="module" src="assets/js/app.js?v=23.5.3-r11"' in html, "Application entry must load as a native ES module"
core_canvas = ROOT / "assets/js/core/canvas-utils.js"
assert core_canvas.is_file(), "Core canvas utility module must exist"
assert 'from "./core/canvas-utils.js?v=23.5.3"' in js, "App entry must import the extracted core canvas module"
assert "./assets/js/core/canvas-utils.js?v=23.5.3" in (ROOT / "sw.js").read_text(encoding="utf-8"), "New module must be precached for offline use"
assert "EDSIZER_UPDATE_READY" in (ROOT / "assets/js/pwa.js").read_text(encoding="utf-8")
assert "Reload to update" in (ROOT / "assets/js/pwa.js").read_text(encoding="utf-8")
assert 'key.startsWith("edsizer-")' in (ROOT / "sw.js").read_text(encoding="utf-8")
assert "assets/css/polish.css?v=23.5" in html, "Versioned visual stylesheet must bypass stale browser caches"
assert "assets/css/store-studio.css?v=23.5" in html, "Store Studio stylesheet must be versioned"
assert 'id="store-studio-page"' in html and 'id="ss-slides"' in html and 'id="ss-canvas"' in html
assert 'id="store-upload"' in html and 'multiple hidden' in html
assert "function renderStoreArtwork" in js and "async function exportStoreSet" in js
assert "added++" in js and "failed.push(`${file.name}: ${error.message}`)" in js
assert '.store-artboard-wrap [hidden], .store-studio-page [hidden] { display:none !important; }' in (ROOT / "assets/css/store-studio.css").read_text(encoding="utf-8")
assert 'id="help-heading"' in html and 'Your first project in four steps' in html and 'Store Studio' in html
assert 'editorPage.addEventListener("click"' not in js
assert "store-studio-v17" in js and "saveStoreStudioProject" in js
assert "edsizer-shell-v23-5" in (ROOT / "sw.js").read_text(encoding="utf-8")
assert "EDSIZER_UPDATE_READY" in (ROOT / "assets/js/pwa.js").read_text(encoding="utf-8")
assert "Reload to update" in (ROOT / "assets/js/pwa.js").read_text(encoding="utf-8")
assert "assets/js/app.js?v=23.5" in html, "Versioned app script must bypass stale browser caches"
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
    subprocess.run([node, "--check", str(core_canvas)], check=True)
    file_utils = ROOT / "assets/js/core/file-utils.js"
    assert file_utils.is_file(), "Shared file utility module must exist"
    subprocess.run([node, "--check", str(file_utils)], check=True)
    module_url = core_canvas.resolve().as_uri() + "?v=23.5.3"
    module_smoke = "import * as m from " + json.dumps(module_url) + ";\n" + "\n".join([
        'const expected = ["createCanvas", "cloneCanvas", "drawFit", "roundedPath", "wrapText"];',
        'if (expected.some((name) => typeof m[name] !== "function")) throw new Error("Core canvas exports are incomplete");',
        'let calls = [];',
        'const ctx = { beginPath(){calls.push("begin");}, moveTo(){}, arcTo(){}, closePath(){calls.push("close");}, save(){}, rect(){}, clip(){}, restore(){}, drawImage(){calls.push("draw");} };',
        'm.roundedPath(ctx, 0, 0, 20, 10, 4);',
        'if (calls.join(",") !== "begin,close") throw new Error("roundedPath smoke test failed");',
        'm.drawFit(ctx, {width:10,height:10}, 0, 0, 20, 10, "contain");',
        'if (!calls.includes("draw")) throw new Error("drawFit smoke test failed");',
        'let created = null;',
        'globalThis.document = { createElement(tag){ if(tag !== "canvas") throw new Error("Unexpected element"); created = { width:0, height:0, getContext(){return {drawImage(){calls.push("clone");}}; } }; return created; } };',
        'const canvas = m.createCanvas(12, 8);',
        'if (canvas.width !== 12 || canvas.height !== 8) throw new Error("createCanvas smoke test failed");',
        'm.cloneCanvas(canvas);',
        'if (!calls.includes("clone")) throw new Error("cloneCanvas smoke test failed");',
        'let lines = [];',
        'm.wrapText({measureText(text){return {width:text.length};},fillText(text){lines.push(text);}}, "hello world", 0, 0, 5, 1);',
        'if (lines.length !== 2) throw new Error("wrapText smoke test failed");'
    ])
    subprocess.run([node, "--input-type=module", "-e", module_smoke], check=True)
    file_utils_url = file_utils.resolve().as_uri() + "?v=23.5.3"
    file_utils_smoke = "import * as u from " + json.dumps(file_utils_url) + ";\n" + "\n".join([
        'if (u.safeName("My image!.png") !== "My-image--png") throw new Error("safeName smoke test failed");',
        'if (u.fileExtension("image/jpeg") !== "jpg" || u.fileExtension("unknown") !== "png") throw new Error("fileExtension smoke test failed");',
        'for (const name of ["download", "toBlob"]) if (typeof u[name] !== "function") throw new Error(name + " export missing");'
    ])
    subprocess.run([node, "--input-type=module", "-e", file_utils_smoke], check=True)
    print("JavaScript syntax and core module import: PASS")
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
assert 'layer.type === "image"' in (ROOT / 'assets/js/editor/layer-renderer.js').read_text(encoding='utf-8') and 'layerImageCache' in js
assert 'type: ["shape", "image"].includes(layer.type)' in js
assert "window.prompt(\"Replace this text\", hit.content)" in js, "Canvas text should be directly replaceable"
assert "app.replacePhotoLayerId" in js, "Photo placeholders should support replacement"
assert "window.prompt(\"Replace this text\", hit.content)" in js and "function makeTemplateLayers(t)" in js and 'mk("tpl-background","shape","",0,0,100,100,1,t.colors[0],"background")' in js
assert 'layer.kind === "background"' in (ROOT / 'assets/js/editor/layer-renderer.js').read_text(encoding='utf-8')
assert "data-template-filter" in html and "renderTemplateLibrary" in js
assert "edsizer-shell-v23-5" in (ROOT / "sw.js").read_text(encoding="utf-8")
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
assert "intro-showcase" in html and "assets/previews/templates.webp" in html and "assets/previews/editor.webp" in html and "assets/previews/projects-showcase.svg" in html
assert (ROOT / "assets/previews/projects.webp").is_file(), "Original Projects preview asset must remain preserved"
assert "ILLUSTRATIVE SAMPLE CONTENT" in (ROOT / "assets/previews/projects-showcase.svg").read_text(encoding="utf-8")
assert 'src="assets/previews/templates.webp"' in html and 'loading="eager"' in html[html.index('src="assets/previews/templates.webp"')-80:html.index('src="assets/previews/templates.webp"')]
assert 'src="assets/previews/editor.webp"' in html and 'loading="lazy"' in html[html.index('src="assets/previews/editor.webp"')-80:html.index('src="assets/previews/editor.webp"')]
assert 'src="assets/previews/projects-showcase.svg"' in html and 'loading="lazy"' in html[html.index('src="assets/previews/projects-showcase.svg"')-80:html.index('src="assets/previews/projects-showcase.svg"')]
assert "assets/previews/projects.webp" not in (ROOT / "sw.js").read_text(encoding="utf-8"), "Unused legacy Projects preview should not be precached"
assert "rgba(243,247,243,.98)" in polish and "backdrop-filter:none" in polish
ET.parse(ROOT / "assets/previews/projects-showcase.svg")
assert html.count('id="contact-page"') == 1
mail_targets = set(re.findall(r'href="mailto:([^"?]+)', html))
assert mail_targets == {"edsizer23tech@gmail.com"}, f"Unexpected contact email links: {mail_targets}"
assert 'fetch("contact.php"' in js, "Contact form must submit to the server endpoint"
assert 'result.ok !== true' in js and 'Your message was not submitted.' in js, "Contact submission must report real server errors"
assert 'action="contact.php"' in html and 'contact-status"' in html
assert (ROOT / "contact.php").is_file(), "Contact endpoint must be included in the hosting package"
contact_php = (ROOT / "contact.php").read_text(encoding="utf-8")
assert "edsizer23tech@gmail.com" in contact_php and "mail(" in contact_php
assert "FILTER_VALIDATE_EMAIL" in contact_php and "flock(" in contact_php, "Contact endpoint must validate email and rate-limit submissions"
assert "mailto:edsizer23tech@gmail.com" not in js, "Contact form must not pretend to submit via mailto"
if shutil.which("php"):
    subprocess.run(["php", "-l", str(ROOT / "contact.php")], check=True, capture_output=True, text=True)
    print("Contact PHP endpoint syntax: PASS")
else:
    print("Contact PHP endpoint syntax: SKIPPED (PHP not installed)")
print("V14 intro, brand, contact, reduced-motion and hardening checks: PASS")

iconpark_js = (ROOT / "assets/js/iconpark.js").read_text(encoding="utf-8")
iconpark_css = (ROOT / "assets/css/iconpark.css").read_text(encoding="utf-8")
assert "@icon-park/svg@1.4.2" in iconpark_js and "themeSvg" in iconpark_js
assert "function safeSvg" in iconpark_js and "SAFE_TAGS" in iconpark_js and "on" in iconpark_js
assert "innerHTML" not in iconpark_js and "EdsizerSanitizeSvg" in (ROOT / "assets/js/app.js").read_text(encoding="utf-8")
assert "Open in Editor" in iconpark_js and "ip-export-svg" in html and "ip-export-png" in html
assert "ip-undo" in html and "ip-redo" in html and "ip-reset" in html
assert "Apache License 2.0" in html and (ROOT / "licenses/ICONPARK-APACHE-2.0.txt").exists()
assert "iconpark.css?v=23.5" in html and "iconpark.js?v=23.5" in html
assert "iconpark" in (ROOT / "sw.js").read_text(encoding="utf-8")
assert "pwa.js?v=23.5" in html
assert iconpark_css.count("{") == iconpark_css.count("}")
if node:
    subprocess.run([node, "--check", str(ROOT / "assets/js/iconpark.js")], check=True)
assert 'scale(${contentScale * sx},${contentScale * sy})' in iconpark_js, "IconPark export must use the in-scope calculated contentScale"
assert 'scale * contentScale' not in iconpark_js, "IconPark export must not reference the undefined scale variable"
assert 'document.body.append(a)' in iconpark_js and 'URL.revokeObjectURL(url), 30000' in iconpark_js, "Downloads must be attached and retain object URLs long enough for mobile browsers"
assert 'Choose an icon before exporting.' in iconpark_js
if node:
    transform_match = re.search(r'group\.setAttribute\("transform", `([^`]+)`\);', iconpark_js)
    assert transform_match, "IconPark export transform expression must exist"
    transform_expr = transform_match.group(1)
    transform_test = "const build=new Function(\"contentScale,sx,sy,rotation,shiftX,shiftY\",\"return `" + transform_expr + "`;\");\n" + "const result=build(.92,-1,1,45,1.5,-1.5);\n" + "if(!result.includes(\"scale(-0.92,0.92)\"))throw new Error(\"export transform did not apply scale/flip values: \"+result);\n" + "if(!result.includes(\"rotate(45)\"))throw new Error(\"export rotation missing: \"+result);"
    subprocess.run([node, "-e", transform_test], check=True)
assert 'iconpark.js?v=23.5.3-r12' in html and 'edsizer-shell-v23-5-3-r12' in (ROOT / 'sw.js').read_text(encoding='utf-8')
print("IconPark export transform, mobile download lifecycle and cache refresh regression: PASS")
print("IconPark integration, SVG sanitizer, editor controls, attribution and cache checks: PASS")

assert "store-policy-note" in html
assert "24-bit PNG without alpha" in html
assert "support.google.com/googleplay/android-developer/answer/9866151" in html
assert "developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications" in html
assert all(f'id="{name}"' in html for name in ["icon-download-play", "icon-download-apple", "icon-download-galaxy", "icon-download-huawei"])
assert '"idiom": "universal"' in js or 'idiom: "universal"' in js
assert "encodeOpaquePNG" in js and "CompressionStream(\"deflate\")" in (ROOT / "assets/js/export/image-exports.js").read_text(encoding="utf-8")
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
assert 'edsizer-shell-v23-5' in (ROOT / 'sw.js').read_text(encoding='utf-8')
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
assert "export function storeSlideLimit" in (ROOT / "assets/js/store/formats.js").read_text(encoding="utf-8") and "async function saveStoreStudioProject" in js
assert "store-studio-v17" in js and "secondaryScreenshot" in js
assert "async function exportStoreSet" in js and "store-set-manifest.json" in js
assert "Google Play recommends 4+ high-resolution screenshots" in js
assert "https://developer.huawei.com/consumer/en/doc/agc-release_app" in html
assert "huawei-landscape" in html and "apple-18-pro-max" in html and "play-tablet-landscape" in html
assert "STORE-STUDIO-RESEARCH.md" in [p.name for p in ROOT.iterdir()]
assert 'assets/css/store-studio.css?v=23.5' in html and 'assets/css/store-studio.css?v=23.5' in (ROOT / "sw.js").read_text(encoding="utf-8")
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
assert "edsizer-shell-v23-5" in (ROOT / "sw.js").read_text(encoding="utf-8")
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
assert "edsizer-shell-v23-5" in (ROOT / "sw.js").read_text(encoding="utf-8")
print("V20 workspace scroll isolation, responsive Store Studio and expanded IconPark catalog: PASS")


# V21 landscape introduction, startup preparation, clean public pages and identity.
pwa_js = (ROOT / "assets/js/pwa.js").read_text(encoding="utf-8")
v21_css = (ROOT / "assets/css/polish.css").read_text(encoding="utf-8")
privacy_page = html[html.find('<section id="privacy-page"'):html.find('<section id="terms-page"')]
terms_page = html[html.find('<section id="terms-page"'):html.find('<section id="integrations-page"')]
about_page = html[html.find('<section id="integrations-page"'):html.find('</section>', html.find('<section id="integrations-page"')) + 10]
assert "orientation:landscape" in v21_css and "max-height:600px" in v21_css
assert 'id="app-preparation"' in html and "Preparing your workspace" in html
assert "intro.hidden = true" in pwa_js and "edsizer:intro-dismissed" in pwa_js
assert "beforeinstallprompt" in pwa_js and "appinstalled" in pwa_js
assert "edsizer-install-cta" in pwa_js and "edsizer:ready" not in pwa_js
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
assert "edsizer-shell-v23-5" in (ROOT / "sw.js").read_text(encoding="utf-8")
print("V21 landscape intro, navigation, light UI, public-page cleanup and identity: PASS")
print("V23.5.2 synchronous intro dismissal and browser PWA install affordance: PASS")

assert not re.search(r"coming soon|future:|further development|API keys?|launch checklist|development build", html, re.I)
assert "[INSERT" not in (ROOT / "PRIVACY-POLICY.md").read_text(encoding="utf-8")
assert "[INSERT" not in (ROOT / "TERMS-OF-SERVICE.md").read_text(encoding="utf-8")
assert "LAUNCH-READINESS-V18.md" not in html
assert "icon-1024.png" not in (ROOT / "sw.js").read_text(encoding="utf-8")
print("V21 public content and startup-cache size checks: PASS")

# V23.3 stability, Acode compatibility, screenshot rendering and asset refresh.
html_text = (ROOT / "index.html").read_text(encoding="utf-8")
js_text = (ROOT / "assets/js/app.js").read_text(encoding="utf-8")
pwa_text = (ROOT / "assets/js/pwa.js").read_text(encoding="utf-8")
icon_text = (ROOT / "assets/js/iconpark.js").read_text(encoding="utf-8")
sw_text = (ROOT / "sw.js").read_text(encoding="utf-8")
assert "upgrade-insecure-requests" not in html_text, "Do not force Acode localhost previews to HTTPS"
assert "file:" in html_text.split("Content-Security-Policy",1)[1].split(">",1)[0], "Local file preview must be permitted"
assert 'aria-label="Create. Refine. Launch."' in html_text
assert 'intro-logo' not in html_text and 'intro-brand-mark' not in html_text
assert html_text.count('class="intro-shot"') == 3
assert 'loading="eager"' in html_text and 'assets/previews/templates.webp' in html_text
assert 'edsizer-workspace.webp' in html_text
assert 'id="store-upload"' in html_text and '.avif' in html_text
assert 'image/avif' in js_text and 'Store Studio preview render failed' in js_text
assert 'edsizer-startup-error' in pwa_text and 'Reload Edsizer' in pwa_text
assert 'data-go="iconpark"' in html_text
assert 'education' in icon_text and 'development' in icon_text and 'accessibility' in icon_text
for icon in ["google-play-lockup.svg", "app-store-lockup.svg", "apkpure-lockup.svg"]:
    assert (ROOT / "assets/icons" / icon).exists() and icon in sw_text
assert "edsizer-shell-v23-5" in sw_text and "?v=23.5" in sw_text
assert "assets/js/app.js?v=23.5" in html_text
assert (ROOT / "PRIVACY-POLICY.md").exists() and (ROOT / "TERMS-OF-SERVICE.md").exists()
print("V23.3 Acode CSP compatibility, compact intro, 3 product previews, Store Studio import diagnostics, icon library expansion, local platform lockups and cache refresh: PASS")

# Every precached shell resource must exist; one missing URL would reject cache.addAll().
import re as _re
_shell = (ROOT / "sw.js").read_text(encoding="utf-8")
for _asset in _re.findall(r'"\./([^"?]+)(?:\?[^"]*)?"', _shell.split("const APP_SHELL = [",1)[1].split("];",1)[0]):
    assert (ROOT / _asset).is_file(), f"Missing service-worker shell resource: {_asset}"
print("V23.3 service-worker precache integrity: PASS")

# Current release regression checks: cache namespace, accessible dialog closure,
# delegated dashboard navigation, clickable full-slide preview, and connectivity copy.
current_html = (ROOT / "index.html").read_text(encoding="utf-8")
current_js = (ROOT / "assets/js/app.js").read_text(encoding="utf-8")
current_sw = (ROOT / "sw.js").read_text(encoding="utf-8")
assert "edsizer-shell-v23-5" in current_sw
assert "v=23.5" in current_html and "v=23.5" in current_sw
assert 'id="close-dialog"' in current_html and '$("close-dialog").addEventListener("click", closeDialog)' in current_js
assert 'event.target === dialog' in current_js
assert 'document.addEventListener("click", event =>' in current_js and 'event.target.closest("[data-go]")' in current_js
assert "store-listing-thumb" in current_js and "store-slide-zoom" in current_js
assert 'id="edsizer-connectivity"' in current_html and "Offline · local editing and supported exports still work" in current_js
assert "image editor without upload" in current_html and "Google Play screenshot generator" in current_html
assert "edsizer-workspace.webp" in current_html and not (ROOT / "assets/images/edsizer-workspace-v23-3.webp").exists()
print("Current release: modal close, dashboard navigation, zoomable Store Studio listing preview, connectivity disclosure, SEO intent and cache version: PASS")


# V23.5.3 mobile welcome-button and service-worker cache regression checks.
pwa_source = (ROOT / "assets/js/pwa.js").read_text(encoding="utf-8")
sw_source = (ROOT / "sw.js").read_text(encoding="utf-8")
html_source = (ROOT / "index.html").read_text(encoding="utf-8")
assert 'button.addEventListener("click", closeIntro)' in pwa_source
assert 'button.addEventListener("pointerup"' in pwa_source
assert 'button.addEventListener("touchend"' in pwa_source
assert 'intro.style.setProperty("display", "none", "important")' in pwa_source
assert 'edsizer-shell-v23-5-3' in sw_source
assert 'v=23.5.3' in sw_source and 'v=23.5.2' not in sw_source
assert 'v=23.5.3' in html_source
print("V23.5.3 mobile intro activation and cache-version consistency: PASS")


# Refactor checkpoint 02: shared file helpers are imported from a dedicated module.
file_utils = (ROOT / "assets/js/core/file-utils.js").read_text(encoding="utf-8")
app_source = (ROOT / "assets/js/app.js").read_text(encoding="utf-8")
service_worker = (ROOT / "sw.js").read_text(encoding="utf-8")
assert 'from "./core/file-utils.js?v=23.5.3"' in app_source
for helper_name in ("safeName", "fileExtension", "download", "toBlob"):
    assert f"function {helper_name}(" in file_utils
    assert not re.search(rf"^\s*function {helper_name}\(", app_source, re.M)
assert "./assets/js/core/file-utils.js?v=23.5.3" in service_worker
assert "edsizer-shell-v23-5-3-r12" in service_worker
print("Refactor checkpoint 02: extracted shared file utilities and offline precache: PASS")


# Refactor checkpoint 03: colour parsing and convolution are independent editor primitives.
pixel_processing = ROOT / "assets/js/editor/pixel-processing.js"
assert pixel_processing.is_file()
assert 'from "./editor/pixel-processing.js?v=23.5.3"' in app_source
for helper_name in ("hexRGB", "convolve"):
    assert f"function {helper_name}(" in pixel_processing.read_text(encoding="utf-8")
    assert not re.search(rf"^\s*function {helper_name}\(", app_source, re.M)
assert "./assets/js/editor/pixel-processing.js?v=23.5.3" in service_worker
assert "edsizer-shell-v23-5-3-r12" in service_worker
for legacy_history_fn in ("snapshot", "recordHistory", "restoreSnapshot", "mutate"):
    assert not re.search(rf"^\s*function {legacy_history_fn}\(", app_source, re.M), f"{legacy_history_fn} must live in the history module"
assert "historyManager.undo" in app_source and "historyManager.redo" in app_source
if node:
    subprocess.run([node, "--check", str(pixel_processing)], check=True)
    pixel_url = pixel_processing.resolve().as_uri() + "?v=23.5.3"
    pixel_smoke = "import * as p from " + json.dumps(pixel_url) + ";\n" + "\n".join([
        'if (p.hexRGB("#12aBcD").join(",") !== "18,171,205") throw new Error("hexRGB smoke test failed");',
        'let written = null;',
        'const data = new Uint8ClampedArray([10,20,30,255]);',
        'const ctx = {getImageData(){return {data};}, createImageData(){return {data:new Uint8ClampedArray(4)};}, putImageData(value){written=value;}};',
        'p.convolve(ctx, 1, 1, [0,0,0,0,1,0,0,0,0]);',
        'if (!written || written.data.join(",") !== "10,20,30,255") throw new Error("convolve identity-kernel smoke test failed");'
    ])
    subprocess.run([node, "--input-type=module", "-e", pixel_smoke], check=True)
print("Refactor checkpoint 03: extracted pixel-processing primitives and offline precache: PASS")

# Refactor checkpoint 04: editor history manager extraction and offline precache.
history_module = ROOT / "assets/js/editor/history.js"
assert history_module.is_file()
assert 'from "./editor/history.js?v=23.5.3"' in app_source
assert "./assets/js/editor/history.js?v=23.5.3" in service_worker
assert "edsizer-shell-v23-5-3-r12" in service_worker
for legacy_history_fn in ("snapshot", "recordHistory", "restoreSnapshot", "mutate"):
    assert not re.search(rf"^\s*function {legacy_history_fn}\(", app_source, re.M), f"{legacy_history_fn} must live in the history module"
assert "historyManager.undo" in app_source and "historyManager.redo" in app_source
if node:
    subprocess.run([node, "--check", str(history_module)], check=True)
    history_url = history_module.resolve().as_uri() + "?v=23.5.3"
    history_smoke = "import { createHistoryManager } from " + json.dumps(history_url) + ";\n" + "\n".join([
        'const state = {source:{width:100,height:100},adjustments:{brightness:100},style:"none",layers:[{id:"layer-a",value:1}],selectedLayer:"layer-a",history:[],future:[]};',
        'let synced=0, rendered=0, saved=0, updated=0;',
        'const h=createHistoryManager({state,onUpdate(){updated++;},syncControls(){synced++;},scheduleRender(){rendered++;},scheduleAutosave(){saved++;}});',
        'h.mutate(()=>{state.adjustments.brightness=120;state.layers[0].value=2;});',
        'if(state.history.length!==1 || state.adjustments.brightness!==120) throw new Error("history record/mutate failed");',
        'h.undo();',
        'if(state.adjustments.brightness!==100 || state.layers[0].value!==1 || state.future.length!==1) throw new Error("undo restore failed");',
        'h.redo();',
        'if(state.adjustments.brightness!==120 || state.layers[0].value!==2 || state.history.length!==1) throw new Error("redo restore failed");',
        'h.recordHistory(); state.adjustments.brightness=130; h.recordHistory();',
        'if(state.future.length!==0 || updated<3 || synced<3 || rendered<3 || saved<3) throw new Error("history callbacks/redo invalidation failed");',
        'const large={...state,source:{width:3000,height:3000},history:[],future:[]}; const hl=createHistoryManager({state:large,onUpdate(){},syncControls(){},scheduleRender(){},scheduleAutosave(){}}); for(let i=0;i<5;i++) hl.recordHistory(); if(large.history.length!==3) throw new Error("large-image history cap failed");'
    ])
    subprocess.run([node, "--input-type=module", "-e", history_smoke], check=True)
print("Refactor checkpoint 04: extracted editor history manager and offline precache: PASS")

# Refactor checkpoint 05: Store Studio output presets and slide-count rules.
store_formats_module = ROOT / "assets/js/store/formats.js"
assert store_formats_module.is_file()
assert 'from "./store/formats.js?v=23.5.3-r11"' in app_source
assert "./assets/js/store/formats.js?v=23.5.3" in service_worker
assert "edsizer-shell-v23-5-3-r12" in service_worker
if node:
    subprocess.run([node, "--check", str(store_formats_module)], check=True)
    store_formats_url = store_formats_module.resolve().as_uri() + "?v=23.5.3"
    store_formats_smoke = "import { storeFormats, storeSlideLimit, storeSlideMinimum } from " + json.dumps(store_formats_url) + ";\n" + "\n".join([
        'const required={"play-phone":[1080,1920,"portrait"],"play-tablet":[1440,2560,"portrait"],"play-landscape":[1920,1080,"landscape"],"play-tablet-landscape":[2560,1440,"landscape"],"feature":[1024,500,"landscape"],"custom":[1080,1920,"portrait"],"apple-ipad-landscape":[2752,2064,"landscape"],"apple-18-pro-max":[1260,2736,"portrait"],"apple-18-pro-max-landscape":[2736,1260,"landscape"],"apple-air":[1290,2796,"portrait"],"apple-air-landscape":[2796,1290,"landscape"],"apple-18-pro":[1179,2556,"portrait"],"apple-18-pro-landscape":[2556,1179,"landscape"],"apple-ipad-alt":[2048,2732,"portrait"],"huawei":[450,800,"portrait"],"huawei-landscape":[800,450,"landscape"]};',
        'for(const [key,[w,h,o]] of Object.entries(required)){const f=storeFormats[key];if(!f||f.width!==w||f.height!==h||f.orientation!==o)throw new Error("Incorrect store preset: "+key);}',
        'for(const [key,f] of Object.entries(storeFormats)){if(!Number.isInteger(f.width)||!Number.isInteger(f.height)||f.width<=0||f.height<=0)throw new Error("Invalid dimensions: "+key);if(f.orientation!==(f.width>=f.height?"landscape":"portrait"))throw new Error("Orientation mismatch: "+key);if(!Array.isArray(f.exportTypes)||!f.exportTypes.length)throw new Error("Missing export types: "+key);}',
        'if(storeSlideLimit("feature")!==1||storeSlideLimit("apple-69")!==10||storeSlideLimit("huawei")!==8||storeSlideLimit("huawei-landscape")!==8||storeSlideMinimum("huawei")!==3||storeSlideMinimum("play-phone")!==2||storeSlideMinimum("play-tablet")!==4||storeSlideMinimum("play-tablet-landscape")!==4)throw new Error("Slide count guidance mismatch");',
        'if(!storeFormats.custom.note.includes("does not accept arbitrary dimensions"))throw new Error("Custom preset must disclose fixed dimensions");'
    ])
    subprocess.run([node, "--input-type=module", "-e", store_formats_smoke], check=True)
print("Refactor checkpoint 05: Store Studio presets, orientation and slide rules: PASS")

# Refactor checkpoint 06: shared ZIP packaging utilities and archive integrity.
zip_module = ROOT / "assets/js/core/zip-utils.js"
assert zip_module.is_file()
assert 'from "./core/zip-utils.js?v=23.5.3"' in app_source
assert "./assets/js/core/zip-utils.js?v=23.5.3" in service_worker
assert "edsizer-shell-v23-5-3-r12" in service_worker
if node:
    subprocess.run([node, "--check", str(zip_module)], check=True)
    zip_url = zip_module.resolve().as_uri() + "?v=23.5.3"
    zip_smoke = "import { createZIP, textEntry, crc32 } from " + json.dumps(zip_url) + ";\n" + "\n".join([
        'import { writeFileSync } from "node:fs";',
        'const entries=[textEntry("README.txt","Edsizer ZIP smoke test"),{name:"assets/data.bin",blob:new Blob([new Uint8Array([0,1,2,127,128,255])])}];',
        'const archive=await createZIP(entries); const bytes=new Uint8Array(await archive.arrayBuffer());',
        'if(archive.type!=="application/zip"||bytes[0]!==0x50||bytes[1]!==0x4b)throw new Error("ZIP local header missing");',
        'if(crc32(new Uint8Array([49,50,51,52,53,54,55,56,57]))!==0xcbf43926)throw new Error("CRC-32 standard vector failed");',
        'writeFileSync(process.argv[1],bytes);'
    ])
    with tempfile.TemporaryDirectory() as temp_dir:
        archive_path = Path(temp_dir) / "edsizer-smoke.zip"
        subprocess.run([node, "--input-type=module", "-e", zip_smoke, str(archive_path)], check=True)
        with zipfile.ZipFile(archive_path) as archive:
            assert archive.testzip() is None
            assert archive.namelist() == ["README.txt", "assets/data.bin"]
            assert archive.read("README.txt") == b"Edsizer ZIP smoke test"
            assert archive.read("assets/data.bin") == bytes([0,1,2,127,128,255])
print("Refactor checkpoint 06: ZIP packaging module and archive CRC/readback: PASS")

# Refactor checkpoint 07: reusable opaque RGB PNG export.
png_module = ROOT / "assets/js/export/image-exports.js"
assert png_module.is_file()
assert 'from "./export/image-exports.js?v=23.5.3"' in app_source
assert "./assets/js/export/image-exports.js?v=23.5.3" in service_worker
assert "edsizer-shell-v23-5-3-r12" in service_worker
if node:
    subprocess.run([node, "--check", str(png_module)], check=True)
    png_url = png_module.resolve().as_uri() + "?v=23.5.3"
    png_smoke = "import { encodeOpaquePNG } from " + json.dumps(png_url) + ";\n" + "\n".join([
        'import { writeFileSync } from "node:fs";',
        'const pixels=new Uint8ClampedArray([255,0,0,0,0,255,0,128]);',
        'const source={width:2,height:1,getContext(){return {getImageData(){return {data:pixels};}};}};',
        'const blob=await encodeOpaquePNG(source); if(blob.type!=="image/png")throw new Error("PNG MIME mismatch");',
        'writeFileSync(process.argv[1],new Uint8Array(await blob.arrayBuffer()));'
    ])
    with tempfile.TemporaryDirectory() as temp_dir:
        png_path = Path(temp_dir) / "opaque.png"
        subprocess.run([node, "--input-type=module", "-e", png_smoke, str(png_path)], check=True)
        data = png_path.read_bytes()
        assert data[:8] == bytes([137,80,78,71,13,10,26,10])
        offset = 8
        chunks = {}
        while offset < len(data):
            length = int.from_bytes(data[offset:offset+4], "big")
            kind = data[offset+4:offset+8].decode("ascii")
            chunks.setdefault(kind, []).append(data[offset+8:offset+8+length])
            offset += 12 + length
        ihdr = chunks["IHDR"][0]
        assert int.from_bytes(ihdr[0:4], "big") == 2 and int.from_bytes(ihdr[4:8], "big") == 1
        assert ihdr[9] == 2, "PNG must use RGB color type (no alpha channel)"
        raw = zlib.decompress(chunks["IDAT"][0])
        assert raw == bytes([0,255,0,0,0,255,0]), raw
print("Refactor checkpoint 07: opaque RGB PNG export and pixel readback: PASS")

# Refactor checkpoint 08: image-adjustment pipeline extraction.
adjustments_module = ROOT / "assets/js/editor/image-adjustments.js"
assert adjustments_module.is_file()
assert 'from "./editor/image-adjustments.js?v=23.5.3"' in app_source
assert "./assets/js/editor/image-adjustments.js?v=23.5.3" in service_worker
assert "edsizer-shell-v23-5-3-r12" in service_worker
if node:
    subprocess.run([node, "--check", str(adjustments_module)], check=True)
    adjustments_url = adjustments_module.resolve().as_uri() + "?v=23.5.3"
    pixel_url = (ROOT / "assets/js/editor/pixel-processing.js").resolve().as_uri() + "?v=23.5.3"
    adjustments_smoke = "import { createImageAdjuster } from " + json.dumps(adjustments_url) + ";\n" + "import { hexRGB, convolve } from " + json.dumps(pixel_url) + ";\n" + "\n".join([
        'const contexts=[]; function makeCanvas(width,height){const context={_filter:"none",filters:[],set filter(value){this._filter=value;this.filters.push(value);},get filter(){return this._filter;},draws:[],drawImage(...args){this.draws.push(args);},getImageData(){return {data:new Uint8ClampedArray([100,150,200,255])};},putImageData(image){this.written=image.data;},clearRect(){},};contexts.push(context);return {width,height,getContext(){return context;}};}',
        'const state={adjustments:{brightness:120,contrast:110,saturation:90,blur:2,exposure:0,shadows:0,highlights:0,temperature:0,tint:0,vibrance:0,grain:0,sharpen:0,pixelate:0,vignette:0},style:"none",brand:{primary:"#000000",secondary:"#ffffff"}};',
        'const adjust=createImageAdjuster({state,createCanvas:makeCanvas,hexRGB,convolve}); const output=adjust({width:400,height:200},100);',
        'if(output.width!==100||output.height!==50)throw new Error("adjustment scale/dimensions failed");',
        'if(contexts[0].filters[0]!=="brightness(120%) contrast(110%) saturate(90%) blur(0.5px)")throw new Error("CSS filter pipeline changed");',
        'state.style="mono"; const mono=adjust({width:2,height:1}); const gray=contexts.at(-1).written;',
        'if(!gray||gray[0]!==gray[1]||gray[1]!==gray[2]||gray[3]!==255)throw new Error("monochrome pixel pipeline failed");',
        'state.style="edges"; let convolved=0; const edgeAdjust=createImageAdjuster({state,createCanvas:makeCanvas,hexRGB,convolve(){convolved++;}}); edgeAdjust({width:2,height:1}); if(convolved!==1)throw new Error("edge convolution pipeline failed");'
    ])
    subprocess.run([node, "--input-type=module", "-e", adjustments_smoke], check=True)
print("Refactor checkpoint 08: image adjustments, scaling, monochrome and convolution: PASS")

# Refactor checkpoint 09: editable-layer canvas rendering extraction.
layers_module = ROOT / "assets/js/editor/layer-renderer.js"
assert layers_module.is_file()
assert 'from "./editor/layer-renderer.js?v=23.5.3"' in app_source
assert "./assets/js/editor/layer-renderer.js?v=23.5.3" in service_worker
assert "edsizer-shell-v23-5-3-r12" in service_worker
if node:
    subprocess.run([node, "--check", str(layers_module)], check=True)
    layers_url = layers_module.resolve().as_uri() + "?v=23.5.3"
    layers_smoke = "import { createLayerRenderer } from " + json.dumps(layers_url) + ";\n" + "\n".join([
        'const calls=[]; const layers=[{id:"shape",type:"shape",kind:"rectangle",x:10,y:20,width:30,height:40,rotation:0,opacity:100,blend:"source-over",color:"#123456"},{id:"text",type:"text",content:"Hello",size:8,x:0,y:0,width:80,height:20,rotation:0,opacity:100,blend:"source-over",color:"#ffffff"}];',
        'const ctx={save(){calls.push("save");},restore(){calls.push("restore");},translate(){},rotate(){},fillRect(){calls.push("fillRect");},strokeRect(){},beginPath(){},ellipse(){},fill(){calls.push("fill");},set fillStyle(v){},set strokeStyle(v){},set lineWidth(v){},set font(v){},set textBaseline(v){},set globalAlpha(v){},set globalCompositeOperation(v){}};',
        'const renderer=createLayerRenderer({getLayers:()=>layers,imageCache:new Map(),createImage(){throw new Error("unexpected image load");},scheduleRender(){},notify(){},drawFit(){},wrapText(ctx,text){calls.push("text:"+text);},roundedPath(){calls.push("roundedPath");}});',
        'renderer(ctx,200,100); if(!calls.includes("roundedPath")||!calls.includes("fill")||!calls.includes("text:Hello"))throw new Error("shape/text layer rendering failed");',
        'if(calls.filter(x=>x==="save").length!==2||calls.filter(x=>x==="restore").length!==2)throw new Error("layer context isolation failed");'
    ])
    subprocess.run([node, "--input-type=module", "-e", layers_smoke], check=True)
print("Refactor checkpoint 09: editable layer shape/text rendering and context isolation: PASS")
