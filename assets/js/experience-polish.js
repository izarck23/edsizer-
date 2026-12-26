/* Edsizer V24.5.3 — image preview and lightweight workspace feedback. */
(() => {
  "use strict";
  const lightbox = document.getElementById("edsizer-image-lightbox");
  const lightboxImage = document.getElementById("edsizer-lightbox-image");
  const closeButton = lightbox?.querySelector(".lightbox-close");
  let previousFocus = null;
  const closeLightbox = () => { if (!lightbox || lightbox.hidden) return; lightbox.hidden = true; lightboxImage.removeAttribute("src"); document.body.style.removeProperty("overflow"); previousFocus?.focus?.(); };
  document.querySelectorAll(".intro-dashboard-shot").forEach((trigger) => {
    const img = trigger.querySelector("img");
    if (!img) return;
    trigger.addEventListener("click", (event) => {
      event.preventDefault(); event.stopPropagation();
      if (!lightbox || !lightboxImage) return;
      previousFocus = trigger;
      lightboxImage.src = img.dataset.fullSrc || img.currentSrc || img.src;
      lightboxImage.alt = img.alt || "Expanded dashboard preview";
      lightbox.hidden = false; document.body.style.overflow = "hidden"; closeButton?.focus();
    });
  });
  closeButton?.addEventListener("click", closeLightbox);
  lightbox?.addEventListener("click", (event) => { if (event.target === lightbox) closeLightbox(); });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeLightbox(); });
  let loader = null, hideTimer = 0;
  const ensureLoader = () => { if (loader) return loader; loader = document.createElement("div"); loader.className = "edsizer-page-loading"; loader.setAttribute("aria-hidden", "true"); loader.innerHTML = '<span class="page-spinner"></span>'; document.body.append(loader); return loader; };
  window.EdsizerPageFeedback = { pulse() { const node = ensureLoader(); node.classList.add("is-visible"); window.clearTimeout(hideTimer); hideTimer = window.setTimeout(() => node.classList.remove("is-visible"), 190); } };
})();
