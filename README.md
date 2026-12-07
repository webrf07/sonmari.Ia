# SONMARI — unofficial concept website + admin dashboard

Not affiliated with or authorized by SONMARI. The logo and menu images belong to their owner.

## Run (Node 22.13+, no dependencies)

    ADMIN_PASSWORD='choose-12+-characters' npm run admin -- you@example.com
    npm run seed      # optional DEMO DATA
    npm start         # http://localhost:3000  and  /admin/login
    npm test
    npm run backup    # copy of the database in data/backups

Password reset: run `npm run admin` again with the same email.

## Demo vs production

Default is DEMO: public reservations are validated and **not stored**.
`APP_MODE=production` stores them as PENDING and sets Secure cookies (HTTPS required).
Only enable it with the restaurant owner's authorization, and use a separate `DATA_DIR`
from the demo one so demo records never mix with real customers.
Needs a host with a persistent disk (not serverless). `PORT` and `DATA_DIR` are configurable.

## Differences from the brief (not done yet)

- Stack: plain Node + SQLite + HTML/CSS/JS. Not Next.js, React, TypeScript, Tailwind.
- Animations are CSS/browser APIs. No GSAP, ScrollTrigger, Lenis, Motion, Three.js; no magnetic buttons, cursor effect or loading screen.
- No Figma designs, no generated Higgsfield imagery, no video background.
- Date and time pickers are the browser's own; guest and table counts are drop-downs.
- Self-service password reset by email and email notifications need an email provider.
- Backups are manual (schedule `npm run backup`).
- Image optimization: resize to 2000px in the browser only; replaced files are not deleted from storage.
- Restaurant name and logo are not editable throughout the site; the name field is stored only.
- Menu items start empty; the supplied menu images are the source of truth.
- Address, telephone and opening hours are empty until verified.
- Japanese and Korean text should be reviewed by a native speaker.
- Behind a reverse proxy, rate limits are shared by all visitors.

## GitHub Pages demo (static)

`npm run build:pages` writes `dist/` (public site only; no admin, no backend).
The workflow `.github/workflows/pages.yml` publishes it on every push to `main`.
Required once: Settings → Pages → Build and deployment → Source: **GitHub Actions**.
The reservation form is validated in the browser; nothing is sent or stored.
Demo content lives in `demo/`; admin edits do not change the Pages site.

## Audit notes

- `dist/` is committed so the demo also loads if Pages publishes the branch (root `index.html` redirects to `dist/`).
  After changing `public/`, `demo/` or `server/validate.js`, run `npm run build:pages` and commit.
- Production needs `APP_MODE=production`, `DATA_DIR` (persistent disk) and HTTPS. Set the restaurant time zone in
  Settings (default UTC). Behind one reverse proxy set `TRUST_PROXY=1` so rate limits are per visitor.
- Restore a backup: stop the server, delete `sonmari.db-wal` and `sonmari.db-shm`, copy the backup over
  `DATA_DIR/sonmari.db`, start again. Uploaded images are in `DATA_DIR/uploads`; back them up separately.
- Browser check: `node test/browser.mjs` (requires Playwright).

## Redesign notes (December 2026)

- Hero: raymarched WebGL scene (`public/hero3d.js`, no libraries). Static frame for reduced motion / weak devices; CSS gradient if WebGL is missing.
- Menu: 125 dishes transcribed from the three photographed menus (`server/menu-data.js`, photos kept in `reference/`).
  Prices are as printed; the owner must confirm every item once. Japanese/Korean dish names and descriptions were not
  invented; they fall back to English until entered in Admin → Menu. Category labels in ja/ko only where printed on the menu.
  `npm run seed:menu` loads them once into a new database (`-- --force` replaces all dishes). Homepage "signature dishes" are an editorial pick, editable in Admin.
- Gallery section stays hidden until real images are published.
- Production serves the admin at the domain root (`/admin`); it is not designed for a sub-path.
- Not done: GSAP/ScrollTrigger/Three.js (packages could not be installed), generated imagery, 3D food models, available-seating-options setting.

## Sakura-reference layout (December 2026)

Layout follows the supplied reference (header, hero, 4 features, story, 6 menu highlights, reservation banner, 5-column footer) with SONMARI branding.
No photographs exist in the repository: the hero shows the real-time WebGL scene, other photo areas show designed panels.
Add real photos in Admin → Settings → Page photographs (hero, restaurant interior, reservation banner) and dish photos in Admin → Menu.
The full menu opens inline from "View full menu" (no popup). The newsletter box is not connected to anything and says so.
