"""Edsizer v23.6.1 dependency-free release smoke checks.
Run: python3 tests/verify_source.py
"""
from collections import Counter
from pathlib import Path
from html.parser import HTMLParser
import json, re, shutil, subprocess, sys

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / "index.html").read_text(encoding="utf-8")
JS = (ROOT / "assets/js/app.js").read_text(encoding="utf-8")
SW = (ROOT / "sw.js").read_text(encoding="utf-8")

class Parser(HTMLParser):
    def __init__(self):
        super().__init__(); self.ids=[]; self.tags=[]
    def handle_starttag(self, tag, attrs):
        data=dict(attrs); self.tags.append((tag,data))
        if "id" in data: self.ids.append(data["id"])

parser=Parser(); parser.feed(HTML); parser.close()
counts=Counter(parser.ids)
duplicates=[key for key,count in counts.items() if count>1]
assert not duplicates, f"Duplicate HTML IDs: {duplicates}"
ids=set(parser.ids)
refs=set(re.findall(r'\$\("([^"\n]+)"\)', JS))
missing=sorted(refs-ids)
assert not missing, f"Missing literal DOM references: {missing}"
required_pages=["home-page","templates-page","features-page","editor-page","icon-studio-page","store-studio-page","iconpark-page","batch-page","projects-page","integrations-page","privacy-page","terms-page","licenses-page","help-page","contact-page"]
assert all(f'id="{page}"' in HTML for page in required_pages), "One or more required workspaces/legal pages are missing"
assert 'class="mobile-workspace-drawer"' in HTML and 'class="mobile-bottom-nav"' not in HTML
assert 'id="mobile-more-menu"' not in HTML
for tag,attrs in parser.tags:
    for key in ("src","href"):
        value=attrs.get(key,"")
        if not value or value.startswith(("#","https://","http://","mailto:","tel:","data:","javascript:")):
            continue
        local=(ROOT/value.split("?",1)[0].split("#",1)[0]).resolve()
        assert local.is_file(), f"Broken local {key} reference in <{tag}>: {value}"
