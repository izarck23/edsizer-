"use strict";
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

    function createCanvas(width, height) {
      const result = document.createElement("canvas");
      result.width = width;
      result.height = height;
      return result;
    }

    function cloneCanvas(source) {
      const result = createCanvas(source.width, source.height);
      result.getContext("2d").drawImage(source, 0, 0);
      return result;
    }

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

    function safeName(value) {
      return String(value || "edsizer").replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 80);
    }

    function fileExtension(type) {
      return ({
        "image/png": "png",
        "image/jpeg": "jpg",
        "image/webp": "webp",
        "image/avif": "avif",
        "image/svg+xml": "svg",
        "image/x-icon": "ico"
      })[type] || "png";
    }

    function download(blob, filename) {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }

    function toBlob(source, type = "image/png", quality = .9) {
      return new Promise((resolve, reject) => {
        source.toBlob(
          (blob) => blob ? resolve(blob) : reject(new Error("Encoding failed. Try a smaller image.")),
          type,
          quality
        );
      });
       }
     function drawFit(context, image, x, y, width, height, mode = "contain") {
      if (mode === "stretch") {
        context.drawImage(image, x, y, width, height);
        return;
      }

      const ratio = (mode === "cover" ? Math.max : Math.min)(
        width / image.width,
        height / image.height
      );

      context.save();
      context.beginPath();
      context.rect(x, y, width, height);
      context.clip();
      context.drawImage(
        image,
        x + (width - image.width * ratio) / 2,
        y + (height - image.height * ratio) / 2,
        image.width * ratio,
        image.height * ratio
      );
      context.restore();
         }
     function roundedPath(context, x, y, width, height, radius) {
      const r = Math.min(radius, width / 2, height / 2);
      context.beginPath();
      context.moveTo(x + r, y);
      context.arcTo(x + width, y, x + width, y + height, r);
      context.arcTo(x + width, y + height, x, y + height, r);
      context.arcTo(x, y + height, x, y, r);
      context.arcTo(x, y, x + width, y, r);
      context.closePath();
    }

    function wrapText(context, text, x, y, maxWidth, lineHeight, maxLines = 6) {
      const lines = [];

      for (const paragraph of String(text).split("\n")) {
        let line = "";

        for (const word of paragraph.split(" ")) {
          const next = line ? `${line} ${word}` : word;

          if (line && context.measureText(next).width > maxWidth) {
            lines.push(line);
            line = word;
          } else {
            line = next;
          }
        }

        lines.push(line);
      }

      lines.slice(0, maxLines).forEach((line, index) => {
        context.fillText(line, x, y + index * lineHeight, maxWidth);
      });
    }

    /* ==========================================================
       02. HISTORY — IMMUTABLE BASE IMAGE REFERENCES
       ========================================================== */

    function snapshot() {
      return {
        source: app.source,
        adjustments: { ...app.adjustments },
        style: app.style,
        layers: structuredClone(app.layers)
      };
       }
     function recordHistory() {
      app.history.push(snapshot());

      // Keep fewer snapshots for larger images.
      const limit = app.source && app.source.width * app.source.height > 8000000 ? 3 : 8;
      while (app.history.length > limit) app.history.shift();

      app.future = [];
      updateHistory();
    }

    function updateHistory() {
      $("undo").disabled = !app.history.length;
      $("redo").disabled = !app.future.length;
    }

    function restoreSnapshot(saved) {
      app.source = saved.source;
      app.adjustments = saved.adjustments;
      app.style = saved.style;
      app.layers = saved.layers;
      app.selectedLayer = app.layers.at(-1)?.id || null;
      syncControls();
      scheduleRender();
      scheduleAutosave();
    }

    function mutate(callback) {
      recordHistory();
      callback();
      syncControls();
      scheduleRender();
      scheduleAutosave();
    }

    $("undo").onclick = () => {
      if (!app.history.length) return;
      app.future.push(snapshot());
      restoreSnapshot(app.history.pop());
    };

    $("redo").onclick = () => {
      if (!app.future.length) return;
      app.history.push(snapshot());
      restoreSnapshot(app.future.pop());
    };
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

    function hexRGB(value) {
      return [1, 3, 5].map((index) => parseInt(value.slice(index, index + 2), 16));
    }

    function convolve(context, width, height, kernel, divisor = 1, bias = 0) {
      const input = context.getImageData(0, 0, width, height);
      const output = context.createImageData(width, height);
      const src = input.data;
      const dst = output.data;

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const position = (y * width + x) * 4;

          for (let channel = 0; channel < 3; channel++) {
            let sum = 0;

            for (let ky = -1; ky <= 1; ky++) {
              for (let kx = -1; kx <= 1; kx++) {
                const sx = Math.min(width - 1, Math.max(0, x + kx));
                const sy = Math.min(height - 1, Math.max(0, y + ky));
                sum += src[(sy * width + sx) * 4 + channel] * kernel[(ky + 1) * 3 + kx + 1];
              }
            }

            dst[position + channel] = sum / divisor + bias;
          }

          dst[position + 3] = src[position + 3];
        }
      }

      context.putImageData(output, 0, 0);
         }
     function adjustedImage(source, maxSide = Infinity) {
      const scale = Math.min(1, maxSide / Math.max(source.width, source.height));
      const width = Math.max(1, Math.round(source.width * scale));
      const height = Math.max(1, Math.round(source.height * scale));
      const result = createCanvas(width, height);
      const context = result.getContext("2d", { willReadFrequently: true });
      const a = app.adjustments;

      context.filter = [
        `brightness(${a.brightness}%)`,
        `contrast(${a.contrast}%)`,
        `saturate(${a.saturation}%)`,
        `blur(${a.blur * scale}px)`
      ].join(" ");

      context.drawImage(source, 0, 0, width, height);
      context.filter = "none";

      const needPixels = a.exposure || a.shadows || a.highlights || a.temperature
        || a.tint || a.vibrance || a.grain || app.style !== "none";

      if (needPixels) {
        const image = context.getImageData(0, 0, width, height);
        const pixels = image.data;
        const exposure = Math.pow(2, a.exposure / 100);
        const dark = hexRGB(app.brand.primary);
        const light = hexRGB(app.brand.secondary);
        let seed = 271828;

        for (let i = 0; i < pixels.length; i += 4) {
          let red = pixels[i] * exposure;
          let green = pixels[i + 1] * exposure;
          let blue = pixels[i + 2] * exposure;

          const luminance = Math.min(1, (.2126 * red + .7152 * green + .0722 * blue) / 255);
          const shadowWeight = Math.pow(1 - luminance, 2);
          const highlightWeight = luminance * luminance;
          const tone = a.shadows * shadowWeight * .7 + a.highlights * highlightWeight * .7;

          red += tone + a.temperature * .45 + a.tint * .2;
          green += tone - a.tint * .35;
          blue += tone - a.temperature * .45 + a.tint * .2;

          const average = (red + green + blue) / 3;
          const range = Math.max(red, green, blue) - Math.min(red, green, blue);
          const vibrance = 1 + a.vibrance / 100 * (1 - Math.min(1, range / 255));
red = average + (red - average) * vibrance;
          green = average + (green - average) * vibrance;
          blue = average + (blue - average) * vibrance;

          if (app.style === "mono") {
            red = green = blue = .2126 * red + .7152 * green + .0722 * blue;
          } else if (app.style === "sepia") {
            const r = red, g = green, b = blue;
            red = .393 * r + .769 * g + .189 * b;
            green = .349 * r + .686 * g + .168 * b;
            blue = .272 * r + .534 * g + .131 * b;
          } else if (app.style === "invert") {
            red = 255 - red;
            green = 255 - green;
            blue = 255 - blue;
          } else if (app.style === "duotone") {
            const l = Math.min(1, Math.max(0, (.2126 * red + .7152 * green + .0722 * blue) / 255));
            red = dark[0] + (light[0] - dark[0]) * l;
            green = dark[1] + (light[1] - dark[1]) * l;
            blue = dark[2] + (light[2] - dark[2]) * l;
                                         }
           if (a.grain) {
            seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
            const noise = ((seed >>> 0) / 4294967296 - .5) * a.grain * 2;
            red += noise;
            green += noise;
            blue += noise;
          }

          pixels[i] = red;
          pixels[i + 1] = green;
          pixels[i + 2] = blue;
        }

        context.putImageData(image, 0, 0);
      }

      if (a.sharpen) {
        const amount = a.sharpen / 100;
        convolve(context, width, height, [
          0, -amount, 0,
          -amount, 1 + amount * 4, -amount,
          0, -amount, 0
        ]);
      }

      if (app.style === "emboss") {
        convolve(context, width, height, [-2, -1, 0, -1, 1, 1, 0, 1, 2], 1, 128);
      }

      if (app.style === "edges") {
        convolve(context, width, height, [-1, -1, -1, -1, 8, -1, -1, -1, -1]);
      }

      if (a.pixelate) {
        const block = Math.max(1, a.pixelate * scale);
        const small = createCanvas(
          Math.max(1, Math.round(width / block)),
          Math.max(1, Math.round(height / block))
        );

        small.getContext("2d").drawImage(result, 0, 0, small.width, small.height);
        context.clearRect(0, 0, width, height);
        context.imageSmoothingEnabled = false;
        context.drawImage(small, 0, 0, width, height);
        context.imageSmoothingEnabled = true;
     }
        if (a.vignette) {
        context.save();
        context.globalCompositeOperation = "source-atop";
        const gradient = context.createRadialGradient(
          width / 2, height / 2, Math.min(width, height) * .18,
          width / 2, height / 2, Math.hypot(width, height) / 2
        );

        gradient.addColorStop(0, "rgba(0,0,0,0)");
        gradient.addColorStop(1, `rgba(0,0,0,${a.vignette / 100})`);
        context.fillStyle = gradient;
        context.fillRect(0, 0, width, height);
        context.restore();
      }

      return result;
           }
     /* ==========================================================
       04. EDITABLE OVERLAY LAYERS
       ========================================================== */

    function drawLayers(context, width, height) {
      for (const layer of app.layers) {
        context.save();
        context.globalAlpha = layer.opacity / 100;
        context.globalCompositeOperation = layer.blend;
        context.fillStyle = layer.color;
        context.translate(width * layer.x / 100, height * layer.y / 100);
        context.rotate(layer.rotation * Math.PI / 180);

        if (layer.type === "text") {
          context.font = `700 ${width * layer.size / 100}px "Manrope", sans-serif`;
          context.textBaseline = "top";
          wrapText(context, layer.content, 0, 0, width * layer.width / 100, width * layer.size / 100 * 1.25);
        } else if (layer.kind === "ellipse") {
          context.beginPath();
          context.ellipse(
            width * layer.width / 200,
            height * layer.height / 200,
            width * layer.width / 200,
            height * layer.height / 200,
            0, 0, Math.PI * 2
          );
          context.fill();
        } else {
          roundedPath(
            context, 0, 0,
            width * layer.width / 100,
            height * layer.height / 100,
            width * .015
          );
          context.fill();
        }

        context.restore();
      }
    }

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
      if (app.workspace === "icons") return [Number($("icon-size").value), Number($("icon-size").value)];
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
     function renderIcon(image, size, transparent = $("icon-transparent").checked, paddingPercent = Number($("icon-padding").value)) {
      const result = createCanvas(size, size);
      const context = result.getContext("2d");

      if (!transparent) {
        context.fillStyle = $("icon-background").value;
        context.fillRect(0, 0, size, size);
      }

      const padding = size * paddingPercent / 100;
      drawFit(context, image, padding, padding, size - padding * 2, size - padding * 2);
      return result;
    }

    function renderOutput(previewOnly = false) {
      const image = imageWithLayers(previewOnly);
      const [originalWidth, originalHeight] = outputDimensions();
      const scale = previewOnly ? Math.min(1, 900 / Math.max(originalWidth, originalHeight)) : 1;
      const width = Math.max(1, Math.round(originalWidth * scale));
      const height = Math.max(1, Math.round(originalHeight * scale));

      if (app.workspace === "store") return renderStore(image, width, height);
      if (app.workspace === "icons") return renderIcon(image, width);
      return image;
    }

    function scheduleRender() {
      cancelAnimationFrame(renderFrame);
      renderFrame = requestAnimationFrame(() => {
        if (!app.source || !["editor", "store", "icons"].includes(app.workspace)) return;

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

    document.querySelectorAll("[data-template]").forEach((button) => {
      button.addEventListener("click", () => {
        const kind = button.dataset.template;
        setSource(buildStarterTemplate(kind), `${kind}-starter-template.png`);
        switchWorkspace("editor");
        notify("Starter template opened. Customize it in the editor.");
      });
    });
    document.querySelectorAll("[data-go]").forEach((button) => {
      button.addEventListener("click", () => switchWorkspace(button.dataset.go));
    });

    /* ==========================================================
       14. APP FLOW BUILDER — local interactive prototype studio
       ========================================================== */
    const flow = { screens: [], selected: null, selectedHotspot: null, preview: false, sequence: 0, busy: false };

    function flowId(prefix) {
      flow.sequence += 1;
      return `${prefix}-${Date.now().toString(36)}-${flow.sequence}`;
    }

    function flowScreenFromCanvas(kind, title) {
      const source = buildStarterTemplate(kind || "finance");
      const screenCanvas = createCanvas(360, 640);
      const ctx = screenCanvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 360, 640);
      ctx.drawImage(source, 0, 0, 360, 640);
      return { id: flowId("screen"), title: title || `${kind || "New"} screen`, kind: kind || "finance", canvas: screenCanvas, hotspots: [] };
    }

    function currentFlowScreen() {
      return flow.screens.find((screen) => screen.id === flow.selected) || null;
    }

    function currentFlowHotspot() {
      const screen = currentFlowScreen();
      return screen?.hotspots.find((hotspot) => hotspot.id === flow.selectedHotspot) || null;
    }

    function flowEscape(value) {
      return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
    }

    function ensureFlowScreen() {
      if (!flow.screens.length) {
        const first = flowScreenFromCanvas("finance", "Home");
        first.hotspots.push({ id: flowId("hotspot"), label: "View activity", x: 50, y: 83, to: "", transition: "slide" });
        const second = flowScreenFromCanvas("fitness", "Activity");
        const third = flowScreenFromCanvas("commerce", "Explore");
        first.hotspots[0].to = second.id;
        second.hotspots.push({ id: flowId("hotspot"), label: "Discover", x: 50, y: 83, to: third.id, transition: "fade" });
        flow.screens.push(first, second, third);
        flow.selected = first.id;
      }
    }

    function selectFlowScreen(id) {
      if (!flow.screens.some((screen) => screen.id === id)) return;
      flow.selected = id;
      flow.selectedHotspot = null;
      renderFlowBuilder();
    }

    function addFlowScreen(kind, title) {
      if (flow.screens.length >= 30) return notify("A prototype can contain up to 30 screens.");
      const screen = flowScreenFromCanvas(kind || $("flow-template").value, title);
      flow.screens.push(screen);
      flow.selected = screen.id;
      flow.selectedHotspot = null;
      flow.preview = false;
      renderFlowBuilder();
      notify("Screen added to your prototype.");
    }

    function renderFlowBuilder() {
      const selected = currentFlowScreen();
      if (!selected) return;
      $("flow-screen-count").textContent = flow.screens.length;
      $("flow-current-title").textContent = selected.title;
      $("flow-screen-name").value = selected.title;
      $("flow-screen-list").replaceChildren();
      flow.screens.forEach((screen, index) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = `flow-screen-card${screen.id === selected.id ? " selected" : ""}`;
        card.setAttribute("aria-pressed", String(screen.id === selected.id));
        const thumb = document.createElement("canvas");
        thumb.width = 54; thumb.height = 96;
        thumb.getContext("2d").drawImage(screen.canvas, 0, 0, 54, 96);
        const details = document.createElement("span");
        details.className = "flow-screen-details";
        const name = document.createElement("strong"); name.textContent = screen.title;
        const meta = document.createElement("small"); meta.textContent = `${index + 1} · ${screen.hotspots.length} hotspot${screen.hotspots.length === 1 ? "" : "s"}`;
        details.append(name, meta); card.append(thumb, details);
        card.addEventListener("click", () => selectFlowScreen(screen.id));
        $("flow-screen-list").append(card);
      });

      const deviceCanvas = $("flow-screen-canvas");
      deviceCanvas.width = selected.canvas.width;
      deviceCanvas.height = selected.canvas.height;
      deviceCanvas.getContext("2d").drawImage(selected.canvas, 0, 0);
      const hotspotLayer = $("flow-hotspots");
      hotspotLayer.replaceChildren();
      selected.hotspots.forEach((hotspot) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `flow-hotspot${hotspot.id === flow.selectedHotspot ? " chosen" : ""}${flow.preview ? " is-preview" : ""}`;
        button.style.left = `${hotspot.x}%`;
        button.style.top = `${hotspot.y}%`;
        button.textContent = hotspot.label || "Tap";
        button.setAttribute("aria-label", `Hotspot ${hotspot.label || "Tap"}; destination ${flow.screens.find((item) => item.id === hotspot.to)?.title || "not set"}`);
        button.addEventListener("click", (event) => {
          event.stopPropagation();
          if (flow.preview) {
            const target = flow.screens.find((item) => item.id === hotspot.to);
            if (!target) return notify("This hotspot has no valid destination.");
            const transition = hotspot.transition;
            const frame = $("flow-device-frame");
            frame.dataset.transition = transition;
            frame.classList.remove("flow-transition-run");
            void frame.offsetWidth;
            frame.classList.add("flow-transition-run");
            selectFlowScreen(target.id);
            return;
          }
          flow.selectedHotspot = hotspot.id;
          renderFlowBuilder();
        });
        button.addEventListener("pointerdown", (event) => {
          if (flow.preview || event.pointerType === "touch") return;
          button.setPointerCapture?.(event.pointerId);
          const rect = hotspotLayer.getBoundingClientRect();
          const move = (moveEvent) => {
            hotspot.x = Math.max(4, Math.min(96, ((moveEvent.clientX - rect.left) / rect.width) * 100));
            hotspot.y = Math.max(4, Math.min(96, ((moveEvent.clientY - rect.top) / rect.height) * 100));
            button.style.left = `${hotspot.x}%`; button.style.top = `${hotspot.y}%`;
          };
          const up = () => {
            button.removeEventListener("pointermove", move);
            button.removeEventListener("pointerup", up);
            button.removeEventListener("pointercancel", up);
            renderFlowMap();
          };
          button.addEventListener("pointermove", move);
          button.addEventListener("pointerup", up);
          button.addEventListener("pointercancel", up);
        });
        hotspotLayer.append(button);
      });

      const hotspot = currentFlowHotspot();
      $("flow-hotspot-editor").hidden = !hotspot || flow.preview;
      $("flow-add-hotspot").disabled = flow.preview;
      $("flow-preview-toggle").textContent = flow.preview ? "✎ Edit prototype" : "▶ Preview app";
      $("flow-screen-name").disabled = flow.preview;
      $("flow-delete-screen").disabled = flow.screens.length <= 1 || flow.preview;
      $("flow-duplicate-screen").disabled = flow.preview || flow.screens.length >= 30;
      $("flow-create-screen").disabled = flow.preview || flow.screens.length >= 30;
      $("flow-add-screen").disabled = flow.preview || flow.screens.length >= 30;
      $("flow-stage-hint").textContent = flow.preview ? "Preview mode: tap a hotspot to follow the prototype." : "Select a hotspot to edit it, or add one to make this screen interactive.";
      if (hotspot) {
        $("flow-hotspot-label").value = hotspot.label;
        $("flow-hotspot-transition").value = hotspot.transition;
        const target = $("flow-hotspot-target");
        target.replaceChildren();
        flow.screens.filter((screen) => screen.id !== selected.id).forEach((screen) => {
          const option = document.createElement("option"); option.value = screen.id; option.textContent = screen.title; target.append(option);
        });
        if (!flow.screens.some((screen) => screen.id === hotspot.to && screen.id !== selected.id)) hotspot.to = flow.screens.find((screen) => screen.id !== selected.id)?.id || "";
        target.value = hotspot.to;
        target.disabled = flow.screens.length < 2;
      }
      renderFlowConnections();
      renderFlowMap();
    }

    function renderFlowConnections() {
      const selected = currentFlowScreen();
      const list = $("flow-connection-list");
      list.replaceChildren();
      if (!selected.hotspots.length) {
        const empty = document.createElement("p"); empty.className = "hint"; empty.textContent = "No hotspots yet. Add one to create a navigation link."; list.append(empty); return;
      }
      selected.hotspots.forEach((hotspot) => {
        const row = document.createElement("button"); row.type = "button";
        row.className = `flow-connection${hotspot.id === flow.selectedHotspot ? " selected" : ""}`;
        const target = flow.screens.find((screen) => screen.id === hotspot.to);
        row.textContent = `${hotspot.label || "Tap"}  →  ${target?.title || "Choose destination"}`;
        row.addEventListener("click", () => { flow.selectedHotspot = hotspot.id; renderFlowBuilder(); });
        list.append(row);
      });
    }

    function renderFlowMap() {
      const map = $("flow-map"); map.replaceChildren();
      flow.screens.forEach((screen, index) => {
        const node = document.createElement("button"); node.type = "button";
        node.className = `flow-map-node${screen.id === flow.selected ? " selected" : ""}`;
        const number = document.createElement("span"); number.className = "flow-map-number"; number.textContent = String(index + 1).padStart(2, "0");
        const title = document.createElement("strong"); title.textContent = screen.title;
        const meta = document.createElement("small"); meta.textContent = `${screen.hotspots.length} outgoing link${screen.hotspots.length === 1 ? "" : "s"}`;
        node.append(number, title, meta);
        node.addEventListener("click", () => selectFlowScreen(screen.id));
        map.append(node);
      });
      const links = document.createElement("div"); links.className = "flow-map-links";
      flow.screens.forEach((screen) => screen.hotspots.forEach((hotspot) => {
        const target = flow.screens.find((item) => item.id === hotspot.to);
        const link = document.createElement("span"); link.textContent = `${screen.title}  →  ${target?.title || "Unlinked"} · ${hotspot.transition}`;
        links.append(link);
      }));
      map.append(links);
    }

    function addFlowHotspot() {
      const screen = currentFlowScreen();
      if (!screen || flow.preview) return;
      if (flow.screens.length < 2) return notify("Add a second screen before creating a navigation hotspot.");
      if (screen.hotspots.length >= 12) return notify("Each screen supports up to 12 hotspots.");
      const target = flow.screens.find((item) => item.id !== screen.id);
      const hotspot = { id: flowId("hotspot"), label: `Button ${screen.hotspots.length + 1}`, x: 50, y: Math.max(12, 78 - screen.hotspots.length * 10), to: target.id, transition: "slide" };
      screen.hotspots.push(hotspot);
      flow.selectedHotspot = hotspot.id;
      renderFlowBuilder();
    }

    $("flow-add-screen").addEventListener("click", () => addFlowScreen());
    $("flow-create-screen").addEventListener("click", () => addFlowScreen($("flow-template").value));
    $("flow-duplicate-screen").addEventListener("click", () => {
      const screen = currentFlowScreen(); if (!screen || flow.screens.length >= 30) return;
      const copy = { ...screen, id: flowId("screen"), title: `${screen.title} copy`, canvas: cloneCanvas(screen.canvas), hotspots: screen.hotspots.map((hotspot) => ({ ...hotspot, id: flowId("hotspot") })) };
      flow.screens.push(copy); flow.selected = copy.id; flow.selectedHotspot = null; renderFlowBuilder();
    });
    $("flow-delete-screen").addEventListener("click", () => {
      if (flow.screens.length <= 1) return notify("Keep at least one screen in your prototype.");
      const removed = flow.selected;
      flow.screens = flow.screens.filter((screen) => screen.id !== removed);
      flow.screens.forEach((screen) => screen.hotspots.forEach((hotspot) => { if (hotspot.to === removed) hotspot.to = ""; }));
      flow.selected = flow.screens[0].id; flow.selectedHotspot = null; renderFlowBuilder();
    });
    $("flow-screen-name").addEventListener("input", (event) => {
      const screen = currentFlowScreen(); if (!screen) return;
      screen.title = event.target.value.slice(0, 48) || "Untitled screen";
      $("flow-current-title").textContent = screen.title; renderFlowMap(); renderFlowConnections();
      document.querySelectorAll(".flow-screen-card").forEach((card, index) => { if (flow.screens[index]?.id === screen.id) card.querySelector("strong").textContent = screen.title; });
    });
    $("flow-add-hotspot").addEventListener("click", addFlowHotspot);
    $("flow-hotspot-label").addEventListener("input", (event) => { const hotspot = currentFlowHotspot(); if (hotspot) { hotspot.label = event.target.value.slice(0, 32); renderFlowConnections(); const button = [...$("flow-hotspots").children].find((item) => item.classList.contains("chosen")); if (button) button.textContent = hotspot.label || "Tap"; } });
    $("flow-hotspot-target").addEventListener("change", (event) => { const hotspot = currentFlowHotspot(); if (hotspot) { hotspot.to = event.target.value; renderFlowConnections(); renderFlowMap(); } });
    $("flow-hotspot-transition").addEventListener("change", (event) => { const hotspot = currentFlowHotspot(); if (hotspot) { hotspot.transition = event.target.value; renderFlowConnections(); renderFlowMap(); } });
    $("flow-hotspot-delete").addEventListener("click", () => { const screen = currentFlowScreen(); if (!screen) return; screen.hotspots = screen.hotspots.filter((item) => item.id !== flow.selectedHotspot); flow.selectedHotspot = null; renderFlowBuilder(); });
    [["left",-3,0],["right",3,0],["up",0,-3],["down",0,3]].forEach(([direction, dx, dy]) => {
      $(`flow-hotspot-${direction}`).addEventListener("click", () => { const hotspot = currentFlowHotspot(); if (!hotspot) return; hotspot.x = Math.max(4, Math.min(96, hotspot.x + dx)); hotspot.y = Math.max(4, Math.min(96, hotspot.y + dy)); renderFlowBuilder(); });
    });
    $("flow-preview-toggle").addEventListener("click", () => { flow.preview = !flow.preview; flow.selectedHotspot = null; renderFlowBuilder(); });
    $("flow-device").addEventListener("change", (event) => $("flow-device-frame").dataset.device = event.target.value);

    async function exportFlowScreenSet() {
      if (flow.busy) return;
      flow.busy = true;
      const button = $("flow-export"); button.disabled = true;
      try {
        const entries = [];
        const manifest = { app: "Edsizer App Flow", version: 1, canvas: { width: 360, height: 640 }, screens: [] };
        for (let index = 0; index < flow.screens.length; index += 1) {
          const screen = flow.screens[index];
          const filename = `${String(index + 1).padStart(2, "0")}-${safeName(screen.title)}.png`;
          entries.push({ name: `screens/${filename}`, blob: await toBlob(screen.canvas, "image/png") });
          manifest.screens.push({ id: screen.id, name: screen.title, image: `screens/${filename}`, hotspots: screen.hotspots.map(({ label, x, y, to, transition }) => ({ label, x, y, destination: flow.screens.find((item) => item.id === to)?.title || null, destinationId: to || null, transition })) });
        }
        entries.push(textEntry("prototype/flow.json", JSON.stringify(manifest, null, 2)));
        entries.push(textEntry("README.txt", "Edsizer App Flow export\n\nScreens are exported as 360 × 640 PNG files. flow.json describes each screen and its clickable hotspot destinations, positions (percent), and transition types.\n\nTransitions: slide, fade, modal, instant. This is a design handoff package, not a native app or compiled prototype.\n"));
        download(await createZIP(entries), "edsizer-app-flow-screen-set.zip");
        notify(`Exported ${flow.screens.length} screens and navigation manifest.`);
      } catch (error) {
        notify(error.message || "Could not export the screen set.");
      } finally { flow.busy = false; button.disabled = false; }
    }
    $("flow-export").addEventListener("click", exportFlowScreenSet);
    $("flow-import-button").addEventListener("click", () => $("flow-import-image").click());
    $("flow-import-image").addEventListener("change", async (event) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      if (!file.type.startsWith("image/") || file.size > LIMITS.file) return notify("Choose an image smaller than 25 MB.");
      let bitmap;
      try {
        if ("createImageBitmap" in window) bitmap = await createImageBitmap(file);
        else {
          bitmap = await new Promise((resolve, reject) => {
            const image = new Image();
            const url = URL.createObjectURL(file);
            image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
            image.onerror = () => { URL.revokeObjectURL(url); reject(new Error("This image could not be decoded.")); };
            image.src = url;
          });
        }
        if (!validSize(bitmap.width, bitmap.height)) throw new Error("Image dimensions exceed the 8192 px side or 16 MP limit.");
        if (flow.screens.length >= 30) throw new Error("A prototype can contain up to 30 screens.");
        const screenCanvas = createCanvas(360, 640);
        const context = screenCanvas.getContext("2d");
        context.fillStyle = "#ffffff"; context.fillRect(0, 0, 360, 640);
        const scale = Math.min(360 / bitmap.width, 640 / bitmap.height);
        const width = bitmap.width * scale, height = bitmap.height * scale;
        context.drawImage(bitmap, (360 - width) / 2, (640 - height) / 2, width, height);
        if (typeof bitmap.close === "function") bitmap.close();
        const screen = { id: flowId("screen"), title: file.name.replace(/\.[^.]+$/, "").slice(0, 48) || "Imported screen", kind: "imported", canvas: screenCanvas, hotspots: [] };
        flow.screens.push(screen); flow.selected = screen.id; flow.selectedHotspot = null; flow.preview = false;
        renderFlowBuilder(); notify("Image imported as a new prototype screen.");
      } catch (error) { if (bitmap?.close) bitmap.close(); notify(error.message || "Image import failed."); }
    });

    /* Flow workspace is isolated from the image editor's source/canvas state. */
    ensureFlowScreen();


    const workspaceTitles = {
      home: ["Your creative workspace.", "A focused home for every stage of your product visuals."],
      templates: ["Start with a proven layout.", "Editable starter designs for mobile products and launch campaigns."],
      mockups: ["See your app on a screen.", "Explore mobile screen concepts and customize their artwork."],
      flow: ["Build an interactive app journey.", "Connect screens, configure hotspots and export a complete prototype handoff."],
      editor: ["Your everyday image studio.", "Precise tools. Flexible output. A little less repetition."],
      store: ["A launch worth looking at.", "Compose a screenshot sequence that tells your product story."],
      icons: ["Small artwork. Lasting identity.", "From favicon to launcher: assets that belong together."],
      batch: ["One workflow. Many images.", "Resize, convert, and package without uploading your files."],
      projects: ["Keep your work. Keep your style.", "Editable backups and a local Brand Kit."],
      integrations: ["Build the product honestly.", "Infrastructure requirements for the remaining premium capabilities."],
      help: ["Help center.", "Quick answers and practical guidance."],
      contact: ["Contact Edsizer.", "Send a question, report an issue or discuss a partnership."],
      privacy: ["Privacy policy.", "How local editing, browser storage and contact links work."],
      terms: ["Terms of service.", "The terms for using Edsizer and its exported assets."]
    };

    function switchWorkspace(workspace) {
      if (!workspaceTitles[workspace]) return;
      app.workspace = workspace;
      document.body.dataset.workspace = workspace;
      const moreMenu = $("mobile-more-menu");
      const moreTrigger = $("mobile-more-trigger");
      if (moreMenu && moreTrigger) {
        moreMenu.hidden = true;
        moreTrigger.setAttribute("aria-expanded", "false");
      }
      app.zoom = 1;
      const editing = ["editor", "store", "icons"].includes(workspace);

      $("home-page").hidden = workspace !== "home";
      $("templates-page").hidden = workspace !== "templates";
      $("mockups-page").hidden = workspace !== "mockups";
      $("flow-page").hidden = workspace !== "flow";
      if (workspace === "flow") renderFlowBuilder();

      $("editor-page").hidden = !editing;
      $("batch-page").hidden = workspace !== "batch";
      $("projects-page").hidden = workspace !== "projects";
      $("integrations-page").hidden = workspace !== "integrations";
      ["help", "contact", "privacy", "terms"].forEach((name) => { const page = document.getElementById(name + "-page"); if (page) page.hidden = workspace !== name; });
      $("image-panels").hidden = workspace !== "editor";
      $("store-panel").hidden = workspace !== "store";
      $("icon-panel").hidden = workspace !== "icons";
      $("workspace-title").textContent = workspaceTitles[workspace][0];
      $("workspace-subtitle").textContent = workspaceTitles[workspace][1];

      document.querySelectorAll("[data-workspace]").forEach((button) => {
        const active = button.dataset.workspace === workspace;
        button.classList.toggle("active", active);
        button.setAttribute("aria-current", active ? "page" : "false");
      });
      if (moreTrigger) {
        const secondaryWorkspace = !["home", "templates", "mockups", "flow", "editor"].includes(workspace);
        moreTrigger.classList.toggle("active", secondaryWorkspace);
        moreTrigger.setAttribute("aria-current", secondaryWorkspace ? "page" : "false");
      }

      clearCrop();
      scheduleRender();
    }

    document.querySelectorAll("[data-workspace]").forEach((button) => {
      button.onclick = () => switchWorkspace(button.dataset.workspace);
    });
    const mobileMoreTrigger = $("mobile-more-trigger");
    const mobileMoreMenu = $("mobile-more-menu");
    if (mobileMoreTrigger && mobileMoreMenu) {
      mobileMoreTrigger.addEventListener("click", () => {
        const opening = mobileMoreMenu.hidden;
        mobileMoreMenu.hidden = !opening;
        mobileMoreTrigger.setAttribute("aria-expanded", String(opening));
      });
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !mobileMoreMenu.hidden) {
          mobileMoreMenu.hidden = true;
          mobileMoreTrigger.setAttribute("aria-expanded", "false");
          mobileMoreTrigger.focus();
        }
      });
      document.addEventListener("click", (event) => {
        if (mobileMoreMenu.hidden || mobileMoreMenu.contains(event.target) || mobileMoreTrigger.contains(event.target)) return;
        mobileMoreMenu.hidden = true;
        mobileMoreTrigger.setAttribute("aria-expanded", "false");
      });
    }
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
      "store-rtl", "icon-size", "icon-background", "icon-padding", "icon-transparent"
    ]) {
      $(id).addEventListener("input", () => {
        $("store-angle-output").textContent = $("store-angle").value + "°";
        $("icon-padding-output").textContent = $("icon-padding").value + "%";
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

    /* ==========================================================
       06. FILE INPUT, GEOMETRY & MANUAL ERASE
       ========================================================== */

    async function decodeImage(file) {
      if (file.size > LIMITS.file) throw new Error("Choose an image smaller than 25 MB.");
      if (!file.type.startsWith("image/") && !/\.(png|jpe?g|webp|avif|gif|bmp|svg|ico)$/i.test(file.name)) {
        throw new Error("Choose an image file.");
      }
const url = URL.createObjectURL(file);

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
      Object.assign($("crop-box").style, {
        left: x / app.source.width * 100 + "%",
        top: y / app.source.height * 100 + "%",
        width: width / app.source.width * 100 + "%",
        height: height / app.source.height * 100 + "%"
      });
    }
["crop-x", "crop-y", "crop-w", "crop-h"].forEach((id) => $(id).oninput = showCrop);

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
      if (!app.source || app.workspace !== "editor" || !["crop", "brush"].includes(app.tool)) return;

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
      gesture = null;
      lastBrushPoint = null;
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

        if (navigator.canShare?.({ files: [file] })) {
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

    function crc32(bytes) {
      let crc = -1;

      for (const byte of bytes) {
        crc ^= byte;
        for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
      }

      return (crc ^ -1) >>> 0;
    }

    async function createZIP(entries) {
      const local = [];
      const central = [];
      const encoder = new TextEncoder();
      let offset = 0;

      for (const entry of entries) {
        const name = encoder.encode(entry.name);
        const data = new Uint8Array(await entry.blob.arrayBuffer());
        const checksum = crc32(data);

        const header = new Uint8Array(30 + name.length);
        const view = new DataView(header.buffer);
        view.setUint32(0, 0x04034b50, true);
        view.setUint16(4, 20, true);
        view.setUint16(6, 0x800, true);
        view.setUint16(12, 33, true);
        view.setUint32(14, checksum, true);
        view.setUint32(18, data.length, true);
        view.setUint32(22, data.length, true);
        view.setUint16(26, name.length, true);
        header.set(name, 30);
        local.push(header, data);
const directory = new Uint8Array(46 + name.length);
        const directoryView = new DataView(directory.buffer);
        directoryView.setUint32(0, 0x02014b50, true);
        directoryView.setUint16(4, 20, true);
        directoryView.setUint16(6, 20, true);
        directoryView.setUint16(8, 0x800, true);
        directoryView.setUint16(14, 33, true);
        directoryView.setUint32(16, checksum, true);
        directoryView.setUint32(20, data.length, true);
        directoryView.setUint32(24, data.length, true);
        directoryView.setUint16(28, name.length, true);
        directoryView.setUint32(42, offset, true);
        directory.set(name, 46);
        central.push(directory);

        offset += header.length + data.length;
      }
const end = new Uint8Array(22);
      const endView = new DataView(end.buffer);
      endView.setUint32(0, 0x06054b50, true);
      endView.setUint16(8, entries.length, true);
      endView.setUint16(10, entries.length, true);
      endView.setUint32(12, central.reduce((total, item) => total + item.length, 0), true);
      endView.setUint32(16, offset, true);

      return new Blob([...local, ...central, end], { type: "application/zip" });
    }
    function textEntry(name, content) {
      return { name, blob: new Blob([content], { type: "text/plain" }) };
     }
 /* ==========================================================
       09. ICON DEVELOPMENT PACKAGES
       ========================================================== */

    $("icon-preview").onclick = () => {
      if (!requireImage()) return;
      const image = renderOutput(true);
      const wall = document.createElement("div");
      wall.className = "preview-wall";

      for (const size of [16, 32, 48, 96]) {
        const figure = document.createElement("figure");
        const thumbnail = document.createElement("img");
        thumbnail.src = image.toDataURL();
        thumbnail.width = size;
        thumbnail.height = size;
        thumbnail.alt = `Icon shown at ${size} pixels`;
        const caption = document.createElement("figcaption");
        caption.textContent = `${size} px`;
        figure.append(thumbnail, caption);
        wall.append(figure);
      }

      showDialog("Recognizability check", wall);
    };

    async function packageTask(callback) {
      if (!requireImage() || app.busy) return;
      app.busy = true;

      try {
        await callback();
        notify("Package downloaded. Validate it in your development tools.");
      } catch (error) {
        notify(error.message || "Package export failed.");
      } finally {
        app.busy = false;
      }
    }

    $("icon-package").onclick = () => packageTask(async () => {
      const image = imageWithLayers(false);
      const entries = [];

      for (const size of [16, 32, 48, 72, 96, 144, 180, 192, 512, 1024]) {
        entries.push({
          name: `icons/icon-${size}.png`,
          blob: await toBlob(renderIcon(image, size))
        });
      }
       
entries.push(textEntry("manifest.webmanifest", JSON.stringify({
        name: app.brand.name,
        short_name: app.brand.name,
        start_url: "./",
        display: "standalone",
        theme_color: app.brand.primary,
        background_color: app.brand.secondary,
        icons: [192, 512].map((size) => ({
          src: `icons/icon-${size}.png`,
          sizes: `${size}x${size}`,
          type: "image/png",
          purpose: "any"
        }))
      }, null, 2)));

      entries.push(textEntry("README.txt", "Starter web icon package. Add a same-origin service worker and validate the manifest before offering offline installation."));
      download(await createZIP(entries), `${safeName(app.filename)}-web-icons.zip`);
    });

    $("android-package").onclick = () => packageTask(async () => {
      const image = imageWithLayers(false);
      const entries = [];
      const densities = [
        ["mdpi", 108, 48],
        ["hdpi", 162, 72],
        ["xhdpi", 216, 96],
        ["xxhdpi", 324, 144],
        ["xxxhdpi", 432, 192]
      ];

      for (const [density, foregroundSize, legacySize] of densities) {
        const foreground = createCanvas(foregroundSize, foregroundSize);

        // Adaptive foreground art is centered within the extended 108 dp layer.
        const inset = foregroundSize * .23;
        drawFit(
          foreground.getContext("2d"),
          image,
          inset, inset,
          foregroundSize - inset * 2,
          foregroundSize - inset * 2
        );

        entries.push({
          name: `res/drawable-${density}/ic_launcher_foreground.png`,
          blob: await toBlob(foreground)
        });

        entries.push({
          name: `res/mipmap-${density}/ic_launcher.png`,
          blob: await toBlob(renderIcon(image, legacySize, false))
        });
      }

      const adaptiveXML = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n  <background android:drawable="@color/ic_launcher_background"/>\n  <foreground android:drawable="@drawable/ic_launcher_foreground"/>\n</adaptive-icon>';

      entries.push(
        textEntry("res/mipmap-anydpi-v26/ic_launcher.xml", adaptiveXML),
        textEntry("res/mipmap-anydpi-v26/ic_launcher_round.xml", adaptiveXML),
        textEntry("res/values/icon_colors.xml", `<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="ic_launcher_background">${$("icon-background").value}</color></resources>`),
        textEntry("README.txt", "Merge res/ into your Android app resources. Configure android:icon in AndroidManifest.xml. Test circles, squircles, rounded squares and manufacturer launcher masks. Monochrome themed-icon resources are not included. Opaque source artwork may appear as a rectangular foreground.")
      );

      download(await createZIP(entries), `${safeName(app.filename)}-android-resources.zip`);
    });
       $("ios-package").onclick = () => packageTask(async () => {
      const image = imageWithLayers(false);
      const entries = [];
      const images = [];
      const specifications = [
        ["iphone", 20, [2, 3]],
        ["iphone", 29, [2, 3]],
        ["iphone", 40, [2, 3]],
        ["iphone", 60, [2, 3]],
        ["ipad", 20, [1, 2]],
        ["ipad", 29, [1, 2]],
        ["ipad", 40, [1, 2]],
        ["ipad", 76, [1, 2]],
        ["ipad", 83.5, [2]],
        ["ios-marketing", 1024, [1]]
      ];

      for (const [idiom, points, scales] of specifications) {
        for (const scale of scales) {
          const pixels = Math.round(points * scale);
          const filename = `icon-${idiom}-${points}@${scale}x.png`;

          entries.push({
            name: `Assets.xcassets/AppIcon.appiconset/${filename}`,
            blob: await toBlob(renderIcon(image, pixels, false))
          });

          images.push({
            idiom,
            size: `${points}x${points}`,
            scale: `${scale}x`,
            filename
          });
        }
      }

      entries.push(
        textEntry("Assets.xcassets/Contents.json", JSON.stringify({ info: { author: "xcode", version: 1 } }, null, 2)),
        textEntry("Assets.xcassets/AppIcon.appiconset/Contents.json", JSON.stringify({ images, info: { author: "xcode", version: 1 } }, null, 2)),
        textEntry("README.txt", "Starter iPhone/iPad AppIcon catalog. Artwork is opaque and unrounded. Import into Xcode and validate against your deployment target and current Apple requirements. Dark/tinted appearance variants are not included.")
      );

      download(await createZIP(entries), `${safeName(app.filename)}-ios-appicon.zip`);
    });
     
     /* ==========================================================
       10. SCREENSHOT BOARD & BATCH PROCESSING
       ========================================================== */

    function updateBoardStatus() {
      $("board-status").textContent = `${app.board.length} pages captured in this session.`;
    }

    $("board-add").onclick = async () => {
      if (!requireImage()) return;
      if (app.board.length >= 10) return notify("This build supports 10 screenshot pages per session.");

      try {
        app.board.push({
          title: $("store-title").value,
          locale: safeName($("store-locale").value),
          blob: await toBlob(renderOutput(false))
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
        name: `screenshots/${String(index + 1).padStart(2, "0")}-${page.locale}.png`,
        blob: page.blob
      }));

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
      "store-rtl", "store-locale", "icon-size", "icon-background",
      "icon-padding", "icon-transparent"
    ];

    function projectDocument() {
      const controls = {};

      storeControlIDs.forEach((id) => {
        const element = $(id);
        controls[id] = element.type === "checkbox" ? element.checked : element.value;
      });

      return {
        schema: 2,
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

      setSource(source, String(document.filename || "project").slice(0, 100));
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
        type: layer.type === "shape" ? "shape" : "text",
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

    function setAutosaveState(message, state = "") {
      const status = $("autosave-state");
      if (!status) return;
      status.textContent = message;
      status.dataset.state = state;
    }

    function scheduleAutosave() {
      if (!app.source || app.workspace !== "editor" || autosaveBusy) return;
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
        lastAutosaveAt = Date.now();
        setAutosaveState(`Saved ${new Date(lastAutosaveAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`, "saved");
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
    editorPage.addEventListener("click", (event) => {
      if (event.target.closest("button, [role=button]")) scheduleAutosave();
    }, true);
    canvas.addEventListener("pointerup", scheduleAutosave);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden" && app.source) {
        clearTimeout(autosaveTimer);
        runAutosave();
      }
    });

    if (navigator.storage?.persist) {
      navigator.storage.persist().then((granted) => {
        if (granted) setAutosaveState("Local storage protected", "saved");
      }).catch(() => {});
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

    $("project-save").onclick = $("download-project").onclick = downloadProject;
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
        await databaseAction("readwrite", (store) => store.put(projectDocument(), "current"));
        setAutosaveState("Saved locally", "saved");
        notify("Working project saved locally.");
      } catch (error) {
        notify(error.message);
      }
    };

    $("restore-local").onclick = async () => {
      try {
        const saved = await databaseAction("readonly", (store) => store.get("current"));
        if (!saved) return notify("No local working project has been saved.");
        await loadProject(saved);
      } catch (error) {
        notify(error.message);
      }
    };
try {
      const brand = JSON.parse(localStorage.getItem("edsizer-brand-v2"));

      if (brand) {
        app.brand = {
          name: String(brand.name || "My product").slice(0, 100),
          primary: validateColor(brand.primary, "#006a60"),
          secondary: validateColor(brand.secondary, "#d9f2e7")
        };
      }
    } catch {
      // Storage may be unavailable in private or restricted browsers.
    }

    $("brand-name").value = app.brand.name;
    $("brand-primary").value = app.brand.primary;
    $("brand-secondary").value = app.brand.secondary;

    function readBrand() {
      app.brand = {
        name: $("brand-name").value,
        primary: $("brand-primary").value,
        secondary: $("brand-secondary").value
      };
    }

    $("save-brand").onclick = () => {
      readBrand();

      try {
        localStorage.setItem("edsizer-brand-v2", JSON.stringify(app.brand));
        notify("Brand Kit saved in this browser.");
      } catch {
        notify("Brand settings could not be persisted in this browser.");
      }
    };

    $("apply-brand").onclick = () => {
      readBrand();
      $("store-background").value = app.brand.secondary;
      $("store-text-color").value = app.brand.primary;
      $("icon-background").value = app.brand.primary;
      scheduleRender();
      notify("Brand colors applied to store, icon and duotone output.");
    };
     /* ==========================================================
       12. ACCESSIBILITY, PRIVACY & INITIALIZATION
       ========================================================== */

    $("close-dialog").onclick = () => $("dialog").close();

    // Share the web app using the native share sheet when available.
    const shareButton = $("share-app");
    if (shareButton) shareButton.addEventListener("click", async () => {
      const shareData = { title: "Edsizer — Creative Asset Studio", text: "Edit images, design mobile screens and create app assets with Edsizer.", url: location.href };
      try {
        if (navigator.share && (!navigator.canShare || navigator.canShare(shareData))) await navigator.share(shareData);
        else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(location.href); notify("Edsizer link copied. Share it anywhere."); }
        else showDialog("Share Edsizer", location.href);
      } catch (error) { if (error.name !== "AbortError") notify("Sharing is unavailable in this browser."); }
    });

    // Contact form deliberately opens the user's email client; no server submission is implied.
    const contactForm = $("contact-form");
    if (contactForm) contactForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(contactForm);
      const subject = `[Edsizer] ${String(data.get("topic") || "Inquiry")}`;
      const body = `Name: ${data.get("name")}\nReply email: ${data.get("email")}\nTopic: ${data.get("topic")}\n\n${data.get("message")}`;
      location.href = `mailto:edsizer23tech@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      notify("Opening your email application. Review and send your message there.");
    });

    // PWA installation prompt. This installs the web app, not a native APK.
    let deferredInstallPrompt = null;
    const installButton = $("install-app");
    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault(); deferredInstallPrompt = event;
      if (installButton) installButton.hidden = false;
    });
    if (installButton) installButton.addEventListener("click", async () => {
      if (!deferredInstallPrompt) { notify("Use your browser menu and choose Install app or Add to Home screen."); return; }
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null; installButton.hidden = true;
    });
    window.addEventListener("appinstalled", () => { if (installButton) installButton.hidden = true; notify("Edsizer installed successfully."); });

    $("privacy-info").onclick = () => showDialog(
      "Privacy & limitations",
      "Images are processed locally. No image upload, analytics, account or payment service is connected.\n\nGoogle Fonts is requested externally; your image is not part of that font request.\n\nSaving locally uses IndexedDB and localStorage. Browser storage may be cleared. Download project backups for important work.\n\nNative sharing sends a file only to the destination you choose. No camera, microphone or location permission is requested on startup.\n\nAdvanced pixel filters currently run on the main thread. Large exports can take time; worker-based processing and mobile stress testing are required before production launch.\n\nThis is not an installed offline PWA. Store presets and resource packages require verification in official submission and development tools."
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
        downloadProject();
      }
    });

    if ("ResizeObserver" in window) {
      new ResizeObserver(scheduleRender).observe($("stage"));
    } else {
      window.addEventListener("resize", scheduleRender);
    }

    if (document.fonts) document.fonts.ready.then(scheduleRender);
    syncControls();
    switchWorkspace("home");
    checkRecovery();
