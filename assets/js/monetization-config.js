/* Edsizer monetization settings. Disabled by default; no ad network is loaded.
   Add an affiliate URL only after confirming the programme and updating the policy.
   AdSense integration requires approval and a separate consent/CSP review. */
window.EDSIZER_MONETIZATION = Object.freeze({
  affiliate: { enabled: false, label: "", url: "" },
  adsense: { enabled: false, publisherId: "" }
});
