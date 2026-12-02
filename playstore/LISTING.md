# Google Play listing — still.

Copy-paste values for Play Console. Character limits noted; counts checked.

## App details

| Field | Value |
| --- | --- |
| Package name | `me.zameel7.still` (permanent once the first AAB is uploaded) |
| App name (≤30) | `still. — Screen Time Tree` |
| Default language | English (United States) – en-US |
| App or game | App |
| Free or paid | Free |
| Category | Productivity |
| Tags | Digital wellbeing, Habit tracker, Focus |
| Website | `https://still.zameel7.me` |
| Privacy policy | `https://still.zameel7.me/privacy.html` |
| Contact email | a support address you're happy to show publicly |

## Short description (≤80)

```
A living tree that sheds a leaf for every 15 minutes you spend on social apps.
```

## Full description (≤4000)

```
Your day has 96 leaves.

still. turns today into a living tree. Each leaf is 15 minutes of your day. Every 15 minutes you spend on the social apps you choose, one leaf quietly lets go. At midnight the tree is full again.

No blocking. No lectures. No streaks to protect. Just a calm, honest picture of where your day went, so you can decide what to do with the rest of it.

🌱 PLANT YOUR TREE
Setup is a short story, not a sign-up form. Tell still. the year you were born, when you got your first phone and when you opened your first social account. A seed drops into the soil, gets watered, and grows into your tree.

📱 PICK THE APPS THAT COUNT
Instagram, YouTube, TikTok, Facebook, Snapchat, Reddit, LinkedIn, WhatsApp and more. Only the apps you select take leaves from your tree. Messaging your family doesn't have to count if you don't want it to.

🍂 WATCH YOUR DAY
The Today screen shows a live timer, the leaves still on your branches and how much of the day is left. As time on social builds up, leaves turn gold and fall to the ground.

⚪ REELS & SHORTS PILL (OPTIONAL)
A small pill wraps around your phone's front camera and ticks +1 for every Reel or Short you swipe past, in Instagram Reels, YouTube Shorts, Facebook Reels and TikTok. You notice the count while it's happening, not hours later. It's a count, nothing more, and you can switch it off anytime.

🏡 HOME-SCREEN WIDGETS
Keep your tree one glance away. Choose the detailed 4×2 widget with time today, leaves left and your Reels and Shorts count, or the compact 2×2 version.

📊 WEEKLY INSIGHTS
Seven days side by side. See which days kept their leaves, your daily average, and which apps took the most time.

⏳ THE LONG VIEW
From your birth year and your first social account, still. estimates how much of your life has gone to social media so far. It's a number to sit with, not a score.

🌗 CALM BY DESIGN
A soft botanical look in dark and light themes, gentle animations, and no guilt trips.

🔒 PRIVATE BY DESIGN
• 100% on-device. Your data is stored only on your phone.
• No account, no login, no email.
• No ads, no analytics, no trackers, no servers.
• Open source: read every line at github.com/zameel7/still

HOW STILL. USES PERMISSIONS
• Usage access: reads the daily time Android's Digital Wellbeing already records for the apps you choose. Read locally, never uploaded.
• Accessibility service (optional): only used to count Reels and Shorts swipes in the video apps you choose. It reads scroll events and a few short on-screen labels, like a creator name, in memory to tell videos apart. It never reads messages, passwords or typing, and nothing is stored or sent.
• Display over other apps (optional): only used to show the small camera-dot pill.
You can turn the optional features off at any time in still.'s settings or in Android Settings.

Keep a few more leaves today.
```

## Release notes (first release, ≤500)

```
Hello from still. 🌱
• A living 96-leaf tree for your day
• Pick which social apps count
• Optional Reels & Shorts pill around your camera
• 4×2 and 2×2 home-screen widgets
• Weekly insights and a lifetime view
• 100% on-device, no account, open source
```

## Graphics

| Asset | File |
| --- | --- |
| App icon 512×512 | `icon-512.png` |
| Feature graphic 1024×500 | `feature-graphic-1024x500.png` |
| Phone screenshots (8) | `previews/01-*.png` … `08-*.png` |

## App content (Policy → App content)

| Section | Answer |
| --- | --- |
| Privacy policy | `https://still.zameel7.me/privacy.html` |
| Ads | No, the app does not contain ads |
| App access | All functionality available without special access (no login) |
| Content rating | IARC questionnaire: category Utility/Productivity; answer No to violence, sexual content, language, controlled substances, gambling; No user interaction/sharing; No location sharing; No purchases. Expected: Everyone / PEGI 3 |
| Target audience | 18+ (or 13+). Do not select under-13 groups (triggers Families policy) |
| News app | No |
| COVID-19 contact tracing | No |
| Accessibility form | Usage: App functionality only. Collect/share personal or sensitive data via Accessibility: No (processed in memory on device, never transmitted). |
| Data safety | Collects: No. Shares: No. (Data processed only on device does not count as "collected".) Encrypted in transit: N/A. Deletion request: N/A, no data leaves the device |
| Government app | No |
| Financial features | None |
| Health apps | None (do not declare as a health app) |

### Accessibility API declaration (required)

The service is not an accessibility tool (`isAccessibilityTool` false), so Play needs:

1. **In-app prominent disclosure** shown before sending the user to Accessibility settings, with an explicit accept button.
2. **Declaration form text:**
   > still. uses the AccessibilityService API only to count the short-form videos (Instagram Reels, YouTube Shorts, Facebook Reels, TikTok) the user swipes past, so it can show an optional +1 counter around the front camera and in daily totals. The service notes which app is in the foreground so counting only happens inside apps the user has chosen. Inside those apps it reads scroll events and a few short on-screen labels (such as the creator name or caption) in memory, only to tell one video from the next. It never reads messages, passwords, form fields or keystrokes. Nothing is stored except the daily count, and nothing is sent off the device. The feature is optional, off until the user enables it after an in-app disclosure, and can be turned off anytime.
3. **Video** (YouTube unlisted link): show the disclosure screen, granting the permission in Settings, then the pill ticking +1 while swiping Reels.

### Foreground service declaration (`specialUse`)

> still. runs a foreground service while tracking is on, to keep the live tree, timer and home-screen widgets in sync with on-device screen time throughout the day, and to show the optional camera-dot pill. The persistent notification lets the user stop tracking at any time.

Attach a short video showing the notification and the tree/widget updating.

### Other permissions
- `PACKAGE_USAGE_STATS`: no form; justified by the app's core digital-wellbeing purpose (explain in the description, done above).
- `SYSTEM_ALERT_WINDOW`: no form.
- `POST_NOTIFICATIONS`: no form.

## Release checklist
1. `bunx eas-cli build -p android --profile production` → AAB (or `npx eas-cli@latest …`).
2. Opt in to Play App Signing (default).
3. New personal developer accounts: closed test with ≥12 testers for 14 days before applying for production.
4. Internal testing → Closed testing → Production.
