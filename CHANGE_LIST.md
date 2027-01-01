# click-tap-counter Change List

## 1.0.0 — TBD

### Accessibility

- Standardized keyboard focus with a white inset indicator, dark contrast backing, visible custom-control frames, and operating-system high-contrast colors.


### Help and support

- Added a compact Bug Report button with a bug icon inside Help that opens the issue-report instructions and email template.
- Added a Fixed section in Help Known issues with How we fixed it explanations and user-facing notes for completed fixes.

### Installer

- Standardized the macOS installer with a gray background and a centered app, drag arrow, and Applications shortcut, using the standard mounted-drive icon and keeping layout metadata hidden even when Finder shows hidden files.

### Security

- Updated Axios to fix fetch-signal cleanup and absolute-URL handling vulnerabilities while preserving local development readiness checks.

## November 4, 2026 — Help access

- Moved floating Help access to a compact right-edge tab above the bottom controls. Existing inline Help buttons remain available.
- Updated the shared Help access guide while preserving Contact us, Report an issue, Known issues, Coming soon, and Tips & troubleshooting.

## October 7, 2026 — App Icon Framing

- Match ProfitPulse’s macOS icon dimensions and placement before and after launch.
- Keep source artwork separate so repeated builds do not accumulate padding.
