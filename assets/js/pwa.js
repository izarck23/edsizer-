/* Edsizer V18: launch welcome experience, safe service-worker updates and PWA registration. */
(() => {
  "use strict";
  const intro = document.getElementById("intro-screen");
  const start = document.getElementById("intro-start");
  const skip = document.getElementById("intro-skip");
  const closeIntro = () => {
    if (!intro || intro.hidden) return;
    intro.classList.add("intro-leaving");
    try { sessionStorage.setItem("edsizer-intro-seen-v14", "1"); } catch (_) {}
    window.setTimeout(() => { intro.hidden = true; document.body.classList.remove("intro-open"); }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 420);
  };
  if (intro) {
    let seen = false;
    try { seen = sessionStorage.getItem("edsizer-intro-seen-v14") === "1"; } catch (_) {}
    if (!seen) {
      intro.hidden = false;
      document.body.classList.add("intro-open");
      (start || skip)?.focus({ preventScroll: true });
    }
    start?.addEventListener("click", closeIntro);
    skip?.addEventListener("click", closeIntro);
    intro.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeIntro();
    });
  }
  if ("serviceWorker" in navigator) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    if (hadController) {
      navigator.serviceWorker.addEventListener("message", (event) => {
        if (event.data?.type !== "EDSIZER_UPDATE_READY" || document.querySelector(".app-update-banner")) return;
        const banner = document.createElement("aside");
        banner.className = "app-update-banner";
        banner.setAttribute("role", "status");
        const message = document.createElement("span");
        message.textContent = "A newer Edsizer version is ready. Save your work before reloading.";
        const reload = document.createElement("button");
        reload.type = "button";
        reload.textContent = "Reload to update";
        reload.addEventListener("click", () => {
          if (!window.confirm("Reload Edsizer now? Save your current project first to avoid losing unsaved edits.")) return;
          window.location.reload();
        });
        const dismiss = document.createElement("button");
        dismiss.type = "button";
        dismiss.textContent = "Later";
        dismiss.setAttribute("aria-label", "Dismiss update notice");
        dismiss.addEventListener("click", () => banner.remove());
        banner.append(message, reload, dismiss);
        document.body.append(banner);
      });
    }
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch((error) => console.warn("Edsizer offline support could not be registered:", error));
    });
  }
})();
