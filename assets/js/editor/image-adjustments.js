/* Editor adjustment pipeline with explicit state and canvas dependencies. */
export function createImageAdjuster({ state, createCanvas, hexRGB, convolve }) {
  if (!state || typeof createCanvas !== "function" || typeof hexRGB !== "function" || typeof convolve !== "function") {
    throw new TypeError("Image adjuster requires state, canvas, colour and convolution dependencies.");
  }
  function adjustedImage(source, maxSide = Infinity) {
      const scale = Math.min(1, maxSide / Math.max(source.width, source.height));
      const width = Math.max(1, Math.round(source.width * scale));
      const height = Math.max(1, Math.round(source.height * scale));
      const result = createCanvas(width, height);
      const context = result.getContext("2d", { willReadFrequently: true });
      const a = state.adjustments;

      context.filter = [
        `brightness(${a.brightness}%)`,
        `contrast(${a.contrast}%)`,
        `saturate(${a.saturation}%)`,
        `blur(${a.blur * scale}px)`
      ].join(" ");

      context.drawImage(source, 0, 0, width, height);
      context.filter = "none";

      const needPixels = a.exposure || a.shadows || a.highlights || a.temperature
        || a.tint || a.vibrance || a.grain || state.style !== "none";

      if (needPixels) {
        const image = context.getImageData(0, 0, width, height);
        const pixels = image.data;
        const exposure = Math.pow(2, a.exposure / 100);
        const dark = hexRGB(state.brand.primary);
        const light = hexRGB(state.brand.secondary);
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

          if (state.style === "mono") {
            red = green = blue = .2126 * red + .7152 * green + .0722 * blue;
          } else if (state.style === "sepia") {
            const r = red, g = green, b = blue;
            red = .393 * r + .769 * g + .189 * b;
            green = .349 * r + .686 * g + .168 * b;
            blue = .272 * r + .534 * g + .131 * b;
          } else if (state.style === "invert") {
            red = 255 - red;
            green = 255 - green;
            blue = 255 - blue;
          } else if (state.style === "duotone") {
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

      if (state.style === "emboss") {
        convolve(context, width, height, [-2, -1, 0, -1, 1, 1, 0, 1, 2], 1, 128);
      }

      if (state.style === "edges") {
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
  return adjustedImage;
}
