/* Edsizer V23.5.3: welcome, workspace preparation, safe service-worker updates and PWA registration. */
(() => {
  "use strict";
  // Only show the blocking recovery card when the application bootstrap truly
  // failed. A transient script/module error during startup must not leave a
  // permanent overlay over every SPA workspace after the app becomes ready.
  let startupFailure = null;
  let startupFailureTimer = 0;
  const showStartupFailure = () => {
    if (document.documentElement.dataset.edsizerReady === "true" || document.getElementById("edsizer-startup-error")) return;
    const notice = document.createElement("section");
    notice.id = "edsizer-startup-error";
    notice.setAttribute("role", "alert");
    notice.innerHTML = '<div><strong>Edsizer could not finish loading.</strong><p>The app did not complete startup. Check that the extracted project contains index.html and the complete assets folder. If you are using Acode, open the project folder (not the ZIP) and run its preview.</p><button type="button">Retry loading</button><small class="startup-diagnostic"></small></div>';
    const detail = notice.querySelector(".startup-diagnostic");
    if (detail && startupFailure) detail.textContent = `Startup detail: ${startupFailure.message}`;
    document.body.append(notice);
    notice.querySelector("button").addEventListener("click", () => {
      try { sessionStorage.setItem("edsizer-retry-startup", String(Date.now())); } catch (_) {}
      window.location.reload();
    });
  };
  const clearStartupFailure = () => {
    window.clearTimeout(startupFailureTimer);
    startupFailureTimer = 0;
    document.getElementById("edsizer-startup-error")?.remove();
  };
  window.addEventListener("error", (event) => {
    // Ignore resource load errors; they are not proof that the app bootstrap failed.
    if (!event.error && (!event.message || event.message === "Script error.")) return;
    if (document.documentElement.dataset.edsizerReady === "true") return;
    startupFailure = { message: String(event.message || event.error?.message || "Unknown startup error").slice(0, 180) };
    console.error("Edsizer startup error:", startupFailure.message, event.filename || "", event.lineno || "");
    if (!startupFailureTimer) startupFailureTimer = window.setTimeout(showStartupFailure, 9000);
  });
  window.addEventListener("edsizer:ready", clearStartupFailure, { once: true });
  // A rejected promise is logged for diagnostics, but background failures must
  // not block navigation or display a false fatal-startup screen.
  window.setTimeout(() => {
    if (document.documentElement.dataset.edsizerReady === "true") clearStartupFailure();
  }, 9500);
  window.addEventListener("unhandledrejection", (event) => {
    console.warn("Edsizer background task:", event.reason);
  });
  const intro = document.getElementById("intro-screen");
  const start = document.getElementById("intro-start");
  const skip = document.getElementById("intro-skip");
  const back = document.getElementById("intro-back");
  let activeIntroIndex = 0;
  const headline = document.getElementById("intro-headline");
  const description = document.getElementById("intro-description");
  const introCopy = [
    ["Design visuals that stand out", "Create editable templates and polished campaign graphics for every channel."],
    ["Refine every detail, beautifully.", "Crop, adjust, and polish your images with precise controls and reusable brand colors."],
    ["Make your app listing stand out.", "Build a complete screenshot story with live previews, editable layouts, device frames, and export-ready files."],
    ["Create an icon that feels like yours.", "Design, preview, and export crisp app icons with practical platform size presets."],
    ["Find an icon. Make it yours.", "Browse the IconPacks library, customize vector artwork, and open icons directly in Icon Studio."],
    ["Your creative work, organized.", "Save projects locally, return to your designs, and keep your creative workflow in one place."]
  ];
  const showcase = intro?.querySelector(".intro-showcase");
  const introDots = [...(intro?.querySelectorAll("[data-intro-slide]") || [])];
  const setIntroSlide = (index, shouldScroll = true) => {
    if (!showcase || !introDots.length) return;
    const safeIndex = Math.max(0, Math.min(introDots.length - 1, Number(index) || 0));
    activeIntroIndex = safeIndex;
    if (headline) headline.textContent = introCopy[safeIndex][0];
    if (description) description.textContent = introCopy[safeIndex][1];
    if (start) start.innerHTML = safeIndex === introDots.length - 1 ? 'Start Creating <span aria-hidden="true">→</span>' : 'Continue <span aria-hidden="true">→</span>';
    [...showcase.children].forEach((card, cardIndex) => {
      card.classList.toggle("is-current", cardIndex === safeIndex);
    });
    if (back) back.disabled = safeIndex === 0;
    introDots.forEach((dot, dotIndex) => {
      const active = dotIndex === safeIndex;
      dot.classList.toggle("is-active", active);
      dot.setAttribute("aria-pressed", String(active));
    });
    if (shouldScroll) {
      const card = showcase.children[safeIndex];
      const desktopCardsFit = window.matchMedia?.("(min-width: 700px)").matches && showcase.scrollWidth <= showcase.clientWidth + 40;
      if (card && !desktopCardsFit) {
        const left = card.offsetLeft - (showcase.clientWidth - card.clientWidth) / 2;
        showcase.scrollTo({ left, behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      }
    }
  };
  setIntroSlide(0, false);
  back?.addEventListener("click", () => setIntroSlide(activeIntroIndex - 1));
  introDots.forEach((dot) => dot.addEventListener("click", () => setIntroSlide(dot.dataset.introSlide)));
  [...(showcase?.querySelectorAll("[data-intro-card]") || [])].forEach((card, index) => {
    card.addEventListener("click", () => setIntroSlide(index));

  });
  if (showcase && "IntersectionObserver" in window && window.matchMedia?.("(max-width: 699px)").matches) {
    const cardObserver = new IntersectionObserver((entries) => {
      const mostVisible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (mostVisible) setIntroSlide([...showcase.children].indexOf(mostVisible.target), false);
    }, { root: showcase, threshold: [0.5, 0.65, 0.8] });
    [...showcase.children].forEach((card) => cardObserver.observe(card));
  }
  const animateIntro = () => {
    if (!intro || intro.hidden) return;
    intro.classList.add("intro-animate");
  };

  // Dismiss synchronously. Never gate the primary action on app-ready events,
  // font promises, artificial progress timers, or orientation/resize state.
  let introClosed = false;
  let lastTouchIntroAction = 0;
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
    let splashSeen = false;
    try { splashSeen = sessionStorage.getItem("edsizer-splash-seen-v1") === "1"; } catch (_) {}
    const splash = document.getElementById("edsizer-splash");
    const revealIntro = () => {
      if (!seen) {
        intro.hidden = false;
        intro.style.removeProperty("display");
        intro.removeAttribute("aria-hidden");
        document.body.classList.add("intro-open");
        intro.focus({ preventScroll: true });
        animateIntro();
      }
    };
    if (!splashSeen && splash) {
      splash.hidden = false;
      const finishSplash = () => {
        splash.classList.add("splash-exit");
        window.setTimeout(() => { splash.hidden = true; try { sessionStorage.setItem("edsizer-splash-seen-v1", "1"); } catch (_) {} revealIntro(); }, 180);
      };
      window.setTimeout(finishSplash, window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 100 : 300);
    } else {
      if (splash) splash.hidden = true;
      revealIntro();
    }
    if (seen) {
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
      button.addEventListener("click", button === start ? (event) => {
        if (Date.now() - lastTouchIntroAction < 650) return;
        if (activeIntroIndex < introDots.length - 1) {
          event.preventDefault(); event.stopPropagation();
          setIntroSlide(activeIntroIndex + 1);
          return;
        }
        closeIntro(event);
      } : closeIntro);
      // Modern Android Chrome dispatches PointerEvents. Older embedded browsers
      // may only dispatch TouchEvents, so provide a touchend fallback there.
      if ("PointerEvent" in window) {
        button.addEventListener("pointerup", (event) => {
          if (event.pointerType !== "touch" || !event.isPrimary) return;
          lastTouchIntroAction = Date.now();
          if (button === start && activeIntroIndex < introDots.length - 1) { event.preventDefault(); setIntroSlide(activeIntroIndex + 1); }
          else closeIntro(event);
        }, { passive: false });
      } else {
        button.addEventListener("touchend", (event) => {
          if (event.changedTouches?.length !== 1) return;
          lastTouchIntroAction = Date.now();
          if (button === start && activeIntroIndex < introDots.length - 1) { event.preventDefault(); setIntroSlide(activeIntroIndex + 1); }
          else closeIntro(event);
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
  // Android WebView/packaged APKs must not show a redundant browser PWA install CTA.
  const isInstalledAndroidWrapper = () => {
    const ua = String(navigator.userAgent || "");
    const android = /android/i.test(ua);
    const webView = /;\s*wv\)|\bwv\b|edsizer-native/i.test(ua) || String(document.referrer || "").startsWith("android-app://");
    return isStandalone() || (android && webView);
  };
  let installPrompt = null;
  let installPromptCard = null;
  const showInstallPrompt = () => {
    if (installPromptCard || !installPrompt || isInstalledAndroidWrapper()) return;
    installPromptCard = document.createElement("aside");
    installPromptCard.className = "edsizer-install-prompt";
    installPromptCard.setAttribute("role", "dialog");
    installPromptCard.setAttribute("aria-label", "Download Edsizer");
    const copy = document.createElement("div");
    copy.innerHTML = "<strong>Take Edsizer with you</strong><span>Open your creative studio from your home screen.</span>";
    const download = document.createElement("button");
    download.type = "button";
    download.className = "edsizer-install-download";
    download.textContent = "Download";
    download.addEventListener("click", async () => {
      const promptEvent = installPrompt;
      if (!promptEvent) return;
      installPrompt = null;
      try {
        await promptEvent.prompt();
        await promptEvent.userChoice;
        installPromptCard?.remove();
        installPromptCard = null;
      } catch (error) { console.warn("PWA install prompt could not be shown:", error); }
    });
    const dismiss = document.createElement("button");
    dismiss.type = "button";
    dismiss.className = "edsizer-install-dismiss";
    dismiss.textContent = "×";
    dismiss.setAttribute("aria-label", "Dismiss download prompt");
    dismiss.addEventListener("click", () => { installPromptCard?.remove(); installPromptCard = null; });
    installPromptCard.append(copy, download, dismiss);
    document.body.append(installPromptCard);
  };
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
    window.setTimeout(showInstallPrompt, 1400);
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    installPromptCard?.remove();
    installPromptCard = null;
  });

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
