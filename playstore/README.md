# Play Store Submission Graphics (`still.`)

All graphics in this folder match Google Play Console specifications:

| Asset | File | Dimensions | Notes |
| --- | --- | --- | --- |
| App icon | `icon-512.png` | `512 × 512` PNG | 32-bit padded square icon on `#171b17` |
| Feature graphic | `feature-graphic-1024x500.png` | `1024 × 500` PNG | Sage night hero banner with app previews |
| Phone screenshots (8) | `screenshots/01-*.png` – `08-*.png` | `1080 × 2424` PNG | Real Pixel 10 captures (Dark & Light themes, Today, Camera-Dot Pill, Connected Apps, Widgets, Insights, Lifetime, Onboarding) |

## Store Links & Metadata
- **Privacy Policy URL:** `https://still.zameel7.me/privacy.html`
- **Website / Support URL:** `https://still.zameel7.me`
- **Source Repository:** `https://github.com/zameel7/still`
- **Permissions declared:**
  - `PACKAGE_USAGE_STATS`: Local Digital Wellbeing daily app time breakdown.
  - `SYSTEM_ALERT_WINDOW`: Optional camera-dot pill overlay while social apps are open.
  - `BIND_ACCESSIBILITY_SERVICE` (`StillAccessibilityService`): Optional local swipe counting in connected short-form feeds (Instagram Reels, YouTube Shorts, Facebook Reels, TikTok); no text/form/network collection.
