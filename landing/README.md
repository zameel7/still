# still. — landing page

Static site for **https://still.zameel7.me**. No build step, no dependencies:
`index.html`, `styles.css`, `app.js`, `og-image.png`, `assets/`, `CNAME`.

Preview locally: `npx serve landing` (or any static server) and open the printed URL.

## Deploy (pick one host)

Publish the `landing/` folder as the site root.

| Host | Project setup | DNS record at the `zameel7.me` DNS provider |
| --- | --- | --- |
| Cloudflare Pages | Create a Pages project → upload `landing/` (or connect the repo, build command empty, output dir `landing`). Add custom domain `still.zameel7.me`. | `CNAME  still  →  <project>.pages.dev` (automatic if `zameel7.me` is on Cloudflare) |
| GitHub Pages | Push `landing/` contents to the publishing branch/folder; Settings → Pages → custom domain `still.zameel7.me`, enable *Enforce HTTPS*. `CNAME` file is already included. | `CNAME  still  →  <github-username>.github.io` |
| Vercel | `vercel deploy landing --prod`, then add domain `still.zameel7.me`. | `CNAME  still  →  cname.vercel-dns.com` |
| Netlify | Drag-and-drop `landing/` or `netlify deploy --dir landing --prod`; add domain `still.zameel7.me`. | `CNAME  still  →  <site>.netlify.app` |

Only one `CNAME` record for `still` may exist. Leave TTL on auto; HTTPS certificates are issued by the host once DNS resolves.

## Notes

- Open Graph / Twitter tags use absolute URLs on `https://still.zameel7.me/`; `og-image.png` (1200×630) lives at the site root (a copy also sits in `assets/`).
- Theme: dark by default; the toggle stores the choice in `localStorage` (`still-theme`).
- Fonts load from Google Fonts (Manrope, DM Sans). No analytics, no cookies.
- Logo sources live in `../assets/` (`logo.svg`, `logo-mark.svg`, `favicon.svg`); copies used by the site are in `landing/assets/`.
