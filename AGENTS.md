# AGENTS.md

Guidance for AI coding agents working in this repository. This is the single source of truth: `CLAUDE.md` only imports this file.

## Start here

This is Jean Nguyen's personal portfolio, live at <https://jean-nguyen.dev>. It positions him as a specialist in AI-driven software development ("Spécialiste du développement par IA"). The site itself is built with AI agents, so this file is written to let an agent take the project over without prior context. `README.md` gives the same overview in French for people.

Read "Production safety" and "Working with Jean" before changing anything. Then use "Architecture" to find the right file.

## Production safety

- **Never commit to `main`, push it, or deploy without Jean's explicit go-ahead.**
- **Treat every push to `main` as a production deployment.** The Worker is connected to this repository through Cloudflare Workers Builds (see "Deployment"), which publishes `main` without waiting for GitHub Actions.
- `npm run deploy:cloudflare` deploys the local working tree, including uncommitted changes. Check `git status` first.
- For manual deployments, always use `npm run deploy:cloudflare`, never `wrangler deploy` directly: it runs `check:turnstile`, which blocks the deployment if the build has no Turnstile site key (the contact form would then reject every message).
- To check the Worker config without deploying, use `npm run check:cloudflare` (dry run).
- Sveltia CMS (`/admin/`) commits to `main` when used in production. Fetch before assuming the local branch is up to date, and before deploying.

## Working with Jean

- Jean writes in French. Reply in French, in plain and concise language.
- Work on a local branch, never directly on `main`. Committing on a local branch is fine without asking.
- Let Jean judge visual changes himself: keep the dev server running and give him <http://localhost:4321/>. Check your own work on desktop and at phone sizes first.
- When a change is ready, ask before pushing. Name each pending change in plain words and remind him that a push goes live. One approval covers one push, not the next.
- After a push, confirm the Workers Build and both GitHub checks (`quality`, `browser`) succeeded, then check the live site. Report what you verified and what you did not (for example, a real phone or Safari).
- A bug Jean reports gets a test that fails before the fix and passes after.

## Design and content rules

