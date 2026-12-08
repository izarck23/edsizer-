/*
 * Edsizer core canvas utilities.
 * These small helpers are shared by the editor and studio renderers.
 * Keep this module free of application state so it can be tested independently.
 */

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

export { createCanvas, cloneCanvas, drawFit, roundedPath, wrapText };
