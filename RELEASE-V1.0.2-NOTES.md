# Edsizer V1.0.2 — performance, SEO and navigation

## Baseline
Built from EDSIZER-V1.0-PERFORMANCE-UPDATE.zip. The two supplied PageSpeed exports
show the same mobile Lighthouse session (87 performance, 92 accessibility,
100 best practices and SEO); the desktop-labelled export is not a separate
desktop measurement. These are lab results, not field data.

## Changes
- Canonical, social URLs, structured data, robots and sitemap now point to
  https://www.edsizer.co.ke/ (assumes this is the preferred production host).
- Removed the meta keywords list; retained descriptive titles and summaries.
- Footer grid, readable typography and Home navigation.
- Immediate splash with bounded fallback; existing onboarding dismissal retained.
- Recent project previews use contain sizing; click opens the selected record.
  New image saves include a rendered thumbnail. Clear recent hides currently
  listed records without deleting the underlying project data. A later save
  can bring a project back.
- Workspace styles for Store Studio, Icon Studio and Icon Packs use nonblocking
  media until their workspace is opened. Other shared styles remain unchanged.
- Existing navigation share button retained.
- Affiliate disclosure stays hidden until a valid configured HTTPS link is
  enabled. No ad scripts, analytics or tracking are enabled. AdSense settings
  are placeholders only, not an active integration.
- Service worker cache version and changed asset URLs updated.

## Verification
JavaScript syntax and archive integrity checked locally. Browser navigation
was blocked by the execution environment, so interactive and visual tests,
production headers, live PageSpeed and offline behavior are NOT verified.
No new Lighthouse score is claimed.

## Deployment
Back up the currently working release. Extract the contents into the document
root (including hidden .htaccess and .nojekyll), not a nested ZIP directory.
Test on a staging URL first. Verify Home, footer navigation, share, onboarding,
recent project opening/clearing, all studios, save/export, contact and offline
updates. Check the actual canonical host and redirects. Run PageSpeed on both
mobile and desktop after deployment.

## Search Console
Verify the domain property with the DNS TXT record supplied by Google, submit
https://www.edsizer.co.ke/sitemap.xml, and inspect the homepage. This build is
a single-page app with hash navigation: the sitemap intentionally lists only
the homepage. Separate indexable tool pages would require real URLs and
content, not hash fragments. Search visibility and indexing are not guaranteed.

## Monetization
assets/js/monetization-config.js contains disabled affiliate and AdSense
settings. To show a real affiliate link, supply its approved HTTPS URL and
label, enable affiliate, and update the privacy policy and disclosure to
reflect the actual programme. AdSense is not loaded by this build: obtain
approval and review consent, policy, CSP and placement requirements before
implementing any ad integration. No publisher ID or affiliate link was supplied.
