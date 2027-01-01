<p align="center">
  <img src="assets/logo.svg" alt="still." width="120">
</p>

<h1 align="center">still.</h1>

<p align="center">
  A quiet tree that shows you where your day went.<br>
  <a href="https://still.manyby.one">still.manyby.one</a> · Android · 100% on-device · GPL-3.0
</p>

---

Your day has 96 leaves. Each one is 15 minutes. For every 15 minutes you spend on the social apps you choose, one leaf lets go. At midnight the tree is full again.

No blocking. No lectures. No streaks. No account. Just a calm, honest picture of your day.

<p align="center">
  <img src="playstore/screenshots/01-today-dark.png" alt="Today screen" width="200">
  <img src="playstore/screenshots/03-reels-camera-pill.png" alt="Reels and Shorts camera pill" width="200">
  <img src="playstore/screenshots/05-home-widgets.png" alt="Home-screen widgets" width="200">
  <img src="playstore/screenshots/08-onboarding-story.png" alt="Onboarding story" width="200">
</p>

## Features

- **A living tree for today.** A live timer, the leaves still on the branches, and leaves that turn gold and fall as your social time builds up.
- **You pick the apps that count.** Instagram, YouTube, TikTok, Facebook, Snapchat, Reddit, LinkedIn, WhatsApp and more. Only the apps you select take leaves.
- **Reels & Shorts pill (optional).** A small pill around the front camera that ticks +1 for every Reel or Short you swipe past, while it's happening.
- **Home-screen widgets.** A 4×2 and a 2×2 widget that keep the tree one glance away. On iPhone and iPad there are Lock Screen widgets, optional leaf notifications and a Live Activity (Dynamic Island and Lock Screen) too.
- **Weekly insights and the long view.** Seven days side by side, plus an estimate of how much of your life has gone to social media so far.
- **Onboarding as a story.** A seed drops, gets watered and grows into your tree, with haptics that follow the animation.
- **Dark and light themes.**

## Privacy

still. has no servers, no accounts, no ads, no analytics and no trackers. Everything is stored on your phone and never uploaded.

| Permission | Why | Required |
| --- | --- | --- |
| Usage access | Reads the daily app time Android's Digital Wellbeing already records, for the apps you choose. | Yes |
| Accessibility service | Counts Reels and Shorts swipes in the video apps you choose. It reads scroll events and a few short on-screen labels in memory to tell videos apart. It never reads messages, passwords or typing, and stores nothing. | No |
| Display over other apps | Shows the camera-dot pill. | No |
| Notifications | Shows the tracking service's ongoing notification (Android 13+). | No |

Full policy: [still.manyby.one/privacy.html](https://still.manyby.one/privacy.html). Because the code is open, you can check every one of these claims yourself.

## How it works

- **App:** Expo (SDK 54) + React Native + TypeScript. The entry point is `App.tsx`; screens and components live in `src/`.
- **Tree:** a canvas engine in `prototype/illustrations.js` draws and animates the tree. It runs inside an offline, transparent WebView (`src/components/BotanicalStage.tsx`), so the 60fps animation never competes with React. After editing the engine, regenerate the bundled copy:
  ```bash
  node scripts/build-botanical-engine.js
  ```
- **Native tracking:** a local Expo module in `modules/still-tracker` (Kotlin). It reads usage stats, runs the foreground tracking service, provides the accessibility service for the Reels & Shorts counter, and draws the home-screen widgets.
- **Native config:** `android/` is generated (Continuous Native Generation) and not checked in. Native settings live in `app.json` and `plugins/`.

```
App.tsx                     app shell, tree stage, navigation between onboarding and tabs
src/components/             screens, onboarding flow, tree stage, widgets preview
src/state/useStillStore.ts  app state and persistence
src/lib/                    small helpers (haptics)
modules/still-tracker/      Kotlin module: usage stats, tracking service, accessibility, widgets
prototype/                  HTML prototype and the botanical canvas engine
landing/                    static site for still.manyby.one
playstore/                  Play Store listing copy and graphics
```

## Building from source

still. is Android-only. Because it includes native code, it does not run in Expo Go; you need a development build.

Requirements: Node 20+, a recent Android SDK (Android Studio), and an Android device or emulator.

```bash
git clone https://github.com/zameel7/still.git
cd still
npm install

npx expo run:android   # generates android/, builds and installs a dev build
npx expo start         # later runs: start Metro for the installed dev build
```

Checks before sending a change:

```bash
npx tsc --noEmit
npx expo lint
```

Release builds are made with [EAS Build](https://docs.expo.dev/build/introduction/) (`eas.json`). To build your own signed APK or AAB you'll need your own EAS account and signing key.

## Contributing

Issues and pull requests are welcome. Please keep the spirit of the app: calm, honest, on-device. Changes that add network access, analytics, accounts or blocking/guilt mechanics are unlikely to be merged.

## License

[GPL-3.0](LICENSE). You can use, study, change and share still. If you distribute a modified version, it must also be open source under the GPL.

The still. name and logo identify this project. If you publish a fork, please give it a different name and icon so people don't confuse it with the original.
