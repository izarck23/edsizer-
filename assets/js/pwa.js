/* Edsizer V23.0: welcome, workspace preparation, safe service-worker updates and PWA registration. */
(() => {
  "use strict";
  window.addEventListener("error", (event) => {
    const message = String(event.message || "Application startup failed").slice(0, 180);
    console.error("Edsizer startup/runtime error:", message, event.filename || "", event.lineno || "");
    if (document.documentElement.dataset.edsizerReady === "true") return;
    let notice = document.getElementById("edsizer-startup-error");
    if (!notice) {
      notice = document.createElement("section");
      notice.id = "edsizer-startup-error";
      notice.setAttribute("role", "alert");
      notice.innerHTML = '<div><strong>Edsizer could not finish loading.</strong><p>Check that the ZIP was fully extracted and that index.html, assets/css and assets/js are kept together. In Acode, open the extracted project folder and run its preview again.</p><button type="button">Reload Edsizer</button></div>';
      document.body.append(notice);
      notice.querySelector("button").addEventListener("click", () => window.location.reload());
    }
  });
  window.addEventListener("unhandledrejection", (event) => {
    console.warn("Edsizer background task:", event.reason);
  });
  const intro = document.getElementById("intro-screen");
  const start = document.getElementById("intro-start");
  const skip = document.getElementById("intro-skip");
  const preparation = document.getElementById("app-preparation");
  const progress = document.getElementById("preparation-progress");
  const message = document.getElementById("preparation-message");
  const headline = document.getElementById("intro-headline");
  const preparationMessage = "Getting your workspace ready…";
  const animateIntro = () => {
    if (!intro) return;
    const first = headline?.firstChild;
    const second = headline?.querySelector("span");
    if (!headline || !first || first.nodeType !== Node.TEXT_NODE || !second) { intro.classList.add("intro-animate"); return; }
    const firstText = "Create. Refine.";
    const secondText = "Launch.";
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
        index += 1; window.setTimeout(typeNext, 78);
      } else { intro.classList.add("intro-animate"); }
    };
    typeNext();
  };
  const setPreparation = (value) => {
    if (progress) progress.style.width = `${value}%`;
    if (message) message.textContent = preparationMessage;
  };
  let introClosing = false;
  const closeIntro = async (event) => {
    if (event) { event.preventDefault(); event.stopPropagation(); }
    if (!intro || intro.hidden || introClosing) return;
    introClosing = true;
    if (start) start.disabled = true;
    if (skip) skip.disabled = true;
    intro.classList.add("intro-leaving");
    try { sessionStorage.setItem("edsizer-intro-seen-v14", "1"); } catch (_) {}
    if (preparation) preparation.hidden = false;
    setPreparation(18);
    const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
    const waitForApp = () => new Promise((resolve) => {
      if (document.documentElement.dataset.edsizerReady === "true") return resolve();
      const finish = () => resolve();
      window.addEventListener("edsizer:ready", finish, { once: true });
      window.setTimeout(finish, 2200);
    });
    await waitForApp();
    setPreparation(55);
    try { if (document.fonts?.ready) await Promise.race([document.fonts.ready, wait(700)]); } catch (_) {}
    await wait(220);
    setPreparation(82);
    await wait(240);
    setPreparation(100);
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
    // Capture at the intro root so nested spans/animation layers cannot swallow
    // the Enter/Skip activation on touch browsers.
    intro.addEventListener("click", (event) => {
      const action = event.target instanceof Element ? event.target.closest("#intro-start, #intro-skip") : null;
      if (action && intro.contains(action)) closeIntro(event);
    }, true);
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
