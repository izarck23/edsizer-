/* Edsizer V23.5.3: welcome, workspace preparation, safe service-worker updates and PWA registration. */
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
  const headline = document.getElementById("intro-headline");
  const animateIntro = () => {
    if (!intro || intro.hidden) return;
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
        index += 1;
        window.setTimeout(typeNext, 55);
      } else intro.classList.add("intro-animate");
    };
    typeNext();
  };

  // Dismiss synchronously. Never gate the primary action on app-ready events,
  // font promises, artificial progress timers, or orientation/resize state.
  let introClosed = false;
  const closeIntro = (event) => {
    if (event) { event.preventDefault(); event.stopPropagation(); }
    if (!intro || intro.hidden || introClosed) return;
    introClosed = true;
    try { sessionStorage.setItem("edsizer-intro-seen-v14", "1"); } catch (_) {}
    intro.classList.remove("intro-leaving");
    intro.hidden = true;
    intro.style.setProperty("display", "none", "important");
    intro.setAttribute("aria-hidden", "true");
    document.body.classList.remove("intro-open");
    const preparation = document.getElementById("app-preparation");
    if (preparation) preparation.hidden = true;
    document.dispatchEvent(new CustomEvent("edsizer:intro-dismissed"));
  };
  if (intro) {
    let seen = false;
    try { seen = sessionStorage.getItem("edsizer-intro-seen-v14") === "1"; } catch (_) {}
    if (!seen) {
      intro.hidden = false;
      intro.style.removeProperty("display");
      intro.removeAttribute("aria-hidden");
      document.body.classList.add("intro-open");
      (start || skip)?.focus({ preventScroll: true });
      animateIntro();
    } else {
      intro.hidden = true;
      intro.style.setProperty("display", "none", "important");
      intro.setAttribute("aria-hidden", "true");
      document.body.classList.remove("intro-open");
    }
    // Native click remains the keyboard/mouse path. pointerup is an explicit
    // touch fallback for mobile browsers that lose the synthesized click
    // after viewport-mode changes. closeIntro is idempotent, so both are safe.
    [start, skip].forEach((button) => {
      if (!button) return;
      // Keep the native click path for mouse, keyboard and assistive technology.
      button.addEventListener("click", closeIntro);
      // Modern Android Chrome dispatches PointerEvents. Older embedded browsers
      // may only dispatch TouchEvents, so provide a touchend fallback there.
      if ("PointerEvent" in window) {
        button.addEventListener("pointerup", (event) => {
          if (event.pointerType !== "touch" || !event.isPrimary) return;
          closeIntro(event);
        }, { passive: false });
      } else {
        button.addEventListener("touchend", (event) => {
          if (event.changedTouches?.length !== 1) return;
          closeIntro(event);
        }, { passive: false });
      }
    });
    intro.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeIntro(event);
      // Enter/Space anywhere inside the welcome dialog is an explicit continue
      // action; native button activation remains supported as well.
      if ((event.key === "Enter" || event.key === " ") && event.target === intro) closeIntro(event);
    });
  }

  // Native PWA installation where supported; otherwise explain the browser menu.
  const isStandalone = () => window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
  let installPrompt = null;
  let installButton = null;
  const makeInstallButton = () => {
    if (installButton || isStandalone()) return;
    installButton = document.createElement("button");
    installButton.type = "button";
    installButton.className = "edsizer-install-cta";
    installButton.textContent = "Install Edsizer";
    installButton.setAttribute("aria-label", "Install Edsizer as an app");
    installButton.addEventListener("click", async () => {
      if (!installPrompt) {
        const ua = navigator.userAgent || "";
        const instructions = /iphone|ipad|ipod/i.test(ua)
          ? "In Safari, tap Share, then Add to Home Screen."
          : "Open your browser menu (⋮ or Share) and choose Install app or Add to Home screen. If the option is absent, make sure you are visiting the HTTPS site and it has finished loading.";
        window.alert(instructions);
        return;
      }
      const promptEvent = installPrompt;
      installPrompt = null;
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice?.outcome === "accepted") installButton?.remove();
      } catch (error) { console.warn("PWA install prompt could not be shown:", error); }
    });
    document.body.append(installButton);
  };
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
    makeInstallButton();
    if (installButton) installButton.textContent = "Install Edsizer";
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    installButton?.remove();
    installButton = null;
  });
  window.addEventListener("load", () => { if (!isStandalone()) makeInstallButton(); }, { once: true });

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
