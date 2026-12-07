# Verification

Run `npm ci` and `npm run check:release` on a clean checkout. All fonts are included; no private assets are required.

## Manual review

- Verify the installed app is named Kage and uses `com.stephenpaul.kage`.
- On a fresh install, open the Garage and add two bikes. Use a real photo on one and leave the other without a photo.
- Switch to the first bike, force-quit and reopen Kage. Verify it resumes that bike, its photo still loads, and both bikes are still in the Garage.
- Open Overview, then Info and Manage bike. Edit the first bike and replace and remove its photo. Cancel a photo selection, then return to editing and confirm the saved photo is preserved.
- From Manage bike, delete one bike after confirming the prompt. Verify the other bike still opens and the deleted one stays gone after a restart.
- Open Appearance in Settings, choose each display mode, change an accent, and restart to confirm preferences persist.
- Check true black in dark mode, the heading-then-row reveal order, and the empty states in About and Support details.
- Check portrait and landscape tablets, split-window resizing, the component gallery’s left/right rail, and settings master/detail.
- Add a full fill, a partial fill and a backdated service log. Check month ordering, category filters and search by title, note and category. Confirm each bike only shows its own logs.
- Open the calendar, choose an earlier date and save an odometer lower than an earlier reading. Verify the warning and Save anyway flow. Edit and delete logs, then reopen Kage to verify the changes.
- Use Android hardware back through the date picker, log sheet, overview drawer, timeline, and settings. Check safe areas and keyboard clearance. Open the overview with a swipe and with its button.

- Add two full fills with a partial fill between them. Verify mileage on the second full fill and compare it with Insights. Switch bikes and verify spending totals stay separate.
- Add, edit, and remove document expiry dates. Check a past date, today, 30 days away, and a document without expiry.
- In Logs and currency, create and retire a log type that has entries. Verify its entries still appear under Other and changing the currency display preserves saved amounts.

- Switch the Garage to 3D. Verify the generic model rotates, Pause stops it, and the arrows wrap through the bikes. Open the selected bike’s log.
- Import photos numbered 1–12, including a double-digit filename. Check the order and playback after force-quitting, enabling airplane mode, and reopening Kage. Replace and remove the set, then verify the generic model returns and the original photos remain in the photo library.
- Rotate the phone, enable reduced motion, and background and reopen Kage while rotating. Check the stage fits and playback stops when the app is in the background.
