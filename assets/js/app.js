import { createCanvas, cloneCanvas, drawFit, roundedPath, wrapText } from "./core/canvas-utils.js?v=23.5.3";
import { safeName, fileExtension, download, toBlob } from "./core/file-utils.js?v=23.5.3";
import { createZIP, textEntry } from "./core/zip-utils.js?v=23.5.3";
import { encodeOpaquePNG } from "./export/image-exports.js?v=23.5.3";
import { hexRGB, convolve } from "./editor/pixel-processing.js?v=23.5.3";
import { createHistoryManager } from "./editor/history.js?v=23.5.3";
import { createImageAdjuster } from "./editor/image-adjustments.js?v=23.5.3";
import { createLayerRenderer } from "./editor/layer-renderer.js?v=23.5.3";
import { storeFormats, storeSlideLimit, storeSlideMinimum } from "./store/formats.js?v=24.4.0-games";

     /* ==========================================================
       01. UTILITIES, LIMITS & APPLICATION STATE
       ========================================================== */

    const $ = (id) => document.getElementById(id);
    const LIMITS = { side: 8192, pixels: 16000000, file: 25 * 1024 * 1024 };

    const DEFAULT_ADJUSTMENTS = {
      brightness: 100,
      contrast: 100,
      saturation: 100,
      exposure: 0,
      shadows: 0,
      highlights: 0,
      temperature: 0,
      tint: 0,
      vibrance: 0,
      blur: 0,
      sharpen: 0,
      vignette: 0,
      grain: 0,
      pixelate: 0
    };

    const app = {
      source: null,
      original: null,
      filename: "untitled",
      projectId: "",
      workspace: "editor",
      tool: "size",
      adjustments: { ...DEFAULT_ADJUSTMENTS },
      style: "none",
      layers: [],
      selectedLayer: null,
      history: [],
      future: [],
      zoom: 1,
      busy: false,
      board: [],
      storeProject: null,
      storeDirty: false,
      storeSelected: 0,
      batch: [],
      brand: { name: "My product", primary: "#006a60", secondary: "#d9f2e7" }
    };
     const canvas = $("canvas");
    let renderFrame = 0;
    let toastTimer;
    let gesture = null;
    let lastBrushPoint = null;
    let databasePromise;
    let autosaveTimer = 0;
    let autosaveBusy = false;
    let autosaveQueued = false;
    let lastAutosaveAt = 0;
    let editorDirty = false;
    const layerImageCache = new Map();
    let activeTemplateId = null;

    function validSize(width, height) {
      return Number.isInteger(width) && Number.isInteger(height)
        && width > 0 && height > 0
        && width <= LIMITS.side && height <= LIMITS.side
        && width * height <= LIMITS.pixels;
    }

    function notify(message) {
      $("toast").textContent = message;
      $("toast").hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => $("toast").hidden = true, 5000);
    }

    function showDialog(title, content) {
      $("dialog-title").textContent = title;
      $("dialog-body").replaceChildren();

      if (typeof content === "string") {
        $("dialog-body").textContent = content;
      } else {
        $("dialog-body").append(content);
      }

      if (!$("dialog").open) $("dialog").showModal();
    }
     function requireImage() {
      if (app.source) return true;
      notify("Open an image or try the sample first.");
      return false;
    }

    /* ==========================================================
       02. HISTORY — IMMUTABLE BASE IMAGE REFERENCES
       ========================================================== */

    const historyManager = createHistoryManager({
      state: app,
      onUpdate: () => {
        $("undo").disabled = !app.history.length;
        $("redo").disabled = !app.future.length;
        const headerUndo=$("header-undo"),headerRedo=$("header-redo");if(headerUndo)headerUndo.disabled=!app.history.length;if(headerRedo)headerRedo.disabled=!app.future.length;
      },
      syncControls,
      scheduleRender,
      scheduleAutosave
    });
    const { recordHistory, updateHistory, mutate } = historyManager;

    $("undo").onclick = historyManager.undo;
    $("redo").onclick = historyManager.redo;

    /* ==========================================================
       03. PROFESSIONAL ADJUSTMENT PIPELINE
       ========================================================== */

    const sliderDefinitions = [
      ["brightness", "Brightness", 0, 200, "%"],
      ["contrast", "Contrast", 0, 200, "%"],
      ["saturation", "Saturation", 0, 200, "%"],
      ["exposure", "Exposure", -200, 200, ""],
      ["shadows", "Shadows", -100, 100, ""],
      ["highlights", "Highlights", -100, 100, ""],
      ["temperature", "Temperature", -100, 100, ""],
      ["tint", "Tint", -100, 100, ""],
      ["vibrance", "Vibrance", -100, 100, ""],
      ["blur", "Blur", 0, 20, " px"],
      ["sharpen", "Sharpen", 0, 100, "%"],
      ["vignette", "Vignette", 0, 100, "%"],
      ["grain", "Grain", 0, 40, "%"],
      ["pixelate", "Pixelation", 0, 50, ""]
    ];

    function createSlider(id, title, min, max, value, unit, parent, callback) {
      const field = document.createElement("div");
      field.className = "field";

      const label = document.createElement("label");
      label.htmlFor = id;
      label.textContent = title;

      const output = document.createElement("output");
      output.id = `${id}-output`;
      output.textContent = value + unit;

      const input = document.createElement("input");
      input.type = "range";
      input.id = id;
      input.min = min;
      input.max = max;
      input.value = value;

      label.append(output);
      field.append(label, input);
      parent.append(field);

      input.addEventListener("pointerdown", () => {
        if (app.source) recordHistory();
      });
       input.oninput = () => {
        output.textContent = input.value + unit;
        callback(Number(input.value));
        scheduleRender();
      };
    }

    sliderDefinitions.forEach(([key, label, min, max, unit], index) => {
      createSlider(
        `adjust-${key}`,
        label,
        min,
        max,
        app.adjustments[key],
        unit,
        $(index < 9 ? "adjustment-controls" : "effect-controls"),
        (value) => app.adjustments[key] = value
      );
    });

    const adjustedImage = createImageAdjuster({ state: app, createCanvas, hexRGB, convolve });
     /* ==========================================================
       04. EDITABLE OVERLAY LAYERS
       ========================================================== */

    const drawLayers = createLayerRenderer({ getLayers: () => app.layers, imageCache: layerImageCache, createImage: () => new Image(), scheduleRender, notify, drawFit, wrapText, roundedPath });

    function selectedLayer() {
      return app.layers.find((layer) => layer.id === app.selectedLayer);
    }
function refreshLayers() {
      $("layer-list").replaceChildren();

      app.layers.forEach((layer, index) => {
        const item = document.createElement("li");
        item.tabIndex = 0;
        item.className = layer.id === app.selectedLayer ? "selected" : "";
        item.setAttribute("aria-selected", String(layer.id === app.selectedLayer));

        const title = document.createElement("span");
        title.textContent = layer.content || `Shape ${index + 1}`;

        const detail = document.createElement("small");
        detail.textContent = `${layer.type} · ${layer.opacity}% · ${layer.blend}`;
        item.append(title, detail);

        const select = () => {
          app.selectedLayer = layer.id;
          refreshLayers();
        };

        item.onclick = select;
        item.onkeydown = (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            select();
          }
        };

        $("layer-list").append(item);
      });

      const layer = selectedLayer();
      $("layer-properties").hidden = !layer;
      if (!layer) return;

      $("layer-content").value = layer.content;
      $("layer-color").value = layer.color;
      $("layer-kind").value = layer.kind;
      $("layer-blend").value = layer.blend;

      for (const [key] of layerSliderDefinitions) {
        $(`layer-${key}`).value = layer[key];
        $(`layer-${key}-output`).textContent = layer[key] + (key === "rotation" ? "°" : "%");
      }
    }
     const layerSliderDefinitions = [
      ["x", "Position X", 0, 100],
      ["y", "Position Y", 0, 100],
      ["width", "Width", 5, 100],
      ["height", "Height", 2, 80],
      ["size", "Text size", 2, 20],
      ["opacity", "Opacity", 0, 100],
      ["rotation", "Rotation", -180, 180]
    ];

    layerSliderDefinitions.forEach(([key, label, min, max]) => {
      createSlider(
        `layer-${key}`, label, min, max, min,
        key === "rotation" ? "°" : "%",
        $("layer-sliders"),
        (value) => {
          const layer = selectedLayer();
          if (layer) layer[key] = value;
        }
      );
    });

    function addLayer(type) {
      if (!requireImage()) return;

      mutate(() => {
        const id = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;

        app.layers.push({
          id, type,
          content: type === "text" ? "Your next big idea" : "Brand shape",
          kind: "rectangle",
          color: type === "text" ? "#ffffff" : app.brand.primary,
          x: 8, y: 10, width: 84, height: 20,
          size: 7, opacity: 100, rotation: 0,
          blend: "source-over"
        });

        app.selectedLayer = id;
      });
      }
     $("add-text").onclick = () => addLayer("text");
    $("add-shape").onclick = () => addLayer("shape");
    $("add-photo").onclick = () => $("layer-image-input").click();
    $("layer-image-input").addEventListener("change", async event => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      try {
        if (!file.type.startsWith("image/")) throw new Error("Choose a supported image file.");
        const decoded = await decodeImage(file);
        const maxSide = 1600;
        const scale = Math.min(1, maxSide / Math.max(decoded.width, decoded.height));
        const compact = createCanvas(Math.max(1, Math.round(decoded.width * scale)), Math.max(1, Math.round(decoded.height * scale)));
        compact.getContext("2d").drawImage(decoded, 0, 0, compact.width, compact.height);
        const src = compact.toDataURL("image/jpeg", .86);
        mutate(() => {
          const id = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
          const photoSlots = {
            "wellness-coach": [54, 22, 38, 52], "salon-feature": [52, 20, 40, 54], "small-business-owner": [57, 20, 35, 53],
            "marketing-product": [53, 24, 39, 50], "marketing-sale": [48, 23, 44, 48],
            "business-property": [48, 18, 46, 54], "food-restaurant": [48, 22, 44, 48],
            "events-festival": [53, 24, 39, 50], "travel-escape": [53, 24, 39, 50],
            "social-square": [52, 22, 40, 48], "social-story": [8, 50, 84, 30],
            "flyer-event": [8, 20, 84, 42], "flyer-sale": [50, 22, 42, 48],
            "business-promo": [52, 22, 40, 48], "business-menu": [52, 20, 40, 48],
            "presentation-pitch": [68, 14, 27, 66], "presentation-report": [68, 14, 27, 66],
            "document-resume": [62, 12, 31, 38], "app-launch": [58, 20, 34, 52]
          };
          const [x, y, width, height] = photoSlots[activeTemplateId] || [54, 28, 38, 48];
          const selected = selectedLayer();
          if (selected?.type === "image" && app.replacePhotoLayerId === selected.id) {
            selected.src = src; selected.content = file.name.slice(0, 80); app.replacePhotoLayerId = null;
          } else {
            app.layers.splice(Math.min(3, app.layers.length), 0, { id, type: "image", src, content: file.name.slice(0, 80), kind: "photo", color: "#ffffff", x, y, width, height, size: 1, opacity: 100, rotation: 0, blend: "source-over" });
            app.selectedLayer = id;
          }
        });
        notify("Photo added as its own editable layer. Move, resize, rotate or adjust opacity in Layers.");
      } catch (error) { notify(error.message || "Could not add that photo."); }
    });

    for (const [id, key] of [
      ["layer-content", "content"],
      ["layer-color", "color"],
      ["layer-kind", "kind"],
      ["layer-blend", "blend"]
    ]) {
      $(id).onfocus = () => {
        if (selectedLayer()) recordHistory();
      };

      $(id).oninput = () => {
        const layer = selectedLayer();
        if (!layer) return;
        layer[key] = $(id).value;
        scheduleRender();
      };

      $(id).onchange = refreshLayers;
    }

    $("layer-delete").onclick = () => {
      if (!selectedLayer()) return;
      mutate(() => {
        app.layers = app.layers.filter((layer) => layer.id !== app.selectedLayer);
        app.selectedLayer = app.layers.at(-1)?.id || null;
      });
    };

    $("layer-duplicate").onclick = () => {
      const layer = selectedLayer();
      if (!layer) return;

      mutate(() => {
        const duplicate = structuredClone(layer);
        duplicate.id = `${Date.now()}-${Math.random()}`;
        duplicate.x = Math.min(95, duplicate.x + 3);
        duplicate.y = Math.min(95, duplicate.y + 3);
        app.layers.push(duplicate);
        app.selectedLayer = duplicate.id;
      });
    };
