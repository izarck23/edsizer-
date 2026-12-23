# EDSIZER v24.4.0 — Historical verification report

> Superseded by V24.5.0. This report records the previous release candidate, not the current production-readiness result.

## Implemented in this revision
- Filmstrip and Single-slide focus now switch mutually exclusive grid classes, fixing the competing CSS state.
- Store Studio filmstrip thumbnails and artboard space increased; desktop focus mode gets a larger preview with a separate inspector; mobile stacks the workspace without compressing the preview.
- Google Play Games phone portrait, phone landscape and tablet landscape presets added with game-specific notes.
- Google Play feature graphic mode now places uploaded artwork full-bleed across the 1024 × 500 canvas and suppresses device/rating/callout overlays.
- Intro step counters corrected to six steps.
- Actual user-supplied screenshots have replaced the Template Studio and Store Studio intro previews.
- Home hero phone mockups now display bundled Edsizer template artwork rather than miniature CSS dashboard drawings.
- Desktop intro card sizing and footer palette refined.

## Automated verification
- `node --check` for changed JavaScript modules: PASS.
- `npm test`: PASS.
- ZIP creation smoke test: PASS.
- HTML parsing, 372 unique IDs, 228 DOM references: PASS.
- CSS brace and local asset checks: PASS.
- Service-worker asset reference checks: PASS.
- `npm run build`: PASS; static production output created.
- Source and deployment ZIP integrity: checked with `unzip -t`.

## Not certified yet
- A live interactive browser session and real Android, laptop and desktop device QA were not completed in this environment.
- Only the Template Studio and Store Studio intro cards use actual workspace screenshots supplied by the owner. The Image Editor, Smart Resizer, Icon Studio and Projects cards still use illustrative previews; replacing those with true dashboard captures remains outstanding.
- Game presets provide the matching canvas dimensions and game-specific guidance; they do not guarantee store-policy approval. Use genuine gameplay screenshots and verify the current Play Console requirements before submission.

## Release decision
Automated source/build checks pass. Do not describe this as fully production-verified until interactive upload/edit/save/export/share tests and responsive device QA have passed.
