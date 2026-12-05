# Edsizer V23.4 — Release Candidate Worklog

## Targeted reliability and mobile workflow improvements

- Added explicit per-slide Replace and Delete actions in Store Studio. Deletion is confirmed and preserves neighboring slides; replacement validates the new file before changing the existing source, so failed replacement leaves the previous image intact.
- Added replacement image size/project-budget checks and reset source crop controls to neutral when the source image is replaced.
- Added an import-in-progress guard against overlapping Store Studio imports.
- Added a user-facing notice when selected files exceed the remaining slide capacity rather than silently ignoring excess files.
- Reworked the narrow-screen Image Editor tool rail into a horizontally scrollable, snap-assisted row with stable touch-sized controls, instead of a three-column grid.

## Verification

This changelog records implementation; it does not claim live browser/device validation. See the V23.4 release report for the checks actually executed and outstanding manual gates.