function reorderLayer(direction) {
      const index = app.layers.findIndex((layer) => layer.id === app.selectedLayer);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= app.layers.length) return;

      mutate(() => {
        [app.layers[index], app.layers[target]] = [app.layers[target], app.layers[index]];
      });
    }

    $("layer-up").onclick = () => reorderLayer(1);
    $("layer-down").onclick = () => reorderLayer(-1);

    /* ==========================================================
       05. STORE, ICON & PREVIEW RENDERING
       ========================================================== */

    function imageWithLayers(previewOnly = false) {
      const image = adjustedImage(app.source, previewOnly ? 900 : Infinity);
      drawLayers(image.getContext("2d"), image.width, image.height);
      return image;
    }

    function outputDimensions() {
      if (app.workspace === "store") return $("store-size").value.split(",").map(Number);
      
      return [app.source.width, app.source.height];
    }

    function renderStore(image, width, height) {
      const result = createCanvas(width, height);
      const context = result.getContext("2d");
      const background = $("store-background").value;

      context.fillStyle = background;

      if ($("store-gradient").checked) {
        const gradient = context.createLinearGradient(0, 0, width, height);
        gradient.addColorStop(0, background);
        gradient.addColorStop(1, app.brand.primary);
        context.fillStyle = gradient;
      }
       context.fillRect(0, 0, width, height);
      context.fillStyle = $("store-text-color").value;
      context.textAlign = "center";
      context.textBaseline = "top";
      context.direction = $("store-rtl").checked ? "rtl" : "ltr";
      context.font = `800 ${width * .072}px "Manrope", sans-serif`;

      wrapText(context, $("store-title").value, width / 2, height * .07, width * .86, width * .09, 3);

      context.font = `400 ${width * .03}px "DM Sans", sans-serif`;
      wrapText(context, $("store-subtitle").value, width / 2, height * .255, width * .86, width * .04, 2);

      const frame = $("store-frame").value;
      let deviceWidth = width * .72;
      let deviceHeight = deviceWidth * (frame === "tablet" ? 1.3 : frame === "browser" ? .65 : 1.95);
      const available = height * .57;

      if (deviceHeight > available) {
        deviceWidth *= available / deviceHeight;
        deviceHeight = available;
      }

      context.save();
      context.translate(width / 2, height * .66);
      context.rotate(Number($("store-angle").value) * Math.PI / 180);

      const x = -deviceWidth / 2;
      const y = -deviceHeight / 2;
      const padding = frame === "none" ? 0 : deviceWidth * .027;

      context.shadowColor = "#173a2940";
      context.shadowBlur = width * .025;
      context.shadowOffsetY = width * .018;
      roundedPath(context, x, y, deviceWidth, deviceHeight, frame === "browser" ? deviceWidth * .02 : deviceWidth * .09);
      context.fillStyle = "#1c2c26";
      context.fill();
      context.shadowBlur = 0;
      context.shadowOffsetY = 0;

      roundedPath(context, x + padding, y + padding, deviceWidth - padding * 2, deviceHeight - padding * 2, frame === "none" ? 0 : deviceWidth * .065);
      context.clip();
      drawFit(context, image, x + padding, y + padding, deviceWidth - padding * 2, deviceHeight - padding * 2);
      context.restore();

      return result;
                                              }

    function renderOutput(previewOnly = false) {
      const image = imageWithLayers(previewOnly);
      const [originalWidth, originalHeight] = outputDimensions();
      const scale = previewOnly ? Math.min(1, 900 / Math.max(originalWidth, originalHeight)) : 1;
      const width = Math.max(1, Math.round(originalWidth * scale));
      const height = Math.max(1, Math.round(originalHeight * scale));

      if (app.workspace === "store") return renderStore(image, width, height);
      return image;
    }

    function scheduleRender() {
      cancelAnimationFrame(renderFrame);
      renderFrame = requestAnimationFrame(() => {
        if (!app.source || !["editor", "store"].includes(app.workspace)) return;

        try {
          const image = renderOutput(true);
          canvas.width = image.width;
          canvas.height = image.height;
          canvas.getContext("2d").drawImage(image, 0, 0);

          const stage = $("stage");
          const fitted = Math.max(.05, Math.min(1, (stage.clientWidth - 48) / image.width, (stage.clientHeight - 48) / image.height));
          const displayScale = fitted * app.zoom;

          canvas.style.width = `${Math.round(image.width * displayScale)}px`;
          canvas.style.height = `${Math.round(image.height * displayScale)}px`;

          $("empty").hidden = true;
          $("canvas-holder").hidden = false;

          const [width, height] = outputDimensions();
          $("image-status").textContent = `${width.toLocaleString()} × ${height.toLocaleString()} px`;
          $("zoom-status").textContent = `${Math.round(image.width * displayScale / width * 100)}%`;
        } catch (error) {
          notify(error.message || "Preview could not be rendered.");
        }
      });
    }
     function syncControls() {
      sliderDefinitions.forEach(([key, , , , unit]) => {
        $(`adjust-${key}`).value = app.adjustments[key];
        $(`adjust-${key}-output`).textContent = app.adjustments[key] + unit;
      });

      $("filter-style").value = app.style;

      if (app.source) {
        $("width").value = app.source.width;
        $("height").value = app.source.height;
      }

      refreshLayers();
      updateHistory();
    }

    function buildStarterTemplate(kind) {
      const presets = {
        finance:{title:"YOUR MONEY",sub:"IN CONTROL",tag:"MONTHLY OVERVIEW",value:"$8,420.50",bg:["#092e37","#126c70"],accent:"#9fe0c5"},
        fitness:{title:"MOVE WITH",sub:"PURPOSE",tag:"TODAY'S ACTIVITY",value:"08:42 ACTIVE",bg:["#172b22","#7c9e56"],accent:"#d6f1a4"},
        commerce:{title:"LESS, BUT",sub:"BETTER.",tag:"NEW COLLECTION",value:"DISCOVER ESSENTIALS",bg:["#47352b","#bd8d68"],accent:"#f3d4b5"},
        travel:{title:"FIND YOUR",sub:"NEXT ESCAPE",tag:"FEATURED DESTINATION",value:"EXPLORE THE WORLD",bg:["#103e5c","#4da9b7"],accent:"#b9eaf0"},
        social:{title:"MAKE",sub:"IT MATTER.",tag:"CREATE · SHARE",value:"YOUR COMMUNITY",bg:["#3c1b53","#c45e84"],accent:"#f7c3d7"},
        launch:{title:"BUILT FOR",sub:"WHAT'S NEXT.",tag:"INTRODUCING",value:"A SMARTER WAY TO WORK",bg:["#111827","#485a80"],accent:"#c9d7ff"}
      };
      const p = presets[kind] || presets.finance;
      const width = 1080, height = kind === "launch" ? 1350 : 1920;
      const c = createCanvas(width,height), x = c.getContext("2d");
      const grad = x.createLinearGradient(0,0,width,height); grad.addColorStop(0,p.bg[0]); grad.addColorStop(1,p.bg[1]);
      x.fillStyle=grad; x.fillRect(0,0,width,height);
      x.fillStyle="#ffffff12"; x.beginPath(); x.arc(900,260,340,0,Math.PI*2); x.fill();
      x.strokeStyle="#ffffff35"; x.lineWidth=3; x.beginPath(); x.arc(900,260,270,0,Math.PI*2); x.stroke();
      x.fillStyle="#ffffff"; x.font="700 34px Arial"; x.fillText("EDSIZER  /  STUDIO",90,130);
      x.fillStyle=p.accent; x.font="700 25px Arial"; x.fillText(p.tag,90,kind==="launch"?360:510);
      x.fillStyle="#ffffff"; x.font="800 112px Arial"; x.fillText(p.title,90,kind==="launch"?520:700);
      x.fillText(p.sub,90,kind==="launch"?650:835);
      x.fillStyle=p.accent; x.fillRect(90,kind==="launch"?720:925,170,9);
      x.fillStyle="#ffffff"; x.font="700 42px Arial"; x.fillText(p.value,90,kind==="launch"?830:1080);
      x.fillStyle="#ffffffb8"; x.font="32px Arial"; x.fillText("A thoughtful experience, designed around you.",90,kind==="launch"?900:1150);
      x.fillStyle="#ffffff18"; x.fillRect(90,height-330,width-180,190);
      x.fillStyle="#ffffff"; x.font="700 34px Arial"; x.fillText("DISCOVER  ·  CREATE  ·  GROW",130,height-220);
      x.fillStyle="#ffffff99"; x.font="24px Arial"; x.fillText("Editable starter artwork — make it yours.",90,height-75);
      return c;
    }

    /* Built-in templates are assembled from real editor layers.
       The background is the only flattened part; all typography and
       decorative shapes remain independently editable in the Layers panel. */
    function buildTemplateBackground(kind) {
      const presets = {
        finance: ["#092e37", "#126c70"], fitness: ["#172b22", "#7c9e56"],
        commerce: ["#47352b", "#bd8d68"], travel: ["#103e5c", "#4da9b7"],
        social: ["#3c1b53", "#c45e84"], launch: ["#111827", "#485a80"]
      };
      const colors = presets[kind] || presets.finance;
      const width = 1080, height = kind === "launch" ? 1350 : 1920;
      const canvas = createCanvas(width, height);
      const context = canvas.getContext("2d");
      const gradient = context.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, colors[0]);
      gradient.addColorStop(1, colors[1]);
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, height);
      return canvas;
    }

    function starterTemplateLayers(kind) {
      const presets = {
        finance: { brand: "ORBIT / FINANCE", tag: "YOUR MONEY, CLEARER", title: "Money\nwith a plan.", value: "$8,420.50", note: "A calmer view of your everyday finances.", cta: "VIEW YOUR OVERVIEW", accent: "#9fe0c5", card: "#ffffff" },
        fitness: { brand: "PULSE / WELLNESS", tag: "SMALL STEPS. BIG ENERGY.", title: "Move with\npurpose.", value: "08:42 ACTIVE", note: "Build a routine that moves with you.", cta: "SEE TODAY'S PROGRESS", accent: "#d6f1a4", card: "#f5ffe9" },
        commerce: { brand: "FORM / OBJECT", tag: "THE NEW EDITION", title: "Less, but\nbetter.", value: "OBJECTS FOR EVERYDAY LIVING", note: "Thoughtful essentials, made to last.", cta: "EXPLORE THE COLLECTION", accent: "#f3d4b5", card: "#fff5e9" },
        travel: { brand: "WAYFARER / TRAVEL", tag: "GO A LITTLE FURTHER", title: "Find your\nnext escape.", value: "PLACES WORTH THE JOURNEY", note: "A fresh perspective is closer than you think.", cta: "DISCOVER DESTINATIONS", accent: "#b9eaf0", card: "#eafaff" },
        social: { brand: "COMMON / COMMUNITY", tag: "MAKE SPACE FOR IDEAS", title: "Make it\nmatter.", value: "CREATE · SHARE · CONNECT", note: "Your next community starts with one idea.", cta: "JOIN THE COMMUNITY", accent: "#f7c3d7", card: "#fff0f6" },
        launch: { brand: "NORTHSTAR / PRODUCT", tag: "INTRODUCING SOMETHING NEW", title: "Built for\nwhat's next.", value: "A SMARTER WAY TO WORK", note: "Bring your best ideas into focus.", cta: "MEET THE PRODUCT", accent: "#c9d7ff", card: "#f1f4ff" }
      };
      const p = presets[kind] || presets.finance;
      const make = (id, type, content, x, y, width, height, size, color, kindName="rectangle", opacity=100) => ({
        id, type, content, x, y, width, height, size, color, kind: kindName,
        opacity, rotation: 0, blend: "source-over"
      });
      return [
        make("template-brand", "text", p.brand, 8, 6, 84, 7, 2.6, "#ffffff"),
        make("template-orbit", "shape", "", 70, 10, 22, 13, 2, p.accent, "ellipse", 22),
        make("template-tag", "text", p.tag, 8, 25, 84, 6, 2.2, p.accent),
        make("template-headline", "text", p.title, 8, 32, 86, 27, 9.2, "#ffffff"),
        make("template-accent", "shape", "", 8, 62, 18, 1.1, 2, p.accent, "rectangle"),
        make("template-value", "text", p.value, 8, 66, 84, 8, 3.8, "#ffffff"),
        make("template-note", "text", p.note, 8, 72, 82, 8, 2.8, "#ffffff"),
        make("template-cta-card", "shape", "", 8, 81, 84, 11, 2, p.card, "rectangle", 96),
        make("template-cta", "text", p.cta, 13, 85, 74, 5, 2.5, "#183b37"),
        make("template-footer", "text", "DESIGNED IN EDSIZER  ·  MAKE IT YOURS", 8, 96, 84, 3, 1.6, "#ffffff")
      ];
    }

    const templateLibrary = [
      {id:"social-square",category:"social",title:"Bold social announcement",format:"Square post",w:1080,h:1080,colors:["#123f3a","#087f70"],accent:"#c8f2dc",brand:"YOUR BRAND",tag:"A NOTE FOR THE COMMUNITY",headline:"Big news.\nGood things ahead.",value:"MADE FOR YOUR NEXT CHAPTER",note:"Share what matters with a clear, confident message.",cta:"READ THE UPDATE",layout:"stack"},
      {id:"social-story",photoReady:true,category:"social",title:"Story promotion",format:"Story · 9:16",w:1080,h:1920,colors:["#39214f","#a84e79"],accent:"#ffd2df",brand:"STUDIO / SOCIAL",tag:"JUST DROPPED",headline:"Your next\nfavourite thing.",value:"LIMITED RELEASE",note:"A little something worth stopping for.",cta:"TAP TO EXPLORE",layout:"center"},
      {id:"social-quote",category:"social",title:"Editorial quote card",format:"Square post",w:1080,h:1080,colors:["#eee8dc","#d6c8b2"],accent:"#27665b",brand:"THE DAILY EDIT",tag:"A THOUGHT TO KEEP",headline:"Make room\nfor what matters.",value:"— YOUR NAME",note:"A simple reminder for today.",cta:"SAVE THIS NOTE",layout:"editorial",dark:true},
      {id:"flyer-event",photoReady:true,category:"flyers",title:"Creative event poster",format:"Poster · 4:5",w:1080,h:1350,colors:["#171f35","#465b87"],accent:"#f7c96b",brand:"PRESENTED BY YOUR STUDIO",tag:"LIVE · MUSIC · IDEAS",headline:"The night\nis yours.",value:"FRIDAY · 7 PM · CITY HALL",note:"An evening of people, sound and fresh ideas.",cta:"GET YOUR TICKETS",layout:"poster"},
      {id:"flyer-sale",category:"flyers",title:"Seasonal sale flyer",format:"Portrait · 4:5",w:1080,h:1350,colors:["#6b251f","#d66b45"],accent:"#ffe2a8",brand:"YOUR STORE",tag:"THE BIG SEASONAL EVENT",headline:"Good finds.\nBetter prices.",value:"UP TO 40% OFF",note:"Selected favourites, while stocks last.",cta:"SHOP THE SALE",layout:"sale"},
      {id:"flyer-opening",category:"flyers",title:"Grand opening invite",format:"Square post",w:1080,h:1080,colors:["#1e554a","#8aa88a"],accent:"#f3e8ca",brand:"YOU ARE INVITED",tag:"A NEW SPACE · A NEW STORY",headline:"Come on in.",value:"OPENING DAY · 12 AUGUST",note:"Good people, thoughtful details and something new.",cta:"JOIN THE CELEBRATION",layout:"center"},
      {id:"business-promo",category:"business",title:"Business service promotion",format:"Square post",w:1080,h:1080,colors:["#102f3b","#276b75"],accent:"#a8e0d2",brand:"YOUR BUSINESS",tag:"A BETTER WAY TO WORK",headline:"Make your\nnext move.",value:"STRATEGY · DESIGN · RESULTS",note:"Practical support for ambitious teams.",cta:"BOOK A CONSULTATION",layout:"business"},
      {id:"business-menu",photoReady:true,category:"business",title:"Modern cafe menu",format:"Menu · 4:5",w:1080,h:1350,colors:["#f1e8d7","#d8c5a7"],accent:"#315c4c",brand:"THE LITTLE TABLE",tag:"FRESH · LOCAL · MADE WITH CARE",headline:"Good food.\nGood company.",value:"BRUNCH  ·  COFFEE  ·  BAKES",note:"House favourites, made fresh every day.",cta:"TODAY'S MENU",layout:"editorial",dark:true},
      {id:"business-pricing",category:"business",title:"Services and pricing",format:"Portrait · 4:5",w:1080,h:1350,colors:["#26324c","#52688c"],accent:"#f1d79b",brand:"YOUR STUDIO",tag:"SIMPLE, CLEAR PACKAGES",headline:"Choose the\nright fit.",value:"STARTER  ·  GROWTH  ·  PREMIUM",note:"Transparent options for your next project.",cta:"ENQUIRE TODAY",layout:"pricing"},
      {id:"presentation-pitch",category:"presentations",title:"Pitch deck cover",format:"Widescreen · 16:9",w:1920,h:1080,colors:["#142f37","#276c68"],accent:"#c4e7d5",brand:"COMPANY / PRESENTATION",tag:"THE OPPORTUNITY",headline:"A clearer path\nfrom idea to impact.",value:"INVESTOR PRESENTATION · 2026",note:"Prepared by your team.",cta:"LET'S BEGIN",layout:"wide"},
      {id:"presentation-report",category:"presentations",title:"Report title slide",format:"Widescreen · 16:9",w:1920,h:1080,colors:["#f0eee7","#d6dfd4"],accent:"#17695e",brand:"INSIGHTS & RESEARCH",tag:"ANNUAL REVIEW",headline:"Progress with\npurpose.",value:"2026 IMPACT REPORT",note:"Key findings, progress and priorities.",cta:"READ THE REPORT",layout:"wide",dark:true},
      {id:"presentation-portfolio",category:"presentations",title:"Portfolio introduction",format:"Widescreen · 16:9",w:1920,h:1080,colors:["#382e4d","#876b8d"],accent:"#f0d6b9",brand:"SELECTED WORK · 2024—26",tag:"DESIGNER / CREATIVE",headline:"Ideas made\nvisible.",value:"PORTFOLIO & CASE STUDIES",note:"A selection of work, process and outcomes.",cta:"EXPLORE THE WORK",layout:"wide"},
      {id:"document-resume",category:"documents",title:"Professional CV cover",format:"A4 · Portrait",w:1240,h:1754,colors:["#e9eee8","#d5e1d9"],accent:"#1b6258",brand:"YOUR NAME",tag:"DESIGNATION / SPECIALISM",headline:"Thoughtful work.\nMeasurable impact.",value:"EXPERIENCE · SKILLS · SELECTED WORK",note:"A concise introduction to your professional story.",cta:"CONTACT DETAILS",layout:"resume",dark:true},
      {id:"document-certificate",category:"documents",title:"Achievement certificate",format:"Landscape",w:1600,h:1131,colors:["#f3eddf","#dfd2b8"],accent:"#946d37",brand:"YOUR ORGANISATION",tag:"CERTIFICATE OF ACHIEVEMENT",headline:"Presented with\nappreciation.",value:"RECIPIENT'S NAME",note:"For dedication, contribution and outstanding work.",cta:"DATE  ·  SIGNATURE",layout:"certificate",dark:true},
      {id:"document-invitation",category:"documents",title:"Minimal invitation",format:"Portrait · 4:5",w:1080,h:1350,colors:["#eee5dc","#d8c7ba"],accent:"#865b4a",brand:"TOGETHER WITH OUR FAMILIES",tag:"YOU ARE WARMLY INVITED",headline:"A day to\nremember.",value:"SATURDAY · 3 O'CLOCK",note:"Join us for a special celebration.",cta:"VENUE & RSVP",layout:"invitation",dark:true},
      {id:"app-launch",photoReady:true,category:"app",title:"App launch announcement",format:"Portrait · 4:5",w:1080,h:1350,colors:["#102f3d","#1b7775"],accent:"#a9e7d4",brand:"YOUR APP",tag:"INTRODUCING SOMETHING NEW",headline:"A smarter way\nto get things done.",value:"AVAILABLE NOW",note:"A better everyday experience starts here.",cta:"DOWNLOAD THE APP",layout:"app"},
      {id:"app-feature",category:"app",title:"Feature highlight card",format:"Square post",w:1080,h:1080,colors:["#e9f0eb","#d3e5dc"],accent:"#087467",brand:"PRODUCT UPDATE",tag:"MADE FOR YOUR WORKFLOW",headline:"Less busywork.\nMore progress.",value:"INTRODUCING SMART TOOLS",note:"Small details that make a meaningful difference.",cta:"DISCOVER FEATURES",layout:"feature",dark:true},
      {id:"app-web-hero",category:"app",title:"Website hero banner",format:"Widescreen · 16:9",w:1920,h:1080,colors:["#222b45","#52658e"],accent:"#d2dcff",brand:"YOUR PRODUCT / PLATFORM",tag:"BUILT AROUND YOUR NEEDS",headline:"Make good work\nhappen faster.",value:"A SIMPLE PLATFORM FOR BIG IDEAS",note:"Bring your tools, team and next steps together.",cta:"GET STARTED",layout:"wide"},
      {id:"marketing-product",photoReady:true,category:"marketing",title:"Luxury product campaign",format:"Portrait · 4:5",w:1080,h:1350,colors:["#211b19","#76604c"],accent:"#e8cda9",brand:"ATELIER / BEAUTY",tag:"THE DAILY RITUAL, REFINED",headline:"A softer kind\nof statement.",value:"DISCOVER THE COLLECTION",note:"Considered essentials for your everyday routine.",cta:"SHOP THE EDIT",layout:"editorial"},
      {id:"marketing-sale",photoReady:true,category:"marketing",title:"Editorial sale campaign",format:"Portrait · 4:5",w:1080,h:1350,colors:["#f3e9dc","#d7bba5"],accent:"#a22c2a",brand:"THE STYLE DEPARTMENT",tag:"A LIMITED-TIME EDIT",headline:"Good taste.\nBetter prices.",value:"UP TO 50% OFF SELECTED PIECES",note:"A considered edit of pieces worth keeping.",cta:"SHOP NOW",layout:"sale",dark:true},
      {id:"business-property",photoReady:true,category:"business",title:"Luxury property listing",format:"Portrait · 4:5",w:1080,h:1350,colors:["#101c2a","#47596b"],accent:"#d9bd8d",brand:"THE PROPERTY COLLECTION",tag:"NOW AVAILABLE · NAIROBI",headline:"Space to\ncall your own.",value:"4 BEDROOMS · PRIVATE GARDEN",note:"Architecture, light and room to live well.",cta:"ARRANGE A VIEWING",layout:"business"},
      {id:"food-restaurant",photoReady:true,category:"food",title:"Restaurant signature menu",format:"Portrait · 4:5",w:1080,h:1350,colors:["#261d18","#70503b"],accent:"#e8bd78",brand:"SUNDAY TABLE",tag:"SEASONAL KITCHEN · EST. 2024",headline:"Made fresh.\nServed with love.",value:"BRUNCH · LUNCH · DINNER",note:"A little more care in every plate.",cta:"VIEW THE MENU",layout:"editorial"},
      {id:"events-festival",photoReady:true,category:"events",title:"Live music festival poster",format:"Poster · 4:5",w:1080,h:1350,colors:["#100f20","#38285d"],accent:"#ffcf5c",brand:"AFTER DARK PRESENTS",tag:"LIVE MUSIC · ONE NIGHT ONLY",headline:"Feel the\nwhole sound.",value:"SATURDAY · 7:00 PM · CITY ARENA",note:"A night of new sounds and unforgettable energy.",cta:"GET TICKETS",layout:"poster"},
      {id:"travel-escape",photoReady:true,category:"travel",title:"Destination escape campaign",format:"Portrait · 4:5",w:1080,h:1350,colors:["#102d3a","#347c82"],accent:"#f4d8a2",brand:"ELSEWHERE / TRAVEL",tag:"YOUR NEXT CHAPTER STARTS HERE",headline:"Somewhere\nbeyond ordinary.",value:"COASTAL ESCAPES · 2026",note:"Slow mornings, open horizons and room to breathe.",cta:"EXPLORE THE ESCAPE",layout:"wide"},
      {id:"app-onboarding",photoReady:true,category:"app",title:"Mobile app onboarding",format:"Portrait · 4:5",w:1080,h:1350,colors:["#102d46","#3479b9"],accent:"#8ee4dc",brand:"NOVA / MOBILE",tag:"A BETTER DAILY ROUTINE",headline:"Your day,\nin better flow.",value:"PLAN · FOCUS · FINISH",note:"A calmer way to keep every important thing moving.",cta:"EXPLORE THE APP",layout:"app"},
      {id:"app-dashboard",category:"app",title:"Product dashboard feature",format:"Square post",w:1080,h:1080,colors:["#172b3c","#285c69"],accent:"#9de1cf",brand:"NORTH / PRODUCT",tag:"MADE FOR CLEARER DECISIONS",headline:"See the whole\npicture.",value:"ONE VIEW · BETTER WORK",note:"Bring the details together and move forward with confidence.",cta:"VIEW THE DASHBOARD",layout:"feature"},
      {id:"business-launch",category:"business",title:"Startup launch announcement",format:"Portrait · 4:5",w:1080,h:1350,colors:["#17223b","#485b91"],accent:"#f1ca77",brand:"FOUNDERS / STUDIO",tag:"NOW OPEN · BUILT WITH PURPOSE",headline:"A new idea\ntakes shape.",value:"INTRODUCING OUR NEW STUDIO",note:"Thoughtful work for people building what comes next.",cta:"MEET THE TEAM",layout:"wide"},
      {id:"marketing-beauty",photoReady:true,category:"marketing",title:"Beauty and wellness campaign",format:"Portrait · 4:5",w:1080,h:1350,colors:["#4c2639","#b77983"],accent:"#f5d6bd",brand:"MUSE / BEAUTY",tag:"A MOMENT FOR YOURSELF",headline:"Care that\nfeels like you.",value:"A NEW EVERYDAY RITUAL",note:"Simple essentials, considered ingredients and a softer pace.",cta:"DISCOVER THE EDIT",layout:"editorial",dark:true},
      {id:"business-open-house",photoReady:true,category:"business",title:"Property open house",format:"Portrait · 4:5",w:1080,h:1350,colors:["#1d3440","#678b82"],accent:"#e7d1a1",brand:"HOMESTEAD / PROPERTY",tag:"OPEN HOUSE · THIS WEEKEND",headline:"Find your\nnext address.",value:"VIEWING · SATURDAY 10 AM",note:"Explore a place designed for living well.",cta:"BOOK A VIEWING",layout:"business"},
      {id:"food-special",photoReady:true,category:"food",title:"Chef's special menu card",format:"Portrait · 4:5",w:1080,h:1350,colors:["#39251d","#9b6442"],accent:"#f0c27a",brand:"THE GATHERING TABLE",tag:"FRESH FROM OUR KITCHEN",headline:"A little\nsomething special.",value:"CHEF'S SEASONAL PICK",note:"Prepared with care, served while it lasts.",cta:"RESERVE YOUR TABLE",layout:"editorial"},
      {id:"social-podcast",category:"social",title:"Podcast episode cover",format:"Square post",w:1080,h:1080,colors:["#202044","#5b4b91"],accent:"#f1bd79",brand:"THE GOOD QUESTION / PODCAST",tag:"NEW EPISODE · OUT NOW",headline:"Let's talk\nabout change.",value:"EPISODE 018 · 32 MIN",note:"Fresh perspectives and honest conversations.",cta:"LISTEN NOW",layout:"poster"},
      {id:"events-webinar",category:"events",title:"Webinar registration poster",format:"Portrait · 4:5",w:1080,h:1350,colors:["#123b43","#278477"],accent:"#f0d18b",brand:"EDS / LEARNING SERIES",tag:"LIVE ONLINE SESSION",headline:"Make your\nnext move.",value:"THURSDAY · 5 PM EAT",note:"Practical ideas you can put to work immediately.",cta:"SAVE YOUR SEAT",layout:"poster"},
      {id:"travel-itinerary",photoReady:true,category:"travel",title:"Travel itinerary feature",format:"Portrait · 4:5",w:1080,h:1350,colors:["#17414b","#5e9a8a"],accent:"#f3d79c",brand:"ROAM / TRAVEL NOTES",tag:"A THREE-DAY CITY GUIDE",headline:"Take the\nscenic route.",value:"STAYS · FOOD · HIDDEN GEMS",note:"A thoughtful guide to making every hour count.",cta:"EXPLORE THE GUIDE",layout:"wide"},
      {id:"business-impact",category:"business",title:"Community impact report",format:"Widescreen · 16:9",w:1920,h:1080,colors:["#183a36","#4c8b75"],accent:"#d5e6a7",brand:"GOODWORK / IMPACT",tag:"PEOPLE · PROGRESS · PURPOSE",headline:"Small steps.\nLasting change.",value:"2026 COMMUNITY REVIEW",note:"A snapshot of the work and people moving us forward.",cta:"READ THE STORY",layout:"wide"},
      {id:"wellness-coach",photoReady:true,category:"business",title:"Wellness coach introduction",format:"Portrait · 4:5",w:1080,h:1350,colors:["#f4f0e6","#d9e2d5"],accent:"#17645d",brand:"YOUR WELLNESS STUDIO",tag:"A GENTLER WAY TO THRIVE",headline:"Make space\nfor yourself.",value:"1:1 COACHING · SMALL DAILY SHIFTS",note:"Build routines that support a calmer, more balanced day.",cta:"BOOK A DISCOVERY CALL",layout:"editorial",dark:true},
      {id:"salon-feature",photoReady:true,category:"business",title:"Salon signature service",format:"Portrait · 4:5",w:1080,h:1350,colors:["#f3e9df","#ddc8b8"],accent:"#8b5547",brand:"ATELIER BEAUTY",tag:"A MOMENT THAT IS YOURS",headline:"Feel like\nyourself again.",value:"SIGNATURE FACIAL · 60 MIN",note:"Thoughtful treatments, expert hands and time to unwind.",cta:"RESERVE YOUR SESSION",layout:"business",dark:true},
      {id:"small-business-owner",photoReady:true,category:"business",title:"Small business spotlight",format:"Square post",w:1080,h:1080,colors:["#f1eee4","#d8e3d8"],accent:"#245e50",brand:"LOCAL / INDEPENDENT",tag:"BUILT WITH CARE",headline:"Good work\nstarts here.",value:"MEET YOUR NEW LOCAL FAVOURITE",note:"Independent service. Personal attention. Made for the community.",cta:"SAY HELLO",layout:"wide",dark:true},
      {id:"coffee-morning",photoReady:true,category:"food",title:"Coffee shop morning special",format:"Square post",w:1080,h:1080,colors:["#211914","#8a5636"],accent:"#f2d5a4",brand:"THE DAILY CUP",tag:"FRESHLY BREWED · EVERY MORNING",headline:"Good mornings\nstart here.",value:"COFFEE + CROISSANT · KSH 450",note:"Slow down, take a sip and make the morning yours.",cta:"ORDER YOUR FAVOURITE",layout:"editorial"},
      {id:"live-music-night",photoReady:true,category:"events",title:"Live music night poster",format:"Poster · 4:5",w:1080,h:1350,colors:["#101020","#38265c"],accent:"#f3c76c",brand:"AFTER DARK LIVE",tag:"ONE NIGHT · LIVE ON STAGE",headline:"Feel the\nwhole sound.",value:"FRIDAY · 8 PM · THE CITY LOUNGE",note:"Great music, good people and a night worth remembering.",cta:"RESERVE YOUR SPOT",layout:"poster"},
      {id:"santorini-travel",photoReady:true,category:"travel",title:"Santorini travel escape",format:"Portrait · 4:5",w:1080,h:1350,colors:["#123e54","#4b9ca5"],accent:"#f4dfb1",brand:"BEYOND THE BLUE",tag:"YOUR NEXT ESCAPE",headline:"Find your\nblue horizon.",value:"SANTORINI · 5 NIGHTS",note:"Whitewashed villages, sea views and slow island mornings.",cta:"PLAN YOUR GETAWAY",layout:"wide"},
      {id:"spa-beauty",photoReady:true,category:"marketing",title:"Spa and beauty treatment",format:"Portrait · 4:5",w:1080,h:1350,colors:["#f5eee7","#ddc8b8"],accent:"#8a5a4b",brand:"ATELIER SKIN STUDIO",tag:"A MOMENT JUST FOR YOU",headline:"Glow from\nwithin.",value:"SIGNATURE FACIAL · 60 MIN",note:"Thoughtful treatments and time to unwind.",cta:"BOOK YOUR SESSION",layout:"editorial",dark:true},
      {id:"burger-weekend",photoReady:true,category:"food",title:"Burger weekend special",format:"Square post",w:1080,h:1080,colors:["#171513","#4b2b1d"],accent:"#f4bd4d",brand:"STACKED BURGER CO.",tag:"THIS WEEKEND ONLY",headline:"Big flavour.\nNo small bites.",value:"CLASSIC CHEESEBURGER · KSH 699",note:"Fresh off the grill, stacked just right.",cta:"ORDER NOW",layout:"sale"},
      {id:"consultant-profile",photoReady:true,category:"business",title:"Business consultant profile",format:"Square post",w:1080,h:1080,colors:["#f1f4f2","#d8e4e2"],accent:"#174e55",brand:"YOUR BUSINESS PARTNER",tag:"STRATEGY · DESIGN · GROWTH",headline:"Build what\ncomes next.",value:"PRACTICAL ADVICE FOR AMBITIOUS TEAMS",note:"Clear thinking and hands-on support for your next move.",cta:"BOOK A CONSULTATION",layout:"business",dark:true},
      {id:"grand-opening-scene",photoReady:true,category:"events",title:"Grand opening celebration",format:"Square post",w:1080,h:1080,colors:["#f5eee3","#e5d5c1"],accent:"#a94736",brand:"YOU ARE INVITED",tag:"A NEW SPACE · A NEW STORY",headline:"Doors open.\nCome celebrate.",value:"SATURDAY · 25 MAY · 10 AM",note:"Join us for refreshments, good company and special offers.",cta:"JOIN THE OPENING",layout:"invitation",dark:true},
      {id:"workspace-launch",photoReady:true,category:"app",title:"Modern workspace product launch",format:"Widescreen · 16:9",w:1920,h:1080,colors:["#182d35","#3e6970"],accent:"#c7e5d8",brand:"YOUR PRODUCT / PLATFORM",tag:"A CLEARER WAY TO WORK",headline:"Make room\nfor great work.",value:"PLAN · CREATE · DELIVER",note:"Bring your projects, people and next steps together.",cta:"EXPLORE THE PLATFORM",layout:"wide"},
      {id:"wellness-lifestyle",photoReady:true,category:"social",title:"Mindful lifestyle reminder",format:"Square post",w:1080,h:1080,colors:["#f3efe6","#d9e3d5"],accent:"#205d55",brand:"THE SLOWER DAYS CLUB",tag:"A GENTLE REMINDER",headline:"Make space\nfor yourself.",value:"SMALL HABITS · MORE BALANCED DAYS",note:"You deserve a moment to pause, reset and begin again.",cta:"START YOUR JOURNEY",layout:"editorial",dark:true},
      {id:"marketplace-flash-sale",photoReady:true,category:"marketing",title:"Marketplace flash sale",format:"Portrait · 4:5",w:1080,h:1350,colors:["#f15a12","#ff8b19"],accent:"#ffe36e",brand:"YOUR MARKETPLACE",tag:"STEP IN & FIND EVERYTHING",headline:"The best marketplace\nfor everything.",value:"UP TO 60% OFF ON TOP DEALS",note:"Discover electronics, fashion, beauty and everyday essentials in one place.",cta:"SHOP THE COLLECTION",layout:"sale"},
      {id:"telecom-data-offer",photoReady:true,category:"marketing",title:"Telecom free data offer",format:"Portrait · 4:5",w:1080,h:1350,colors:["#e31d2b","#a90e24"],accent:"#ffffff",brand:"YOUR NETWORK",tag:"THE SMARTPHONE NETWORK",headline:"More data.\nMore possibilities.",value:"50 GB FREE DATA",note:"Activate today and stay connected to the people and things you love.",cta:"ACTIVATE YOUR OFFER",layout:"app"}
    ];

    let activeTemplateCategory = "all";
    const favoriteTemplateIds = new Set();
    const templatePhotoAssets = {
      "social-square":"assets/images/template-wellness.webp", "social-story":"assets/images/template-skincare.webp",
      "flyer-event":"assets/images/template-live-music.webp", "flyer-sale":"assets/images/template-burger.webp",
      "flyer-opening":"assets/images/template-grand-opening.webp", "business-promo":"assets/images/template-businessman.webp",
      "business-menu":"assets/images/template-coffee.webp", "business-pricing":"assets/images/template-workspace.webp",
      "presentation-pitch":"assets/images/template-workspace.webp", "presentation-report":"assets/images/template-businessman.webp",
      "presentation-portfolio":"assets/images/template-creative-desk.webp", "document-resume":"assets/images/template-businessman.webp",
      "document-invitation":"assets/images/template-wedding-invite.webp", "app-launch":"assets/images/template-webinar.webp",
      "app-feature":"assets/images/template-workspace.webp", "app-web-hero":"assets/images/template-workspace.webp",
      "marketing-product":"assets/images/template-skincare.webp", "marketing-sale":"assets/images/template-facial.webp",
      "business-property":"assets/images/template-property.webp", "food-restaurant":"assets/images/template-fine-dining.webp",
      "events-festival":"assets/images/template-live-music.webp", "travel-escape":"assets/images/template-santorini.webp",
      "app-onboarding":"assets/images/template-wellness.webp", "app-dashboard":"assets/images/template-workspace.webp",
      "business-launch":"assets/images/template-businessman.webp", "marketing-beauty":"assets/images/template-skincare.webp",
      "business-open-house":"assets/images/template-grand-opening.webp", "food-special":"assets/images/template-burger.webp",
      "social-podcast":"assets/images/template-webinar.webp", "events-webinar":"assets/images/template-webinar.webp",
      "travel-itinerary":"assets/images/template-resort.webp", "business-impact":"assets/images/template-businessman.webp",
      "wellness-coach":"assets/images/template-wellness-coach.webp", "salon-feature":"assets/images/template-facial.webp",
      "small-business-owner":"assets/images/template-wellness.webp",
      "coffee-morning":"assets/images/template-coffee-special.webp", "live-music-night":"assets/images/template-live-stage.webp",
      "santorini-travel":"assets/images/template-santorini-escape.webp", "spa-beauty":"assets/images/template-spa-treatment.webp",
      "burger-weekend":"assets/images/template-burger-special.webp", "consultant-profile":"assets/images/template-business-consultant.webp",
      "grand-opening-scene":"assets/images/template-grand-opening-scene.webp", "workspace-launch":"assets/images/template-modern-workspace.webp",
      "wellness-lifestyle":"assets/images/template-wellness-lifestyle.webp", "marketplace-flash-sale":"assets/images/template-creative-studio.webp",
      "telecom-data-offer":"assets/images/template-wellness-lifestyle.webp"
    };
    const templatePhotoFor = id => templatePhotoAssets[id] || null;
    function renderTemplateLibrary() {
      const grid = $("template-grid");
      if (!grid) return;
      const query = ($("template-search")?.value || "").trim().toLowerCase();
      const visible = templateLibrary.filter(t => {
        const categoryMatch = activeTemplateCategory === "all" || t.category === activeTemplateCategory || (activeTemplateCategory === "events" && t.category === "flyers");
        return categoryMatch && `${t.title} ${t.category} ${t.format} ${t.id} ${t.note} ${t.tag}`.toLowerCase().includes(query);
      });
      grid.replaceChildren();
      visible.forEach(t => {
        const card = document.createElement("article");
        card.className = "template-card";
        card.dataset.templateCard = t.id;
        const preview = document.createElement("div");
        preview.className = `template-preview library-preview layout-${t.layout || "stack"} ${t.dark ? "is-light" : "is-dark"} ${!!templatePhotoFor(t.id) ? "has-photo-slot" : "has-artwork"}`;
        preview.style.setProperty("--preview-a", t.colors[0]);
        preview.style.setProperty("--preview-b", t.colors[1]);
        preview.style.setProperty("--preview-accent", t.accent);
        const artwork = document.createElement("div"); artwork.className = "preview-artwork";
        if (!!templatePhotoFor(t.id)) {
          const photo = document.createElement("img"); photo.src = templatePhotoFor(t.id);
          photo.alt = "Lifestyle photo in editable wellness design"; photo.loading = "lazy"; artwork.append(photo);
        } else {
          const orb = document.createElement("span"); orb.className = "art-orb";
          const panel = document.createElement("span"); panel.className = "art-panel";
          const line = document.createElement("span"); line.className = "art-line";
          artwork.append(orb,panel,line);
        }
        const brand = document.createElement("small"); brand.className = "preview-brand"; brand.textContent = t.brand;
        const tag = document.createElement("small"); tag.className = "preview-tag"; tag.textContent = t.tag;
        const title = document.createElement("span"); title.className = "preview-title"; title.textContent = t.headline;
        const value = document.createElement("b"); value.className = "preview-value"; value.textContent = t.value;
        const cta = document.createElement("i"); cta.className = "preview-cta"; cta.textContent = t.cta;
        preview.append(artwork,brand,tag,title,value,cta);
        const favorite = document.createElement("button"); favorite.type = "button"; favorite.className = "template-favorite";
        favorite.setAttribute("aria-label", favoriteTemplateIds.has(t.id) ? "Remove from favorites" : "Add to favorites");
        favorite.setAttribute("aria-pressed", String(favoriteTemplateIds.has(t.id)));
        favorite.textContent = favoriteTemplateIds.has(t.id) ? "♥" : "♡";
        const details = document.createElement("div"); details.className = "template-card-details";
        const name = document.createElement("strong"); name.textContent = t.title;
        const meta = document.createElement("small");
        const categoryName = ({flyers:"Events",social:"Social media",app:"App & Web",food:"Food",travel:"Travel",events:"Events"})[t.category] || (t.category[0].toUpperCase()+t.category.slice(1));
        meta.textContent = `${categoryName} · ${t.format}`;
        const customize = document.createElement("button"); customize.type = "button"; customize.className = "template-customize";
        customize.dataset.template = t.id; customize.textContent = "Customize";
        const more = document.createElement("button"); more.type = "button"; more.className = "template-more"; more.dataset.templateMore = t.id; more.setAttribute("aria-label", `More options for ${t.title}`); more.textContent = "⋮";
        details.append(name,meta,customize,more);
        card.append(preview,favorite,details); grid.append(card);
      });
      $("template-empty").hidden = visible.length !== 0;
      $("template-count").textContent = `${visible.length} OF ${templateLibrary.length} TEMPLATES`;
    }

    function makeTemplateLayers(t) {
      const dark = !!t.dark;
      const ink = dark ? "#183b35" : "#ffffff";
      const muted = dark ? "#42665b" : "#ffffff";
      const mk = (id,type,content,x,y,w,h,size,color,kind="rectangle",opacity=100) => ({id,type,content,x,y,width:w,height:h,size,color,kind,opacity,rotation:0,blend:"source-over"});
      const wide = t.w > t.h;
      const center = ["center","certificate","invitation"].includes(t.layout);
      const photoAsset = templatePhotoFor(t.id);
      const photoReady = !!photoAsset;
      const textWidth = photoReady ? 43 : 84;
      const layers = [
        mk("tpl-background","shape","",0,0,100,100,1,t.colors[0],"background"),
        mk("tpl-background-accent","shape","",wide?72:72,wide?8:7,wide?22:22,wide?84:20,1,t.colors[1],"ellipse",85),
        ...(photoReady ? [
          mk("tpl-photo-frame","shape","",52,23,41,53,1,"#ffffff","rectangle",100),
          { ...mk("tpl-photo-slot","image","Replace lifestyle photograph",54,18,38,59,1,"#e7ece8","photo",100), src:photoAsset }
        ] : []),
        mk("tpl-brand","text",t.brand,center?10:8,center?8:6,photoReady?43:84,5,2.2,ink),
        mk("tpl-tag","text",t.tag,center?10:8,center?27:(photoReady?20:22),textWidth,5,1.9,t.accent),
        mk("tpl-headline","text",t.headline,center?8:8,wide?34:(center?38:(photoReady?29:31)),textWidth,wide?27:29,wide?7.3:(photoReady?7.7:8.4),ink),
        mk("tpl-rule","shape","",center?40:8,wide?68:(photoReady?61:65),center?20:18,1.2,1,t.accent,"rectangle"),
        mk("tpl-value","text",t.value,center?10:8,wide?73:(photoReady?65:70),textWidth,6,wide?2.9:3.2,ink),
        mk("tpl-note","text",t.note,center?10:8,wide?80:(photoReady?73:77),textWidth,7,2.2,muted),
        mk("tpl-cta-bg","shape","",center?28:8,wide?88:(photoReady?84:86),center?44:(photoReady?42:84),7,1,t.accent,"rectangle",96),
        mk("tpl-cta","text",t.cta,center?32:12,wide?90:(photoReady?86:88),photoReady?38:76,4,2.1,dark?"#ffffff":"#183b35"),
        mk("tpl-footer","text","EDITABLE DESIGN · MADE IN EDSIZER",8,96,84,2.5,1.3,muted)
      ];
      const extra = (id,x,y,w,h,color,kind="rectangle",opacity=100) => mk(id,"shape","",x,y,w,h,1,color,kind,opacity);
      const compositions = {
        sale: [extra("tpl-sale-burst",63,9,31,28,t.accent,"ellipse",38), extra("tpl-sale-band",8,58,84,5,t.accent,"rectangle",88)],
        poster: [extra("tpl-poster-side",88,0,4,100,t.accent,"rectangle",90), extra("tpl-poster-orbit",67,8,25,18,t.accent,"ellipse",24)],
        editorial: [extra("tpl-editorial-frame",4,4,92,92,t.accent,"rectangle",28), extra("tpl-editorial-dot",82,8,8,8,t.accent,"ellipse",90)],
        wide: [extra("tpl-wide-panel",72,12,22,76,t.accent,"rectangle",24), extra("tpl-wide-orbit",75,18,17,32,t.accent,"ellipse",30)],
        resume: [extra("tpl-resume-sidebar",0,0,29,100,t.accent,"rectangle",20), extra("tpl-resume-marker",8,16,13,1.2,t.accent)],
        certificate: [extra("tpl-certificate-top",4,5,92,1,t.accent), extra("tpl-certificate-bottom",4,94,92,1,t.accent), extra("tpl-certificate-left",4,5,1,90,t.accent), extra("tpl-certificate-right",95,5,1,90,t.accent)],
        invitation: [extra("tpl-invite-ornament",40,13,20,9,t.accent,"ellipse",35), extra("tpl-invite-rule",35,21,30,0.8,t.accent)],
        pricing: [extra("tpl-price-card-one",8,58,25,18,t.accent,"rectangle",35), extra("tpl-price-card-two",37,58,25,18,t.accent,"rectangle",55), extra("tpl-price-card-three",66,58,26,18,t.accent,"rectangle",35)],
        business: [extra("tpl-business-bar",8,57,84,1.5,t.accent), extra("tpl-business-dot",77,10,14,14,t.accent,"ellipse",35)],
        stack: [extra("tpl-stack-corner",76,8,16,16,t.accent,"ellipse",28), extra("tpl-stack-rule",8,19,34,1,t.accent)],
        center: [extra("tpl-center-ring",34,12,32,20,t.accent,"ellipse",28), extra("tpl-center-rule",38,24,24,0.8,t.accent)],
        app: [extra("tpl-app-device",67,17,25,53,t.accent,"rectangle",40), extra("tpl-app-screen",70,21,19,45,"#ffffff","rectangle",32)],
        feature: [extra("tpl-feature-tile",66,15,25,25,t.accent,"rectangle",35), extra("tpl-feature-dot",74,23,9,9,t.accent,"ellipse",85)]
      };
      layers.splice(2,0,...(compositions[t.layout] || [extra("tpl-decorative-block",70,9,22,18,t.accent,"ellipse",28)]));
      if (t.id === "telecom-data-offer") {
        layers.push(extra("tpl-telecom-phone-shell",66,24,25,42,"#1a1a1a","rectangle",100));
        layers.push(extra("tpl-telecom-phone-screen",68,27,21,36,"#f12c38","rectangle",100));
        layers.push(mk("tpl-telecom-screen-copy","text","50 GB\nFREE DATA",69,37,19,17,4.2,"#ffffff"));
      }
      if (t.id === "marketplace-flash-sale") {
        layers.push(extra("tpl-marketplace-deal-one",57,70,14,8,"#fff2d0","rectangle",100));
        layers.push(extra("tpl-marketplace-deal-two",73,70,14,8,"#fff2d0","rectangle",100));
        layers.push(mk("tpl-marketplace-deal-label","text","HOT DEALS",58,72,28,4,2.1,"#a43a08"));
      }
      return layers;
    }

    function openLibraryTemplate(id) {
      const t = templateLibrary.find(item => item.id === id);
      if (!t) return false;
      activeTemplateId = t.id;
      const bg = createCanvas(t.w,t.h);
      const ctx = bg.getContext("2d"); ctx.fillStyle = t.colors[0]; ctx.fillRect(0,0,t.w,t.h);
      setSource(bg, `${t.id}-editable.png`);
      app.layers = makeTemplateLayers(t);
      app.selectedLayer = "tpl-headline";
      app.tool = "size";
      refreshLayers(); syncControls(); scheduleRender(); scheduleAutosave();
      switchWorkspace("editor");
      document.querySelector('[data-tool="layers"]')?.click();
      notify(`${t.title} opened with ${app.layers.length} editable layers. Select an item in Layers to customize it.`);
      return true;
    }

    $("template-search")?.addEventListener("input", renderTemplateLibrary);
    $("template-filters")?.addEventListener("click", event => {
      const button = event.target.closest("[data-template-filter]");
      if (!button) return;
      activeTemplateCategory = button.dataset.templateFilter;
      $("template-filters").querySelectorAll(".template-filter").forEach(item => {
        const active = item === button; item.classList.toggle("active",active); item.setAttribute("aria-pressed",String(active));
      });
      renderTemplateLibrary();
    });
    renderTemplateLibrary();

    function openStarterTemplate(kind) {
      if (openLibraryTemplate(kind)) return;
      activeTemplateId = null;
      setSource(buildTemplateBackground(kind), `${kind}-editable-template.png`);
      app.layers = starterTemplateLayers(kind);
      app.selectedLayer = "template-headline";
      app.tool = "size";
      refreshLayers();
      syncControls();
      scheduleRender();
      scheduleAutosave();
      switchWorkspace("editor");
      document.querySelector('[data-tool="layers"]').click();
      notify("Editable template opened. Select any text or shape in Layers to customize it.");
    }

    $("template-grid")?.addEventListener("click", event => {
      const card = event.target.closest("[data-template-card]");
      const favoriteButton = event.target.closest(".template-favorite");
      if (favoriteButton && card) {
        const id = card.dataset.templateCard;
        if (favoriteTemplateIds.has(id)) favoriteTemplateIds.delete(id); else favoriteTemplateIds.add(id);
        renderTemplateLibrary(); return;
      }
      const more = event.target.closest("[data-template-more]");
      if (more) {
        const item = templateLibrary.find(t => t.id === more.dataset.templateMore);
        if (item) showDialog(item.title, `${item.format} · ${item.w} × ${item.h} px\n\nThis template opens as a complete layered design. Text, shapes and included photography can be replaced independently in the editor.`);
        return;
      }
      const customize = event.target.closest("[data-template]");
      if (customize) { openStarterTemplate(customize.dataset.template); return; }
      if (card && !event.target.closest("button")) openStarterTemplate(card.dataset.templateCard);
    });
    document.querySelectorAll("[data-template]:not(#template-grid [data-template])").forEach((button) => {
      button.addEventListener("click", () => openStarterTemplate(button.dataset.template));
    });
    document.addEventListener("click", event => {
      const trigger = event.target.closest("[data-go]");
      if (!trigger || !document.contains(trigger)) return;
      event.preventDefault();
      const destination = trigger.dataset.go;
      if (workspaceTitles?.[destination]) switchWorkspace(destination);
    });
    document.addEventListener("keydown",event=>{const trigger=event.target.closest('[data-go][role="button"]');if(!trigger||!['Enter',' '].includes(event.key))return;event.preventDefault();const destination=trigger.dataset.go;if(workspaceTitles?.[destination])switchWorkspace(destination);});

    const workspaceTitles = {
      home: ["Your creative workspace.", "A focused home for every stage of your product visuals."],
      templates: ["Start with a proven layout.", "Editable starter designs for mobile products and launch campaigns."],
      features: ["A complete creative toolkit.", "Explore the advanced capabilities available in Edsizer today."],
      editor: ["Your everyday image studio.", "Precise tools. Flexible output. A little less repetition."],
      icons: ["Design icons with precision.", "A dedicated icon workspace for app identity, adaptive previews and store-ready exports."],
      iconpark: ["Find an icon. Make it yours.", "Browse official IconPark artwork and customize editable SVG vectors."],
      licenses: ["Open-source licenses.", "Attribution and third-party license information for Edsizer assets."],
      batch: ["One workflow. Many images.", "Resize, convert, and package without uploading your files."],
      projects: ["Keep your work. Keep your style.", "Editable backups and a local Brand Kit."],
      integrations: ["About Edsizer.", "An independent creative workspace developed independently by Isaac."],
      store: ["Store Studio.", "Build a consistent, professional screenshot set for your app listing."],
      help: ["Help center.", "Quick answers and practical guidance."],
      contact: ["Contact Edsizer.", "Send a question, report an issue or discuss a partnership."],
      privacy: ["Privacy policy.", "How local editing, browser storage and contact links work."],
      terms: ["Terms of service.", "The terms for using Edsizer and its exported assets."]
    };

    // Keep each workspace's scroll position independent inside the shared main scroller.
    const workspaceScrollPositions = new Map();
    function switchWorkspace(workspace, updateHistory = true) {
      if (!workspaceTitles[workspace]) return;
      const mainScroller = document.querySelector(".shell main");
      if (mainScroller && app.workspace) workspaceScrollPositions.set(app.workspace, mainScroller.scrollTop);
      if (app.workspace === "store" && workspace !== "store" && app.storeDirty) {
        if (!confirm("Store Studio has unsaved changes. Leave without saving?")) return;
      }
      // Workspace-specific styles are non-blocking on the home screen.
      document.querySelectorAll("[data-workspace-style]").forEach((link) => {
        if (link.dataset.workspaceStyle === workspace) link.media = "all";
      });
      app.workspace = workspace;
      document.body.dataset.workspace = workspace;
      // Brief, non-blocking visual acknowledgement for SPA workspace changes.
      if (window.EdsizerPageFeedback) window.EdsizerPageFeedback.pulse();
      if (updateHistory && location.hash.slice(1) !== workspace) {
        history.pushState({ workspace }, "", `${location.pathname}${location.search}#${workspace}`);
      }
      const drawer=$("mobile-workspace-drawer"),drawerBackdrop=$("mobile-drawer-backdrop"),drawerTrigger=$("mobile-drawer-trigger");if(drawer){drawer.classList.remove("is-open");drawer.hidden=true;}if(drawerBackdrop)drawerBackdrop.hidden=true;if(drawerTrigger)drawerTrigger.setAttribute("aria-expanded","false");document.body.classList.remove("mobile-drawer-open");
      app.zoom = 1;
      const editing = workspace === "editor";

      $("home-page").hidden = workspace !== "home";
      $("iconpark-page").hidden = workspace !== "iconpark";
      $("licenses-page").hidden = workspace !== "licenses";
      if (workspace === "iconpark" && window.EdsizerIconPark) window.EdsizerIconPark.open();
      $("templates-page").hidden = workspace !== "templates";
      $("features-page").hidden = workspace !== "features";

      $("editor-page").hidden = !editing;
      $("icon-studio-page").hidden = workspace !== "icons";
      $("store-studio-page").hidden = workspace !== "store";
      $("batch-page").hidden = workspace !== "batch";
      $("projects-page").hidden = workspace !== "projects";
      $("integrations-page").hidden = workspace !== "integrations";
      ["help", "contact", "privacy", "terms"].forEach((name) => { const page = document.getElementById(name + "-page"); if (page) page.hidden = workspace !== name; });
      $("image-panels").hidden = workspace !== "editor";
      $("store-panel").hidden = workspace !== "store";
      $("workspace-title").textContent = workspaceTitles[workspace][0];
      $("workspace-subtitle").textContent = workspaceTitles[workspace][1];
      const saveButton = $("project-save");
      if (saveButton) {
        const showSave = workspace === "editor" ? !!app.source : workspace === "store" ? !!app.storeProject : false;
        saveButton.hidden = !showSave;
        const drawerSave = $("drawer-project-save"); if (drawerSave) drawerSave.hidden = !showSave;
        const saveLabel = saveButton.querySelector("span");
        if (saveLabel) saveLabel.textContent = "Save Project";
        const headerSave=$("header-save");if(headerSave)headerSave.hidden=!showSave;
      }
      const headerUndo=$("header-undo"),headerRedo=$("header-redo");if(headerUndo)headerUndo.hidden=workspace!=="editor";if(headerRedo)headerRedo.hidden=workspace!=="editor";
      const openImageButton = $("open-image");
      if (openImageButton) openImageButton.hidden = workspace === "store";
      const exportButton = $("header-export");
      if (exportButton) exportButton.hidden = workspace === "store";

      document.querySelectorAll("[data-workspace]").forEach((button) => {
        const active = button.dataset.workspace === workspace;
        button.classList.toggle("active", active);
        button.setAttribute("aria-current", active ? "page" : "false");
      });
      // Secondary workspaces are represented by the drawer navigation.
      // Do not reference the retired More trigger: it is not part of the DOM.
      clearCrop();
      scheduleRender();
      if (mainScroller) {
        const nextScrollTop = workspaceScrollPositions.get(workspace) || 0;
        requestAnimationFrame(() => { mainScroller.scrollTop = nextScrollTop; });
      }
    }

    window.addEventListener("popstate", () => {
      const requested = location.hash.slice(1).toLowerCase();
      switchWorkspace(workspaceTitles[requested] ? requested : "home", false);
    });

    document.querySelectorAll("[data-workspace]").forEach((button) => {
      button.onclick = () => switchWorkspace(button.dataset.workspace);
    });
    const drawer=$("mobile-workspace-drawer"),drawerBackdrop=$("mobile-drawer-backdrop"),drawerTrigger=$("mobile-drawer-trigger"),drawerClose=$("mobile-drawer-close");
    const closeDrawer=()=>{if(!drawer||drawer.hidden)return;drawer.classList.remove("is-open");drawer.hidden=true;drawerBackdrop.hidden=true;drawerTrigger.setAttribute("aria-expanded","false");document.body.classList.remove("mobile-drawer-open");drawerTrigger.focus({preventScroll:true});};
    const openDrawer=()=>{if(!drawer)return;drawer.hidden=false;drawerBackdrop.hidden=false;document.body.classList.add("mobile-drawer-open");drawerTrigger.setAttribute("aria-expanded","true");requestAnimationFrame(()=>{drawer.classList.add("is-open");drawer.querySelector("[data-workspace]")?.focus({preventScroll:true});});};
    drawerTrigger?.addEventListener("click",()=>drawer.hidden?openDrawer():closeDrawer());drawerClose?.addEventListener("click",closeDrawer);drawerBackdrop?.addEventListener("click",closeDrawer);
    document.addEventListener("keydown",event=>{if(event.key==="Escape"&&drawer&&!drawer.hidden)closeDrawer();});
    $("header-undo")?.addEventListener("click",()=>$("undo").click());$("header-redo")?.addEventListener("click",()=>$("redo").click());$("header-save")?.addEventListener("click",()=>$("project-save").click());

     document.querySelectorAll("[data-tool]").forEach((button) => {
      button.onclick = () => {
        if (app.workspace !== "editor") switchWorkspace("editor");
        const sameTool = app.tool === button.dataset.tool && !document.querySelector(`[data-panel="${app.tool}"]`)?.hidden;
        app.tool = button.dataset.tool;

        document.querySelectorAll("[data-tool]").forEach((item) => {
          item.classList.toggle("active", item === button);
          item.setAttribute("aria-pressed", String(item === button));
        });

        document.querySelectorAll("[data-panel]").forEach((panel) => {
          panel.hidden = sameTool ? true : panel.dataset.panel !== app.tool;
        });
        document.querySelectorAll("[data-tool]").forEach((item) => item.setAttribute("aria-expanded", String(!sameTool && item === button)));

        canvas.style.cursor = ["crop", "brush"].includes(app.tool) ? "crosshair" : "default";
        clearCrop();
      };
    });

    for (const id of [
      "store-size", "store-title", "store-subtitle", "store-background",
      "store-text-color", "store-frame", "store-angle", "store-gradient",
      "store-rtl"
    ]) {
      $(id).addEventListener("input", () => {
        $("store-angle-output").textContent = $("store-angle").value + "°";
        scheduleRender();
      });
    }

    $("filter-style").onchange = () => {
      if (app.source) recordHistory();
      app.style = $("filter-style").value;
      scheduleRender();
    };

    $("reset-adjustments").onclick = () => {
      if (requireImage()) mutate(() => app.adjustments = { ...DEFAULT_ADJUSTMENTS });
    };

    $("zoom-in").onclick = () => { app.zoom = Math.min(5, app.zoom * 1.25); scheduleRender(); };
    $("zoom-out").onclick = () => { app.zoom = Math.max(.25, app.zoom / 1.25); scheduleRender(); };
    $("zoom-fit").onclick = () => { app.zoom = 1; scheduleRender(); };
    const zoomStage=$("stage");const touchPointers=new Map();let pinchStart=null;
    zoomStage.addEventListener("pointerdown",event=>{if(event.pointerType!=="touch"||app.workspace!=="editor"||["crop","brush"].includes(app.tool))return;touchPointers.set(event.pointerId,{x:event.clientX,y:event.clientY});if(typeof zoomStage.setPointerCapture==="function")zoomStage.setPointerCapture(event.pointerId);if(touchPointers.size===2){const pts=[...touchPointers.values()];pinchStart={distance:Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y),zoom:app.zoom};event.preventDefault();}});
    zoomStage.addEventListener("pointermove",event=>{if(!touchPointers.has(event.pointerId))return;const previous=touchPointers.get(event.pointerId);touchPointers.set(event.pointerId,{x:event.clientX,y:event.clientY});if(touchPointers.size>=2&&pinchStart){const pts=[...touchPointers.values()],distance=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);app.zoom=Math.max(.25,Math.min(5,pinchStart.zoom*distance/Math.max(1,pinchStart.distance)));scheduleRender();event.preventDefault();}else if(touchPointers.size===1&&app.zoom>1){zoomStage.scrollLeft+=previous.x-event.clientX;zoomStage.scrollTop+=previous.y-event.clientY;event.preventDefault();}});
    ["pointerup","pointercancel","lostpointercapture"].forEach(type=>zoomStage.addEventListener(type,event=>{touchPointers.delete(event.pointerId);if(touchPointers.size<2)pinchStart=null;}));

    /* ==========================================================
       06. FILE INPUT, GEOMETRY & MANUAL ERASE
       ========================================================== */

    async function decodeImage(file) {
      if (file.size > LIMITS.file) throw new Error("Choose an image smaller than 25 MB.");
      if (!file.type.startsWith("image/") && !/\.(png|jpe?g|webp|avif|gif|bmp|svg|ico)$/i.test(file.name)) {
        throw new Error("Choose an image file.");
      }
let imageFile = file;
      if (file.type === "image/svg+xml" || /\.svg$/i.test(file.name)) {
        if (typeof window.EdsizerSanitizeSvg !== "function") throw new Error("SVG security tools are unavailable. Refresh Edsizer and try again.");
        const rawSvg = await file.text();
        const cleanSvg = window.EdsizerSanitizeSvg(rawSvg);
        imageFile = new Blob([cleanSvg], { type: "image/svg+xml" });
      }
      const url = URL.createObjectURL(imageFile);

      try {
        const image = new Image();
        image.src = url;
        await image.decode();

        if (!validSize(image.naturalWidth, image.naturalHeight)) {
          throw new Error("Use images up to 8,192 px per side and 16 megapixels.");
        }

        const result = createCanvas(image.naturalWidth, image.naturalHeight);
        result.getContext("2d").drawImage(image, 0, 0);
        return result;
      } finally {
        URL.revokeObjectURL(url);
      }
    }