assert 'id="home-page"' in HTML and 'id="editor-page"' in HTML
assert 'id="icon-studio-page"' in HTML and 'id="is-canvas"' in HTML
icon_js=(ROOT/'assets/js/icon-studio.js').read_text(encoding='utf-8')
assert 'URL.createObjectURL(file)' in icon_js and 'candidates.push(dataUrl)' in icon_js, 'Mobile image decode fallback missing'
assert 'imageDataUrl:dataUrl' in icon_js and 'The selected file contains no readable image pixels.' in icon_js, 'Imported image persistence/validation missing'
assert 'id="is-export-bundle"' in HTML and 'id="is-validation"' in HTML
assert 'icon-studio.css?v=24.2.0-workspace-ux' in HTML and 'icon-studio.js?v=24.5.0-icon-project-autosave' in HTML
assert 'edsizer-shell-v24-5-0-home-project-features' in SW and 'icon-studio.js?v=24.5.0-icon-project-autosave' in SW, 'Service worker must invalidate stale editor assets'
assert 'id="icon-panel"' not in HTML and 'id="icon-size"' not in HTML
assert 'id="store-studio-page"' in HTML and 'id="ss-slides"' in HTML and 'id="ss-canvas"' in HTML
assert 'id="ss-view-filmstrip"' in HTML and 'id="ss-view-focus"' in HTML
assert 'id="ss-sync-style"' in HTML and 'id="ss-export-sizes"' in HTML
assert 'id="ss-pip-preview"' in HTML and 'id="ss-save-screen"' in HTML
assert 'data-screen-mode="fit"' in HTML and 'data-title-size="120"' in HTML
assert 'id="ss-rating"' in HTML and 'data-layout="bottom"' in HTML
assert 'id="ss-pattern-swatches"' in HTML and 'data-pattern="waves"' in HTML
assert 'id="ss-tilt"' in HTML and 'value="titanium"' in HTML and 'value="midnight"' in HTML and 'value="clay"' in HTML
assert 'id="ss-add-floating"' in HTML and 'id="ss-floating-list"' in HTML
assert 'id="ss-filmstrip-toggle"' in HTML and 'is-filmstrip' in (ROOT/'assets/css/store-studio.css').read_text(encoding='utf-8')
assert 'floatingCallouts' in JS and 'function renderStoreFloatingList' in JS and 'slide.tilt' in JS
assert 'function drawStorePattern' in JS
assert 'data-layout="hero"' in HTML and 'data-layout="split"' in HTML
assert 'data-theme="clean"' in HTML and 'data-theme="purple"' in HTML
assert 'async function exportStoreAllSizes' in JS
assert 'function syncSelectedSlideStyle' in JS
assert 'apple-69' in JS and 'apple-ipad' in JS and 'play-phone' in JS
assert 'createZIP(entries)' in JS and 'batch-export-manifest.json' in JS
assert 'isInstalledAndroidWrapper' in (ROOT/'assets/js/pwa.js').read_text(encoding='utf-8')
assert 'store-studio-v17' in JS and 'saveStoreStudioProject' in JS
assert 'indexedDB.open("edsizer-studio", 2)' in JS
assert 'id="privacy-page"' in HTML and 'id="terms-page"' in HTML
assert 'safe-area-inset-bottom' in (ROOT/'assets/css/responsive.css').read_text(encoding='utf-8')
assert 'id="mobile-workspace-drawer"' in HTML and 'id="mobile-drawer-trigger"' in HTML
assert 'id="mobile-drawer-backdrop"' in HTML and 'id="mobile-drawer-close"' in HTML
assert 'data-workspace="iconpark"' in HTML and 'id="iconpark-page"' in HTML
assert 'id="header-undo"' in HTML and 'id="header-redo"' in HTML and 'id="header-save"' in HTML
assert 'footer-column' in HTML and 'footer-privacy-badge' in HTML
assert re.search(r'assets/js/app\.js\?v=[^" ]+',HTML)
assert re.search(r'assets/css/store-studio\.css\?v=[^" ]+',HTML)
# V23.6.4 onboarding/runtime regressions.
assert "moreTrigger" not in JS, "Retired moreTrigger reference can break workspace navigation"
assert 'data-intro-slide="0"' in HTML and 'data-intro-slide="1"' in HTML and 'data-intro-slide="2"' in HTML
assert 'id="intro-skip"' in HTML and 'Store Studio' in HTML
assert 'intro-pagination' in HTML and 'intro-actions' in HTML
assert 'onboarding-premium.css?v=24.4.0-desktop-layout' in HTML and 'id="intro-back"' in HTML
assert all(f'data-intro-slide="{i}"' in HTML for i in range(6)), 'All six intro feature slides must be navigable'
assert 'footer-store-references' in HTML and 'store-platform-guides' not in HTML, 'Store publishing references must live in the footer'
assert 'play-game-phone' in HTML and 'play-game-landscape' in HTML and 'play-game-tablet' in HTML, 'Google Play Games presets must be available'
assert 'grid.classList.remove("is-filmstrip")' in JS and 'grid.classList.add("is-focus")' in JS, 'Single-slide focus must switch mutually exclusive view classes'
assert 'grid.classList.add("is-filmstrip")' in JS and 'grid.classList.remove("is-focus")' in JS, 'Filmstrip view must restore its own layout class'
assert 'intro-dashboard-templates.webp' in HTML and 'intro-dashboard-store.webp' in HTML, 'Intro should use supplied real workspace captures where available'
assert 'assets/previews/editor.webp' in HTML and 'assets/previews/projects.webp' in HTML, 'Image Editor and Projects intro cards must use real workspace captures'
assert 'id="premium-page"' not in HTML and 'data-workspace="premium"' not in HTML, 'Retired premium pricing route must not remain in the UI'
assert 'id="features-page"' in HTML and 'Premium design' in HTML, 'Advanced Features directory must explain the included premium-quality design capabilities'
assert 'home-project-preview-dialog' in (ROOT/'assets/js/home-refresh.js').read_text(encoding='utf-8'), 'Recent Projects must support a full preview'
assert 'edsizer:projects-updated' in JS and 'edsizer:projects-updated' in (ROOT/'assets/js/home-refresh.js').read_text(encoding='utf-8'), 'Recent Projects must refresh after local saves'
assert 'storeAutosaveTimer' in JS and 'saveStoreStudioProject({silent:true})' in JS, 'Store Studio changes must autosave locally'
ICON_JS = (ROOT/'assets/js/icon-studio.js').read_text(encoding='utf-8')
assert 'persistIconProject' in ICON_JS and 'restoreIconProject' in ICON_JS and "projectType:'icon'" in ICON_JS, 'Icon Studio projects must autosave and restore locally'
assert 'preview-image-screen' in HTML and 'template-wellness-coach.webp' in HTML, 'Home hero must use actual template artwork in device mockups'
STORE_FORMATS = (ROOT / 'assets/js/store/formats.js').read_text(encoding='utf-8')
assert 'Google Play Games' in STORE_FORMATS and 'play-game-tablet' in STORE_FORMATS, 'Game screenshot presets must be described in the format registry'
assert 'storeCover(ctx,img,0,0,w,h)' in JS and 'if(slide.rating&&!feature)' in JS, 'Feature graphic must use full-bleed artwork without rating overlays'
assert 'intro-dashboard-templates.webp' in SW and 'intro-dashboard-store.webp' in SW, 'Service worker must cache the supplied intro dashboard captures'
INTRO_CSS = (ROOT / "assets/css/polish.css").read_text(encoding="utf-8")
assert "min-height:100dvh" in INTRO_CSS and "safe-area-inset-bottom" in INTRO_CSS
assert "scroll-snap-type:x mandatory" in INTRO_CSS and "min(82vw,340px)" in INTRO_CSS
assert "grid-template-columns:repeat(3,minmax(0,1fr))" in INTRO_CSS
assert "#4f46e5" in INTRO_CSS and "max-width:1180px" in INTRO_CSS
assert (ROOT / "assets/previews/store-studio.svg").is_file()

