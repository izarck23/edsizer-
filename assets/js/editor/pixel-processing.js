/*
 * Edsizer pixel-processing primitives.
 *
 * Pure colour parsing and canvas pixel convolution helpers shared by image
 * adjustment effects. Application state and editor controls stay in app.js.
 */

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

export { hexRGB, convolve };
