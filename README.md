# Kage

An Expo app for Android and iOS with React Native Paper, adaptive layouts, and a shared component gallery.

## Run Kage

Use Node.js 22 and npm. Android needs JDK 17 and the Android SDK; iOS needs macOS and Xcode. All app fonts are included.

```sh
npm ci
npm run android
```

On macOS, run `npm run ios` for iOS. Use an Expo development build.

## What you will see

- **Pages:** Page 2, Page 1, and Page 3 each show an empty state. The app opens on Page 1.
- **Component demo:** open Settings, then Demo under Others, to try the shared controls, dialogs, navigation, and feedback components.
- **Settings:** Appearance, Interface, About, and Support. Display mode, true black, accents, motion, and rail position persist locally.

The template uses one large, rounded visual style with Mono as the default. Accents highlight controls without tinting cards or page backgrounds. Legacy style preferences are ignored.

Phone and portrait-tablet layouts have a bottom navigation bar. Landscape tablets get a side rail. Wide tablet settings use a master/detail layout. Horizontal page swipes and navigation taps share an animated position.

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
| `src/config/app.ts` | Three page identities, labels, and icons |
| `src/screens/` | Example product pages; replace these for each app |
| `src/settings/` | General app settings, with adaptive presentation |
| `navigation/` | Native stack and shared pager geometry |
| `components/` | Product-independent UI, navigation controls, modals, alerts, search, editing, dates, cards, and motion |
| `hooks/` | Appearance preferences, window sizing, and modal behavior |
| `theme/` | Neutral Mono surfaces, accent colors, typography, and rounded expressive styling |
| `plugins/`, `scripts/` | Native configuration, identity setup, checks, and release tooling |

The example shell deliberately has three pages. Replace its page registry and rendering in `src/config/app.ts` and `src/screens/MainScreen.tsx`. To change the number of tabs, also generalize `navigation/pagerGeometry.ts`, which currently describes a three-page pager.

The shared `EntityEditLayout` owns presentation only. Callers provide values, validation, save behavior, and optional additional fields. It has no account, currency, category, Redux, or database dependency.

## Checks and builds

```sh
npm run check:release
```

`check:release` checks bundled fonts, TypeScript, ESLint, theme readability, modal behavior, pager geometry, identity configuration, and Android release configuration. See [docs/testing.md](docs/testing.md) for device checks.

Run the **Kage Android APK** workflow manually from Actions. Its downloadable artifact includes an installable ARM64 preview APK and checksum. The test build uses the development signing key and a separate `.releasecheck` package ID.

Android release builds:

```sh
npm run build:android:release
# Opt-in development-key release-mode build, with a separate installation ID:
npm run build:android:release -- --test-signing
```

Production signing reads `APP_ANDROID_KEYSTORE_PATH`, `APP_ANDROID_KEYSTORE_PASSWORD`, `APP_ANDROID_KEY_ALIAS`, and `APP_ANDROID_KEY_PASSWORD` from the environment. Without them, the default release APK is unsigned. Never commit signing keys. Each new app needs its own release identity and signing plan.

## Origin and license

Based on the [Expo Paper Gallery starter](https://github.com/Stephenpaul-03/Starter-Kits/tree/c4fc9f325faa1299af08e6408b307eca4d45f7ac/expo-native-web-paper-gallery), which was derived from Tally by Stephen Paul. Original code remains GPL-3.0-only; see [LICENSE](LICENSE) and [NOTICE](NOTICE). Bundled Figtree and Bebas Neue fonts retain their SIL Open Font License terms; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
