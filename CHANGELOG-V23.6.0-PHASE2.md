# Edsizer v23.6.0 — Phase 2 Navigation, Footer and Legal

## Implemented
- Replaced the mobile bottom navigation and More menu with an accessible left slide-out workspace drawer, backdrop, Escape handling and close control.
- Added all requested primary workspaces plus support and legal destinations to the drawer.
- Added compact mobile header menu, editor Undo/Redo actions, Save shortcut and Export action; editor history actions are shown only in the editor workspace.
- Redesigned the footer as Product, Resources and Legal columns with a local-first privacy statement.
- Improved mobile legal-page typography, content width and vertical reading flow.
- Clarified that GitHub Pages/static-only hosting cannot execute the bundled PHP/Node contact endpoint; a separate contact service is required there.
- Updated the external resource disclosure and aligned the Terms of Service effective date with the in-app legal page.

## Verification
- Source lint and structural tests pass after removal of the legacy mobile bottom navigation markup.
- Browser viewport testing remains pending because browser navigation to local files and local test servers is blocked in the execution environment.
