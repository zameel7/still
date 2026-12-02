# Play Store Submission Graphics (`still.`)

All graphics in this folder match Google Play Console specifications:

| Asset | File | Dimensions | Notes |
| --- | --- | --- | --- |
| App icon | `icon-512.png` | `512 × 512` PNG | 32-bit padded square icon on `#171b17` |
| Feature graphic | `feature-graphic-1024x500.png` | `1024 × 500` PNG | Sage night hero banner with app previews |
| Phone screenshots (8) — **upload these** | `previews/01-*.png` – `08-*.png` | `1080 × 1920` PNG (9:16, no alpha) | Captioned store previews: headline + framed app screen, dark/light to match each screen |
| Raw captures (source only) | `preview-src/raw/01-*.png` – `08-*.png` | `1080 × 2424` PNG | Real Pixel 10 captures. Not for upload: 2.24:1 exceeds Play's 2:1 max aspect |

## Regenerating previews
Edit captions in `preview-src/template.html` (`SLIDES`), then run `./preview-src/render.sh` (headless Chrome, fonts bundled in `preview-src/fonts/`). Notification icons in the status bar are masked automatically.

Full listing copy (name, descriptions, App content answers, declarations): see `LISTING.md`.

## Store Links & Metadata
- **Privacy Policy URL:** `https://still.zameel7.me/privacy.html`
- **Website / Support URL:** `https://still.zameel7.me`
- **Source Repository:** `https://github.com/zameel7/still`
- **Permissions declared:**
  - `PACKAGE_USAGE_STATS`: Local Digital Wellbeing daily app time breakdown.
  - `SYSTEM_ALERT_WINDOW`: Optional camera-dot pill overlay while social apps are open.
  - `BIND_ACCESSIBILITY_SERVICE` (`StillAccessibilityService`): Optional local swipe counting in connected short-form feeds (Instagram Reels, YouTube Shorts, Facebook Reels, TikTok); no text/form/network collection.