# Validate all JSON manifests and all CSS brace pairs.
for path in [ROOT/'manifest.json', ROOT/'metadata.json', ROOT/'package.json']:
    json.loads(path.read_text(encoding='utf-8'))
json.loads((ROOT/'vercel.json').read_text(encoding='utf-8'))
assert (ROOT/'_redirects').is_file() and (ROOT/'.nojekyll').is_file()
assert (ROOT/'.github/workflows/pages.yml').is_file()
assert 'EDSIZER_SITE_URL' in (ROOT/'scripts/build.mjs').read_text(encoding='utf-8')
for path in (ROOT/'assets/css').glob('*.css'):
    source=path.read_text(encoding='utf-8')
    source=re.sub(r'/\*.*?\*/|"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'','',source,flags=re.S)
    assert source.count('{')==source.count('}'), f"Unbalanced CSS braces: {path.name}"
    for raw in re.findall(r'url\((?:\s*[\"\']?)([^\)\"\']+)', path.read_text(encoding='utf-8')):
        value=raw.strip().strip('\"\'')
        if not value or value.startswith(('data:','https://','http://','#')): continue
        target=(path.parent/value.split('?',1)[0]).resolve()
        assert target.is_file(), f"Broken CSS asset reference in {path.name}: {value}"

# Ensure all local precache references exist.
for asset in re.findall(r'"((?:\./)?assets/[^"?]+)(?:\?[^" ]*)?"',SW):
    local=ROOT/asset.removeprefix('./')
    assert local.is_file(), f"Service worker references missing asset: {asset}"

node=shutil.which('node')
if node:
    files=list((ROOT/'assets/js').rglob('*.js'))+[ROOT/'sw.js',ROOT/'server.js']
    for path in files: subprocess.run([node,'--check',str(path)],check=True)
    print(f"JavaScript syntax: PASS ({len(files)} files)")
    zip_module=(ROOT/'assets/js/core/zip-utils.js').resolve().as_uri()
    zip_smoke=f'import {{createZIP,textEntry}} from {json.dumps(zip_module)}; const blob=await createZIP([textEntry("smoke.txt","ok")]); const bytes=new Uint8Array(await blob.arrayBuffer()); if(blob.type!=="application/zip"||bytes[0]!==80||bytes[1]!==75) throw new Error("ZIP signature/type failed"); if(!bytes.some((v,i)=>v===80&&bytes[i+1]===75&&bytes[i+2]===5&&bytes[i+3]===6)) throw new Error("ZIP footer missing");'
    subprocess.run([node,'--input-type=module','-e',zip_smoke],check=True)
    print('ZIP creation smoke test: PASS')
else: print('JavaScript syntax: SKIPPED (Node.js unavailable)')
print(f"HTML parse and unique IDs: PASS ({len(ids)} IDs)")
print(f"Literal DOM reference integrity: PASS ({len(refs)} references)")
icon_js = (ROOT/'assets/js/icon-studio.js').read_text(encoding='utf-8')
icon_css = (ROOT/'assets/css/icon-studio.css').read_text(encoding='utf-8')
assert 'function drawLayer' in icon_js
assert 'layers.forEach(layer=>drawLayer(layer,ctx))' in icon_js, 'Render loop must pass the canvas context, not Array.forEach index'
assert 'layers.forEach(drawLayer)' not in icon_js, 'Unsafe callback reference can pass the array index as canvas context'
assert 'is-export-bundle' in icon_js
assert 'FileReader' in icon_js and 'im.decode()' in icon_js, 'Icon import must read and decode selected files before adding a layer'
assert 'is-upload-trigger' in icon_js and 'is-import-status' in icon_js, 'Visible upload trigger and import feedback are required'
assert 'is-upload-quick' in icon_css and '@media(max-width:760px)' in icon_css, 'Icon Studio responsive controls and layout are missing'
assert '.icon-properties{position:static' in icon_css and 'max-height:none' in icon_css, 'Icon properties must not trap the workspace in an inner scroll container'
assert 'is-canvas-stage{width:100%;height:auto;min-height:0;aspect-ratio:1/1' in icon_css, 'Mobile canvas must remain a stable square workspace'
assert 'Canvas fitted to the available workspace.' in icon_js and "scrollIntoView({behavior:'smooth',block:'nearest'})" not in icon_js, 'Fit action must not force-scroll the editor page'
assert 'Icon Studio references' in HTML and 'is-sources' not in HTML, 'Icon Studio official references belong in the global footer'
assert 'Math.min(x1,x2)' in icon_js and 'Math.abs(x2-x1)' in icon_js, 'Shape tools must support drawing in every drag direction'
print('Dedicated Icon Studio canvas, layers, previews and export wiring: PASS')
print('Store Studio Pro controls, finishes, 3D tilt, callouts and filmstrip wiring: PASS')
print('Local project persistence hooks: PASS')
print('JSON manifests and CSS structure: PASS')
print('Service-worker local asset references: PASS')

# Production output must retain every local document linked by the application.
# The source build intentionally publishes these two policy/reference documents.
for linked_doc in ['DEVICE-MOCKUP-SOURCES.md', 'TEMPLATE-LICENSE-REVIEW.md']:
    assert (ROOT / linked_doc).is_file(), f'Missing source policy document: {linked_doc}'
    assert linked_doc in (ROOT / 'scripts/build.mjs').read_text(encoding='utf-8'), f'Build does not publish linked document: {linked_doc}'
assert json.loads((ROOT / 'package.json').read_text(encoding='utf-8'))['version'] == '24.5.0', 'Package version is out of sync with v24.5.0 release'

# Node contact endpoint must fail closed when no mail transport is configured.
SERVER = (ROOT / 'server.js').read_text(encoding='utf-8')
assert "res.status(503).json({" in SERVER, 'Node contact endpoint must return an unavailable status without a mail transport'
assert "ok: false" in SERVER and 'Email delivery is not configured on this server.' in SERVER
assert 'New submission from' not in SERVER, 'Contact messages must not be logged as a substitute for delivery'

# V24.0.0 editable campaign template and UX regression checks
APP_JS = (ROOT / 'assets/js/app.js').read_text(encoding='utf-8')
assert APP_JS.count('{id:"') >= 48, 'Expected the expanded 48-template library'
assert 'template-customize' in APP_JS and 'template-favorite' in APP_JS, 'Template card actions are missing'
assert 'templatePhotoAssets' in APP_JS and 'template-wellness-coach.webp' in APP_JS, 'Bundled editable photo templates are missing'
assert len(list((ROOT / 'assets/images').glob('template-*.webp'))) >= 30, 'Template photography pack is incomplete'
for template_id in ['coffee-morning','live-music-night','santorini-travel','spa-beauty','burger-weekend','consultant-profile','grand-opening-scene','workspace-launch','wellness-lifestyle','marketplace-flash-sale','telecom-data-offer']:
    assert f'id:"{template_id}"' in APP_JS, f'Missing new editable template: {template_id}'
assert 'nav-project-save' in HTML and 'drawer-project-save' in HTML, 'Project save action must sit beside Projects on desktop and mobile'
assert 'edsizer-install-prompt' in (ROOT / 'assets/js/pwa.js').read_text(encoding='utf-8'), 'Contextual PWA prompt is missing'
assert 'makeInstallButton' not in (ROOT / 'assets/js/pwa.js').read_text(encoding='utf-8'), 'Persistent install button must be removed'
assert 'edsizer-shell-v24-5-0-home-project-features' in (ROOT / 'sw.js').read_text(encoding='utf-8'), 'Service worker cache version was not bumped'
assert (ROOT / 'assets/images/template-wellness-coach.webp').is_file(), 'Bundled wellness photo is missing'
print('Expanded 48-template gallery, editable campaign designs and bundled photography checks: PASS')

print('Node contact endpoint truthful failure behaviour: PASS')
