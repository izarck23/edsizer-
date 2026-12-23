# EDSIZER V24.1.2 — Icon Studio canvas render fix

## Root cause
The Icon Studio render loop passed `drawLayer` directly to `Array.prototype.forEach`. `forEach` supplies the array index as the callback’s second argument, which overwrote the drawing function’s optional canvas-context parameter. The renderer then attempted to call `.save()` on a number and threw `target.save is not a function`.

## Fix
The render loop now explicitly calls `drawLayer(layer, ctx)` for each layer. This ensures the actual canvas 2D context is passed. The uncaught render failure also prevented preview generation, which explains the broken live-size and launcher preview images.

## Verification
Source regression checks assert that the unsafe callback reference is absent and that the render loop explicitly passes `ctx`. Run `npm test`, `npm run lint`, and `npm run build`. Device/browser upload verification is still required after deployment.
