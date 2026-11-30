/* Edsizer V22: welcome, workspace preparation, safe service-worker updates and PWA registration. */
(() => {
  "use strict";
  const intro = document.getElementById("intro-screen");
  const start = document.getElementById("intro-start");
  const skip = document.getElementById("intro-skip");
  const preparation = document.getElementById("app-preparation");
  const progress = document.getElementById("preparation-progress");
  const message = document.getElementById("preparation-message");
  const headline = document.getElementById("intro-headline");
  const preparationMessage = "Please wait a moment while EdSizer prepares your workspaces.";
  const animateIntro = () => {
    if (!intro) return;
    const first = headline?.firstChild;
    const second = headline?.querySelector("span");
    if (!headline || !first || first.nodeType !== Node.TEXT_NODE || !second) { intro.classList.add("intro-animate"); return; }
    const firstText = "Your ideas,";
    const secondText = "ready for the world.";
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) { first.textContent = firstText; second.textContent = secondText; intro.classList.add("intro-animate"); return; }
    first.textContent = ""; second.textContent = "";
    const chars = [...firstText, ...secondText];
    let index = 0;
    const typeNext = () => {
      if (!intro.isConnected || intro.hidden) return;
      if (index < chars.length) {
        if (index < firstText.length) first.textContent += chars[index];
        else second.textContent += chars[index];
        index += 1; window.setTimeout(typeNext, 32);
      } else { intro.classList.add("intro-animate"); }
    };
    typeNext();
  };
  const setPreparation = (value, text) => {
    if (progress) progress.style.width = `${value}%`;
    if (message) message.textContent = text;
  };
  const closeIntro = async () => {
    if (!intro || intro.hidden) return;
    intro.classList.add("intro-leaving");
    try { sessionStorage.setItem("edsizer-intro-seen-v14", "1"); } catch (_) {}
    if (preparation) preparation.hidden = false;
    setPreparation(18, preparationMessage);
    const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
    const waitForApp = () => new Promise((resolve) => {
      if (document.documentElement.dataset.edsizerReady === "true") return resolve();
      const finish = () => resolve();
      window.addEventListener("edsizer:ready", finish, { once: true });
      window.setTimeout(finish, 2200);
    });
    await waitForApp();
    setPreparation(55, "Checking your local projects and saved settings…");
    try { if (document.fonts?.ready) await Promise.race([document.fonts.ready, wait(700)]); } catch (_) {}
    await wait(220);
    setPreparation(82, "Preparing your editing tools and workspace…");
    await wait(240);
    setPreparation(100, "Your workspace is ready.");
    await wait(260);
    intro.hidden = true;
    preparation && (preparation.hidden = true);
    document.body.classList.remove("intro-open");
  };
  if (intro) {
    let seen = false;
    try { seen = sessionStorage.getItem("edsizer-intro-seen-v14") === "1"; } catch (_) {}
    if (!seen) {
      intro.hidden = false;
      document.body.classList.add("intro-open");
      (start || skip)?.focus({ preventScroll: true });
      animateIntro();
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