function setSource(image, filename) {
      app.projectId = (window.crypto?.randomUUID?.() || `edsizer-${Date.now()}-${Math.random().toString(36).slice(2,8)}`);
      app.source = image;
      app.original = cloneCanvas(image);
      app.filename = filename.replace(/\.[^.]+$/, "");
      app.adjustments = { ...DEFAULT_ADJUSTMENTS };
      app.layers = [];
      app.selectedLayer = null;
      app.style = "none";
      app.history = [];
      app.future = [];
      app.zoom = 1;
      $("document-name").textContent = filename;
      syncControls();
      scheduleRender();
      scheduleAutosave();
    }

    async function openImage(file) {
      if (!file || app.busy) return;
      app.busy = true;

      try {
        setSource(await decodeImage(file), file.name);
        notify("Image opened. No upload was made.");
      } catch (error) {
        notify(error.message || "This format could not be opened.");
      } finally {
        app.busy = false;
        $("image-input").value = "";
      }
    }

    $("open-image").onclick = $("choose-image").onclick = () => $("image-input").click();
    $("image-input").onchange = (event) => openImage(event.target.files[0]);

    $("sample-image").onclick = () => {
      const image = createCanvas(900, 1500);
      const context = image.getContext("2d");

      context.fillStyle = "#f5f7ef";
      context.fillRect(0, 0, 900, 1500);
      context.fillStyle = "#006a60";
      context.fillRect(0, 0, 900, 410);
      context.fillStyle = "white";
      context.font = "700 60px Manrope";
      context.fillText("A better everyday.", 65, 170);
      context.font = "30px DM Sans";
      context.fillText("Your ideas, beautifully organized.", 65, 240);

      ["Find your focus", "Make room for ideas", "Create something good", "Celebrate progress"].forEach((title, index) => {
        context.fillStyle = ["#d9f2e7", "#e6edcc", "#e2ece5", "#d9e9df"][index];
        roundedPath(context, 60, 465 + index * 220, 780, 180, 20);
        context.fill();
        context.fillStyle = "#20352d";
        context.font = "700 35px Manrope";
        context.fillText(title, 95, 540 + index * 220);
        context.font = "25px DM Sans";
        context.fillText("A sample app screen, rendered locally.", 95, 590 + index * 220);
      });

      setSource(image, "sample-app.png");
    };
     ["dragenter", "dragover"].forEach((type) => {
      $("stage").addEventListener(type, (event) => {
        event.preventDefault();
        $("stage").classList.add("dragging");
      });
    });

    $("stage").addEventListener("dragleave", (event) => {
      if (!$("stage").contains(event.relatedTarget)) $("stage").classList.remove("dragging");
    });

    $("stage").addEventListener("drop", (event) => {
      event.preventDefault();
      $("stage").classList.remove("dragging");
      openImage(event.dataTransfer.files[0]);
    });

    window.addEventListener("dragover", (event) => event.preventDefault());
    window.addEventListener("drop", (event) => event.preventDefault());

    document.addEventListener("paste", (event) => {
      if (["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) return;
      const item = [...(event.clipboardData?.items || [])].find((entry) => entry.type.startsWith("image/"));
      if (item) openImage(item.getAsFile());
    });

    $("size-preset").onchange = () => {
      if (!$("size-preset").value) return;
      const [width, height] = $("size-preset").value.split(",");
      $("width").value = width;
      $("height").value = height;
      $("aspect-lock").checked = false;
    };

    $("width").oninput = () => {
      if (app.source && $("aspect-lock").checked) {
        $("height").value = Math.max(1, Math.round(Number($("width").value) * app.source.height / app.source.width));
      }
    };
     $("height").oninput = () => {
      if (app.source && $("aspect-lock").checked) {
        $("width").value = Math.max(1, Math.round(Number($("height").value) * app.source.width / app.source.height));
      }
    };

    $("resize-image").onclick = () => {
      if (!requireImage()) return;
      const width = Number($("width").value);
      const height = Number($("height").value);

      if (!validSize(width, height)) return notify("Use whole dimensions up to 8,192 px and 16 megapixels.");

      mutate(() => {
        const result = createCanvas(width, height);
        drawFit(result.getContext("2d"), app.source, 0, 0, width, height, $("fit-mode").value);
        app.source = result;
      });
    };

    function transformImage(rotation) {
      if (!requireImage()) return;

      mutate(() => {
        const width = rotation ? app.source.height : app.source.width;
        const height = rotation ? app.source.width : app.source.height;
        const result = createCanvas(width, height);
        const context = result.getContext("2d");
        context.translate(width / 2, height / 2);

        if (rotation) context.rotate(Math.PI / 2);
        else context.scale(-1, 1);

        context.drawImage(app.source, -app.source.width / 2, -app.source.height / 2);
        app.source = result;
      });
     }
     $("rotate-image").onclick = () => transformImage(true);
    $("flip-image").onclick = () => transformImage(false);

    function imagePoint(event) {
      const rectangle = canvas.getBoundingClientRect();

      return {
        x: Math.max(0, Math.min(app.source.width, (event.clientX - rectangle.left) * app.source.width / rectangle.width)),
        y: Math.max(0, Math.min(app.source.height, (event.clientY - rectangle.top) * app.source.height / rectangle.height))
      };
    }

    function clearCrop() {
      $("crop-box").hidden = true;
    }

    function showCrop() {
      if (!app.source) return;

      const x = Number($("crop-x").value);
      const y = Number($("crop-y").value);
      const width = Number($("crop-w").value);
      const height = Number($("crop-h").value);

      $("crop-box").hidden = false;
      if (!$("crop-box").children.length) {
        ["nw","ne","se","sw"].forEach((corner) => { const handle=document.createElement("span"); handle.className="crop-handle crop-handle-"+corner; handle.dataset.handle=corner; handle.setAttribute("role","button"); handle.setAttribute("aria-label",`Resize crop ${corner.toUpperCase()} corner`); handle.tabIndex=0; $("crop-box").append(handle); });
      }
      Object.assign($("crop-box").style, {
        left: x / app.source.width * 100 + "%",
        top: y / app.source.height * 100 + "%",
        width: width / app.source.width * 100 + "%",
        height: height / app.source.height * 100 + "%"
      });
    }
["crop-x", "crop-y", "crop-w", "crop-h"].forEach((id) => $(id).oninput = showCrop);
    let cropHandleGesture = null;
    $("crop-box").addEventListener("pointerdown", (event) => {
      const handle=event.target.closest("[data-handle]"); if(!handle||!app.source)return;
      event.preventDefault();event.stopPropagation();const x=Number($("crop-x").value),y=Number($("crop-y").value),w=Number($("crop-w").value),h=Number($("crop-h").value);
      cropHandleGesture={pointerId:event.pointerId,corner:handle.dataset.handle,left:x,top:y,right:x+w,bottom:y+h};handle.setPointerCapture(event.pointerId);
    });
    $("crop-box").addEventListener("keydown",(event)=>{const handle=event.target.closest("[data-handle]");if(!handle||!app.source||!event.key.startsWith("Arrow"))return;event.preventDefault();const step=event.shiftKey?10:1;let x=Number($("crop-x").value),y=Number($("crop-y").value),w=Number($("crop-w").value),h=Number($("crop-h").value);const corner=handle.dataset.handle;let dx=event.key==="ArrowLeft"?-step:event.key==="ArrowRight"?step:0;let dy=event.key==="ArrowUp"?-step:event.key==="ArrowDown"?step:0;if(corner.includes("w")){const right=x+w;x=Math.max(0,Math.min(right-1,x+dx));w=right-x;}else if(corner.includes("e")){w=Math.max(1,Math.min(app.source.width-x,w+dx));}if(corner.includes("n")){const bottom=y+h;y=Math.max(0,Math.min(bottom-1,y+dy));h=bottom-y;}else if(corner.includes("s")){h=Math.max(1,Math.min(app.source.height-y,h+dy));}$("crop-x").value=x;$("crop-y").value=y;$("crop-w").value=w;$("crop-h").value=h;showCrop();handle.focus();});
    document.addEventListener("pointermove",(event)=>{if(!cropHandleGesture||event.pointerId!==cropHandleGesture.pointerId)return;event.preventDefault();const p=imagePoint(event),g=cropHandleGesture,min=1;let x=g.left,y=g.top,w=g.right-g.left,h=g.bottom-g.top;
      if(g.corner==="nw"){x=Math.min(g.right-min,Math.max(0,p.x));y=Math.min(g.bottom-min,Math.max(0,p.y));w=g.right-x;h=g.bottom-y;}
      if(g.corner==="ne"){y=Math.min(g.bottom-min,Math.max(0,p.y));w=Math.max(min,Math.min(app.source.width-g.left,p.x-g.left));h=g.bottom-y;}
      if(g.corner==="se"){w=Math.max(min,Math.min(app.source.width-g.left,p.x-g.left));h=Math.max(min,Math.min(app.source.height-g.top,p.y-g.top));}
      if(g.corner==="sw"){x=Math.min(g.right-min,Math.max(0,p.x));w=g.right-x;h=Math.max(min,Math.min(app.source.height-g.top,p.y-g.top));}
      $("crop-x").value=Math.floor(x);$("crop-y").value=Math.floor(y);$("crop-w").value=Math.max(1,Math.floor(w));$("crop-h").value=Math.max(1,Math.floor(h));showCrop();
    },{passive:false});
    document.addEventListener("pointerup",(event)=>{if(cropHandleGesture&&event.pointerId===cropHandleGesture.pointerId)cropHandleGesture=null;});
    document.addEventListener("pointercancel",()=>{cropHandleGesture=null;});
    function resetCropRegion(){if(!app.source)return;$("crop-x").value=0;$("crop-y").value=0;$("crop-w").value=app.source.width;$("crop-h").value=app.source.height;showCrop();}
    $("crop-reset").addEventListener("click",resetCropRegion);$("crop-fit").addEventListener("click",resetCropRegion);$("crop-cancel").addEventListener("click",()=>{clearCrop();notify("Crop selection cancelled.");});

    function eraseStroke(point) {
      const context = app.source.getContext("2d");
      context.save();
      context.globalCompositeOperation = "destination-out";
      context.lineWidth = Number($("brush-size").value);
      context.lineCap = "round";
      context.lineJoin = "round";
      context.beginPath();
      context.moveTo(lastBrushPoint?.x ?? point.x, lastBrushPoint?.y ?? point.y);
      context.lineTo(point.x + .01, point.y + .01);
      context.stroke();
      context.restore();
      lastBrushPoint = point;
      scheduleRender();
           }
     canvas.addEventListener("pointerdown", (event) => {
      if (!app.source || app.workspace !== "editor") return;
      // Template text is directly editable: tap/click the text on the canvas
      // to select it and open a simple replacement prompt.
      if (activeTemplateId && !["crop", "brush"].includes(app.tool)) {
        const point = imagePoint(event);
        const photoSlot = [...app.layers].reverse().find(layer => layer.type === "image" &&
          point.x >= app.source.width * layer.x / 100 && point.x <= app.source.width * (layer.x + layer.width) / 100 &&
          point.y >= app.source.height * layer.y / 100 && point.y <= app.source.height * (layer.y + layer.height) / 100);
        if (photoSlot) {
          event.preventDefault(); app.selectedLayer = photoSlot.id; app.replacePhotoLayerId = photoSlot.id; refreshLayers();
          $("layer-image-input").click(); return;
        }
        const hit = [...app.layers].reverse().find(layer => layer.type === "text" &&
          point.x >= app.source.width * layer.x / 100 && point.x <= app.source.width * (layer.x + layer.width) / 100 &&
          point.y >= app.source.height * layer.y / 100 && point.y <= app.source.height * (layer.y + layer.height) / 100);
        if (hit) {
          event.preventDefault();
          app.selectedLayer = hit.id;
          refreshLayers();
          const replacement = window.prompt("Replace this text", hit.content);
          if (replacement !== null) {
            recordHistory();
            hit.content = replacement.slice(0, 1000);
            refreshLayers(); scheduleRender(); scheduleAutosave();
            notify("Text updated. You can continue editing it in the Layers panel.");
          }
          return;
        }
      }
      if (!["crop", "brush"].includes(app.tool)) return;

      event.preventDefault();
      canvas.setPointerCapture(event.pointerId);
      const point = imagePoint(event);
      gesture = { tool: app.tool, start: point };

      if (app.tool === "brush") {
        recordHistory();
        app.source = cloneCanvas(app.source);
        lastBrushPoint = null;
        eraseStroke(point);
      }
    });

    canvas.addEventListener("pointermove", (event) => {
      if (!gesture) return;
      const point = imagePoint(event);

      if (gesture.tool === "brush") {
        eraseStroke(point);
        return;
      }
       $("crop-x").value = Math.floor(Math.min(point.x, gesture.start.x));
      $("crop-y").value = Math.floor(Math.min(point.y, gesture.start.y));
      $("crop-w").value = Math.max(1, Math.floor(Math.abs(point.x - gesture.start.x)));
      $("crop-h").value = Math.max(1, Math.floor(Math.abs(point.y - gesture.start.y)));
      showCrop();
    });

    function endGesture() {
      const changed = gesture?.tool === "brush";
      gesture = null;
      lastBrushPoint = null;
      if (changed) scheduleAutosave();
    }

    canvas.addEventListener("pointerup", endGesture);
    canvas.addEventListener("pointercancel", endGesture);
    $("brush-size").oninput = () => $("brush-size-output").textContent = $("brush-size").value;

    function applyCrop(erase) {
      if (!requireImage()) return;

      const x = Number($("crop-x").value);
      const y = Number($("crop-y").value);
      const width = Number($("crop-w").value);
      const height = Number($("crop-h").value);

      if (![x, y, width, height].every(Number.isInteger)
        || x < 0 || y < 0 || width < 1 || height < 1
        || x + width > app.source.width || y + height > app.source.height) {
        return notify("The crop region must fit inside the image.");
      }

      mutate(() => {
        if (erase) {
          app.source = cloneCanvas(app.source);
          app.source.getContext("2d").clearRect(x, y, width, height);
        } else {
          const result = createCanvas(width, height);
          result.getContext("2d").drawImage(app.source, x, y, width, height, 0, 0, width, height);
          app.source = result;
        }
      });
       clearCrop();
    }

    $("crop-image").onclick = () => applyCrop(false);
    $("cut-region").onclick = () => applyCrop(true);

    $("reset").onclick = () => {
      if (!requireImage()) return;

      mutate(() => {
        app.source = cloneCanvas(app.original);
        app.adjustments = { ...DEFAULT_ADJUSTMENTS };
        app.style = "none";
        app.layers = [];
        app.selectedLayer = null;
      });
    };
/* ==========================================================
       07. EXPORT, PREFLIGHT & NATIVE SHARING
       ========================================================== */

    async function encodeICO(image) {
      const small = createCanvas(32, 32);
      drawFit(small.getContext("2d"), image, 0, 0, 32, 32);
      const png = await (await toBlob(small)).arrayBuffer();
      const header = new ArrayBuffer(22);
      const view = new DataView(header);

      view.setUint16(2, 1, true);
      view.setUint16(4, 1, true);
      view.setUint8(6, 32);
      view.setUint8(7, 32);
      view.setUint16(10, 1, true);
      view.setUint16(12, 32, true);
      view.setUint32(14, png.byteLength, true);
      view.setUint32(18, 22, true);

      return new Blob([header, png], { type: "image/x-icon" });
    }

    async function encodeOutput(image, type = $("export-format").value) {
      if (type === "image/x-icon") return encodeICO(image);

      if (type === "image/svg+xml") {
        return new Blob([
          `<svg xmlns="http://www.w3.org/2000/svg" width="${image.width}" height="${image.height}"><image width="${image.width}" height="${image.height}" href="${image.toDataURL()}"/></svg>`
        ], { type });
      }

      if (type === "image/jpeg") {
        const opaque = createCanvas(image.width, image.height);
        const context = opaque.getContext("2d");
        context.fillStyle = "white";
        context.fillRect(0, 0, opaque.width, opaque.height);
        context.drawImage(image, 0, 0);
        image = opaque;
      }
let quality = Number($("export-quality").value) / 100;
      let blob = await toBlob(image, type, quality);
      const target = Number($("export-target").value) * 1024;

      if (blob.type !== type) notify(`This browser exported ${fileExtension(blob.type).toUpperCase()} instead.`);

      if (target && type !== "image/png" && blob.type === type) {
        while (blob.size > target && quality > .11) {
          quality = Math.max(.1, quality - .1);
          blob = await toBlob(image, type, quality);
        }
      }

      if (target && blob.size > target) notify("The size target could not be reached. Resize or choose a lossy format.");
      return blob;
    }

    async function exportCurrent() {
      if (!requireImage() || app.busy) return;
      app.busy = true;

      try {
        if (document.fonts) await document.fonts.ready;
        await new Promise((resolve) => setTimeout(resolve, 0));
        const blob = await encodeOutput(renderOutput(false));
        download(blob, `${safeName(app.filename)}-${app.workspace}.${fileExtension(blob.type)}`);
        notify(`Export ready: ${(blob.size / 1024).toFixed(1)} KB.`);
      } catch (error) {
        notify(error.message || "Export failed.");
      } finally {
        app.busy = false;
      }
         }
     $("export-image").onclick = $("header-export").onclick = exportCurrent;
    $("export-quality").oninput = () => $("export-quality-output").textContent = $("export-quality").value + "%";

    $("preflight").onclick = () => {
      if (!requireImage()) return;

      const image = renderOutput(true);
      const pixels = image.getContext("2d").getImageData(0, 0, image.width, image.height).data;
      let transparent = false;

      for (let index = 3; index < pixels.length; index += 4) {
        if (pixels[index] < 255) {
          transparent = true;
          break;
        }
      }

      const [width, height] = outputDimensions();

      showDialog("Output preflight", [
        `Canvas: ${width} × ${height} px.`,
        `Format requested: ${fileExtension($("export-format").value).toUpperCase()}.`,
        transparent ? "Transparency detected. Check destination requirements." : "Preview is opaque.",
        width > app.source.width || height > app.source.height ? "The source may be enlarged. Inspect exported sharpness." : "Source resolution is sufficient for this canvas.",
        "This is a basic pixel preflight, not a guarantee of store approval.",
        "Verify current device sizes, alpha rules, content and asset requirements in the official submission portal."
      ].join("\n\n"));
    };
$("share-image").onclick = async () => {
      if (!requireImage()) return;

      try {
        const blob = await toBlob(renderOutput(false));
        const file = new File([blob], `${safeName(app.filename)}.png`, { type: "image/png" });

        if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
          await navigator.share({ files: [file], title: "Created with Edsizer" });
        } else {
          download(blob, file.name);
          notify("Native file sharing is unavailable. Attach the download in your social app.");
        }
      } catch (error) {
        if (error.name !== "AbortError") notify("Sharing failed. Export and share the image manually.");
      }
    };
     /* ==========================================================
       08. SELF-CONTAINED ZIP PACKAGING
       ========================================================== */

     /* ==========================================================
       10. STORE STUDIO — MULTI-SLIDE, STORE-READY WORKFLOW
       Original vector device artwork; no third-party mock-up assets.
       ========================================================== */
    const storeThemes = {
      clean:{bg:"#eaf2ed",ink:"#193a32",accent:"#087d70",end:"#d4e7dc"}, dark:{bg:"#111a22",ink:"#f4f7f8",accent:"#77e0c0",end:"#263844"}, fintech:{bg:"#e3f4ef",ink:"#123c36",accent:"#07866f",end:"#c7e7dc"}, wellness:{bg:"#f1eee5",ink:"#34483b",accent:"#76977a",end:"#e6d9c6"}, productivity:{bg:"#f0f2ff",ink:"#20264c",accent:"#5659d8",end:"#d6dcff"}, playful:{bg:"#fff0e8",ink:"#39233b",accent:"#ed7656",end:"#f8d4c8"}, mono:{bg:"#f2f2f0",ink:"#151515",accent:"#555555",end:"#dededb"}, soft:{bg:"#f0eaff",ink:"#33264f",accent:"#8c69d9",end:"#d8d0f7"}, contrast:{bg:"#ffffff",ink:"#101010",accent:"#005fcc",end:"#e9f1ff"}, business:{bg:"#edf1f5",ink:"#1b2b40",accent:"#315f88",end:"#d7e2ed"}, editorial:{bg:"#f4eadc",ink:"#3b2923",accent:"#b45c3e",end:"#ead5bf"}, blue:{bg:"#e5f2ff",ink:"#122f50",accent:"#1677d2",end:"#c8e3ff"}, green:{bg:"#e8f4e7",ink:"#1d3d29",accent:"#39874e",end:"#cde5ca"}, purple:{bg:"#f0e9ff",ink:"#33234f",accent:"#8753c7",end:"#ded0f4"}, orange:{bg:"#fff0dc",ink:"#422819",accent:"#d86c20",end:"#f7d5ad"}, navy:{bg:"#14243b",ink:"#f4f6fb",accent:"#78b7ed",end:"#263f60"}, "light-accent":{bg:"#f8fbf9",ink:"#182f2a",accent:"#087d70",end:"#e5f2eb"}, neon:{bg:"#10151f",ink:"#f4f8ff",accent:"#7bffcf",end:"#242c40"}
    };
    const storeTemplateDefaults = {
      clean:{layout:"hero",device:"iphone"}, bold:{layout:"split",device:"android"}, editorial:{layout:"editorial",device:"iphone"}, gradient:{layout:"minimal",device:"iphone"}
    };
    let storeRenderToken = 0;
    let storeDragIndex = null;
    function makeStoreSlide(data={}) {
      return { id: data.id || `slide-${Date.now()}-${Math.random().toString(36).slice(2,7)}`, name:data.name || "App screen", screenshot:data.screenshot || "", secondaryScreenshot:data.secondaryScreenshot || "", photoMockup:data.photoMockup || "", photoScreen:data.photoScreen || {x:25,y:20,w:50,h:60,r:5}, screenFit:data.screenFit || "cover", screenZoom:Number(data.screenZoom)||100, screenX:Number(data.screenX)||0, screenY:Number(data.screenY)||0, headline:data.headline ?? "Everything you need, in one place.", subtitle:data.subtitle ?? "A simpler way to get more from every day.", layout:data.layout || "hero", angle:Number(data.angle)||0, accent:data.accent || storeThemes.clean.accent, background:data.background || storeThemes.clean.bg, device:data.device || "iphone", finish:data.finish || "titanium", tilt:data.tilt||"flat", floatingCallouts:Array.isArray(data.floatingCallouts)?data.floatingCallouts:[], callout:data.callout || "", rating:data.rating || "", pattern:data.pattern||"none", subtitleOffset:Number(data.subtitleOffset)||0, titleSize:Number(data.titleSize)||100, titleWeight:Number(data.titleWeight)||800, textWidth:Number(data.textWidth)||100, bodySize:Number(data.bodySize)||100, lineHeight:Number(data.lineHeight)||112, letterSpacing:Number(data.letterSpacing)||0, textAlign:data.textAlign||(data.layout==="split"?"left":"center"), titleOffset:Number(data.titleOffset)||0, createdAt:data.createdAt || new Date().toISOString() };
    }
    function currentStoreSlide(){ return app.storeProject?.slides?.[app.storeSelected] || null; }
    let storeAutosaveTimer = 0;
    function setStoreDirty(message="Unsaved changes") { app.storeDirty=true; const status=$("ss-save-status"); if(status) status.textContent=message; const button=$("project-save"); if(button) button.hidden=!app.storeProject; clearTimeout(storeAutosaveTimer); if(app.storeProject) storeAutosaveTimer=setTimeout(()=>saveStoreStudioProject({silent:true}),1250); }
    function setStoreControlsEnabled(enabled){
      const editable=enabled&&app.storeEditing!==false;
      ["ss-headline","ss-subtitle","ss-callout","ss-rating","ss-screen-fit","ss-screen-zoom","ss-screen-x","ss-screen-y","ss-secondary","ss-secondary-remove","ss-add-text","ss-duplicate-text","ss-remove-text","ss-layout","ss-frame-angle","ss-accent","ss-background","ss-title-size","ss-title-weight","ss-text-width","ss-body-size","ss-line-height","ss-letter-spacing","ss-text-align","ss-title-offset","ss-subtitle-offset","ss-tilt","ss-floating-type","ss-floating-text","ss-add-floating","ss-replace","ss-duplicate","ss-delete","ss-reset","ss-move-up","ss-move-down"].forEach(id=>{const el=$(id);if(el)el.disabled=!editable;});
      ["ss-export-one","ss-export-all","ss-sync-style","ss-export-sizes","ss-edit-mode","ss-save-screen"].forEach(id=>{const el=$(id);if(el)el.disabled=!enabled;});
      document.querySelectorAll("#ss-layout-swatches button,#ss-theme-swatches button,#ss-pattern-swatches button").forEach(button=>button.disabled=!editable);
      $("ss-edit-mode").textContent=editable?"Editing Screen":"Edit Screen";$("ss-save-screen").disabled=!enabled||!editable;
    }
    function setStoreTheme(themeKey, applyAll=true){ const theme=storeThemes[themeKey]||storeThemes.clean; if(!app.storeProject) return; app.storeProject.theme=themeKey; $("ss-theme").value=themeKey; app.storeProject.template=$("ss-template").value; app.storeProject.device=$("ss-device").value; app.storeProject.finish=$("ss-finish").value; app.storeProject.slides.forEach(slide=>{ if(applyAll){slide.background=theme.bg;slide.accent=theme.accent;slide.device=app.storeProject.device;slide.finish=app.storeProject.finish;} }); if(applyAll && currentStoreSlide()) syncStoreInspector(); renderStoreStudio(); setStoreDirty("Theme updated · save project to keep your changes"); }
    function startStoreProject(){
      const template=$("ss-template").value; const defaults=storeTemplateDefaults[template]||storeTemplateDefaults.clean;
      app.storeEditing=true;app.storeProject={id:(window.crypto?.randomUUID?.() || `edsizer-store-${Date.now()}-${Math.random().toString(36).slice(2,8)}`),projectType:"store",version:1,name:$("ss-project-name").value.trim()||"Store screenshot set",format:$("ss-format").value,theme:$("ss-theme").value,template,device:$("ss-device").value||defaults.device,finish:$("ss-finish").value,slides:[]}; updateStoreExportOptions(); app.storeSelected=0; app.storeDirty=false;
      $("store-workflow").hidden=false; $("store-upload-trigger").disabled=false; $("store-create").textContent="New set"; setStoreControlsEnabled(false); const saveButton=$("project-save"); if(saveButton)saveButton.hidden=false; renderStoreStudio(); $("ss-save-status").textContent="New project · add your real app screenshots";
    }
    function syncStoreInspector(){
      const slide=currentStoreSlide(),enabled=!!slide;setStoreControlsEnabled(enabled);$("ss-slide-number").textContent=enabled?`${app.storeSelected+1}/${app.storeProject.slides.length}`:"—";
      document.querySelectorAll("#ss-layout-swatches [data-layout]").forEach(button=>button.classList.toggle("active",!!slide&&button.dataset.layout===slide.layout));document.querySelectorAll("#ss-theme-swatches [data-theme]").forEach(button=>button.classList.toggle("active",!!app.storeProject&&button.dataset.theme===app.storeProject.theme));document.querySelectorAll("#ss-pattern-swatches [data-pattern]").forEach(button=>button.classList.toggle("active",!!slide&&button.dataset.pattern===(slide.pattern||"none")));
      const assign=(id,value)=>{const element=$(id);if(document.activeElement!==element)element.value=value;};
      if(!slide){["ss-headline","ss-subtitle","ss-callout"].forEach(id=>assign(id,""));return;}
      assign("ss-headline",slide.headline);assign("ss-subtitle",slide.subtitle);assign("ss-callout",slide.callout||"");assign("ss-rating",slide.rating||"");assign("ss-screen-fit",slide.screenFit||"cover");assign("ss-screen-zoom",slide.screenZoom||100);assign("ss-screen-x",slide.screenX||0);assign("ss-screen-y",slide.screenY||0);assign("ss-layout",slide.layout);assign("ss-frame-angle",slide.angle);assign("ss-finish",slide.finish||"titanium");assign("ss-tilt",slide.tilt||"flat");assign("ss-floating-type","feature");assign("ss-accent",slide.accent);assign("ss-background",slide.background);assign("ss-title-size",slide.titleSize);assign("ss-title-weight",String(slide.titleWeight));assign("ss-text-width",slide.textWidth);assign("ss-body-size",slide.bodySize);assign("ss-line-height",slide.lineHeight);assign("ss-letter-spacing",slide.letterSpacing);assign("ss-text-align",slide.textAlign);assign("ss-title-offset",slide.titleOffset);assign("ss-subtitle-offset",slide.subtitleOffset);
      renderStoreFloatingList(slide);$("ss-angle-output").textContent=`${slide.angle}°`;$("ss-title-size-output").textContent=`${slide.titleSize}%`;$("ss-text-width-output").textContent=`${slide.textWidth}%`;$("ss-body-size-output").textContent=`${slide.bodySize}%`;$("ss-line-height-output").textContent=`${slide.lineHeight}%`;$("ss-letter-spacing-output").textContent=String(slide.letterSpacing);$("ss-title-offset-output").textContent=String(slide.titleOffset);$("ss-subtitle-offset-output").textContent=String(slide.subtitleOffset);$("ss-screen-zoom-output").textContent=`${slide.screenZoom||100}%`;$("ss-screen-x-output").textContent=`${slide.screenX||0}%`;$("ss-screen-y-output").textContent=`${slide.screenY||0}%`;$("ss-move-up").disabled=app.storeSelected===0;$("ss-move-down").disabled=app.storeSelected===app.storeProject.slides.length-1;$("ss-secondary-remove").disabled=!slide.secondaryScreenshot;$("ss-preview-label").textContent=slide.name;
    }
    function renderStoreSlideList(){
      const list=$("ss-slides"); list.replaceChildren(); const slides=app.storeProject?.slides||[]; $("ss-count").textContent=slides.length;
      slides.forEach((slide,index)=>{
        const item=document.createElement("article");item.className="store-slide-card"+(index===app.storeSelected?" active":"");item.draggable=true;item.dataset.index=index;
        const select=document.createElement("button");select.type="button";select.className="store-slide-select";select.setAttribute("aria-label",`Select slide ${index+1}: ${slide.name}`);
        const thumb=document.createElement("span");thumb.className="store-slide-thumb";
        if(slide.screenshot){const image=document.createElement("img");image.src=slide.screenshot;image.alt="";image.loading="lazy";thumb.append(image);}else thumb.textContent=String(index+1).padStart(2,"0");
        const meta=document.createElement("span");meta.className="store-slide-meta";const title=document.createElement("strong");title.textContent=slide.headline||slide.name;const sub=document.createElement("small");sub.textContent=slide.name;meta.append(title,sub);select.append(thumb,meta);
        select.addEventListener("click",()=>{app.storeSelected=index;syncStoreInspector();renderStoreStudio();});
        const actions=document.createElement("span");actions.className="store-slide-actions";
        const replace=document.createElement("button");replace.type="button";replace.className="button small";replace.textContent="Replace";replace.setAttribute("aria-label",`Replace screenshot for slide ${index+1}`);replace.addEventListener("click",()=>{app.storeReplaceIndex=index;$("store-replace-upload").click();});
        const remove=document.createElement("button");remove.type="button";remove.className="button small store-slide-delete";remove.textContent="Delete";remove.setAttribute("aria-label",`Delete slide ${index+1}`);remove.addEventListener("click",()=>{if(!confirm(`Delete slide ${index+1} (${slide.name})?`))return;app.storeProject.slides.splice(index,1);app.storeSelected=Math.min(index,Math.max(0,app.storeProject.slides.length-1));setStoreDirty("Slide deleted · save project to keep this change");renderStoreStudio();notify("Screenshot slide deleted.");});
        actions.append(replace,remove);item.append(select,actions);
        item.addEventListener("keydown",e=>{if(e.target!==item||!["ArrowUp","ArrowDown"].includes(e.key))return;e.preventDefault();const next=index+(e.key==="ArrowUp"?-1:1);if(next<0||next>=app.storeProject.slides.length)return;[app.storeProject.slides[index],app.storeProject.slides[next]]=[app.storeProject.slides[next],app.storeProject.slides[index]];app.storeSelected=next;setStoreDirty("Slide order changed");renderStoreStudio();});
        item.addEventListener("dragstart",e=>{storeDragIndex=index;e.dataTransfer.effectAllowed="move";});
        item.addEventListener("dragend",()=>{storeDragIndex=null;item.classList.remove("drag-over");});
        item.addEventListener("dragover",e=>{e.preventDefault();item.classList.add("drag-over");});
        item.addEventListener("dragleave",()=>item.classList.remove("drag-over"));
        item.addEventListener("drop",e=>{e.preventDefault();item.classList.remove("drag-over");if(storeDragIndex===null||storeDragIndex===index)return;const target=storeDragIndex<index?index-1:index;const [moved]=app.storeProject.slides.splice(storeDragIndex,1);app.storeProject.slides.splice(target,0,moved);app.storeSelected=target;storeDragIndex=null;renderStoreStudio();setStoreDirty("Slide order changed");});
        list.append(item);
      });
    }
    function storeRoundedRect(ctx,x,y,w,h,r){r=Math.min(r,w/2,h/2);ctx.beginPath();if(ctx.roundRect){ctx.roundRect(x,y,w,h,r);return;}ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
    function storeDrawImage(ctx,img,x,y,w,h,fit="cover",zoom=100,offsetX=0,offsetY=0){
      const base=fit==="contain"?Math.min(w/img.width,h/img.height):Math.max(w/img.width,h/img.height);
      const scale=base*Math.max(.5,Math.min(2.5,Number(zoom||100)/100));
      const dw=img.width*scale,dh=img.height*scale;
      const dx=x+(w-dw)/2+(Number(offsetX)||0)*w/100,dy=y+(h-dh)/2+(Number(offsetY)||0)*h/100;
      ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(img,dx,dy,dw,dh);ctx.restore();
    }
    function storeCover(ctx,img,x,y,w,h){storeDrawImage(ctx,img,x,y,w,h,"cover",100,0,0);}
    function storeContain(ctx,img,x,y,w,h){storeDrawImage(ctx,img,x,y,w,h,"contain",100,0,0);}
    function storeWrap(ctx,text,maxWidth,maxLines){const words=String(text||"").split(/\s+/);const lines=[];let line="";for(const word of words){const next=line?line+" "+word:word;if(ctx.measureText(next).width>maxWidth&&line){lines.push(line);line=word;}else line=next;}if(line)lines.push(line);return {lines:lines.slice(0,maxLines),overflow:lines.length>maxLines};}
    function drawStoreDevice(ctx,img,cx,cy,w,h,kind,angle,accent,finish="light",screenFit="cover",screenZoom=100,screenX=0,screenY=0,tilt="flat"){
      ctx.save();ctx.translate(cx,cy);ctx.rotate(angle*Math.PI/180);if(tilt!=="flat"){ctx.transform(1,tilt==="left"?-.16:.16,0,1,0,0);ctx.scale(.94,1);}const tablet=kind==="tablet",r=tablet?w*.09:w*.14;
      ctx.save();ctx.beginPath();ctx.ellipse(0,h*.47,w*.48,w*.055,0,0,Math.PI*2);ctx.fillStyle="rgba(19,31,45,.13)";ctx.shadowColor="rgba(19,31,45,.22)";ctx.shadowBlur=w*.13;ctx.shadowOffsetY=w*.035;ctx.fill();ctx.restore();
      ctx.shadowColor="rgba(14,29,39,.24)";ctx.shadowBlur=w*.085;ctx.shadowOffsetY=w*.045;
      const metal=ctx.createLinearGradient(-w/2,0,w/2,0);if(finish==="midnight"||finish==="dark"){metal.addColorStop(0,"#080d15");metal.addColorStop(.18,"#596474");metal.addColorStop(.48,"#1d2633");metal.addColorStop(.82,"#7d8795");metal.addColorStop(1,"#080d15");}else if(finish==="clay"){metal.addColorStop(0,"#aeb8c0");metal.addColorStop(.18,"#ffffff");metal.addColorStop(.48,"#dfe5e9");metal.addColorStop(.82,"#ffffff");metal.addColorStop(1,"#aeb8c0");}else{metal.addColorStop(0,"#66737a");metal.addColorStop(.18,"#e7edf0");metal.addColorStop(.48,"#77848b");metal.addColorStop(.82,"#f7f9fa");metal.addColorStop(1,"#66737a");}
      storeRoundedRect(ctx,-w/2,-h/2,w,h,r);ctx.fillStyle=metal;ctx.fill();ctx.shadowColor="transparent";ctx.lineWidth=Math.max(2,w*.009);ctx.strokeStyle="#59666d";ctx.stroke();
      const bezel=tablet?w*.035:w*.045;const sx=-w/2+bezel,sy=-h/2+bezel,sw=w-2*bezel,sh=h-2*bezel;
      storeRoundedRect(ctx,sx,sy,sw,sh,tablet?r*.72:r*.78);ctx.fillStyle="#101820";ctx.fill();ctx.save();storeRoundedRect(ctx,sx+sw*.018,sy+sh*.012,sw*.964,sh*.976,tablet?r*.62:r*.7);ctx.clip();
      if(img){storeDrawImage(ctx,img,sx+sw*.018,sy+sh*.012,sw*.964,sh*.976,screenFit,screenZoom,screenX,screenY);}else{ctx.fillStyle="#fff";ctx.fillRect(sx,sy,sw,sh);}
      const glare=ctx.createLinearGradient(sx,sy,sx+sw*.55,sy+sh*.7);glare.addColorStop(0,"rgba(255,255,255,.16)");glare.addColorStop(.35,"rgba(255,255,255,0)");glare.addColorStop(1,"rgba(255,255,255,.035)");ctx.fillStyle=glare;ctx.fillRect(sx,sy,sw,sh);ctx.restore();
      if(!tablet){if(kind==="android"){ctx.beginPath();ctx.arc(0,-h*.472,w*.022,0,Math.PI*2);ctx.fillStyle="#080f15";ctx.fill();}else{storeRoundedRect(ctx,-w*.11,-h*.478,w*.22,h*.012,h*.008);ctx.fillStyle="#080f15";ctx.fill();}}else{ctx.beginPath();ctx.arc(0,-h*.485,w*.012,0,Math.PI*2);ctx.fillStyle="#111b22";ctx.fill();}
      ctx.beginPath();ctx.moveTo(-w*.35,h*.485);ctx.lineTo(w*.35,h*.485);ctx.strokeStyle="rgba(255,255,255,.48)";ctx.lineWidth=w*.006;ctx.stroke();ctx.restore();
    }
    function decodeStoreImage(src){return new Promise((resolve,reject)=>{const img=new Image();let settled=false;const done=(error)=>{if(settled)return;settled=true;if(error)reject(error);else if(img.naturalWidth>0&&img.naturalHeight>0)resolve(img);else reject(new Error("The screenshot loaded without usable image dimensions. Try PNG or JPEG."));};img.onload=()=>done();img.onerror=()=>done(new Error("This browser could not decode the screenshot. Export it as PNG or JPEG and try again."));img.src=src;if(typeof img.decode==="function")img.decode().then(()=>done()).catch(()=>{if(img.complete&&img.naturalWidth)done();});});}
    function drawStoreLaptop(ctx,img,cx,cy,w,angle=0,finish="light",screenFit="cover",zoom=100,offsetX=0,offsetY=0){
      ctx.save();ctx.translate(cx,cy);ctx.rotate(angle*Math.PI/180);const screenH=w*.61,baseH=w*.055,corner=w*.035;
      ctx.shadowColor="rgba(14,29,39,.25)";ctx.shadowBlur=w*.055;ctx.shadowOffsetY=w*.035;
      const metal=ctx.createLinearGradient(-w/2,0,w/2,0);if(finish==="midnight"||finish==="dark"){metal.addColorStop(0,"#101722");metal.addColorStop(.5,"#778394");metal.addColorStop(1,"#101722");}else if(finish==="clay"){metal.addColorStop(0,"#c5cdd3");metal.addColorStop(.45,"#fff");metal.addColorStop(1,"#c5cdd3");}else{metal.addColorStop(0,"#9aa5aa");metal.addColorStop(.45,"#f5f7f8");metal.addColorStop(1,"#89959b");}
      storeRoundedRect(ctx,-w*.46,-screenH/2,w*.92,screenH,corner);ctx.fillStyle=metal;ctx.fill();ctx.shadowColor="transparent";ctx.lineWidth=Math.max(2,w*.006);ctx.strokeStyle="#647078";ctx.stroke();
      storeRoundedRect(ctx,-w*.438,-screenH/2+w*.022,w*.876,screenH-w*.044,corner*.72);ctx.fillStyle="#101820";ctx.fill();ctx.save();storeRoundedRect(ctx,-w*.426,-screenH/2+w*.032,w*.852,screenH-w*.064,corner*.6);ctx.clip();
      if(img)storeDrawImage(ctx,img,-w*.426,-screenH/2+w*.032,w*.852,screenH-w*.064,screenFit,zoom,offsetX,offsetY);else{ctx.fillStyle="#fff";ctx.fillRect(-w*.426,-screenH/2+w*.032,w*.852,screenH-w*.064);}ctx.restore();
      ctx.beginPath();ctx.arc(0,-screenH/2+w*.012,w*.004,0,Math.PI*2);ctx.fillStyle="#26323a";ctx.fill();
      ctx.beginPath();ctx.moveTo(-w*.5,screenH/2);ctx.lineTo(w*.5,screenH/2);ctx.quadraticCurveTo(w*.48,screenH/2+baseH,w*.42,screenH/2+baseH);ctx.lineTo(-w*.42,screenH/2+baseH);ctx.quadraticCurveTo(-w*.48,screenH/2+baseH,-w*.5,screenH/2);ctx.closePath();ctx.fillStyle=metal;ctx.fill();ctx.strokeStyle="#8c989e";ctx.stroke();
      ctx.beginPath();ctx.moveTo(-w*.1,screenH/2+baseH*.28);ctx.lineTo(w*.1,screenH/2+baseH*.28);ctx.strokeStyle="rgba(70,80,86,.4)";ctx.lineWidth=w*.004;ctx.stroke();ctx.restore();
    }
    function drawStoreMultiDevice(ctx,img,w,h,slide){
      const laptopW=w*.78,laptopY=h*.61;
      drawStoreLaptop(ctx,img,w*.52,laptopY,laptopW,0,slide.finish,slide.screenFit,slide.screenZoom,slide.screenX,slide.screenY,slide.tilt);
      drawStoreDevice(ctx,img,w*.22,h*.69,w*.22,w*.22*1.98,"iphone",-5,slide.accent,slide.finish,slide.screenFit,slide.screenZoom,slide.screenX,slide.screenY,slide.tilt);
      drawStoreDevice(ctx,img,w*.80,h*.68,w*.29,w*.29*1.28,"tablet",5,slide.accent,slide.finish,slide.screenFit,slide.screenZoom,slide.screenX,slide.screenY,slide.tilt);
    }
    function drawStorePattern(ctx,pattern,w,h,accent){
      if(!pattern||pattern==="none")return;ctx.save();ctx.strokeStyle=accent+"28";ctx.fillStyle=accent+"28";ctx.lineWidth=Math.max(1,w*.0011);
      if(pattern==="dots"){const gap=Math.max(22,w*.035),radius=Math.max(1.2,w*.0022);for(let y=gap;y<h;y+=gap)for(let x=gap;x<w;x+=gap){ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();}}
      else if(pattern==="grid"){const gap=Math.max(30,w*.055);ctx.beginPath();for(let x=0;x<w;x+=gap){ctx.moveTo(x,0);ctx.lineTo(x,h);}for(let y=0;y<h;y+=gap){ctx.moveTo(0,y);ctx.lineTo(w,y);}ctx.stroke();}
      else if(pattern==="diagonal"){const gap=Math.max(28,w*.05);ctx.beginPath();for(let x=-h;x<w;x+=gap){ctx.moveTo(x,0);ctx.lineTo(x+h,h);}ctx.stroke();}
      else if(pattern==="waves"){const gap=Math.max(34,w*.065),amp=Math.max(6,w*.012);for(let y=gap;y<h;y+=gap){ctx.beginPath();ctx.moveTo(0,y);for(let x=0;x<=w;x+=w/12)ctx.quadraticCurveTo(x+w/24,y+amp,x+w/12,y);ctx.stroke();}}
      ctx.restore();
    }
    async function renderStoreArtwork(slide,formatKey,scale=1){
      const fmt=storeFormats[formatKey]||storeFormats["play-phone"],w=Math.round(fmt.width*scale),h=Math.round(fmt.height*scale);if(w*h>16000000)throw new Error("This export exceeds the safe canvas memory limit.");
      const canvasOut=document.createElement("canvas");canvasOut.width=w;canvasOut.height=h;const ctx=canvasOut.getContext("2d");const theme=storeThemes[app.storeProject?.theme]||storeThemes.clean;
      const bg=slide.background||theme.bg,ink=theme.ink,accent=slide.accent||theme.accent;
      const gradient=ctx.createLinearGradient(0,0,w,h);gradient.addColorStop(0,bg);gradient.addColorStop(1,theme.end);ctx.fillStyle=app.storeProject?.template==="gradient"?gradient:bg;ctx.fillRect(0,0,w,h);
      // Subtle original vector halo gives the composition depth without external artwork.
      const halo=ctx.createRadialGradient(w*.82,h*.28,0,w*.82,h*.28,w*.72);halo.addColorStop(0,accent+"22");halo.addColorStop(1,accent+"00");ctx.fillStyle=halo;ctx.fillRect(0,0,w,h);drawStorePattern(ctx,slide.pattern,w,h,accent);
      const photo=slide.photoMockup ? await decodeStoreImage(slide.photoMockup) : null; if(photo)storeCover(ctx,photo,0,0,w,h);
      const layout=slide.layout||"hero", feature=fmt.height<fmt.width;
      const margin=w*.085;let titleY=(feature?h*.13:h*(layout==="bottom"?.79:layout==="minimal"?.09:.085))+(slide.titleOffset||0)*h/100;let titleSize=Math.min(w*.092,h*.068)*(slide.titleSize||100)/100;if(layout==="bold")titleSize=Math.min(w*.105,h*.075)*(slide.titleSize||100)/100;if(layout==="editorial")titleSize=Math.min(w*.084,h*.064)*(slide.titleSize||100)/100;
      ctx.fillStyle=ink;ctx.textAlign=slide.textAlign|| (layout==="split"?"left":"center");ctx.textBaseline="top";ctx.direction="ltr";ctx.font=`${slide.titleWeight||800} ${titleSize}px system-ui, -apple-system, sans-serif`;
      const titleX=layout==="split"?margin:w/2;const titleWidth=(layout==="split"?w*.46:w*.84)*(slide.textWidth||100)/100;if("letterSpacing" in ctx)ctx.letterSpacing=`${slide.letterSpacing||0}px`;const title=feature?{lines:[],overflow:false}:storeWrap(ctx,slide.headline,titleWidth,3);let y=titleY;for(const line of title.lines){ctx.fillText(line,titleX,y);y+=titleSize*(slide.lineHeight||112)/100;}
      const subSize=w*.033*(slide.bodySize||100)/100;ctx.font=`500 ${subSize}px system-ui, -apple-system, sans-serif`;ctx.fillStyle=ink+"c9";if("letterSpacing" in ctx)ctx.letterSpacing="0px";const subtitle=feature?{lines:[],overflow:false}:storeWrap(ctx,slide.subtitle,titleWidth,2);y+=titleSize*.22+(slide.subtitleOffset||0)*h/100;for(const line of subtitle.lines){ctx.fillText(line,titleX,y);y+=subSize*1.4;}if(slide.callout&&!feature){ctx.font=`700 ${w*.026}px system-ui, -apple-system, sans-serif`;const pill=storeWrap(ctx,slide.callout,w*.66,1).lines[0]||"";const pillWidth=Math.min(w*.72,ctx.measureText(pill).width+w*.07);const pillX=slide.textAlign==="left"?margin:(slide.textAlign==="right"?w-margin-pillWidth:w/2-pillWidth/2);storeRoundedRect(ctx,pillX,y+subSize*.5,pillWidth,w*.058,w*.025);ctx.fillStyle=accent;ctx.fill();ctx.fillStyle=contrastRatio(accent,"#ffffff")>4.5?"#ffffff":ink;ctx.textAlign=slide.textAlign||"center";ctx.textBaseline="middle";ctx.fillText(pill,pillX+(slide.textAlign==="left"?w*.035:slide.textAlign==="right"?pillWidth-w*.035:pillWidth/2),y+w*.029);}
      if(layout==="bold"&&!feature){ctx.fillStyle=accent;storeRoundedRect(ctx,margin,h*.045,w*.17,h*.012,h*.006);ctx.fill();}
      let sourceRatio=0;if(slide.screenshot){const img=await decodeStoreImage(slide.screenshot);
        sourceRatio=img.width/img.height;let dw,dh,cx,cy;if(photo){const p=slide.photoScreen||{x:25,y:20,w:50,h:60,r:5};const x=w*p.x/100,y=h*p.y/100,pw=Math.min(w-x,w*p.w/100),ph=Math.min(h-y,h*p.h/100);ctx.save();storeRoundedRect(ctx,x,y,pw,ph,Math.min(pw,ph)*p.r/100);ctx.clip();storeDrawImage(ctx,img,x,y,pw,ph,slide.screenFit,slide.screenZoom,slide.screenX,slide.screenY);ctx.restore();dw=0;dh=0;cx=0;cy=0;}else if(feature){ctx.save();ctx.globalAlpha=1;storeCover(ctx,img,0,0,w,h);const wash=ctx.createLinearGradient(0,0,w,0);wash.addColorStop(0,"rgba(12,24,38,.20)");wash.addColorStop(.45,"rgba(12,24,38,.04)");wash.addColorStop(1,"rgba(12,24,38,0)");ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);ctx.restore();dw=0;dh=0;cx=0;cy=0;}else if(layout==="split"){dw=w*.43;dh=dw*(slide.device==="tablet"?.78:slide.device==="laptop"?.62:1.82);if(dh>h*.72){dh=h*.72;dw=dh/(slide.device==="tablet"?.78:slide.device==="laptop"?.62:1.82);}cx=w*.73;cy=h*.62;}else{dw=w*(slide.device==="tablet"?.78:slide.device==="laptop"?.78:.68);dh=dw*(slide.device==="tablet"?1.28:slide.device==="laptop"?.62:1.98);const available=h*(layout==="minimal"?.72:.62);if(dh>available){dh=available;dw=dh/(slide.device==="tablet"?1.28:1.98);}cx=w*.5+(layout==="editorial"?w*.055:0);cy=layout==="bottom"?h*.39:layout==="minimal"?h*.58:h*.67;}
        if(photo){/* photo mockup already composited */}else if(feature){/* full-bleed feature artwork is already painted above; do not overlay a tiny device */}
        else if((layout==="multi"||slide.device==="multi")&&!feature){drawStoreMultiDevice(ctx,img,w,h,slide);}
        else if(layout==="duo"&&slide.secondaryScreenshot&&!feature){const second=await decodeStoreImage(slide.secondaryScreenshot);const duoW=w*.34,duoH=duoW*(slide.device==="tablet"?1.28:1.98),duoY=h*.66;if(slide.device!=="none"){drawStoreDevice(ctx,second,w*.32,duoY,duoW,duoH,slide.device,-6,accent,slide.finish,slide.screenFit,slide.screenZoom,slide.screenX,slide.screenY,slide.tilt);drawStoreDevice(ctx,img,w*.68,duoY,duoW,duoH,slide.device,6,accent,slide.finish,slide.screenFit,slide.screenZoom,slide.screenX,slide.screenY,slide.tilt);}else{[ [second,w*.32,-5], [img,w*.68,5] ].forEach(([screen,cx,rotation])=>{ctx.save();ctx.translate(cx,duoY);ctx.rotate(rotation*Math.PI/180);ctx.shadowColor="rgba(14,29,39,.22)";ctx.shadowBlur=w*.04;ctx.shadowOffsetY=w*.025;storeRoundedRect(ctx,-duoW/2,-duoH/2,duoW,duoH,w*.025);ctx.clip();if(slide.screenFit==="contain")storeContain(ctx,screen,-duoW/2,-duoH/2,duoW,duoH);else storeCover(ctx,screen,-duoW/2,-duoH/2,duoW,duoH);ctx.restore();});}}
        else if(slide.device==="laptop"&&!feature)drawStoreLaptop(ctx,img,cx,cy,dw,slide.angle,slide.finish,slide.screenFit,slide.screenZoom,slide.screenX,slide.screenY,slide.tilt);else if(slide.device!=="none"&&!feature)drawStoreDevice(ctx,img,cx,cy,dw,dh,slide.device,slide.angle,accent,slide.finish,slide.screenFit,slide.screenZoom,slide.screenX,slide.screenY,slide.tilt);else{ctx.save();ctx.shadowColor="rgba(14,29,39,.22)";ctx.shadowBlur=w*.045;ctx.shadowOffsetY=w*.025;const radius=w*.025;storeRoundedRect(ctx,cx-dw/2,cy-dh/2,dw,dh,radius);ctx.clip();storeDrawImage(ctx,img,cx-dw/2,cy-dh/2,dw,dh,slide.screenFit,slide.screenZoom,slide.screenX,slide.screenY,slide.tilt);ctx.restore();}
      }
      if(slide.rating&&!feature){ctx.save();ctx.font=`700 ${w*.026}px system-ui, -apple-system, sans-serif`;ctx.textBaseline="middle";const rating=String(slide.rating).slice(0,28);const pillWidth=Math.min(w*.48,ctx.measureText(rating).width+w*.055),pillHeight=w*.064,pillX=w*.5-pillWidth/2,pillY=layout==="bottom"?h*.51:h*.47;ctx.shadowColor="rgba(20,35,30,.16)";ctx.shadowBlur=w*.018;ctx.shadowOffsetY=w*.008;storeRoundedRect(ctx,pillX,pillY,pillWidth,pillHeight,pillHeight/2);ctx.fillStyle=accent;ctx.fill();ctx.shadowColor="transparent";ctx.fillStyle=contrastRatio(accent,"#ffffff")>4.5?"#ffffff":ink;ctx.textAlign="center";ctx.fillText(rating,pillX+pillWidth/2,pillY+pillHeight/2);ctx.restore();}
      (feature?[]:(slide.floatingCallouts||[])).slice(0,6).forEach((item,index)=>{const text=String(item.text||"Feature highlight").slice(0,48),kind=item.kind||"feature";ctx.save();ctx.font=`700 ${w*.025}px system-ui, -apple-system, sans-serif`;const pad=w*.035,tw=Math.min(w*.54,ctx.measureText(text).width+pad*2),th=kind==="feature"?h*.075:w*.062;const x=index%2===0?w*.58:w*.08,y=h*(.54+Math.floor(index/2)*.085);ctx.shadowColor="rgba(18,31,48,.22)";ctx.shadowBlur=w*.025;ctx.shadowOffsetY=w*.012;storeRoundedRect(ctx,x,y,tw,th,th*.25);ctx.fillStyle="rgba(255,255,255,.76)";ctx.fill();ctx.shadowColor="transparent";ctx.lineWidth=Math.max(1,w*.002);ctx.strokeStyle="rgba(255,255,255,.9)";ctx.stroke();ctx.fillStyle=ink;ctx.textAlign="left";ctx.textBaseline="middle";ctx.fillText(text,x+pad,y+th/2,tw-pad*2);ctx.restore();});
      return {canvas:canvasOut,format:fmt,titleOverflow:title.overflow,subtitleOverflow:subtitle.overflow,sourceRatio};
    }
    async function renderStoreStudio(){
      const token=++storeRenderToken;const project=app.storeProject;const slide=currentStoreSlide();const photoPosition=$("ss-photo-position");if(photoPosition){photoPosition.hidden=!slide?.photoMockup;const p=slide?.photoScreen||{x:25,y:20,w:50,h:60,r:5};for(const k of ["x","y","w","h","r"])$("ss-photo-"+k).value=p[k];$("ss-photo-file").disabled=!slide;$("ss-photo-clear").disabled=!slide?.photoMockup;}renderStoreSlideList();syncStoreInspector();$("ss-empty").hidden=!!slide;$("ss-canvas").hidden=!slide;$("ss-preview-fallback").hidden=true;
      if(!project||!slide){$("ss-quality").innerHTML="<strong>Preflight checks</strong><span>Add screenshots to review your set.</span>";return;}
      $("ss-quality").innerHTML="<strong>Preparing preview…</strong><span>Rendering the selected screenshot and device frame.</span>";
      try{const {canvas:art,format,titleOverflow,subtitleOverflow,sourceRatio}=await renderStoreArtwork(slide,project.format||$("ss-format").value,Math.min(1,700/Math.max((storeFormats[project.format]||storeFormats["play-phone"]).width,(storeFormats[project.format]||storeFormats["play-phone"]).height)));if(token!==storeRenderToken)return;const preview=$("ss-canvas");preview.width=art.width;preview.height=art.height;const previewContext=preview.getContext("2d");if(!previewContext)throw new Error("Your browser could not create the screenshot preview canvas.");previewContext.clearRect(0,0,preview.width,preview.height);previewContext.drawImage(art,0,0);const pip=$("ss-pip-canvas"),pipContext=pip?.getContext("2d");if(pipContext){pip.width=art.width;pip.height=art.height;pipContext.clearRect(0,0,pip.width,pip.height);pipContext.drawImage(art,0,0);}preview.hidden=false;$("ss-preview-fallback").hidden=true;preview.dataset.outputWidth=format.width;preview.dataset.outputHeight=format.height;
        const warnings=[];const theme=storeThemes[project.theme]||storeThemes.clean;if(!slide.screenshot)warnings.push("Missing app screenshot");if(slide.layout==="duo"&&!slide.secondaryScreenshot)warnings.push("Duo layout needs a second device screenshot.");if(project.format==="feature"&&sourceRatio&&Math.abs(sourceRatio-1024/500)>.35)warnings.push("Feature graphic input should be wide 1024 × 500 artwork; portrait phone screens will appear narrow.");if(sourceRatio&&project.format!=="feature"&&["iphone","android","tablet","laptop"].includes(slide.device)&&Math.abs(sourceRatio-(slide.device==="tablet"?.78:slide.device==="laptop"?1.6:.5))>.18)warnings.push("Screen crop may hide important UI; replace or adjust the source screenshot.");if(project.format!=="feature"&&!slide.headline.trim())warnings.push("Missing headline");if(project.format==="feature"&&(String(slide.headline||"").trim()||String(slide.subtitle||"").trim()||String(slide.callout||"").trim()))warnings.push("Google Play guidance recommends feature graphics without added text or duplicated app-icon branding; text controls are ignored in this artwork mode.");if(slide.headline.length>48||slide.subtitle.length>82||(slide.callout||"").length>36)warnings.push("Copy may be too dense at store-thumbnail size");if(titleOverflow||subtitleOverflow)warnings.push("Text may overflow its text area");if(contrastRatio(theme.ink,slide.background)<4.5)warnings.push("Headline contrast may be too low");if(contrastRatio(slide.accent,slide.background)<3)warnings.push("Accent contrast is low against the background");if(slide.titleOffset < -3)warnings.push("Headline is close to the top safe area");if(slide.background!==theme.bg||slide.accent!==theme.accent)warnings.push("This slide differs from the shared theme colors");if(["play-phone","play-landscape"].includes(project.format)&&project.slides.length<4)warnings.push("Google Play recommends 4+ high-resolution screenshots for recommendation surfaces. Its separate publication minimum is 2 screenshots across different device types.");if(project.slides.length<storeSlideMinimum(project.format))warnings.push(`This store format recommends at least ${storeSlideMinimum(project.format)} screenshot${storeSlideMinimum(project.format)>1?"s":""}.`);if(project.slides.length>storeSlideLimit(project.format))warnings.push(`This format supports up to ${storeSlideLimit(project.format)} slides; remove extra slides before exporting.`);const safe=format.safeArea||{top:.06,right:.06,bottom:.06,left:.06};const safeNote=project.format==="feature"?"Feature graphic focal safe zone: approximately 15% top, 20% bottom and 10% sides; keep key artwork centered.":`Composition guide: keep key copy inside top ${(safe.top*100).toFixed(0)}%, bottom ${(safe.bottom*100).toFixed(0)}% and side ${(safe.left*100).toFixed(0)}% margins.`;if(warnings.length)$("ss-quality").innerHTML="<strong>Review this slide</strong>"+warnings.map(w=>`<span>• ${escapeHTML(w)}</span>`).join("")+`<span>${safeNote}</span>`;else $("ss-quality").innerHTML=`<strong>Looks good at a glance</strong><span>${safeNote} Review device-screen cropping and verify current store requirements.</span>`;
        $("ss-format-note").textContent=`${format.platform} · ${format.category} · ${format.width} × ${format.height} px · ${format.orientation} · Output follows this selected preset; source-image orientation does not change the export canvas. ${format.note}`;$("ss-preview-label").textContent=slide.name; $("ss-secondary-remove").disabled=!slide.secondaryScreenshot;
      }catch(error){if(token!==storeRenderToken)return;const fallback=$("ss-preview-fallback");if(slide?.screenshot){fallback.src=slide.screenshot;fallback.hidden=false;$("ss-canvas").hidden=true;}$("ss-quality").innerHTML=`<strong>Preview fallback shown</strong><span>${escapeHTML(error.message||"The designed preview could not be rendered")}</span><span>Your uploaded source image is still visible. Try a PNG or JPEG export if the device frame cannot be rendered.</span>`;console.warn("Store Studio preview render failed:",error);}
    }
    function contrastRatio(hexA,hexB){const lum=hex=>{const rgb=hex.match(/[a-f\d]{2}/gi)?.map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)||[0,0,0];return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];};const a=lum(hexA),b=lum(hexB);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);}
    function escapeHTML(value){return String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
    function storeProjectImageBytes(project){return (project?.slides||[]).reduce((sum,slide)=>sum+((slide.screenshot?.length||0)+(slide.secondaryScreenshot?.length||0)+(slide.photoMockup?.length||0))*.75,0);}
    function readStoreImage(file){return new Promise((resolve,reject)=>{
      if(!file)return reject(new Error("Choose an image file first."));
      const ext=(file.name||"").match(/\.(png|jpe?g|webp|avif)$/i)?.[1]?.toLowerCase();
      const mimeMap={png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp",avif:"image/avif"};
      const mime=["image/png","image/jpeg","image/webp","image/avif"].includes(file.type)?file.type:mimeMap[ext];
      if(!mime)return reject(new Error("Choose a PNG, JPEG, WebP or browser-supported AVIF app screenshot."));
      if(file.size<=0)return reject(new Error("This image file is empty."));
      if(file.size>15*1024*1024)return reject(new Error("Each screenshot must be 15 MB or smaller."));
      const normalized=file.type===mime?file:new Blob([file],{type:mime});
      const reader=new FileReader();
      reader.onload=async()=>{
        try{
          const data=String(reader.result||"");
          if(!data.startsWith("data:image/"))throw new Error("The selected file is not a readable image.");
          const img=await decodeStoreImage(data);
          if(!img.naturalWidth||!img.naturalHeight)throw new Error("The selected image has no usable dimensions.");
          if(img.naturalWidth>12000||img.naturalHeight>12000)throw new Error("This image is too large in pixel dimensions. Resize it below 12,000 px per side and try again.");
          resolve(data);
        }catch(error){reject(error);}
      };
      reader.onerror=()=>reject(new Error("The selected screenshot could not be read. Try exporting it as PNG or JPEG and upload it again."));
      reader.onabort=()=>reject(new Error("Screenshot import was cancelled."));
      reader.readAsDataURL(normalized);
    });}
    async function addStoreFiles(files){
      if(app.storeImportBusy)return notify("Screenshot import is already in progress. Please wait.");
      app.storeImportBusy=true;
      if(!app.storeProject)startStoreProject();
      const limit=storeSlideLimit(app.storeProject.format),remaining=limit-app.storeProject.slides.length;
      if(remaining<=0){app.storeImportBusy=false;return notify(`This ${storeFormats[app.storeProject.format].platform} set supports up to ${limit} slides for this preset.`);}
      const selected=[...files];const list=selected.slice(0,remaining);if(!list.length){app.storeImportBusy=false;return;}if(selected.length>remaining)notify(`Only ${remaining} more slide${remaining===1?"":"s"} fit this preset; the remaining files were skipped.`);
      const trigger=$("store-upload-trigger"),addButton=$("ss-add");if(trigger)trigger.disabled=true;if(addButton)addButton.disabled=true;
      $("ss-save-status").textContent=`Importing ${list.length} screenshot${list.length===1?"":"s"}…`;
      let totalBytes=storeProjectImageBytes(app.storeProject),added=0,failed=[];
      try{
        for(const file of list){
          try{
            if(file.size>15*1024*1024)throw new Error("Each source screenshot must be 15 MB or smaller.");
            if(totalBytes+file.size>30*1024*1024)throw new Error("This project reached the 30 MB local screenshot limit. Export the set or use smaller images.");
            const data=await readStoreImage(file);const encodedBytes=Math.ceil(data.length*.75);if(totalBytes+encodedBytes>30*1024*1024)throw new Error("This project reached the 30 MB local screenshot limit. Export the set or use smaller images.");totalBytes+=encodedBytes;
            const theme=storeThemes[app.storeProject.theme]||storeThemes.clean;
            app.storeProject.slides.push(makeStoreSlide({name:file.name.replace(/\.[^.]+$/,""),screenshot:data,background:theme.bg,accent:theme.accent,device:app.storeProject.device,finish:app.storeProject.finish,layout:storeTemplateDefaults[app.storeProject.template].layout}));
            added++;
          }catch(error){failed.push(`${file.name}: ${error.message}`);}
        }
        app.storeSelected=Math.max(0,app.storeProject.slides.length-1);setStoreDirty(added?`${added} screenshot${added===1?"":"s"} imported · save project to keep your changes`:"No screenshots imported");await renderStoreStudio();
        if(failed.length)notify(`${added} imported. ${failed.slice(0,2).join(" · ")}${failed.length>2?` · and ${failed.length-2} more failed`:""}`);else if(added)notify(`${added} screenshot${added===1?"":"s"} imported and displayed.`);
      }finally{if(trigger)trigger.disabled=false;if(addButton)addButton.disabled=false;app.storeImportBusy=false;}
    }
    async function saveStoreStudioProject(options={}){if(!app.storeProject)return options.silent?false:notify("Create a Store Studio project first.");app.storeProject.name=$("ss-project-name").value.trim().slice(0,80)||"Store screenshot set";const button=$("project-save"),label=button?.querySelector("span");if(button)button.disabled=true;if(label)label.textContent="Saving…";$("ss-save-status").textContent="Saving privately on this device…";try{app.storeProject.id=app.storeProject.id||(window.crypto?.randomUUID?.()||`edsizer-store-${Date.now()}-${Math.random().toString(36).slice(2,8)}`);app.storeProject.projectType="store";app.storeProject.savedAt=new Date().toISOString();app.storeProject.name=app.storeProject.name||"Store screenshot set";try{if(app.storeProject.slides[0]){const preview=await renderStoreArtwork(app.storeProject.slides[0],app.storeProject.format,.34);app.storeProject.previewDataUrl=preview.canvas.toDataURL("image/jpeg",.78);}}catch(previewError){console.warn("Store project preview unavailable:",previewError);}await databaseAction("readwrite",store=>store.put(app.storeProject,"store-studio-v17"));await saveProjectRecord({...app.storeProject,id:app.storeProject.id||`edsizer-store-${Date.now()}`,projectType:"store",name:app.storeProject.name,updatedAt:app.storeProject.savedAt});app.storeDirty=false;$("ss-save-status").textContent=`Saved on this device · ${new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}`;window.dispatchEvent(new CustomEvent("edsizer:projects-updated"));if(!options.silent)notify("Store Studio project saved privately on this device.");return true;}catch(error){$("ss-save-status").textContent="Save failed · export your images before leaving";if(!options.silent)notify(error.message||"Store project could not be saved.");return false;}finally{if(button)button.disabled=false;if(label)label.textContent="Save Project";}}
    async function encodeStoreBlob(canvasOut,type){if(type==="image/png")return encodeOpaquePNG(canvasOut);return new Promise((resolve,reject)=>canvasOut.toBlob(blob=>blob?resolve(blob):reject(new Error(`This browser could not encode ${type}.`)),type,.94));}
    async function exportStoreSlide(index){
      const slide=app.storeProject?.slides?.[index];if(!slide)return notify("Select a screenshot slide first.");
      $("ss-save-status").textContent="Rendering the selected export…";
      try{const result=await renderStoreArtwork(slide,app.storeProject.format,1),type=$("ss-export-format").value,blob=await encodeStoreBlob(result.canvas,type);if(blob.type!==type)throw new Error(`This browser does not support ${type} export.`);const maxBytes=result.format.maxBytesByType?.[type]??result.format.maxBytes;if(maxBytes&&blob.size>maxBytes)throw new Error(`This export is ${(blob.size/1048576).toFixed(2)} MB; the selected preset limit is ${(maxBytes/1048576).toFixed(2)} MB. Reduce source image size or use JPEG.`);const ext=type==="image/jpeg"?"jpg":type.split("/")[1];download(blob,`${safeName(slide.name||`screenshot-${index+1}`)}-${result.format.width}x${result.format.height}.${ext}`);$("ss-save-status").textContent=`Export ready · ${result.format.width} × ${result.format.height} ${ext.toUpperCase()}`;notify("Screenshot exported successfully.");}catch(error){$("ss-save-status").textContent="Export failed · review the message and try again";notify(error.message);}
    }
    async function exportStoreSet(){
      if(!app.storeProject?.slides?.length)return notify("Add at least one screenshot before exporting.");
      if(app.storeProject.slides.length>storeSlideLimit(app.storeProject.format))return notify(`The selected format supports up to ${storeSlideLimit(app.storeProject.format)} slides. Remove extra slides before exporting.`);
      $("ss-save-status").textContent="Preparing complete screenshot set…";
      try{const entries=[],manifest=[];for(let i=0;i<app.storeProject.slides.length;i++){const slide=app.storeProject.slides[i],result=await renderStoreArtwork(slide,app.storeProject.format,1),type=$("ss-export-format").value,blob=await encodeStoreBlob(result.canvas,type);if(blob.type!==type)throw new Error(`This browser does not support ${type} export.`);const maxBytes=result.format.maxBytesByType?.[type]??result.format.maxBytes;if(maxBytes&&blob.size>maxBytes)throw new Error(`Slide ${i+1} exceeds the selected preset file-size limit of ${(maxBytes/1048576).toFixed(2)} MB. Reduce image detail or choose JPEG.`);const ext=type==="image/jpeg"?"jpg":type.split("/")[1],filename=`${String(i+1).padStart(2,"0")}-${safeName(slide.name||"screenshot")}.${ext}`;entries.push({name:`screenshots/${filename}`,blob});manifest.push({file:filename,headline:slide.headline,subtitle:slide.subtitle,platform:result.format.platform,category:result.format.category,width:result.format.width,height:result.format.height,orientation:result.format.orientation,safeArea:result.format.safeArea,maxBytes:result.format.maxBytesByType?.[type]??result.format.maxBytes,format:ext});}
        entries.push(textEntry("store-set-manifest.json",JSON.stringify({name:app.storeProject.name,theme:app.storeProject.theme,template:app.storeProject.template,slides:manifest},null,2)),textEntry("README.txt","Created with Edsizer Store Studio. Device artwork is original Edsizer vector artwork. Confirm current target-store screenshot rules before submission."));download(await createZIP(entries),`${safeName(app.storeProject.name)}-store-screenshots.zip`);$("ss-save-status").textContent=`Exported ${manifest.length} slides successfully.`;notify("Complete screenshot set exported successfully.");
      }catch(error){$("ss-save-status").textContent="Set export failed · review the message and try again";notify(error.message||"The screenshot set could not be exported.");}
    }
    async function exportStoreAllSizes(){
      if(!app.storeProject?.slides?.length)return notify("Add at least one screenshot before batch exporting.");
      if(app.storeProject.slides.length>storeSlideLimit("play-phone"))return notify("Batch export supports up to 8 slides because the Google Play output is limited to 8 screenshots. Remove extra slides first.");
      const targets=[{key:"apple-69",folder:"iPhone-6.9-inch"},{key:"apple-ipad",folder:"iPad-13-inch"},{key:"play-phone",folder:"Google-Play-1080x1920"}];
      const type=$("ss-export-format").value==="image/webp"?"image/jpeg":$("ss-export-format").value;
      const ext=type==="image/jpeg"?"jpg":"png",entries=[],manifest=[];
      const button=$("ss-export-sizes");button.disabled=true;button.textContent="Rendering sizes…";
      $("ss-save-status").textContent=`Preparing ${app.storeProject.slides.length} slides in 3 output sizes…`;
      try{
        for(const target of targets){
          const fmt=storeFormats[target.key];if(!fmt)throw new Error(`Required output preset ${target.key} is unavailable.`);
          for(let i=0;i<app.storeProject.slides.length;i++){
            const slide=app.storeProject.slides[i],result=await renderStoreArtwork(slide,target.key,1),blob=await encodeStoreBlob(result.canvas,type);
            if(blob.type!==type)throw new Error(`Your browser cannot encode ${type} for ${target.folder}.`);
            if(fmt.maxBytes&&blob.size>fmt.maxBytes)throw new Error(`${target.folder} slide ${i+1} exceeds the ${Math.round(fmt.maxBytes/1048576)} MB store file-size limit. Choose JPEG or reduce source detail.`);
            const filename=`${String(i+1).padStart(2,"0")}-${safeName(slide.name||"screenshot")}-${fmt.width}x${fmt.height}.${ext}`;
            entries.push({name:`${target.folder}/${filename}`,blob});
            manifest.push({folder:target.folder,file:filename,slide:i+1,platform:fmt.platform,category:fmt.category,width:fmt.width,height:fmt.height,format:ext});
          }
        }
        entries.push(textEntry("batch-export-manifest.json",JSON.stringify({project:app.storeProject.name,createdAt:new Date().toISOString(),outputs:targets.map(t=>({folder:t.folder,preset:t.key,width:storeFormats[t.key].width,height:storeFormats[t.key].height})),files:manifest},null,2)));
        entries.push(textEntry("README.txt","Edsizer Store Studio multi-size export. Each slide is rendered independently at the listed dimensions. Review the latest Apple and Google Play requirements before submission."));
        download(await createZIP(entries),`${safeName(app.storeProject.name)}-all-store-sizes.zip`);
        $("ss-save-status").textContent=`Batch export complete · ${manifest.length} images across 3 sizes.`;notify(`Exported ${manifest.length} images across iPhone, iPad and Google Play sizes.`);
      }catch(error){$("ss-save-status").textContent="Batch export failed · original project unchanged";notify(error.message||"Could not complete multi-size export.");}
      finally{button.disabled=!app.storeProject?.slides?.length;button.textContent="Batch export all sizes · ZIP";}
    }
    function syncSelectedSlideStyle(){
      const source=currentStoreSlide();if(!source||!app.storeProject)return;
      const keys=["layout","angle","tilt","accent","background","pattern","device","finish","titleSize","titleWeight","textWidth","bodySize","lineHeight","letterSpacing","textAlign","titleOffset","subtitleOffset"];
      app.storeProject.slides.forEach(slide=>{if(slide===source)return;keys.forEach(key=>slide[key]=source[key]);});
      setStoreDirty("Visual style synced across all slides");renderStoreStudio();notify("Current slide styling applied to the complete screenshot set.");
    }
    function renderStoreFloatingList(slide=currentStoreSlide()){const host=$("ss-floating-list");if(!host)return;host.replaceChildren();(slide?.floatingCallouts||[]).forEach((item,index)=>{const row=document.createElement("div");row.className="store-floating-item";const label=document.createElement("span");label.textContent=`${item.kind||"feature"}: ${item.text||"Callout"}`;const remove=document.createElement("button");remove.type="button";remove.textContent="Remove";remove.dataset.removeFloating=String(index);remove.setAttribute("aria-label",`Remove callout ${index+1}`);row.append(label,remove);host.append(row);});}
    $("ss-add-floating").addEventListener("click",()=>{const slide=currentStoreSlide();if(!slide)return;const kind=$("ss-floating-type").value,text=$("ss-floating-text").value.trim()||({rating:"★ 4.9 Rated App",feature:"Fast, simple and secure",zoom:"See every detail"}[kind]);slide.floatingCallouts=slide.floatingCallouts||[];if(slide.floatingCallouts.length>=6)return notify("You can add up to six floating callouts per slide.");slide.floatingCallouts.push({kind,text});renderStoreFloatingList(slide);setStoreDirty("Floating callout added");renderStoreStudio();});
    $("ss-floating-list").addEventListener("click",event=>{const button=event.target.closest("[data-remove-floating]");if(!button)return;const slide=currentStoreSlide();if(!slide)return;slide.floatingCallouts.splice(Number(button.dataset.removeFloating),1);renderStoreFloatingList(slide);setStoreDirty("Floating callout removed");renderStoreStudio();});
    let storeInlineField=null,storeInlineOriginal="";
    const inlineEditor=$("ss-inline-editor");
    $("ss-canvas").addEventListener("click",event=>{const slide=currentStoreSlide();if(!slide||!app.storeEditing)return;const rect=event.currentTarget.getBoundingClientRect(),y=(event.clientY-rect.top)/rect.height;const headline=y<.34;storeInlineField=headline?$("ss-headline"):$("ss-subtitle");storeInlineOriginal=storeInlineField.value;inlineEditor.textContent=storeInlineOriginal;inlineEditor.style.left=`${Math.max(8,Math.min(rect.left-event.currentTarget.parentElement.getBoundingClientRect().left+event.clientX-rect.left-90,rect.width-180))}px`;inlineEditor.style.top=`${Math.max(8,event.clientY-event.currentTarget.parentElement.getBoundingClientRect().top-18)}px`;inlineEditor.hidden=false;inlineEditor.focus({preventScroll:true});const range=document.createRange();range.selectNodeContents(inlineEditor);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);});
    inlineEditor.addEventListener("keydown",event=>{if(event.key==="Escape"){event.preventDefault();inlineEditor.textContent=storeInlineOriginal;inlineEditor.blur();}if(event.key==="Enter"){event.preventDefault();inlineEditor.blur();}});
    inlineEditor.addEventListener("blur",()=>{if(storeInlineField){const max=storeInlineField.id==="ss-headline"?90:120;storeInlineField.value=inlineEditor.textContent.trim().slice(0,max);if(storeInlineField.value!==storeInlineOriginal)storeInlineField.dispatchEvent(new Event("input",{bubbles:true}));}inlineEditor.hidden=true;storeInlineField=null;});
    $("ss-filmstrip-toggle").addEventListener("click",()=>{const grid=$("ss-studio-grid"),active=!grid.classList.contains("is-filmstrip");grid.classList.toggle("is-filmstrip",active);$("ss-filmstrip-toggle").setAttribute("aria-pressed",String(active));$("ss-filmstrip-toggle").textContent=active?"Filmstrip View · On":"Filmstrip View";});
    $("store-create").addEventListener("click",()=>{if(app.storeDirty&&!confirm("Start a new screenshot set and discard unsaved changes?"))return;app.storeProject=null;app.storeDirty=false;startStoreProject();});
    $("store-upload-trigger").addEventListener("click",()=>$("store-upload").click());$("ss-add").addEventListener("click",()=>$("store-upload").click());
    $("store-upload").addEventListener("change",async e=>{try{await addStoreFiles(e.target.files);}catch(error){notify(error.message||"Screenshots could not be imported.");}finally{e.target.value="";}});
    $("store-replace-upload").addEventListener("change",async e=>{
      const file=e.target.files?.[0],index=app.storeReplaceIndex;e.target.value="";app.storeReplaceIndex=null;
      if(!file||!app.storeProject||!Number.isInteger(index)||!app.storeProject.slides[index])return;
      const slide=app.storeProject.slides[index];$("ss-save-status").textContent="Validating replacement screenshot…";
      try{const data=await readStoreImage(file);const oldBytes=(slide.screenshot?.length||0)*.75;const newBytes=data.length*.75;
        if(storeProjectImageBytes(app.storeProject)-oldBytes+newBytes>30*1024*1024)throw new Error("Replacement would exceed the 30 MB project image limit. Choose a smaller image.");
        slide.screenshot=data;slide.name=file.name.replace(/\.[^.]+$/,"")||slide.name;slide.screenZoom=100;slide.screenX=0;slide.screenY=0;slide.screenFit="cover";
        app.storeSelected=index;setStoreDirty("Screenshot replaced · save project to keep this change");await renderStoreStudio();notify("Screenshot replaced successfully.");
      }catch(error){$("ss-save-status").textContent="Replacement failed · original screenshot retained";notify(error.message||"Could not replace this screenshot.");}
    });
    function updateStoreExportOptions(){const fmt=storeFormats[$("ss-format").value]||storeFormats["play-phone"];const select=$("ss-export-format");[...select.options].forEach(option=>{option.disabled=!fmt.exportTypes.includes(option.value);});if(!fmt.exportTypes.includes(select.value))select.value=fmt.exportTypes[0];$("ss-format-note").textContent=`${fmt.platform} · ${fmt.category} · ${fmt.width} × ${fmt.height} px · ${fmt.orientation} · Output follows this selected preset; source-image orientation does not change the export canvas. ${fmt.note}`;}
    $("ss-project-name").addEventListener("input",()=>{if(app.storeProject){app.storeProject.name=$("ss-project-name").value.slice(0,80);setStoreDirty("Project name changed");}});
    $("ss-format").addEventListener("change",()=>{if(!app.storeProject)return;app.storeProject.format=$("ss-format").value;updateStoreExportOptions();setStoreDirty("Store format changed");renderStoreStudio();});
    $("ss-template").addEventListener("change",()=>{const template=$("ss-template").value,defaults=storeTemplateDefaults[template]||storeTemplateDefaults.clean;if(!app.storeProject){$("ss-device").value=defaults.device;return;}app.storeProject.template=template;app.storeProject.device=defaults.device;$("ss-device").value=defaults.device;app.storeProject.slides.forEach(slide=>{slide.layout=defaults.layout;slide.device=defaults.device;});setStoreDirty("Template system changed");renderStoreStudio();});
    $("ss-theme").addEventListener("change",()=>setStoreTheme($("ss-theme").value,true));$("ss-device").addEventListener("change",()=>{if(!app.storeProject)return;app.storeProject.device=$("ss-device").value;app.storeProject.slides.forEach(s=>s.device=app.storeProject.device);setStoreDirty("Device style updated");renderStoreStudio();});$("ss-finish").addEventListener("change",()=>{if(!app.storeProject)return;app.storeProject.finish=$("ss-finish").value;app.storeProject.slides.forEach(s=>s.finish=app.storeProject.finish);setStoreDirty("Device finish updated");renderStoreStudio();});$("ss-tilt").addEventListener("change",e=>{const slide=currentStoreSlide();if(!slide)return;slide.tilt=e.target.value;setStoreDirty("3D perspective updated");renderStoreStudio();});
    $("ss-headline").addEventListener("input",e=>{const s=currentStoreSlide();if(s){s.headline=e.target.value;setStoreDirty();renderStoreStudio();}});$("ss-subtitle").addEventListener("input",e=>{const s=currentStoreSlide();if(s){s.subtitle=e.target.value;setStoreDirty();renderStoreStudio();}});$("ss-callout").addEventListener("input",e=>{const s=currentStoreSlide();if(s){s.callout=e.target.value;setStoreDirty();renderStoreStudio();}});$("ss-rating").addEventListener("input",e=>{const s=currentStoreSlide();if(s){s.rating=e.target.value;setStoreDirty();renderStoreStudio();}});$("ss-screen-fit").addEventListener("change",e=>{const slide=currentStoreSlide();if(slide){slide.screenFit=e.target.value;setStoreDirty();renderStoreStudio();}});[["ss-screen-zoom","screenZoom"],["ss-screen-x","screenX"],["ss-screen-y","screenY"]].forEach(([id,key])=>$(id).addEventListener("input",e=>{const slide=currentStoreSlide();if(!slide)return;slide[key]=Number(e.target.value);$(id+"-output").textContent=`${slide[key]}${key==="screenZoom"?"%":"%"}`;setStoreDirty();renderStoreStudio();}));$("ss-layout").addEventListener("change",e=>{const s=currentStoreSlide();if(s){s.layout=e.target.value;setStoreDirty();renderStoreStudio();}});$("ss-frame-angle").addEventListener("input",e=>{const s=currentStoreSlide();if(s){s.angle=Number(e.target.value);$("ss-angle-output").textContent=`${s.angle}°`;setStoreDirty();renderStoreStudio();}});$("ss-accent").addEventListener("input",e=>{const s=currentStoreSlide();if(s){s.accent=e.target.value;setStoreDirty();renderStoreStudio();}});$("ss-background").addEventListener("input",e=>{const s=currentStoreSlide();if(s){s.background=e.target.value;setStoreDirty();renderStoreStudio();}});
    [["ss-title-size","titleSize","ss-title-size-output","%"],["ss-text-width","textWidth","ss-text-width-output","%"],["ss-body-size","bodySize","ss-body-size-output","%"],["ss-line-height","lineHeight","ss-line-height-output","%"],["ss-letter-spacing","letterSpacing","ss-letter-spacing-output",""],["ss-title-offset","titleOffset","ss-title-offset-output",""],["ss-subtitle-offset","subtitleOffset","ss-subtitle-offset-output",""]].forEach(([id,key,out,suffix])=>$(id).addEventListener("input",e=>{const slide=currentStoreSlide();if(!slide)return;slide[key]=Number(e.target.value);$(out).textContent=`${slide[key]}${suffix}`;setStoreDirty();renderStoreStudio();}));
    $("ss-title-weight").addEventListener("change",e=>{const slide=currentStoreSlide();if(slide){slide.titleWeight=Number(e.target.value);setStoreDirty();renderStoreStudio();}});
    $("ss-text-align").addEventListener("change",e=>{const slide=currentStoreSlide();if(slide){slide.textAlign=e.target.value;setStoreDirty();renderStoreStudio();}});
    function moveStoreSlide(direction){if(!app.storeProject)return;const next=app.storeSelected+direction;if(next<0||next>=app.storeProject.slides.length)return;[app.storeProject.slides[app.storeSelected],app.storeProject.slides[next]]=[app.storeProject.slides[next],app.storeProject.slides[app.storeSelected]];app.storeSelected=next;setStoreDirty("Slide order changed");renderStoreStudio();}
    $("ss-move-up").addEventListener("click",()=>moveStoreSlide(-1));$("ss-move-down").addEventListener("click",()=>moveStoreSlide(1));
    $("ss-secondary").addEventListener("click",()=>$("ss-secondary-input").click());
    $("ss-secondary-input").addEventListener("change",async e=>{const slide=currentStoreSlide(),file=e.target.files[0];if(!slide||!file)return;try{if(file.size>15*1024*1024)throw new Error("Each device source image must be 15 MB or smaller.");const current=storeProjectImageBytes(app.storeProject)-(slide.secondaryScreenshot?.length||0)*.75;if(current+file.size>30*1024*1024)throw new Error("This project reached the 30 MB local screenshot limit.");slide.secondaryScreenshot=await readStoreImage(file);slide.layout="duo";$("ss-layout").value="duo";setStoreDirty("Second device screen added");renderStoreStudio();}catch(error){notify(error.message);}e.target.value="";});
    $("ss-secondary-remove").addEventListener("click",()=>{const slide=currentStoreSlide();if(slide){slide.secondaryScreenshot="";if(slide.layout==="duo")slide.layout="hero";setStoreDirty("Second device screen removed");renderStoreStudio();}});
    $("ss-photo-file").addEventListener("change",async e=>{const slide=currentStoreSlide(),file=e.target.files[0];if(!slide||!file)return;try{if(file.size>15*1024*1024)throw new Error("Photo must be 15 MB or smaller.");if(storeProjectImageBytes(app.storeProject)-(slide.photoMockup?.length||0)*.75+file.size>30*1024*1024)throw new Error("Project image limit exceeded.");slide.photoMockup=await readStoreImage(file);setStoreDirty("Photo mockup added");renderStoreStudio();}catch(error){notify(error.message);}finally{e.target.value="";}});
    $("ss-photo-clear").addEventListener("click",()=>{const slide=currentStoreSlide();if(slide){slide.photoMockup="";setStoreDirty("Photo removed");renderStoreStudio();}});
    for(const k of ["x","y","w","h","r"])$("ss-photo-"+k).addEventListener("input",e=>{const slide=currentStoreSlide();if(!slide)return;slide.photoScreen={...(slide.photoScreen||{x:25,y:20,w:50,h:60,r:5}),[k]:Number(e.target.value)};setStoreDirty("Photo screen placement changed");renderStoreStudio();});
    $("ss-replace").addEventListener("click",()=>$("ss-replace-input").click());$("ss-replace-input").addEventListener("change",async e=>{const s=currentStoreSlide(),file=e.target.files[0];if(!s||!file)return;try{if(file.size>15*1024*1024)throw new Error("Each source screenshot must be 15 MB or smaller.");const current=storeProjectImageBytes(app.storeProject)-(s.screenshot?.length||0)*.75;if(current+file.size>30*1024*1024)throw new Error("This project reached the 30 MB local screenshot limit.");s.screenshot=await readStoreImage(file);s.name=file.name.replace(/\.[^.]+$/,'');setStoreDirty("Screenshot replaced");renderStoreStudio();}catch(error){notify(error.message);}e.target.value="";});
    $("ss-add-text").addEventListener("click",()=>{const s=currentStoreSlide();if(s){s.callout=s.callout||"A feature worth highlighting";$("ss-callout").value=s.callout;setStoreDirty("Text block added");renderStoreStudio();}});
    $("ss-duplicate-text").addEventListener("click",()=>{const s=currentStoreSlide();if(s){s.callout=s.subtitle;$("ss-callout").value=s.callout;setStoreDirty("Supporting text duplicated");renderStoreStudio();}});
    $("ss-remove-text").addEventListener("click",()=>{const s=currentStoreSlide();if(s){s.callout="";$("ss-callout").value="";setStoreDirty("Extra text block removed");renderStoreStudio();}});
    $("ss-duplicate").addEventListener("click",()=>{const s=currentStoreSlide();if(!s)return;if(app.storeProject.slides.length>=storeSlideLimit(app.storeProject.format))return notify(`This set is limited to ${storeSlideLimit(app.storeProject.format)} slides for the selected store format.`);if(storeProjectImageBytes(app.storeProject)+((s.screenshot?.length||0)+(s.secondaryScreenshot?.length||0)+(s.photoMockup?.length||0))*.75>30*1024*1024)return notify("Duplicating this slide would exceed the 30 MB local project limit.");const copy=makeStoreSlide({...s,id:undefined,name:`${s.name} copy`});app.storeProject.slides.splice(app.storeSelected+1,0,copy);app.storeSelected++;setStoreDirty("Slide duplicated");renderStoreStudio();});
    $("ss-delete").addEventListener("click",()=>{if(!app.storeProject)return;app.storeProject.slides.splice(app.storeSelected,1);app.storeSelected=Math.max(0,Math.min(app.storeSelected,app.storeProject.slides.length-1));setStoreDirty("Slide deleted");renderStoreStudio();});
    $("ss-reset").addEventListener("click",()=>{const s=currentStoreSlide();if(!s)return;const theme=storeThemes[app.storeProject.theme]||storeThemes.clean;s.headline="Show what makes your app different.";s.subtitle="A clear benefit, shown with your real app screen.";s.layout=storeTemplateDefaults[app.storeProject.template].layout;s.angle=0;s.tilt="flat";s.floatingCallouts=[];s.screenZoom=100;s.screenX=0;s.screenY=0;s.subtitleOffset=0;s.titleOffset=0;s.callout="";s.titleSize=100;s.titleWeight=800;s.textWidth=100;s.bodySize=100;s.lineHeight=112;s.letterSpacing=0;s.textAlign="center";s.subtitleOffset=0;s.background=theme.bg;s.accent=theme.accent;setStoreDirty("Slide copy and styling reset");renderStoreStudio();});
    $("ss-export-one").addEventListener("click",()=>exportStoreSlide(app.storeSelected));$("ss-export-all").addEventListener("click",exportStoreSet);
    $("ss-export-sizes").addEventListener("click",exportStoreAllSizes);$("ss-sync-style").addEventListener("click",syncSelectedSlideStyle);
    // Add explicit thumb-friendly steppers to every range control; mobile CSS hides the narrow track.
    document.querySelectorAll("#ss-inspector input[type=range]").forEach(input=>{
      const stepper=document.createElement("div");stepper.className="store-range-stepper";stepper.setAttribute("role","group");stepper.setAttribute("aria-label",`${input.id} adjustment`);
      for(const [delta,label] of [[-1,"Decrease"],[1,"Increase"]]){const button=document.createElement("button");button.type="button";button.textContent=delta<0?"−":"+";button.setAttribute("aria-label",`${label} ${input.id}`);button.dataset.rangeStep=input.id;button.dataset.delta=String(delta);stepper.append(button);}
      input.insertAdjacentElement("afterend",stepper);
    });
    $("ss-inspector").addEventListener("click",event=>{
      const step=event.target.closest("[data-range-step]");if(step){const input=$(step.dataset.rangeStep);if(!input||input.disabled)return;const amount=Number(input.step)||1;const next=Math.min(Number(input.max),Math.max(Number(input.min),Number(input.value)+Number(step.dataset.delta)*amount));input.value=String(next);input.dispatchEvent(new Event("input",{bubbles:true}));return;}
      const zoom=event.target.closest("[data-screen-mode]");if(zoom){const mode=zoom.dataset.screenMode,fit=$("ss-screen-fit"),range=$("ss-screen-zoom");fit.value=mode==="fit"?"contain":"cover";fit.dispatchEvent(new Event("change",{bubbles:true}));range.value=mode==="closeup"?140:100;range.dispatchEvent(new Event("input",{bubbles:true}));$("ss-inspector").querySelectorAll("[data-screen-mode]").forEach(b=>b.classList.toggle("active",b===zoom));return;}
      const size=event.target.closest("[data-title-size]");if(size){const range=$("ss-title-size");range.value=size.dataset.titleSize;range.dispatchEvent(new Event("input",{bubbles:true}));$("ss-inspector").querySelectorAll("[data-title-size]").forEach(b=>b.classList.toggle("active",b===size));}
    });
    $("ss-edit-mode").addEventListener("click",()=>{if(!app.storeProject)return;app.storeEditing=true;setStoreControlsEnabled(!!currentStoreSlide());$("ss-headline").focus({preventScroll:true});});
    $("ss-save-screen").addEventListener("click",async()=>{if(!app.storeProject||!currentStoreSlide())return;await saveStoreStudioProject();if(!app.storeDirty){app.storeEditing=false;setStoreControlsEnabled(true);$("ss-pip-preview").hidden=true;notify("Screen changes saved privately on this device.");}});
    $("ss-pip-close").addEventListener("click",()=>$("ss-pip-preview").hidden=true);
    $("ss-pip-preview").addEventListener("pointerdown",event=>event.stopPropagation());
    $("ss-inspector").addEventListener("focusin",event=>{if(event.target.matches("input,textarea,select"))$("ss-pip-preview").hidden=false;});
    $("ss-inspector").addEventListener("focusout",event=>{if(!event.relatedTarget||!$("ss-inspector").contains(event.relatedTarget))$("ss-pip-preview").hidden=true;});
    $("ss-view-filmstrip").addEventListener("click",()=>{const grid=$("ss-studio-grid");grid.classList.remove("is-focus");grid.classList.add("is-filmstrip");$("ss-view-filmstrip").classList.add("active");$("ss-view-filmstrip").setAttribute("aria-pressed","true");$("ss-view-focus").classList.remove("active");$("ss-view-focus").setAttribute("aria-pressed","false");});
    $("ss-view-focus").addEventListener("click",()=>{const grid=$("ss-studio-grid");grid.classList.remove("is-filmstrip");grid.classList.add("is-focus");$("ss-view-focus").classList.add("active");$("ss-view-focus").setAttribute("aria-pressed","true");$("ss-view-filmstrip").classList.remove("active");$("ss-view-filmstrip").setAttribute("aria-pressed","false");});
    $("ss-layout-swatches").addEventListener("click",event=>{const button=event.target.closest("[data-layout]");if(!button)return;const slide=currentStoreSlide();if(slide&&button.dataset.layout==="editorial"&&slide.angle===0){slide.angle=-8;$("ss-frame-angle").value="-8";}$("ss-layout").value=button.dataset.layout;$("ss-layout").dispatchEvent(new Event("change",{bubbles:true}));});
    $("ss-pattern-swatches").addEventListener("click",event=>{const button=event.target.closest("[data-pattern]");if(!button)return;const slide=currentStoreSlide();if(!slide)return;slide.pattern=button.dataset.pattern;$("ss-pattern-swatches").querySelectorAll("[data-pattern]").forEach(item=>item.classList.toggle("active",item===button));setStoreDirty("Background pattern updated");renderStoreStudio();});
    $("ss-theme-swatches").addEventListener("click",event=>{const button=event.target.closest("[data-theme]");if(!button)return;$("ss-theme").value=button.dataset.theme;$("ss-theme").dispatchEvent(new Event("change",{bubbles:true}));});
    $("ss-full-preview").addEventListener("click",async()=>{if(!app.storeProject?.slides.length)return notify("Add screenshots to preview the listing.");const wrap=document.createElement("div");wrap.className="store-listing-preview";showDialog("Complete listing story",wrap);for(let i=0;i<app.storeProject.slides.length;i++){const slide=app.storeProject.slides[i];const card=document.createElement("article");const title=document.createElement("strong");title.textContent=`${i+1}. ${slide.headline}`;const note=document.createElement("p");note.textContent=slide.subtitle;card.append(title,note);try{const art=await renderStoreArtwork(slide,app.storeProject.format,Math.min(1,190/Math.max((storeFormats[app.storeProject.format]||storeFormats["play-phone"]).width,(storeFormats[app.storeProject.format]||storeFormats["play-phone"]).height)));const image=document.createElement("img");image.className="store-listing-thumb";image.alt=`Preview of slide ${i+1} · tap to enlarge`;image.src=art.canvas.toDataURL("image/png");image.tabIndex=0;image.setAttribute("role","button");image.setAttribute("aria-label",`Open slide ${i+1} full-size preview`);const openSlide=()=>{const enlarged=document.createElement("img");enlarged.className="store-slide-zoom";enlarged.src=image.src;enlarged.alt=`Full-size preview of listing screenshot ${i+1}`;showDialog(`Slide ${i+1} preview`,enlarged);};image.addEventListener("click",openSlide);image.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();openSlide();}});card.prepend(image);}catch(error){const issue=document.createElement("small");issue.textContent=error.message;card.append(issue);}wrap.append(card);}});
    $("ss-fit").addEventListener("click",()=>renderStoreStudio());
    async function restoreStoreStudio(savedOverride=null){try{const saved=savedOverride||await databaseAction("readonly",store=>store.get("store-studio-v17"));if(!saved||saved.version!==1||!Array.isArray(saved.slides))return;app.storeEditing=true;app.storeProject={...saved,name:String(saved.name||"Store screenshot set"),format:storeFormats[saved.format]?saved.format:"play-phone",theme:storeThemes[saved.theme]?saved.theme:"clean",template:storeTemplateDefaults[saved.template]?saved.template:"clean",device:["iphone","android","tablet","laptop","multi","none"].includes(saved.device)?saved.device:"iphone",finish:["titanium","midnight","clay","dark","light"].includes(saved.finish)?saved.finish:"titanium",slides:saved.slides.map(slide=>makeStoreSlide(slide))};app.storeDirty=false;$("ss-project-name").value=saved.name||"Store screenshot set";$("ss-format").value=storeFormats[saved.format]?saved.format:"play-phone";updateStoreExportOptions();$("ss-theme").value=storeThemes[saved.theme]?saved.theme:"clean";$("ss-template").value=storeTemplateDefaults[saved.template]?saved.template:"clean";$("ss-finish").value=["titanium","midnight","clay"].includes(saved.finish)?saved.finish:"titanium";$("ss-tilt").value="flat";$("ss-device").value=["iphone","android","tablet","laptop","multi","none"].includes(saved.device)?saved.device:"iphone";$("store-workflow").hidden=false;$("store-upload-trigger").disabled=false;$("store-create").textContent="New set";await renderStoreStudio();$("ss-save-status").textContent="Restored local Store Studio project";}catch(error){console.warn("Store Studio recovery:",error);}}
    window.addEventListener("edsizer:open-project",event=>{if(event.detail?.projectType==="store")restoreStoreStudio(event.detail);});
    restoreStoreStudio();

     /* ==========================================================
       10. SCREENSHOT BOARD & BATCH PROCESSING
       ========================================================== */

    function updateBoardStatus() {
      $("board-status").textContent = `${app.board.length} pages captured in this session.`;
    }

    const storePresetInfo = {
      "1024,500": "Google Play feature graphic · 1024 × 500 · JPEG or opaque 24-bit PNG",
      "1080,1920": "Google Play / Huawei portrait · 1080 × 1920; check target-store file-size rules",
      "1920,1080": "Google Play / Huawei landscape · 1920 × 1080; check target-store file-size rules",
      "1320,2868": "Apple iPhone 6.9-inch family · 1320 × 2868 · PNG/JPEG, no alpha",
      "1260,2736": "Apple iPhone Air / large family · 1260 × 2736 · PNG/JPEG, no alpha",
      "1290,2796": "Apple iPhone 6.9-inch alternate display · 1290 × 2796 · PNG/JPEG, no alpha",
      "1284,2778": "Apple iPhone 6.5-inch display · 1284 × 2778 · PNG/JPEG, no alpha",
      "1206,2622": "Apple iPhone 6.3-inch display · 1206 × 2622 · PNG/JPEG, no alpha",
      "2064,2752": "Apple iPad 13-inch portrait · 2064 × 2752 · PNG/JPEG, no alpha",
      "2752,2064": "Apple iPad 13-inch landscape · 2752 × 2064 · PNG/JPEG, no alpha",
      "1668,2388": "Apple iPad 11-inch family · 1668 × 2388 · PNG/JPEG, no alpha",
      "1440,2560": "Google Play tablet portrait · 9:16 · PNG/JPEG",
      "2560,1440": "Google Play tablet landscape · 16:9 · PNG/JPEG"
    };
    $("store-size").addEventListener("change", () => {
      const info = storePresetInfo[$("store-size").value] || "Custom store canvas. Check the target store's current upload rules.";
      $("board-status").textContent = info;
      const [w,h] = $("store-size").value.split(",").map(Number);
      if (!validSize(w,h)) notify("This preset exceeds the current editor canvas safety limit.");
    });

    $("board-add").onclick = async () => {
      if (!requireImage()) return;
      const applePreset = ["1320,2868","1260,2736","1290,2796","1206,2622","1179,2556","2064,2752","1668,2388"].includes($("store-size").value);
      const pageLimit = applePreset ? 10 : 8;
      if (app.board.length >= pageLimit) return notify(`This store preset supports up to ${pageLimit} captured pages in this session.`);

      try {
        app.board.push({
          title: $("store-title").value,
          locale: safeName($("store-locale").value),
          dimensions: $("store-size").value,
          guidance: storePresetInfo[$("store-size").value] || "Verify current target store requirements.",
          blob: await toBlob(renderOutput(false), "image/jpeg", .92)
        });

        updateBoardStatus();
        notify("Page captured. Later edits will not change this saved image.");
      } catch (error) {
        notify(error.message);
      }
    };

    $("board-export").onclick = async () => {
      if (!app.board.length) return notify("Capture a screenshot page first.");

      const entries = app.board.map((page, index) => ({
        name: `screenshots/${String(index + 1).padStart(2, "0")}-${page.locale}.jpg`,
        blob: page.blob
      }));
      entries.push(textEntry("board-manifest.json", JSON.stringify(app.board.map((page,index)=>({file:`${String(index+1).padStart(2,"0")}-${page.locale}.jpg`,title:page.title,locale:page.locale,dimensions:page.dimensions,guidance:page.guidance,format:"JPEG (opaque; alpha removed)"})),null,2)));
      entries.push(textEntry("README.txt", "Edsizer screenshot board. Files are exported as JPEG to remove transparency for store compatibility. Verify current store-specific dimensions, accepted formats, screenshot counts, and content policies before upload. Store presets are sizing aids, not a compliance guarantee."));
      download(await createZIP(entries), `${safeName(app.filename)}-screenshots.zip`);
    };
