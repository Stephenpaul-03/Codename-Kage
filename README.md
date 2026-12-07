# Kage

An Expo app for Android and iOS with React Native Paper, adaptive layouts, and a shared component gallery.

## Run Kage

Use Node.js 22 and npm. Android needs JDK 17 and the Android SDK; iOS needs macOS and Xcode. All app fonts are included.

```sh
npm ci
npm run android
```

On macOS, run `npm run ios` for iOS. Use an Expo development build.

## Garage

Add a bike with a name, model, year, registration, starting odometer and an optional photo. Tap a bike to open its timeline. Open Overview and select Info to manage the bike. Kage opens to the Garage on first launch and resumes the last selected bike when you reopen it.

Add fuel, service, repair, expense, insurance or PUC, note, and milestone logs. The timeline groups entries by month and supports search and category filters. Fuel logs record litres and whether you filled the tank.

Switch the Garage to **3D** for a full-screen bike view with previous and next controls. Select **360° photos** to import 6–120 ordered images from your device. Give the photos numbered filenames in rotation order before importing. Kage saves the sequence offline and uses an original generic 3D bike when no sequence is available.

Open Overview from the timeline or swipe in from the left edge. Insights shows mileage, spending, and distance. Docs tracks names and optional expiry dates, with highlights for documents that are expired or due within 30 days. Log types and the displayed currency are configurable in Settings.

Vehicle data, documents, logs, and photos are stored locally. Open Settings, then Demo under Others, to try the shared controls, dialogs, navigation and feedback components.

## App identity

Kage uses the scheme `kage` and the Android and iOS identifier `com.stephenpaul.kage`. To change the identity, run:

```sh
npm run configure -- "My App" my-app com.example.myapp
```

This updates `app.identity.json` and npm package names. Expo configuration reads that identity.

Run the configure command **before the first native build**. If generated native projects already exist, regenerate them with `npx expo prebuild --clean` after changing identity; preserve any manual native changes first. App identity changes require a native rebuild.

## Source map

| Location | Responsibility |
| --- | --- |
| `app.identity.json` | App name, scheme, and native package IDs |
| `src/garage/` | Garage, vehicle timelines, log sheets, local persistence and photo storage |
| `src/screens/` | Component gallery |
| `src/settings/` | General app settings, with adaptive presentation |
| `navigation/` | Native stack and shared pager geometry |
| `components/` | Product-independent UI, navigation controls, modals, alerts, search, editing, dates, cards, and motion |
| `hooks/` | Appearance preferences, window sizing, and modal behavior |
| `theme/` | Neutral Mono surfaces, accent colors, typography, and rounded expressive styling |
| `plugins/`, `scripts/` | Native configuration, identity setup, checks, and release tooling |

## Checks and builds

```sh
npm run check:release
```

`check:release` checks bundled fonts, TypeScript, ESLint, theme readability, modal behavior, pager geometry, identity configuration, and Android release configuration. See [docs/testing.md](docs/testing.md) for device checks.

Run the **Kage Android APK** workflow manually from Actions. Its downloadable artifact includes an installable ARM64 preview APK and checksum. The test build uses the development signing key and a separate `.releasecheck` package ID.

The **Kage Pocket Metro Bundle** workflow exports Android JavaScript and assets. Use its ZIP with a Kage development APK built with these same native modules. The standalone preview APK runs directly.

Android release builds:

```sh
npm run build:android:release
# Opt-in development-key release-mode build, with a separate installation ID:
npm run build:android:release -- --test-signing
```

Production signing reads `APP_ANDROID_KEYSTORE_PATH`, `APP_ANDROID_KEYSTORE_PASSWORD`, `APP_ANDROID_KEY_ALIAS`, and `APP_ANDROID_KEY_PASSWORD` from the environment. Without them, the default release APK is unsigned. Never commit signing keys. Each new app needs its own release identity and signing plan.

## Origin and license

Based on the [Expo Paper Gallery starter](https://github.com/Stephenpaul-03/Starter-Kits/tree/c4fc9f325faa1299af08e6408b307eca4d45f7ac/expo-native-web-paper-gallery), which was derived from Tally by Stephen Paul. Original code remains GPL-3.0-only; see [LICENSE](LICENSE) and [NOTICE](NOTICE). Bundled Figtree and Bebas Neue fonts retain their SIL Open Font License terms; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