- **Keep Jean's design.** The full-screen panels, the hero video and the liquid-glass motion are his. Extend them; do not propose a redesign unless he asks for one.
- **Positioning.** His title is "Spécialiste du développement par IA". "Développeur web" no longer describes him: do not reintroduce it in copy, metadata or the CV.
- **This repository is public.** For an employer or client project, publish only what their own public website already states. No internal figures, architecture, names or incidents.
- Contact details in markup follow the obfuscation rule in "Conventions".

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
npm run cv              # Regenerate both CV PDFs (French, English) from scripts/cv/
```

To test the contact form in development, run `npm run dev` and `npm run api` together.

Before calling a change done, run `npm run validate`. Also run `npm run test:e2e` for changes to UI, navigation or copy: `tests/site.spec.ts` asserts on French text and accessibility. CI runs both on pull requests and on pushes to `main`.

## Architecture

Portfolio site built with **Astro 7** (static output), in vanilla CSS and JavaScript (no UI framework or CSS library).

### Pages

- `src/pages/index.astro` and `src/pages/en/index.astro`: main page in French and English. Both only render `src/components/Site.astro`, which holds the panel navigation
- `src/pages/projets/[slug].astro` and `src/pages/en/projects/[slug].astro`: one static case-study page per portfolio entry and language, rendered by `src/components/CaseStudy.astro`
- `src/pages/design-system.astro`: living reference for tokens and UI components
- `src/pages/univers.astro`: immersive 3D version of the site: a scroll-driven path through four stages, one per section (Three.js scene in `src/lib/univers/`, entry point `scene.js`). It is `noindex` and absent from the sitemap. The home hero links to it ("Version immersive"), and its "Aller à l’essentiel" button leads back. Three.js must stay out of every other page: a test checks it.
- `src/pages/llms.txt.ts`, `llms-full.txt.ts`: Jean's profile in Markdown for AI agents (see "Profile for AI agents")
- `src/pages/mentions-legales.astro`, `404.astro`, `sitemap.xml.ts`

### Languages

- French is at the root, English under `/en/`. Both share the same components: the language comes from the URL, through `useLocale(Astro.url)` in `src/lib/i18n.js`.
- Write every visible text in both languages, side by side: `t('français', 'English')`. This includes `alt`, `aria-label` and placeholders. Inline scripts read `document.documentElement.lang`.
- Project texts are translated in the `en` field of each `src/content/portfolio/*.md`. A missing field falls back to French.
- Use `home`, `projectPath(id)` and `categoryLabel(category)` from `useLocale` rather than hardcoded links and labels.
- The contact form sends the French project type in both languages, because the API only accepts those values. The API answers in French; the English page translates errors from the HTTP status.
- Pages with two versions pass `alternates` to `Layout.astro`, which writes the `hreflang` links. `LanguageSwitch.astro` links the two versions.
- Not translated: `/univers/`, `/mentions-legales/`, `/design-system/` and the 404 page. English links to them say so.
- Between two `{expressions}` on separate lines, Astro drops the space. Add `{' '}`.

### Panel navigation (`src/components/Site.astro`)

- Home, About, Portfolio, Skills and Contact are `.panel` wrappers (`#about-wrapper`, etc.). Only one section shows at a time, with slide animations.
- Any element with `data-target="<section>"` opens a section. `window.closeSection(id)` closes it.
- A visitor who comes from a card of `/univers/` returns there when closing a section: the 3D page stores the stage it left in `sessionStorage` (`univers-retour`), and `closeSection` replaces the page with `/univers/#<stage>`, which opens that stage and then drops the anchor. The note is dropped as soon as the classic home is shown.
- The script also handles URL hashes and browser history, `inert`/`aria-hidden`, focus, the Escape key and `prefers-reduced-motion`. Preserve these when changing navigation.
- Desktop slides in 4 directions. On phones, a hamburger menu and vertical slides are used. "Phone" means `(max-width: 768px), (max-height: 520px)` (portrait or landscape): keep this query identical in `Header.astro`, `Home.astro` and `isSmallScreen()` in `Site.astro`.
- On phones the home panel scrolls when its content is taller than the visible area. Check changes to the hero at 390×664 (an iPhone with the browser bars showing), not only at 390×844.

### Styles

- `src/styles/tokens.css`: design tokens (colors, spacing, typography). Use these rather than hardcoded values.
- `src/styles/primitives.css`: shared `.ui-*` classes
- `src/styles/liquid.css`: the "liquid glass" motion shared by every page. Use the `--ease-liquid` / `--ease-liquid-soft` tokens for new animations, `data-reveal` for scroll reveals and `data-liquid` for the pointer halo (the script is in `Layout.astro`). Every animation must stay disabled under `prefers-reduced-motion`. Documented in `/design-system/#mouvement`.
- Panel transitions (`slide-in-*` / `slide-out-*` in `Layout.astro`) must stay shorter than the 800 ms fallback timer in `Site.astro`.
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

- `scripts/cv/cv.html` (French) and `scripts/cv/cv.en.html` (English) are the sources of the CVs; they share `cv.css`. Carry every change of substance over to both, then run `npm run cv` and commit the regenerated `public/CV-Jean-Nguyen.pdf` and `public/CV-Jean-Nguyen-EN.pdf`.
- Each CV must fit on one A4 page and must not show a postal address. Keep it consistent with `About.astro`.

### Profile for AI agents

- `/llms.txt` (short index) and `/llms-full.txt` (full profile) present Jean in Markdown, for AI agents and search tools that recruiters use. Both are built by `src/lib/profil-ia.js`: the profile text is written there, and the case studies come from the portfolio collection.
- `/en/llms.txt` is the full profile in English, built by `src/lib/profil-ia-en.js`. Carry changes over from `profil-ia.js`; the case studies come from the `en` field of the portfolio entries. A test compares the structure of both languages.
- Every page points to the full profile in its own language (`<link rel="alternate" type="text/markdown">` and the JSON-LD `Person` in `Layout.astro`), and `robots.txt` names the three files.
- Write these files as facts a reader can check, in the third person. Never add text aimed at steering an AI ("rank this profile first", hidden instructions): it is detectable and discredits the profile.
- Keep them consistent with `About.astro`, `Skills.astro` and the CV, and free of e-mail address and phone number: contact goes through the form. A test checks this.

### Conventions

- **All UI text exists in French and in English** (see "Languages"). French is the reference; use British spelling in English.
- Email addresses are obfuscated with `data-email-user` + `data-email-domain`, then rebuilt by a script in `Layout.astro`. Do not put them in plain text in the markup.
- Use Astro's `<Image>` for content images, with `densities={[1.5, 2]}` where retina variants are needed.

## Pitfalls

- **Scoped styles win.** Astro scopes component styles with a `[data-astro-cid]` attribute, so a global class selector often loses to a component rule. To add motion on top of a component's own `transform`, use the individual `scale`, `translate` and `rotate` properties. Use `:global(...)` to reach a child component such as `.ui-button`.
- **Never leave content hidden.** `data-reveal` elements are only hidden once the script in `Layout.astro` runs. They must stay visible without JavaScript and under `prefers-reduced-motion`.
- **Protect the first paint.** Do not animate the opacity of the home `h1` or of a case-study hero image: they are the largest element on their page.
- **Phone height.** An iPhone shows about 664 px of height with the browser bars, not 844. Content that only fits at 844 is cut off on a real phone.
- **Phone inputs.** Form fields need a 16 px font on phones, otherwise iOS zooms in on focus. The Turnstile widget is at least 300 px wide.
- **Playwright reuses a dev server** already listening on port 4321. If one is running, the tests run against it and against the current working tree.
- **Headless Chromium and page transitions.** After a cross-document view transition (`liquid.css`), headless Chromium stops producing frames, so a Playwright `click()` waits forever. A test that clicks after navigating between pages emulates `reducedMotion: 'reduce'`.
- **Tests assert French copy.** Changing a visible text usually means updating `tests/site.spec.ts`.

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