$("board-manage").onclick = () => {
      const list = document.createElement("ul");
      list.className = "file-list";

      app.board.forEach((page, index) => {
        const item = document.createElement("li");
        const label = document.createElement("span");
        label.textContent = `${index + 1}. ${page.title}`;
        const actions = document.createElement("div");
        actions.className = "row";

        for (const [text, action] of [
          ["↑", () => { if (index > 0) [app.board[index - 1], app.board[index]] = [app.board[index], app.board[index - 1]]; }],
          ["↓", () => { if (index < app.board.length - 1) [app.board[index + 1], app.board[index]] = [app.board[index], app.board[index + 1]]; }],
          ["Delete", () => app.board.splice(index, 1)]
        ]) {
          const button = document.createElement("button");
          button.className = "button";
          button.textContent = text;
          button.onclick = () => {
            action();
            updateBoardStatus();
            $("dialog").close();
            $("board-manage").click();
          };
          actions.append(button);
        }

        item.append(label, actions);
        list.append(item);
      });

      if (!app.board.length) list.textContent = "No pages captured yet.";
      showDialog("Screenshot board", list);
    };

    $("choose-batch").onclick = () => $("batch-input").click();

    $("batch-input").onchange = (event) => {
      app.batch = [...event.target.files].slice(0, 20);
      $("batch-files").replaceChildren();

      app.batch.forEach((file) => {
        const item = document.createElement("li");
        const name = document.createElement("span");
        const size = document.createElement("small");
        name.textContent = file.name;
        size.textContent = `${(file.size / 1024 / 1024).toFixed(1)} MB`;
        item.append(name, size);
        $("batch-files").append(item);
      });
       if (event.target.files.length > 20) notify("Only the first 20 files were selected.");
    };

    $("process-batch").onclick = async () => {
      if (app.busy) return;
      if (!app.batch.length) return notify("Select images for the batch first.");

      const width = Number($("batch-width").value);
      const height = Number($("batch-height").value);

      if (!validSize(width, height)) return notify("Invalid batch dimensions.");

      app.busy = true;
      $("process-batch").disabled = true;
      const entries = [];
      const errors = [];

      try {
        for (let index = 0; index < app.batch.length; index++) {
          const file = app.batch[index];
          $("batch-status").textContent = `Processing ${index + 1} / ${app.batch.length}…`;
          await new Promise((resolve) => setTimeout(resolve, 0));

          try {
            let image = await decodeImage(file);
            if ($("batch-adjustments").checked) image = adjustedImage(image);

            const result = createCanvas(width, height);
            const context = result.getContext("2d");

            if ($("batch-format").value === "image/jpeg") {
              context.fillStyle = "white";
              context.fillRect(0, 0, width, height);
            }

            drawFit(context, image, 0, 0, width, height, $("batch-fit").value);

            if ($("batch-watermark").value) {
              context.font = `600 ${Math.max(12, width * .025)}px "DM Sans", sans-serif`;
              context.textAlign = "right";
              context.fillStyle = "white";
              context.shadowColor = "#000";
              context.shadowBlur = 4;
              context.fillText($("batch-watermark").value, width * .95, height * .95, width * .9);
            }

            const blob = await toBlob(result, $("batch-format").value, .85);
            entries.push({
              name: `${safeName($("batch-prefix").value)}-${String(index + 1).padStart(2, "0")}.${fileExtension(blob.type)}`,
              blob
            });
          } catch (error) {
            errors.push(`${file.name}: ${error.message}`);
          }
        }
         if (errors.length) entries.push(textEntry("errors.txt", errors.join("\n")));
        if (entries.length) download(await createZIP(entries), "edsizer-batch.zip");

        $("batch-status").textContent = `Completed: ${app.batch.length - errors.length} images. Failed: ${errors.length}.`;
      } catch (error) {
        notify(error.message);
      } finally {
        app.busy = false;
        $("process-batch").disabled = false;
      }
    };

    /* ==========================================================
       11. PROJECT FILES, INDEXEDDB & BRAND SETTINGS
       ========================================================== */

    const storeControlIDs = [
      "store-size", "store-title", "store-subtitle", "store-background",
      "store-text-color", "store-frame", "store-angle", "store-gradient",
      "store-rtl", "store-locale"
    ];

    function projectDocument() {
      const controls = {};

      storeControlIDs.forEach((id) => {
        const element = $(id);
        controls[id] = element.type === "checkbox" ? element.checked : element.value;
      });

      // Store a small rendered preview, including edits and layers, for Recent Projects.
      let previewDataUrl = "";
      try {
        if (canvas.width && canvas.height) {
          const preview = document.createElement("canvas");
          const scale = Math.min(1, 320 / Math.max(canvas.width, canvas.height));
          preview.width = Math.max(1, Math.round(canvas.width * scale));
          preview.height = Math.max(1, Math.round(canvas.height * scale));
          preview.getContext("2d").drawImage(canvas, 0, 0, preview.width, preview.height);
          previewDataUrl = preview.toDataURL("image/jpeg", 0.8);
        }
      } catch (_) { /* A preview must not prevent saving the project. */ }
      return {
        schema: 2,
        previewDataUrl,
        id: app.projectId || (app.projectId = (window.crypto?.randomUUID?.() || `edsizer-${Date.now()}-${Math.random().toString(36).slice(2,8)}`)),
        projectType: "image",
        name: app.filename,
        filename: app.filename,
        source: app.source.toDataURL(),
        original: app.original.toDataURL(),
        adjustments: { ...app.adjustments },
        style: app.style,
        layers: structuredClone(app.layers),
        brand: { ...app.brand },
        controls,
        savedAt: new Date().toISOString()
      };
    }
