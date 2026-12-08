/* Editable overlay-layer canvas renderer with injected browser/application dependencies. */
export function createLayerRenderer({ getLayers, imageCache, createImage, scheduleRender, notify, drawFit, wrapText, roundedPath }) {
  if (typeof getLayers !== "function" || !(imageCache instanceof Map) || typeof createImage !== "function") {
    throw new TypeError("Layer renderer requires a layer getter, image cache and image factory.");
  }
  if ([scheduleRender, notify, drawFit, wrapText, roundedPath].some(fn => typeof fn !== "function")) {
    throw new TypeError("Layer renderer callbacks and drawing helpers must be functions.");
  }
  function drawLayers(context, width, height) {
      for (const layer of getLayers()) {
        context.save();
        context.globalAlpha = layer.opacity / 100;
        context.globalCompositeOperation = layer.blend;
        context.fillStyle = layer.color;
        context.translate(width * layer.x / 100, height * layer.y / 100);
        context.rotate(layer.rotation * Math.PI / 180);

        if (layer.type === "image") {
          let image = imageCache.get(layer.src);
          if (!image && layer.src) {
            image = createImage();
            imageCache.set(layer.src, image);
            image.onload = () => scheduleRender();
            image.onerror = () => { imageCache.delete(layer.src); notify("This photo could not be loaded. Try another image."); };
            image.src = layer.src;
          }
          if (image && image.complete && image.naturalWidth) {
            drawFit(context, image, 0, 0, width * layer.width / 100, height * layer.height / 100, "cover");
          } else {
            context.fillStyle = "#e8ece8";
            context.fillRect(0, 0, width * layer.width / 100, height * layer.height / 100);
            context.strokeStyle = "#7d958c";
            context.lineWidth = Math.max(2, width * .002);
            context.strokeRect(0, 0, width * layer.width / 100, height * layer.height / 100);
          }
        } else if (layer.type === "text") {
          context.font = `700 ${width * layer.size / 100}px "Manrope", sans-serif`;
          context.textBaseline = "top";
          wrapText(context, layer.content, 0, 0, width * layer.width / 100, width * layer.size / 100 * 1.25);
        } else if (layer.kind === "background") {
          context.fillRect(0, 0, width * layer.width / 100, height * layer.height / 100);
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


  return drawLayers;
}
