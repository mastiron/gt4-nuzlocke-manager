# GT4 Spec II Nuzlocke Manager

[English](README.md) · [Italiano](README.it.md)

An **offline-first Progressive Web App (PWA)** — also packaged as an Android app with Capacitor — to run a **Nuzlocke challenge** on **Gran Turismo 4 Spec II v1.10** with the **Randomizer**.

Your run lives entirely on your device: no account, no backend, no tracking. Install it, take it to the couch, and manage your garage, licenses, events and eliminations while you play.

## Features

- **Starter licenses B, A, IB, IA** (Bronze) with Randomizer prize-car selection straight from the catalog.
- **Garage with a maximum of 6 alive cars** (configurable): catalog selection with stock HP/weight, setup editing (current HP/weight, front/rear tires, downforce, weight reduction, turbo, nitrous, Spec II v1.10 AWD swap), graveyard and retired cars.
- **Race Advisor & Race Engineer**: checks event regulations, compares your car against the typical opponent field, applies Spec II v1.10 rules (e.g. the Suzuki GSX-R/4 fix), and **estimates A-Spec points** — including the front-tire effect and nitrous being A-Spec-neutral in GT4. Estimates are shown with a likely range and a confidence level, never as exact numbers (see the honesty note below).
- **100% event tracking** (Beginner, Professional, Extreme, European, American, Japanese, Special Condition, Endurance, Driving Missions) with transparent data-verification status (`verified` / `partial` / `unverified`).
- **Race log, championships, eliminations and run statistics**, with configurable Nuzlocke rules (eliminate on loss/DNF, optional A-Spec threshold, one prize per event, dealership lock).
- **Persistent local database** (IndexedDB via Dexie, versioned schema) plus **versioned JSON backup/restore** with per-record validation, an import confirmation summary, and an automatic safety backup before any overwrite.
- **English / Italian UI** with automatic device-language detection (see below).
- **Automated tests** with Vitest.

- **Mobile-first UX**: safe-area aware layout (status/gesture bars never cover content), bottom navigation on phones, manufacturer tiles with real make emblems (Simple Icons, CC0 icon files; trademarks belong to their owners) → model cards, full 700+ car GT4 catalog, event category tiles with progress, visual garage slots, next-race spotlight and a first-run tutorial (reopenable from Rules & Backup).

## Languages

The app is available in **English and Italian**:

- By default it follows your **device language**: Italian devices get Italian, English devices get English, and any other language falls back to English.
- You can override this anytime in **Rules & Backup → Language** (Automatic / English / Italiano). The choice is saved on the device.

## Install

### PWA (Android, Windows, macOS)

After deploying to HTTPS (e.g. GitHub Pages, Netlify, Vercel) or running locally on `http://localhost`:

- **Android (Chrome)**: menu `⋮` → *Install app* / *Add to Home screen*.
- **Windows (Edge / Chrome)**: *Install* icon in the address bar.
- **macOS (Safari / Chrome)**: *File → Add to Dock* (Safari) or the *Install* icon (Chrome).

### Android APK

Every push to `main` runs the **Build Android APK** GitHub Actions workflow (tests → web build → Capacitor sync → debug APK). Download the `gt4-spec-ii-nuzlocke-debug-apk` artifact from the workflow run and install it on your device (you may need to allow installs from your browser/files app). It is a debug-signed build for personal use, not a Play Store release.

### Updating the APK without losing your data

CI builds carry an incremental `versionCode` (`1000 + run number`) and, once the
`DEBUG_KEYSTORE_BASE64` / `DEBUG_KEYSTORE_PASSWORD` repository secrets are set, a
**stable debug signature**, so each new APK installs **over** the previous one and
your run data (IndexedDB) is kept. Without those secrets every CI runner signs with
a fresh ephemeral key and Android refuses the update ("app not installed").

> ⚠️ One-time migration: an APK installed from an ephemeral-key build cannot be
> updated in place to a stable-signed build. Before uninstalling it, **export your
> backup** from Rules & Backup, uninstall, install the stable-signed APK, then
> **import the backup**. From then on, updates install over the top.

To build it yourself:

```bash
npm install
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```

## Local development

```bash
npm install
npm run dev      # dev server
npm test         # Vitest unit tests
npm run build    # typecheck + production build (PWA)
npm run preview  # preview the production build
```

## GT Mode map image

The home screen has a slot for the original GT4 GT Mode map image with navigation hotspots. Place your own copy at:

```text
public/assets/gt4-mode-map.png
```

The app loads it automatically on the **GT Mode** tab.

## Data honesty: estimates, A-Spec points and the partial dataset

This project does not invent game data:

- Every catalog car and event carries a `verificationStatus` (`verified`, `partial`, `unverified`). The catalog now covers the **full GT4 roster (700+ cars across 80+ makes)**: make/model/year facts transcribed from the official GT4 (Japan) car list published by GTPlanet, plus curated entries (incl. Spec II v1.10 additions) with verified specs where available. Stock HP/weight/drivetrain for 734 of 747 cars come from a public community GT4 list (in-game BHP and kg/BHP ratio; weight derived and cross-checked), vanilla GT4 values that Spec II may have retouched on some cars. Many opponent fields are typical averages, not extracted rosters. For a full dump from your own GT4 Spec II v1.10 ISO, see [Nenkai/GTSpecDB](https://github.com/Nenkai/GTSpecDB).
- GT4 has no "PP" rating; difficulty points are **A-Spec points** (1–200 per race, ~60 for an evenly matched car, ~100 when slightly outmatched). Polyphony never published the formula, so the Race Engineer uses an empirical model calibrated on community observations (power, weight as an independent factor, front tires, wing downforce; nitrous, suspension and transmission do not affect A-Spec points). Treat the output as an **estimate with a range**, and always check the points shown by the game before the start.
- Missing HP/weight values stay `null` ("unknown") instead of being guessed; enter the real specs from the game in the garage setup to enable estimates. After tuning a car in game, update its current HP/weight in the app — upgrades do not change the numbers automatically.

See [ARCHITECTURE.md](ARCHITECTURE.md) for technical details and data sources.

## Disclaimer

This is an unofficial fan-made tool. It is **not affiliated with, endorsed by, or sponsored by Polyphony Digital, Sony Interactive Entertainment, or the Gran Turismo franchise**. Gran Turismo is a trademark of Sony Interactive Entertainment Inc. Game data shown in the app is used for personal, informational purposes; all rights belong to their respective owners. Manufacturer names and emblems are trademarks of their respective owners and are shown only to identify each make; emblem vectors come from Simple Icons (CC0 icon files). See [CREDITS.md](CREDITS.md).
