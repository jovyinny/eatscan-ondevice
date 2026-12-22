# EatScan

Point your phone at food or a label and get a plain answer: how long until it expires, which allergens it has, whether the water is fine to drink, roughly how many calories are on the plate, and how to keep it fresh.

Everything runs on the device. Photos never leave the phone or browser, and after the first model download the app works offline.

<p>
  <img src="docs/screens/home.png" width="200" alt="Home">
  <img src="docs/screens/nutrition.png" width="200" alt="Nutrition result">
  <img src="docs/screens/storage.png" width="200" alt="Storage details">
  <img src="docs/screens/home-dark.png" width="200" alt="Home in dark mode">
</p>

## What it checks

| Scan | You get |
| --- | --- |
| Expiry date | Days left, from best before, use by or EXP dates in any common format |
| Ingredients | The 14 major allergens, split into "contains" and "may contain", in English, French and Swahili |
| Water | pH and minerals from a bottle label, flagged against drinking water limits |
| Nutrition | The foods on a plate, with an estimate of calories, protein, carbs and fat |
| Storage | Where to keep each food and for how many days |

<p>
  <img src="docs/screens/expiry.png" width="160" alt="Expiry result">
  <img src="docs/screens/ingredients.png" width="160" alt="Ingredients result">
  <img src="docs/screens/water.png" width="160" alt="Water result">
  <img src="docs/screens/storage-result.png" width="160" alt="Storage result">
  <img src="docs/screens/models.png" width="160" alt="Models page">
</p>

Every scan follows the same three steps: **Photo, AI checks, Result**. A blurry or dark photo is cleaned up first; the app only asks for a retake when that fails.

## How it works

Two kinds of open-weight model do the seeing:

- **Text reader** (PaddleOCR) reads the label for expiry, ingredient and water scans.
- **Food finder** (YOLO11) draws a box around each food for nutrition and storage scans.

What makes the answers useful is the step after the model. Plain rule files turn raw text and boxes into a verdict: they parse dates, match allergen words and "may contain" phrasing, compare mineral values with limits, drop duplicate or oversized food boxes, and attach portions, calories and storage tips. The web and Android apps read the same rule files and pass the same test cases, so both give the same answer for the same photo.

Each model comes in two sizes. Small is downloaded on first launch; Medium is sharper and can be picked on the Models page.

| Model | Small | Medium | License |
| --- | --- | --- | --- |
| Text reader | 11 MB, English | 13 MB, more languages | Apache-2.0 |
| Food finder | 5 MB, common foods | 19 MB, smaller items | AGPL-3.0 |

Downloads are checked against a SHA-256 hash before use.

## Repository

| Folder | What it holds |
| --- | --- |
| `android/` | Native Android app, Kotlin and Jetpack Compose, models run with ONNX Runtime |
| `web/` | Web app, React and Vite, models run in the browser with ONNX Runtime Web |
| `models/` | The model catalog and the shared rule files with their test cases |
| `design/` | Colours, light and dark themes, and artwork used by both apps |

The apps build their look from `design/` and their behaviour from `models/`, so a change there reaches both.

## Run it

**Web:** Node 22 and pnpm. From `web/`, install and start the dev server with `pnpm install` and `pnpm dev`. See [web/README.md](web/README.md).

**Android:** Open `android/` in Android Studio and run the `app` configuration, or build from the command line with `./gradlew assembleDebug`. Needs JDK 17 and Android 8.0 or newer on the device.

## Releases

Pushing a tag such as `v0.2.0` builds a release APK, runs the tests, and publishes it on the Releases page as `eatscan-0.2.0.apk`. The tag sets the app version.

Signing uses two repository secrets: `KEYSTORE_BASE64` (the keystore file, base64 encoded) and `KEYSTORE_PASSWORD`. The key alias is `eatscan`. Without them the APK is signed with a debug key: it installs, but later builds with a real key will not update it in place.

## Checks

Every push runs the web lint, type check, tests and build, and the Android unit tests and build.
