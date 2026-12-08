/* Edsizer IconPark integration. Official @icon-park/svg package, loaded only when Icon Packs is opened. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const CATALOG = [
    ["Home","interface"],["Search","interface"],["Setting","interface"],["Add","interface"],["Delete","interface"],["Edit","interface"],["Check","interface"],["Close","interface"],["More","interface"],["Menu","interface"],["Filter","interface"],["Refresh","interface"],["Help","interface"],["Info","interface"],["Warning","interface"],
    ["Camera","media"],["Image","media"],["Video","media"],["Music","media"],["Play","media"],["Pause","media"],["Picture","media"],["Album","media"],["Headphones","media"],["Microphone","media"],
    ["User","people"],["People","people"],["Message","people"],["Avatar","people"],["UserBusiness","people"],["Customer","people"],
    ["Folder","files"],["FileText","files"],["Download","files"],["Upload","files"],["FilePdf","files"],["FileWord","files"],["FileExcel","files"],["Zip","files"],["Cloud","files"],["Database","files"],
    ["ShoppingCart","commerce"],["Wallet","commerce"],["Gift","commerce"],["CreditCard","commerce"],["Bank","commerce"],["Shop","commerce"],["Tag","commerce"],["Barcode","commerce"],["Package","commerce"],["ShoppingBag","commerce"],
    ["Map","travel"],["Compass","travel"],["Globe","travel"],["Location","travel"],["Navigation","travel"],
    ["Instagram","social"],["Facebook","social"],["Twitter","social"],["Youtube","social"],["Linkedin","social"],["Pinterest","social"],["TikTok","social"],["Whatsapp","social"],["Telegram","social"],["Discord","social"],["Github","social"],["Dribbble","social"],["Behance","social"],
    ["Briefcase","business"],["Building","business"],["ChartLine","business"],["ChartHistogram","business"],["PieChart","business"],["Presentation","business"],["Calendar","business"],["Clock","business"],["Invoice","business"],["Mail","business"],["Phone","business"],["Megaphone","business"],["Headset","business"],["Handshake","business"],
    ["Lock","security"],["Shield","security"],["Key","security"],["Safe","security"],["Fingerprint","security"],
    ["Link","productivity"],["Copy","productivity"],["Save","productivity"],["Print","productivity"],["Bookmark","productivity"],["List","productivity"],["Task","productivity"],["EditName","productivity"],
    ["Book","education"],["BookOpen","education"],["Notebook","education"],["GraduationCap","education"],["School","education"],["Calculator","education"],["Pencil","education"],["Ruler","education"],["Certificate","education"],["Translate","education"],
    ["Code","development"],["CodeOne","development"],["Terminal","development"],["Bug","development"],["GitBranch","development"],["GitCommit","development"],["GitPullRequest","development"],["Api","development"],["Server","development"],["CloudServer","development"],["Command","development"],["Brackets","development"],
    ["Desktop","devices"],["Laptop","devices"],["Tablet","devices"],["Mobile","devices"],["Monitor","devices"],["Keyboard","devices"],["Mouse","devices"],["Printer","devices"],["Wifi","devices"],["Bluetooth","devices"],["BatteryFull","devices"],["Usb","devices"],
    ["Heart","shapes"],["Star","shapes"],["Like","shapes"],["ThumbsUp","shapes"],["Crown","shapes"],["Fire","shapes"],["Rocket","shapes"],["Light","shapes"],["Magic","shapes"],["Gift","shapes"],
    ["Sun","weather"],["Moon","weather"],["Cloudy","weather"],["Rain","weather"],["Snowflake","weather"],["Wind","weather"],["Umbrella","weather"],
    ["Bell","communication"],["Notification","communication"],["Comment","communication"],["CommentOne","communication"],["ChatDot","communication"],["MailOpen","communication"],["AtSign","communication"],["ShareOne","communication"],["Send","communication"],
    ["Scan","utilities"],["QrCode","utilities"],["ZoomIn","utilities"],["ZoomOut","utilities"],["Fullscreen","utilities"],["Crop","utilities"],["Rotate","utilities"],["MagicWand","utilities"],["FilterOne","utilities"],["Sort","utilities"],
    ["Accessibility","accessibility"],["Wheelchair","accessibility"],["Ear","accessibility"],["Eye","accessibility"],["Blind","accessibility"],["Voice","accessibility"]
  ].map(([name, category]) => ({ name, category, exportName: name }));
  const THEMES = ["outline", "filled", "two-tone", "multi-color"];
  const COLORS = ["#2F88FF", "#22C55E", "#FF8A34", "#8B5CF6"];
  const SAFE_TAGS = new Set(["svg","g","path","circle","rect","line","polyline","polygon","ellipse","defs","lineargradient","radialgradient","stop","clippath"]);
  const SAFE_ATTRS = new Set(["xmlns","viewBox","width","height","fill","fill-rule","clip-rule","stroke","stroke-width","stroke-linecap","stroke-linejoin","stroke-miterlimit","stroke-dasharray","stroke-dashoffset","opacity","fill-opacity","stroke-opacity","d","cx","cy","r","rx","ry","x","y","x1","y1","x2","y2","points","transform","offset","stop-color","stop-opacity","id","clip-path"]);
  let packageModule = null, loading = false, active = null, originalSvg = "", currentSvg = null;
  let history = [], future = [], lastInputSnapshot = "";

  function safeSvg(source) {
    if (typeof source !== "string" || source.length > 250000) throw new Error("The SVG is empty or exceeds the safe size limit.");
    if (/<!\s*(DOCTYPE|ENTITY)/i.test(source)) throw new Error("SVG documents with document types or entities are not accepted.");
    const parsed = new DOMParser().parseFromString(source, "image/svg+xml");
    if (parsed.querySelector("parsererror")) throw new Error("The icon SVG could not be parsed.");
    const root = parsed.documentElement;
    if (root.localName.toLowerCase() !== "svg") throw new Error("The icon source is not an SVG document.");
    const cleanNode = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) { if (child.textContent.trim()) child.remove(); return; }
        if (child.nodeType !== Node.ELEMENT_NODE) { child.remove(); return; }
        const tag = child.localName.toLowerCase();
        if (!SAFE_TAGS.has(tag)) { child.remove(); return; }
        [...child.attributes].forEach((attr) => {
          const name = attr.name.toLowerCase(), value = attr.value.trim();
          if (name.startsWith("on") || !SAFE_ATTRS.has(name) || /javascript:|data:|https?:|\/\//i.test(value) && name !== "xmlns") child.removeAttribute(attr.name);
          if (["fill","stroke","stop-color"].includes(name) && value.toLowerCase().includes("url(")) child.removeAttribute(attr.name);
          if (name === "clip-path" && !/^url\(#[\w-]+\)$/.test(value)) child.removeAttribute(attr.name);
        });
        cleanNode(child);
      });
    };
    cleanNode(root);
    root.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const viewBox = root.getAttribute("viewBox") || "0 0 48 48";
    root.setAttribute("viewBox", /^-?\d+(?:\.\d+)?[ ,]+-?\d+(?:\.\d+)?[ ,]+\d+(?:\.\d+)?[ ,]+\d+(?:\.\d+)?$/.test(viewBox) ? viewBox : "0 0 48 48");
    root.removeAttribute("style");
    return new XMLSerializer().serializeToString(root);
  }

  function themeSvg(name, theme) {
    const icon = packageModule?.[name];
    if (typeof icon !== "function") throw new Error(`IconPark package does not expose the ${name} icon.`);
    const fill = theme === "multi-color" ? ["#222222", "#2F88FF", "#FFFFFF", "#43CCF8"] : theme === "two-tone" ? ["#222222", "#2F88FF"] : theme === "filled" ? "#2F88FF" : "#222222";
    return safeSvg(icon({ theme, size: 48, fill, strokeWidth: 4, strokeLinecap: "round", strokeLinejoin: "round" }));
  }

  function visibleItems() {
    const q = $("ip-search").value.trim().toLowerCase(), category = $("ip-category").value;
    return CATALOG.filter((item) => typeof packageModule?.[item.exportName] === "function" && (!q || item.name.toLowerCase().includes(q)) && (category === "all" || item.category === category));
  }
  function renderGrid() {
    const grid = $("ip-grid"), theme = $("ip-style").value === "all" ? ($("ip-colorful").checked ? "multi-color" : "outline") : $("ip-style").value;
    grid.replaceChildren();
    let items = visibleItems();
    if ($("ip-colorful").checked && !["two-tone","multi-color"].includes(theme)) items = [];
    $("ip-empty").hidden = items.length > 0;
    $("ip-status").textContent = `${items.length} selected IconPark icons · ${theme === "all" ? "all styles" : theme} style`;
    items.forEach((item) => {
      const card = document.createElement("article"); card.className = "ip-card";
      const preview = document.createElement("div"); preview.className = "ip-card-preview";
      try { const doc = new DOMParser().parseFromString(themeSvg(item.exportName, theme), "image/svg+xml"); preview.append(document.importNode(doc.documentElement, true)); } catch (error) { preview.textContent = "Unavailable"; }
      const name = document.createElement("strong"); name.textContent = item.name;
      const cat = document.createElement("span"); cat.textContent = item.category;
      const button = document.createElement("button"); button.type = "button"; button.className = "button primary"; button.textContent = "Open in Editor";
      button.setAttribute("aria-label", `Open ${item.name} icon in vector editor`);
      button.addEventListener("click", () => openEditor(item, theme));
      card.append(preview, name, cat, button); grid.append(card);
    });
  }

  function selectedSvgElement() {
    if (!currentSvg) return null;
    const nodes = [...currentSvg.querySelectorAll("path,circle,rect,line,polyline,polygon,ellipse")];
    const index = $("ip-path-select").value;
    return index === "all" ? nodes : [nodes[Number(index)]].filter(Boolean);
  }
  function renderPathOptions() {
    const select = $("ip-path-select"); select.replaceChildren();
    const all = document.createElement("option"); all.value = "all"; all.textContent = "All paths"; select.append(all);
    const shapes = [...currentSvg.querySelectorAll("path,circle,rect,line,polyline,polygon,ellipse")];
    shapes.forEach((node, index) => { const opt = document.createElement("option"); opt.value = String(index); opt.textContent = `${node.localName} ${index + 1}`; select.append(opt); });
  }
  function editorState() {
    return JSON.stringify({ svg: currentSvg?.outerHTML || "", background: $("ip-background").value, scale: $("ip-scale").value, rotation: $("ip-rotation").value, padding: $("ip-padding").value, align: $("ip-align").value, flipX: $("ip-flip-x").checked, flipY: $("ip-flip-y").checked, useBackground: $("ip-use-background").checked });
  }
  function remember() { const snap = editorState(); if (history.at(-1) !== snap) history.push(snap); if (history.length > 80) history.shift(); future = []; updateHistoryButtons(); }
  function updateHistoryButtons() { $("ip-undo").disabled = history.length < 2; $("ip-redo").disabled = future.length === 0; }
  function applyTransform() {
    const svg = $("ip-canvas").querySelector("svg"); if (!svg) return;
    const requestedScale = Number($("ip-scale").value) / 100, rotation = Number($("ip-rotation").value), radians = rotation * Math.PI / 180, fitScale = 1 / (Math.abs(Math.cos(radians)) + Math.abs(Math.sin(radians))), scale = Math.min(requestedScale, fitScale) * Math.max(.1, 1 - Number($("ip-padding").value) * 2 / 100), flipX = $("ip-flip-x").checked ? -1 : 1, flipY = $("ip-flip-y").checked ? -1 : 1;
    svg.style.transform = `rotate(${rotation}deg) scale(${scale * flipX}, ${scale * flipY})`;
    svg.style.transformOrigin = "center";
    $("ip-canvas-wrap").style.background = $("ip-use-background").checked ? $("ip-background").value : "repeating-conic-gradient(#eef1ee 0% 25%, #fff 0% 50%) 50% / 20px 20px";
    $("ip-canvas").style.background = $("ip-use-background").checked ? $("ip-background").value : "transparent";
    $("ip-canvas").style.padding = `${Number($("ip-padding").value)}%`;
    $("ip-canvas").style.alignItems = $("ip-align").value === "top" ? "flex-start" : $("ip-align").value === "bottom" ? "flex-end" : "center";
    $("ip-canvas").style.justifyContent = $("ip-align").value === "left" ? "flex-start" : $("ip-align").value === "right" ? "flex-end" : "center";
    $("ip-rotation-value").textContent = `${rotation}°`;
  }
  function paintPreview() {
    const sanitized = safeSvg(currentSvg.outerHTML);
    const doc = new DOMParser().parseFromString(sanitized, "image/svg+xml");
    const svg = document.importNode(doc.documentElement, true);
    svg.removeAttribute("style"); svg.setAttribute("width", "100%"); svg.setAttribute("height", "100%");
    $("ip-canvas").replaceChildren(svg); applyTransform();
  }
  function applyColorControls() {
    const nodes = selectedSvgElement(); if (!nodes) return;
    const fill = $("ip-fill").value, stroke = $("ip-stroke").value, opacity = Number($("ip-opacity").value) / 100;
    nodes.forEach((node) => {
      if (node.hasAttribute("fill") && node.getAttribute("fill") !== "none") node.setAttribute("fill", fill);
      else if (!node.hasAttribute("fill") && node.localName !== "line") node.setAttribute("fill", fill);
      if (node.hasAttribute("stroke") || ["path","line","polyline"].includes(node.localName)) node.setAttribute("stroke", stroke);
      node.setAttribute("opacity", String(opacity));
    });
    $("ip-opacity-value").textContent = `${Math.round(opacity * 100)}%`;
    paintPreview();
  }
  function openEditor(item, theme) {
    try {
      originalSvg = themeSvg(item.exportName, theme);
      currentSvg = new DOMParser().parseFromString(originalSvg, "image/svg+xml").documentElement;
      active = item; history = []; future = [];
      $("ip-editor-name").textContent = `${item.name} · ${theme} · IconPark`;
      $("ip-editor").hidden = false; $("ip-grid").hidden = true; $("ip-editor-heading").focus?.();
      renderPathOptions(); $("ip-path-select").value = "all";
      $("ip-scale").value = 100; $("ip-rotation").value = 0; $("ip-padding").value = 8; $("ip-opacity").value = 100;
      $("ip-flip-x").checked = false; $("ip-flip-y").checked = false; $("ip-background").value = "#ffffff"; $("ip-use-background").checked = false; $("ip-align").value = "center";
      paintPreview(); remember();
      $("ip-editor-heading").scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) { $("ip-status").textContent = error.message; }
  }
  function closeEditor() { $("ip-editor").hidden = true; $("ip-grid").hidden = false; }
  function restoreSnapshot(snapshot) {
    const state = JSON.parse(snapshot); currentSvg = new DOMParser().parseFromString(safeSvg(state.svg), "image/svg+xml").documentElement;
    $("ip-background").value = state.background; $("ip-scale").value = state.scale; $("ip-rotation").value = state.rotation; $("ip-padding").value = state.padding; $("ip-align").value = state.align; $("ip-flip-x").checked = state.flipX; $("ip-flip-y").checked = state.flipY; $("ip-use-background").checked = Boolean(state.useBackground);
    renderPathOptions(); paintPreview(); updateHistoryButtons();
  }
  function undo() { if (history.length < 2) return; future.push(history.pop()); restoreSnapshot(history.at(-1)); }
  function redo() { if (!future.length) return; const snap = future.pop(); history.push(snap); restoreSnapshot(snap); }
  function transformedExportSvg() {
    if (!active || !currentSvg) throw new Error("Choose an icon before exporting.");
    const clean = safeSvg(currentSvg.outerHTML), parsed = new DOMParser().parseFromString(clean, "image/svg+xml"), root = parsed.documentElement;
    const rotation = Number($("ip-rotation").value), requestedScale = Number($("ip-scale").value) / 100, radians = rotation * Math.PI / 180, fitScale = 1 / (Math.abs(Math.cos(radians)) + Math.abs(Math.sin(radians))), sx = $("ip-flip-x").checked ? -1 : 1, sy = $("ip-flip-y").checked ? -1 : 1;
    const padding = Number($("ip-padding").value), contentScale = Math.max(.1, 1 - (padding * 2 / 100)) * Math.min(requestedScale, fitScale);
    const align = $("ip-align").value, free = (48 - 48 * contentScale) / 2;
    const shiftX = align === "left" ? -free : align === "right" ? free : 0;
    const shiftY = align === "top" ? -free : align === "bottom" ? free : 0;
    const group = parsed.createElementNS("http://www.w3.org/2000/svg", "g");
    while (root.firstChild) group.append(root.firstChild);
    group.setAttribute("transform", `translate(${24 + shiftX},${24 + shiftY}) rotate(${rotation}) scale(${contentScale * sx},${contentScale * sy}) translate(-24,-24)`);
    if ($("ip-use-background").checked) { const bg = parsed.createElementNS("http://www.w3.org/2000/svg", "rect"); bg.setAttribute("x","0"); bg.setAttribute("y","0"); bg.setAttribute("width","48"); bg.setAttribute("height","48"); bg.setAttribute("fill", $("ip-background").value); root.append(bg); }
    root.append(group); root.setAttribute("viewBox", "0 0 48 48"); root.setAttribute("width", "512"); root.setAttribute("height", "512");
    if ($("ip-align").value !== "center") root.setAttribute("data-alignment", $("ip-align").value);
    return safeSvg(new XMLSerializer().serializeToString(root));
  }
  function downloadBlob(blob, filename) {
    if (!(blob instanceof Blob) || blob.size === 0) throw new Error("The exported icon is empty. Please try again.");
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = filename; a.style.display = "none";
    document.body.append(a); a.click(); a.remove();
    // Keep the object URL alive long enough for mobile browsers to begin the download.
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  async function exportRaster(type) {
    const svg = transformedExportSvg(), blob = new Blob([svg], { type: "image/svg+xml" }), url = URL.createObjectURL(blob);
    try {
      const image = new Image(); image.src = url; await image.decode();
      const canvas = document.createElement("canvas"); canvas.width = 512; canvas.height = 512;
      const ctx = canvas.getContext("2d"); ctx.drawImage(image, 0, 0, 512, 512);
      const output = await new Promise((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error("This browser could not encode the requested image format.")), type, 0.94));
      if (type === "image/webp" && output.type !== "image/webp") throw new Error("WebP export is not supported by this browser.");
      const ext = type === "image/webp" ? "webp" : "png"; downloadBlob(output, `${active.name.toLowerCase().replace(/[^a-z0-9]+/g,"-")}-edited.${ext}`);
      $("ip-status").textContent = `${ext.toUpperCase()} export ready · 512 × 512.`;
    } finally { URL.revokeObjectURL(url); }
  }
  function bindEditor() {
    $("ip-close-editor").addEventListener("click", closeEditor);
    $("ip-path-select").addEventListener("change", () => { const nodes = selectedSvgElement(); if (nodes?.[0]) { $("ip-fill").value = /^#[0-9a-f]{6}$/i.test(nodes[0].getAttribute("fill")) ? nodes[0].getAttribute("fill") : "#2f88ff"; $("ip-stroke").value = /^#[0-9a-f]{6}$/i.test(nodes[0].getAttribute("stroke")) ? nodes[0].getAttribute("stroke") : "#222222"; } });
    ["ip-fill","ip-stroke","ip-opacity"].forEach((id) => { $(id).addEventListener("input", applyColorControls); $(id).addEventListener("change", remember); });
    ["ip-background","ip-use-background","ip-scale","ip-rotation","ip-padding","ip-align","ip-flip-x","ip-flip-y"].forEach((id) => $(id).addEventListener("input", applyTransform));
    ["ip-background","ip-use-background","ip-scale","ip-rotation","ip-padding","ip-align","ip-flip-x","ip-flip-y"].forEach((id) => $(id).addEventListener("change", remember));
    $("ip-undo").addEventListener("click", undo); $("ip-redo").addEventListener("click", redo);
    $("ip-reset").addEventListener("click", () => { if (!active) return; currentSvg = new DOMParser().parseFromString(originalSvg, "image/svg+xml").documentElement; renderPathOptions(); $("ip-background").value="#ffffff"; $("ip-use-background").checked=false; $("ip-scale").value=100; $("ip-rotation").value=0; $("ip-padding").value=8; $("ip-align").value="center"; $("ip-flip-x").checked=false; $("ip-flip-y").checked=false; paintPreview(); remember(); });
    $("ip-export-svg").addEventListener("click", () => {
      try {
        const filename = `${active.name.toLowerCase().replace(/[^a-z0-9]+/g,"-")}-edited.svg`;
        downloadBlob(new Blob([transformedExportSvg()], {type:"image/svg+xml;charset=utf-8"}), filename);
        $("ip-status").textContent = "SVG export ready · vector format.";
      } catch (error) { $("ip-status").textContent = error.message || "SVG export failed. Please try again."; }
    });
    $("ip-export-png").addEventListener("click", () => exportRaster("image/png").catch((e) => { $("ip-status").textContent = e.message || "PNG export failed."; }));
    $("ip-export-webp").addEventListener("click", () => exportRaster("image/webp").catch((e) => { $("ip-status").textContent = e.message || "WebP export failed."; }));
  }
  async function loadPackage() {
    if (packageModule || loading) return;
    loading = true; $("ip-status").textContent = "Loading the official @icon-park/svg v1.4.2 package…";
    try { packageModule = await import("https://esm.sh/@icon-park/svg@1.4.2"); }
    catch (error) { $("ip-status").textContent = `IconPark could not be loaded. Check your connection and retry. (${error.message})`; throw error; }
    finally { loading = false; }
  }
  window.EdsizerSanitizeSvg = safeSvg;
  let initialized = false;
  window.EdsizerIconPark = {
    async open() {
      if (!initialized) { bindEditor(); ["ip-search","ip-category","ip-style"].forEach((id) => $(id).addEventListener(id === "ip-style" || id === "ip-category" ? "change" : "input", renderGrid)); $("ip-colorful").addEventListener("change", renderGrid); initialized = true; }
      try { await loadPackage(); renderGrid(); } catch (error) { /* The status panel displays the load failure; keep the rest of Edsizer usable. */ }
    }
  };
})();