function validateColor(value, fallback) {
      return /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
    }

    async function loadProject(document) {
      if (!document || document.schema !== 2
        || typeof document.source !== "string" || !document.source.startsWith("data:image/png;base64,")
        || typeof document.original !== "string" || !document.original.startsWith("data:image/png;base64,")) {
        throw new Error("Invalid Edsizer project file.");
      }

      const sourceBlob = await (await fetch(document.source)).blob();
      const originalBlob = await (await fetch(document.original)).blob();
      const source = await decodeImage(new File([sourceBlob], "project.png", { type: "image/png" }));
      const original = await decodeImage(new File([originalBlob], "original.png", { type: "image/png" }));

      activeTemplateId = null;
      setSource(source, String(document.filename || document.name || "project").slice(0, 100));
      app.projectId = String(document.id || app.projectId);
      app.original = original;

      for (const [key, , min, max] of sliderDefinitions) {
        const value = Number(document.adjustments?.[key]);
        app.adjustments[key] = Number.isFinite(value)
          ? Math.max(min, Math.min(max, value))
          : DEFAULT_ADJUSTMENTS[key];
      }

      const styles = ["none", "mono", "sepia", "duotone", "invert", "emboss", "edges"];
      app.style = styles.includes(document.style) ? document.style : "none";

      const blends = ["source-over", "multiply", "screen", "overlay", "difference"];
      app.layers = (Array.isArray(document.layers) ? document.layers : []).slice(0, 50).map((layer, index) => ({
        id: `import-${index}`,
        type: ["shape", "image"].includes(layer.type) ? layer.type : "text",
        src: layer.type === "image" && typeof layer.src === "string" && layer.src.startsWith("data:image/") ? layer.src : "",
        content: String(layer.content || "").slice(0, 1000),
        kind: layer.kind === "ellipse" ? "ellipse" : "rectangle",
        color: validateColor(layer.color, "#ffffff"),
        x: Math.max(0, Math.min(100, Number(layer.x) || 0)),
        y: Math.max(0, Math.min(100, Number(layer.y) || 0)),
        width: Math.max(5, Math.min(100, Number(layer.width) || 80)),
        height: Math.max(2, Math.min(80, Number(layer.height) || 20)),
        size: Math.max(2, Math.min(20, Number(layer.size) || 7)),
        opacity: Math.max(0, Math.min(100, Number(layer.opacity) || 0)),
        rotation: Math.max(-180, Math.min(180, Number(layer.rotation) || 0)),
        blend: blends.includes(layer.blend) ? layer.blend : "source-over"
      }));

      app.selectedLayer = app.layers.at(-1)?.id || null;

      storeControlIDs.forEach((id) => {
        const element = $(id);
        const value = document.controls?.[id];

        if (element.type === "checkbox") {
          if (typeof value === "boolean") element.checked = value;
        } else if (element.tagName === "SELECT") {
          if ([...element.options].some((option) => option.value === value)) element.value = value;
        } else if (element.type === "color") {
          element.value = validateColor(value, element.value);
        } else if (element.type === "range") {
          const numeric = Number(value);
          if (Number.isFinite(numeric)) element.value = Math.max(Number(element.min), Math.min(Number(element.max), numeric));
        } else if (typeof value === "string") {
          element.value = value.slice(0, 2000);
        }
      });

      syncControls();
      switchWorkspace("editor");
      notify("Project opened with editable layers.");
    }

    function openDatabase() {
      if (databasePromise) return databasePromise;

      databasePromise = new Promise((resolve, reject) => {
        const request = indexedDB.open("edsizer-studio", 2);

        request.onupgradeneeded = () => {
          const database = request.result;
          if (!database.objectStoreNames.contains("workspace")) database.createObjectStore("workspace");
          if (!database.objectStoreNames.contains("projects")) database.createObjectStore("projects", { keyPath: "id" });
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(new Error("Local project storage is unavailable."));
      });

      return databasePromise;
    }
async function databaseAction(mode, callback) {
      const database = await openDatabase();

      return new Promise((resolve, reject) => {
        const transaction = database.transaction("workspace", mode);
        const request = callback(transaction.objectStore("workspace"));
        let result;

        request.onsuccess = () => result = request.result;
        transaction.oncomplete = () => resolve(result);
        transaction.onerror = () => reject(new Error("Browser storage failed or is full."));
      });
    }
    async function saveProjectRecord(record) {
      const database = await openDatabase();
      return new Promise((resolve, reject) => {
        const transaction = database.transaction("projects", "readwrite");
        transaction.objectStore("projects").put(record);
        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(new Error("Saved project index could not be updated."));
        transaction.onabort = () => reject(new Error("Saved project index update was cancelled."));
      });
    }

    function setAutosaveState(message, state = "") {
      const status = $("autosave-state");
      if (!status) return;
      status.textContent = message;
      status.dataset.state = state;
    }

    function scheduleAutosave() {
      if (!app.source || app.workspace !== "editor" || autosaveBusy) return;
      editorDirty = true;
      setAutosaveState("Unsaved changes", "pending");
      clearTimeout(autosaveTimer);
      autosaveTimer = setTimeout(runAutosave, 1100);
    }

    async function runAutosave() {
      if (!app.source) return;
      if (autosaveBusy) { autosaveQueued = true; return; }
      autosaveBusy = true;
      setAutosaveState("Saving locally…", "saving");
      try {
        const snapshot = projectDocument();
        await databaseAction("readwrite", (store) => store.put(snapshot, "current"));
        await saveProjectRecord({ ...snapshot, id: snapshot.id, projectType: "image", name: snapshot.name || snapshot.filename, savedAt: snapshot.savedAt, updatedAt: snapshot.savedAt });
        lastAutosaveAt = Date.now();
        editorDirty = false;
        setAutosaveState(`Saved ${new Date(lastAutosaveAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`, "saved");
        window.dispatchEvent(new CustomEvent("edsizer:projects-updated"));
        window.dispatchEvent(new CustomEvent("edsizer:projects-updated"));
      } catch (error) {
        setAutosaveState("Autosave unavailable", "error");
        console.warn("Edsizer autosave:", error);
      } finally {
        autosaveBusy = false;
        if (autosaveQueued) { autosaveQueued = false; scheduleAutosave(); }
      }
    }

    async function checkRecovery() {
      try {
        const saved = await databaseAction("readonly", (store) => store.get("current"));
        if (!saved || !saved.source || !saved.savedAt) return;
        const age = Date.now() - new Date(saved.savedAt).getTime();
        if (!Number.isFinite(age) || age < 0 || age > 30 * 24 * 60 * 60 * 1000) return;
        if (!app.source && confirm(`Edsizer found a saved project from ${new Date(saved.savedAt).toLocaleString()}. Restore it?`)) {
          await loadProject(saved);
          setAutosaveState("Recovered local project", "saved");
        }
      } catch (error) {
        console.warn("Edsizer recovery check:", error);
      }
    }

    // Capture edits at the workspace boundary so new controls also participate in autosave.
    const editorPage = $("editor-page");
    ["input", "change"].forEach((type) => editorPage.addEventListener(type, (event) => {
      if (event.target.closest(".inspector, .canvas-column")) scheduleAutosave();
    }, true));
    // Opening a tool or navigating the editor is not an edit; only actual changes mark the project dirty.
    window.addEventListener("beforeunload", (event) => {
      if (!editorDirty && !autosaveBusy && !app.storeDirty) return;
      event.preventDefault();
      event.returnValue = "";
    });

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden" && app.source) {
        clearTimeout(autosaveTimer);
        runAutosave();
      }
    });

    if (navigator.storage?.persist) {
      navigator.storage.persist().then((granted) => {
        if (granted) setAutosaveState("Local storage protected", "saved");
      }).catch((error) => console.warn("Edsizer storage persistence request failed:", error));
    }

    function downloadProject() {
      if (!requireImage()) return;

      try {
        download(
          new Blob([JSON.stringify(projectDocument())], { type: "application/json" }),
          `${safeName(app.filename)}.edsizer.json`
        );
      } catch (error) {
        notify(error.message);
      }
    }

    $("download-project").onclick = downloadProject;

    async function saveCurrentProject() {
      if (app.workspace === "store") return saveStoreStudioProject();
      const button = $("project-save");
      const label = button?.querySelector("span");
      if (!app.source) {
        notify("Open or create an image before saving a project.");
        return;
      }
      if (button) button.disabled = true;
      if (label) label.textContent = "Saving…";
      setAutosaveState("Saving project…", "saving");
      try {
        const snapshot = projectDocument();
        await databaseAction("readwrite", (store) => store.put(snapshot, "current"));
        await saveProjectRecord({ ...snapshot, id: snapshot.id, projectType: "image", name: snapshot.name || snapshot.filename, savedAt: snapshot.savedAt, updatedAt: snapshot.savedAt });
        lastAutosaveAt = Date.now();
        editorDirty = false;
        setAutosaveState("Project saved on this device", "saved");
        window.dispatchEvent(new CustomEvent("edsizer:projects-updated"));
        if (label) label.textContent = "Saved";
        notify("Project saved privately on this device.");
      } catch (error) {
        setAutosaveState("Save failed", "error");
        if (label) label.textContent = "Save Project";
        notify(error?.message || "Project could not be saved. Export a project file as a backup.");
      } finally {
        if (button) button.disabled = false;
        window.setTimeout(() => { if (label && label.textContent === "Saved") label.textContent = "Save Project"; }, 1800);
      }
    }
    $("project-save").onclick = saveCurrentProject;
    $("drawer-project-save")?.addEventListener("click", () => $("project-save").click());
    $("import-project").onclick = () => $("project-input").click();

    $("project-input").onchange = async (event) => {
      try {
        const file = event.target.files[0];
        if (!file) return;
        if (file.size > 70 * 1024 * 1024) throw new Error("Project file is too large.");
        await loadProject(JSON.parse(await file.text()));
      } catch (error) {
        notify(error.message || "Project could not be imported.");
      } finally {
        $("project-input").value = "";
      }
    };

    $("save-local").onclick = async () => {
      if (!requireImage()) return;

      try {
        const snapshot = projectDocument();
        await databaseAction("readwrite", (store) => store.put(snapshot, "current"));
        await saveProjectRecord({ ...snapshot, id: snapshot.id, projectType: "image", name: snapshot.name || snapshot.filename, savedAt: snapshot.savedAt, updatedAt: snapshot.savedAt });
        setAutosaveState("Saved locally", "saved");
        window.dispatchEvent(new CustomEvent("edsizer:projects-updated"));
        notify("Working project saved locally.");
      } catch (error) {
        notify(error.message);
      }
    };

    // Open the selected recent record directly; never overwrite another working save.
    window.addEventListener("edsizer:open-project", async (event) => {
      const project = event.detail;
      if (project?.projectType !== "image") return;
      switchWorkspace("editor");
      if (app.workspace !== "editor") return;
      try { await loadProject(project); }
      catch (error) { notify(error.message || "This project could not be opened."); }
    });

    $("restore-local").onclick = async () => {
      try {
        const saved = await databaseAction("readonly", (store) => store.get("current"));
        if (!saved) return notify("No local working project has been saved.");
        await loadProject(saved);
      } catch (error) {
        notify(error.message);
      }
    };
