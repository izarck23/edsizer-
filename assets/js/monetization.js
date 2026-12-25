/* Optional affiliate link only. AdSense is deliberately not loaded by this build. */
(() => {
  "use strict";
  const affiliate = window.EDSIZER_MONETIZATION?.affiliate;
  const disclosure = document.querySelector(".affiliate-disclosure");
  if (!affiliate?.enabled || !affiliate.label || !affiliate.url || !disclosure) return;
  let url;
  try { url = new URL(affiliate.url); } catch (_) { return; }
  if (url.protocol !== "https:") return;
  const link = document.createElement("a");
  link.href = url.href;
  link.textContent = affiliate.label;
  link.rel = "sponsored noopener noreferrer";
  link.target = "_blank";
  disclosure.querySelector("p")?.append(" ", link);
  disclosure.hidden = false;
})();
