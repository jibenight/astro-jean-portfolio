# AGENTS.md

Guidance for AI coding agents working in this repository. This is the single source of truth: `CLAUDE.md` only imports this file.

## Production safety

- **Never commit to `main`, push it, or deploy without Jean's explicit go-ahead.**
- **Treat every push to `main` as a production deployment.** The Worker is connected to this repository through Cloudflare Workers Builds (see "Deployment"), which publishes `main` without waiting for GitHub Actions.
- `npm run deploy:cloudflare` deploys the local working tree, including uncommitted changes. Check `git status` first.
- For manual deployments, always use `npm run deploy:cloudflare`, never `wrangler deploy` directly: it runs `check:turnstile`, which blocks the deployment if the build has no Turnstile site key (the contact form would then reject every message).
- To check the Worker config without deploying, use `npm run check:cloudflare` (dry run).
- Sveltia CMS (`/admin/`) commits to `main` when used in production. Fetch before assuming the local branch is up to date, and before deploying.

## Commands

Requires Node.js >= 22.23.4. `.node-version` sets the version used by GitHub Actions and Cloudflare.

```bash
npm run dev             # Astro dev server on http://localhost:4321
npm run api             # Express contact API on port 3001 (needs .env)
npm run dev:cloudflare  # Build, then run the Cloudflare Worker locally (needs .dev.vars)
npm run build           # Build static site to /dist
npm run preview         # Preview the build

npm run validate        # check + lint + format:check + API/Worker tests + build + Cloudflare dry run
npm run check           # Astro and TypeScript checks
npm run lint            # ESLint
npm run format          # Prettier (writes files)
npm run test:api        # Express API tests
npm run test:worker     # Worker and shared contact logic tests
npm run test:e2e        # Playwright + axe (starts the dev server itself)
npm run cv              # Regenerate public/CV-Jean-Nguyen.pdf from scripts/cv/cv.html
```

To test the contact form in development, run `npm run dev` and `npm run api` together.

Before calling a change done, run `npm run validate`. Also run `npm run test:e2e` for changes to UI, navigation or copy: `tests/site.spec.ts` asserts on French text and accessibility. CI runs both on pull requests and on pushes to `main`.

## Architecture

Portfolio site built with **Astro 7** (static output), in vanilla CSS and JavaScript (no UI framework or CSS library).

### Pages

- `src/pages/index.astro`: main page, with the panel navigation
- `src/pages/projets/[slug].astro`: one static case-study page per portfolio entry
- `src/pages/design-system.astro`: living reference for tokens and UI components
- `src/pages/mentions-legales.astro`, `404.astro`, `sitemap.xml.ts`

### Panel navigation (`src/pages/index.astro`)

- Home, About, Portfolio, Skills and Contact are `.panel` wrappers (`#about-wrapper`, etc.). Only one section shows at a time, with slide animations.
- Any element with `data-target="<section>"` opens a section. `window.closeSection(id)` closes it.
- The script also handles URL hashes and browser history, `inert`/`aria-hidden`, focus, the Escape key and `prefers-reduced-motion`. Preserve these when changing navigation.
- Desktop slides in 4 directions. On phones, a hamburger menu and vertical slides are used. "Phone" means `(max-width: 768px), (max-height: 520px)` (portrait or landscape): keep this query identical in `Header.astro`, `Home.astro` and `isSmallScreen()` in `index.astro`.
- On phones the home panel scrolls when its content is taller than the visible area. Check changes to the hero at 390×664 (an iPhone with the browser bars showing), not only at 390×844.

### Styles

- `src/styles/tokens.css`: design tokens (colors, spacing, typography). Use these rather than hardcoded values.
- `src/styles/primitives.css`: shared `.ui-*` classes
- `src/styles/liquid.css`: the "liquid glass" motion shared by every page. Use the `--ease-liquid` / `--ease-liquid-soft` tokens for new animations, `data-reveal` for scroll reveals and `data-liquid` for the pointer halo (the script is in `Layout.astro`). Every animation must stay disabled under `prefers-reduced-motion`. Documented in `/design-system/#mouvement`.
- Panel transitions (`slide-in-*` / `slide-out-*` in `Layout.astro`) must stay shorter than the 800 ms fallback timer in `index.astro`.
- `src/layouts/Layout.astro`: global styles, slide keyframes, SEO metadata, contact popup
- `src/components/ui/`: reusable `Button`, `Badge` and `PanelHeading`

### Contact API: two backends

Both expose `POST /api/contact` and share validation, email content and Turnstile verification through `src/lib/contact.js`. Keep their behavior in sync.

- **Cloudflare Worker** (`worker/index.js`, `wrangler.jsonc`): production. Serves `/dist`, redirects `www`, and sends email through Resend. Setup and rollback: `docs/deploiement-cloudflare.md`.
- **Express** (`server.js`): local development and o2switch fallback (Phusion Passenger). Sends email through Nodemailer/SMTP.

`src/components/Contact.astro` calls `/api/contact` in production builds and `http://localhost:3001/api/contact` in development.

### Portfolio content

- Entries live in `src/content/portfolio/*.md`; the schema is in `src/content.config.ts`. If it changes, update the CMS fields in `public/admin/config.yml` too.
- `src/lib/portfolio.js` loads, sorts and categorizes entries. Without an explicit `category`, it is inferred from `logos`. Featured entries in the `Agents IA` category are listed first in `Portfolio.astro`.
- Images live in `src/assets/images/images_portfolio/`. Entries reference them as `/images/portfolio/<file>`; only the filename is used to find the asset.

### CV

- `scripts/cv/cv.html` is the source of the downloadable CV. After editing it, run `npm run cv` and commit the regenerated `public/CV-Jean-Nguyen.pdf`.
- The CV must fit on one A4 page and must not show a postal address. Keep it consistent with `About.astro`.

### Conventions

- **All UI text is in French.**
- Email addresses are obfuscated with `data-email-user` + `data-email-domain`, then rebuilt by a script in `Layout.astro`. Do not put them in plain text in the markup.
- Use Astro's `<Image>` for content images, with `densities={[1.5, 2]}` where retina variants are needed.

## Deployment

Workers Builds settings (Cloudflare dashboard > Workers > `astro-jean-portfolio` > Settings > Builds):

- Production branch: `main`
- Build command: `npm run validate`
- Deploy command: `npm run check:turnstile && npx wrangler deploy`
- Build variable: `PUBLIC_TURNSTILE_SITE_KEY`
- Preview builds for other branches: disabled

If a check fails, nothing is published and the current version stays online. The Playwright tests only run in GitHub Actions and do not block the deployment.

The GitHub Actions deployments (`deploy-cloudflare.yml`, and `deploy.yml` for o2switch) are manual only.

`account_id` in `wrangler.jsonc` pins the Cloudflare account that hosts the site. If Wrangler reports an authentication error, check the logged-in account with `npx wrangler whoami` rather than changing the ID.

## Environment variables

- `.env` (from `.env.example`): SMTP, CORS and port settings for Express, plus `PUBLIC_TURNSTILE_SITE_KEY`, which is read at build time
- `.dev.vars` (from `.dev.vars.example`): local Worker secrets (`RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`)
- Production Worker secrets are stored in Cloudflare. Never commit secrets.
