# Verification

Run `npm ci` and `npm run check:release` on a clean checkout. All fonts are included; no private assets are required.

## Manual review

- Verify the installed app is named Kage and uses `com.stephenpaul.kage`.
- On a fresh install, open the Garage and add two bikes. Use a real photo on one and leave the other without a photo.
- Switch to the first bike, force-quit and reopen Kage. Verify it resumes that bike, its photo still loads, and both bikes are still in the Garage.
- Edit the first bike and replace and remove its photo. Cancel a photo selection, then return to editing and confirm the saved photo is preserved.
- Delete one bike after confirming the prompt. Verify the other bike still opens and the deleted one stays gone after a restart.
- Open Appearance in Settings, choose each display mode, change an accent, and restart to confirm preferences persist.
- Check true black in dark mode, the heading-then-row reveal order, and the empty states in About and Support details.
- Check portrait and landscape tablets, split-window resizing, the component gallery’s left/right rail, and settings master/detail.
- Use Android hardware back through settings details, settings, and Garage. Check safe areas and keyboard clearance.

These checks do not imply cloud sync, user accounts, authentication, notifications, or product data persistence. Those are intentional additions for a future app, rather than inherited Tally behavior.
