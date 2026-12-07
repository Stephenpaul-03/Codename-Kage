# Verification

Run `npm ci` and `npm run check:release` on a clean checkout. All fonts are included; no private assets are required.

## Manual review

- Verify the installed app is named Kage and uses `com.stephenpaul.kage`.
- Confirm the app opens on Page 1. Tap and swipe through Page 2, Page 1, and Page 3 and check each empty state.
- Open Appearance in Settings, choose each display mode, change an accent, and restart to confirm preferences persist.
- Check true black in dark mode, the heading-then-row reveal order, and the empty states in About and Support details.
- Check portrait and landscape tablets, split-window resizing, the left/right rail, and settings master/detail.
- Use Android hardware back through settings details, settings, and the main screen. Check safe areas and keyboard clearance.

These checks do not imply cloud sync, user accounts, authentication, notifications, or product data persistence. Those are intentional additions for a future app, rather than inherited Tally behavior.
