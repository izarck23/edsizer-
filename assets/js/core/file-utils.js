/*
 * Edsizer file utilities.
 *
 * Shared filename, download and canvas-encoding helpers used by export,
 * project and studio workflows. Keep application state out of this module.
 */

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

export { safeName, fileExtension, download, toBlob };
