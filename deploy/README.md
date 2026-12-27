# Deploy notes — Freebuff Sites

Wildkin is hosted as a static site on **Freebuff Sites** (preview environment).

| Item | Value |
| --- | --- |
| Site name | Wildkin |
| Site ID | `d9dc1673-8da2-4978-b27b-b9a91cd6cb01` |
| Published preview URL | <https://wildkin-d17iwz-preview.freebuff.site> |
| Manifest | `freebuff-site.json` (project root) |
| Worker module | `deploy/worker.mjs` |
| Static assets | `dist/` (output of `npm run build`) |
| Production environment | not deployed |

The preview environment is public and counts as the playable link in the README. The production environment of the same site is not deployed.

## How it works

- `freebuff-site.json` names `deploy/worker.mjs` as the `esm` entry module and `dist/` as the static assets directory, with `spa: true` so client-side routes fall back to `index.html`.
- The worker sends every request to `env.ASSETS.fetch(request)`. This serves `index.html`, hashed JS/CSS, fonts, icons, `manifest.webmanifest`, the build-generated `sw.js`, and `og-image.jpg`.
- The service worker and installable PWA work on this host because the site is served over HTTPS.
- `index.html` has Open Graph and Twitter card tags that point at the preview URL and `/og-image.jpg`.

## Redeploying after a change

1. Build the app: `npm run build` (this also regenerates `dist/sw.js` with a new cache version).
2. Deploy the manifest to the **preview** environment with the Sites tool, using a new request ID each time.
3. Confirm the environment shows `published: true` (use `set_published` for the preview environment if it is not published).
4. Check the live URL: load the title screen, start a run, and confirm the browser registers `/sw.js`.

Never commit secrets here. The site needs none: all game data stays in the browser's `localStorage`.