const BRAND_KITS_KEY = "edsizer-brand-kits-v1";
    const DEFAULT_BRAND = { name: "My product", primary: "#6759e8", secondary: "#eaf3ff" };
    let brandKits = [];
    let activeBrandKitId = "";
    const makeBrandId = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : `brand-${Date.now()}-${Math.random().toString(36).slice(2,8)}`);
    function normalizeBrandKit(item) {
      return { id: String(item?.id || makeBrandId()).slice(0,80), name: String(item?.name || "My product").slice(0,100), primary: validateColor(item?.primary,"#6759e8"), secondary: validateColor(item?.secondary,"#eaf3ff") };
    }
    function persistBrandKits() {
      try { localStorage.setItem(BRAND_KITS_KEY, JSON.stringify({ version:1, activeId:activeBrandKitId, kits:brandKits })); return true; }
      catch { notify("Brand kits could not be saved. Browser storage may be full or unavailable."); return false; }
    }
    function currentBrandKit() { return brandKits.find(item => item.id === activeBrandKitId) || brandKits[0] || normalizeBrandKit(DEFAULT_BRAND); }
    function syncBrandFields() {
      const kit = currentBrandKit(); app.brand = { name:kit.name, primary:kit.primary, secondary:kit.secondary };
      $("brand-name").value=kit.name; $("brand-primary").value=kit.primary; $("brand-secondary").value=kit.secondary;
      $("brand-kit-select").value=kit.id; $("delete-brand-kit").disabled=brandKits.length<=1;
    }
    function renderBrandKitOptions() {
      const select=$("brand-kit-select"); select.replaceChildren();
      brandKits.forEach(kit=>{const option=document.createElement("option");option.value=kit.id;option.textContent=kit.name;select.append(option);});
      syncBrandFields();
    }
    function readBrand() {
      const kit=currentBrandKit(); kit.name=$("brand-name").value.trim().slice(0,100)||"Untitled brand";
      kit.primary=validateColor($("brand-primary").value,"#6759e8"); kit.secondary=validateColor($("brand-secondary").value,"#eaf3ff");
      app.brand={name:kit.name,primary:kit.primary,secondary:kit.secondary};
    }
    try {
      const savedKits=JSON.parse(localStorage.getItem(BRAND_KITS_KEY)||"null");
      if(savedKits&&Array.isArray(savedKits.kits)&&savedKits.kits.length){brandKits=savedKits.kits.slice(0,20).map(normalizeBrandKit);activeBrandKitId=brandKits.some(k=>k.id===savedKits.activeId)?savedKits.activeId:brandKits[0].id;}
      else {
        // One-time, non-destructive migration from the V22 single-brand key.
        let legacy=null; try{legacy=JSON.parse(localStorage.getItem("edsizer-brand-v2")||"null");}catch{}
        const first=normalizeBrandKit(legacy||DEFAULT_BRAND); brandKits=[first]; activeBrandKitId=first.id; persistBrandKits();
      }
    } catch { const first=normalizeBrandKit(DEFAULT_BRAND); brandKits=[first]; activeBrandKitId=first.id; }
    renderBrandKitOptions();
    $("brand-kit-select").addEventListener("change",()=>{readBrand();activeBrandKitId=$("brand-kit-select").value;persistBrandKits();renderBrandKitOptions();});
    $("new-brand-kit").addEventListener("click",()=>{if(brandKits.length>=20)return notify("You can save up to 20 brand kits in this browser.");readBrand();const kit=normalizeBrandKit({name:`Brand ${brandKits.length+1}`,primary:"#6759e8",secondary:"#eaf3ff"});brandKits.push(kit);activeBrandKitId=kit.id;persistBrandKits();renderBrandKitOptions();notify("New brand kit created.");});
    $("duplicate-brand-kit").addEventListener("click",()=>{if(brandKits.length>=20)return notify("You can save up to 20 brand kits in this browser.");readBrand();const source=currentBrandKit();const copy=normalizeBrandKit({...source,id:makeBrandId(),name:`${source.name} copy`});brandKits.push(copy);activeBrandKitId=copy.id;persistBrandKits();renderBrandKitOptions();notify("Brand kit duplicated.");});
    $("delete-brand-kit").addEventListener("click",()=>{if(brandKits.length<=1)return notify("Keep at least one brand kit.");const kit=currentBrandKit();if(!confirm(`Delete the “${kit.name}” brand kit from this browser?`))return;brandKits=brandKits.filter(item=>item.id!==kit.id);activeBrandKitId=brandKits[0].id;persistBrandKits();renderBrandKitOptions();notify("Brand kit deleted.");});
    $("save-brand").addEventListener("click",()=>{readBrand();if(persistBrandKits())notify("Brand kit saved in this browser.");renderBrandKitOptions();});
    $("apply-brand").addEventListener("click",()=>{readBrand();persistBrandKits();$("store-background").value=app.brand.secondary;$("store-text-color").value=app.brand.primary;scheduleRender();notify("Brand colors applied to supported store and icon outputs.");});
    $("export-brand-guidelines").addEventListener("click",()=>{readBrand();persistBrandKits();const kit=currentBrandKit();const lines=[`${kit.name} — Brand Guidelines`,"",`Primary color: ${kit.primary}`,`Secondary color: ${kit.secondary}`,"",`Generated by Edsizer · ${new Date().toLocaleDateString()}`,"Stored locally in your browser; this export contains only the selected brand kit."];const blob=new Blob([lines.join("\n")],{type:"text/plain;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`${safeName(kit.name)}-brand-guidelines.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});

    // Share the web app using the native share sheet when available.
    const shareButton = $("share-app");
    if (shareButton) { shareButton.setAttribute("aria-label", "Share Edsizer"); shareButton.title = "Share Edsizer"; }
    const shareEdsizer = async () => {
      const shareData = { title: "Edsizer — Creative Asset Studio", text: "Edit images, design mobile screens and create app assets with Edsizer.", url: new URL(location.pathname, location.origin).href };
      try {
        if (navigator.share && (!navigator.canShare || navigator.canShare(shareData))) await navigator.share(shareData);
        else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(shareData.url); notify("Edsizer link copied. Share it anywhere."); }
        else showDialog("Share Edsizer", shareData.url);
      } catch (error) { if (error.name !== "AbortError") notify("Sharing is unavailable in this browser."); }
    };
    if (shareButton) shareButton.addEventListener("click", shareEdsizer);
    document.querySelectorAll("[data-share-edsizer]").forEach(button=>button.addEventListener("click",shareEdsizer));


    // Contact form submits to the same-origin PHP endpoint. Success is shown
    // only when the server confirms that its mail system accepted the message.
    const contactForm = $("contact-form");
    if (contactForm) {
      const contactStatus = contactForm.querySelector(".contact-status");
      const contactButton = contactForm.querySelector('button[type="submit"]');
      const setContactStatus = (message, state = "info") => {
        if (!contactStatus) return;
        contactStatus.textContent = message;
        contactStatus.dataset.state = state;
      };
      contactForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const data = new FormData(contactForm);
        const clean = (value, max) => String(value ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
        const payload = {
          name: clean(data.get("name"), 100),
          email: clean(data.get("email"), 160),
          topic: clean(data.get("topic"), 80),
          message: clean(data.get("message"), 3000),
          website: clean(data.get("website"), 200)
        };
        if (!payload.name || !payload.email || !payload.message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
          setContactStatus("Please check your name, email address and message before sending.", "error");
          notify("Please check your contact form.");
          return;
        }
        if (contactButton) {
          contactButton.disabled = true;
          contactButton.setAttribute("aria-busy", "true");
        }
        setContactStatus("Sending your message…", "pending");
        try {
          const response = await fetch("contact.php", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Accept": "application/json" },
            body: JSON.stringify(payload),
            credentials: "same-origin"
          });
          let result = {};
          try { result = await response.json(); } catch {}
          if (!response.ok || result.ok !== true) {
            throw new Error(result.message || `The contact service returned HTTP ${response.status}.`);
          }
          setContactStatus(result.message || "Your message was accepted by the server's mail system. Delivery to the inbox is not confirmed.", "success");
          contactForm.reset();
          notify("The server accepted your message for delivery.");
        } catch (error) {
          if(!navigator.onLine){
            setContactStatus("You appear to be offline. Reconnect to the internet and try sending again.","error");
            notify("Your message was not submitted.");
          }else{
            const subject=encodeURIComponent(`Edsizer · ${payload.topic||"General inquiry"}`);
            const body=encodeURIComponent(`Name: ${payload.name}\nReply email: ${payload.email}\nTopic: ${payload.topic}\n\n${payload.message}`);
            const mailto=`mailto:edsizer23tech@gmail.com?subject=${subject}&body=${body}`;
            setContactStatus("The web contact endpoint is unavailable on this host. Your email application should open with a prepared message; review and send it there.","error");
            try{window.location.href=mailto;}catch{setContactStatus("The contact endpoint is unavailable. Email edsizer23tech@gmail.com with your message.","error");}
            console.warn("Edsizer contact endpoint unavailable; offering mailto fallback:",error?.message||error);
          }
        } finally {
          if (contactButton) {
            contactButton.disabled = false;
            contactButton.removeAttribute("aria-busy");
          }
        }
      });
    }

    // Installation is intentionally delegated to the browser's native PWA UI.
    // No custom install control is shown; unsupported browsers remain unobtrusive.

    $("privacy-info").onclick = () => showDialog(
      "Your data and local projects",
      "Edsizer processes images in your browser. Projects and preferences may be stored in this browser using IndexedDB and localStorage. Your project files are not routinely uploaded to an Edsizer application server.\n\nThe Icon Packs workspace loads its open-source icon library from esm.sh when opened; your image projects are not sent to that provider. The contact form first tries the configured host endpoint. If the endpoint is unavailable (for example on static-only hosting), it prepares a message in your email application so you can review and send it.\n\nBrowser storage is not an encrypted vault. Export backups of important work and secure your device. Clearing site data may permanently remove local projects and offline files."
    );

    document.addEventListener("keydown", (event) => {
      if (["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName)) return;

      if (event.key === "Escape") {
        endGesture();
        clearCrop();
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        $(event.shiftKey ? "redo" : "undo").click();
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        saveCurrentProject();
      }
    });

    if ("ResizeObserver" in window) {
      new ResizeObserver(scheduleRender).observe($("stage"));
    } else {
      window.addEventListener("resize", scheduleRender);
    }

    if (document.fonts) document.fonts.ready.then(scheduleRender);
    const dialog = $("dialog");
    const closeDialog = () => { if (dialog?.open) dialog.close(); };
    $("close-dialog").addEventListener("click", closeDialog);
    dialog.addEventListener("click", event => { if (event.target === dialog) closeDialog(); });
    dialog.addEventListener("close", () => $("dialog-body").replaceChildren());
    const connectivityNote = $("edsizer-connectivity");
    const updateConnectivityNote = () => {
      if (!connectivityNote) return;
      connectivityNote.textContent = navigator.onLine
        ? "Connected · image editing, project processing and downloads run locally; internet is used for hosted updates and optional external resources."
        : "Offline · local editing and supported exports still work; reconnect for hosted updates and external Icon Packs.";
      connectivityNote.dataset.connection = navigator.onLine ? "online" : "offline";
    };
    window.addEventListener("online", updateConnectivityNote);
    window.addEventListener("offline", updateConnectivityNote);
    updateConnectivityNote();
    syncControls();
    const initialWorkspace = location.hash.slice(1).toLowerCase();
    switchWorkspace(workspaceTitles[initialWorkspace] ? initialWorkspace : "home", false);
    checkRecovery();
    document.documentElement.dataset.edsizerReady = "true";
    window.dispatchEvent(new Event("edsizer:ready"));
