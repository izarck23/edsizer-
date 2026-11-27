/* Progressive Web App registration. The editor remains usable if SW support is absent. */
(() => {
  "use strict";
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.warn("Edsizer offline support could not be registered:", error);
    });
  });
})();
