# CLAUDE.md

Guidance for Claude Code when working in this repo.

## What this is

**Edmund** — Brock's personal AI-powered field-ops & sales platform for managing a Milwaukee Tools territory in Australia. It's a local-first, offline-capable Progressive Web App. Single user, installed to a phone/desktop home screen.

Entry point: `home.html` (per `manifest.json` `start_url`).

## What it is NOT

- Not a React/Vue/Svelte app — vanilla HTML/CSS/JS only
- No bundler, no transpiler, no TypeScript
- No `npm run build`, no `npm test`, no linter, no formatter — none configured
- Not a multi-user web service — single-user, runs from static files

Do not introduce a framework, build step, or transpilation without explicit user approval.

## Architecture

### Page-as-module pattern
Every screen is a single self-contained `*.html` file at the repo root with inline `<style>` and `<script>`. Navigation is plain `<a href="other.html">`. There is no router, no shared layout, no component library. CSS custom properties (`--bg`, `--surface`, `--text`, `--milwaukee` `#e8243c`, `--jw`, `--personal`, `--elevated`, `--training`, `--brainstorm`, `--radius`, …) are duplicated per page — that is the convention; do not "DRY" them into a shared file.

Font: `Inter` from Google Fonts. Theme: dark, `#111113` background, `#0f1117` PWA chrome.

### Directory layout
- **Repo root** — ~30 HTML pages (each a screen), `manifest.json`, `sw.js`, icons
- **`/data/`** — JSON stores fetched at runtime
  - `edmund-sync.json` — shape: `{ _meta: { exportedAt, device, version }, edmundItems: [{ id, type, text, category, date, note, done, created }] }`
  - `sales_cycle_data.json` — account/pipeline records
- **`/scripts/`** — separate Node.js project (own `package.json`) for Salesforce/Playwright automation. Deps: `jsforce`, `playwright`, `better-sqlite3`, `xlsx`, `docx`, `adm-zip`
- **`/utils/`** — `generate_icon.html` (PWA icon generator), `SmartWOD_source.jsx` (checked-in source artifact)

### Persistence
- **Browser**: `localStorage` for per-page state; `fetch()` against `/data/*.json` for seed data; service worker cache for offline assets
- **Node scripts**: `better-sqlite3` → `edmund_os.db` (gitignored); `sf_session.json` caches Salesforce OAuth (gitignored)

### Service worker (`sw.js`)
Cache-first with network fallback. Two things matter:
- `const CACHE = 'edmund-v1'` — bump this version string to invalidate stale caches
- `const ASSETS = [...]` — explicit list of paths pre-cached on install. **Currently lists only ~17 of the ~30 HTML pages**; pages not in this list won't work fully offline

## Commands

```bash
# Serve the app (any static server works)
python3 -m http.server 8000   # then open http://localhost:8000/home.html

# Node automation scripts
cd scripts
npm install
node sf_login_scout.js        # example — pick the script you need
```

There is no `npm test`, no `npm run build`, no `npm run lint`. Do not invent them.

## Workflow for AI edits

1. **Surgical changes only.** Edit one HTML page. Don't extract shared components, introduce a router, or refactor duplicated CSS variables.
2. **Read before guessing.** Page logic is inline JS — open the file rather than assume structure.
3. **No new dependencies, build tooling, or frameworks** without asking first.
4. **No fabricated commands.** If a test/lint/build doesn't exist, say so — don't invent one.
5. **When adding a file that should work offline**, append it to `ASSETS` in `sw.js` AND bump `CACHE` to `edmund-v2` (etc.).
6. **`/scripts/` is its own Node project** — `cd scripts && npm install` before running anything there.
7. **Confirm before destructive ops** that touch `edmund_os.db`, `sf_session.json`, or live Salesforce data.
8. **Match existing style** — inline `<style>`/`<script>`, kebab-case file names, the existing CSS variable palette.

## Gotchas

- **`sw.js` ASSETS list is incomplete and manual.** Adding a new HTML page does not auto-cache it; you must edit `sw.js` and bump `CACHE`.
- **Real customer data lives in HTML and `/data/*.json`** — names, phone numbers, emails. Never paste repo contents into third-party tools (pastebins, public diagram renderers, etc.).
- **Hardcoded Windows paths** appear in some `/scripts/` files (e.g. `C:\Users\brock\…`). Flag them rather than silently rewriting.
- **Gitignored runtime files**: `node_modules/`, `edmund_os.db`, `sf_session.json`, `*.pdf`, `.DS_Store`, `Thumbs.db`. Don't commit these or recreate them by hand.
- **No `.env` support.** Configuration is inline. Introducing dotenv requires user buy-in.
- **`home_backup.html`** exists alongside `home.html` — treat it as an intentional backup, not dead code, unless told otherwise.
- **Single-commit `master`** — feature branches (e.g. `claude/add-remote-config-*`) are the normal workflow; don't squash-rewrite `master` history.
