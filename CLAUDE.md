# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A personal, single-page web app (Vietnamese UI): rate each day 1–5 by tapping/dragging a vertical bar, see the weekly average, read a static fat-loss guide ("Cẩm nang"). Plain HTML/CSS/JS — no build step, no runtime dependencies, no backend, no linter. The plan is to turn it into a PWA installed on the owner's iPhone home screen (not a native app).

## Commands

```bash
python3 -m http.server 8000                    # then open http://localhost:8000 (file:// won't work: app.js is an ES module)
npm test                                       # node --test, Node ≥ 18, no packages to install
node --test --test-name-pattern="newer" test/  # run matching tests only
```

Tests cover only `data.js` (pure functions). UI changes have to be checked in a browser, at a phone-sized viewport (~375×550) because the main interaction is touch drag on the bars. Deployment is GitHub Pages from `main`, root folder, and the repo is public: pushing to `main` publishes the site.

## Language and conventions

- UI text, code comments, README/ROADMAP and commit messages are in Vietnamese. Commits: one-line Vietnamese summary, optional bullet body.
- `index.html` holds both views and all static content (the guide is hand-written HTML in `#view-cam-nang`). `app.js` is an ES module (`<script type="module">`) that queries the DOM at top level; `data.js` must stay DOM-free so Node can test it.

## Architecture (app.js)

- **State:** module-level `data` (persisted ratings) and `ui` (current view, Monday of the week shown, cached `todayKey`). `blocked` is true when stored data was written by a newer app version (see Data).
- **Views/routing:** `location.hash` (`#tuan`, `#cam-nang`) → `hashchange` → `show(view)`. `VIEWS` must match element ids `view-<name>` and `tab-<name>`. No element id equals a hash name, which is why hash changes don't scroll the page; keep it that way.
- **Rendering:** `renderWeek()` rebuilds the 7 bars and labels via `innerHTML`; rating changes call `paintDay(key)` + `renderSummary()` instead, so keyboard focus stays on the bar. Don't rebuild the board on a rating change.
- **Input:** pointer events on `#tracks` (`levelAt` maps the Y position to 0–5; 0 = delete). A rating is set on `pointerdown` and saved on `pointerup`; `pointercancel` restores the value from before the drag. While a finger is down, `#bubble` shows the value above it. Right-click/Ctrl+click and modified keys (Alt/Ctrl/Cmd) are ignored.
- **(i) sheet:** `#info` is a `<dialog>` opened with `showModal()` and styled as a bottom sheet. The browser provides the backdrop (which also stops taps reaching the bars), Esc, focus trapping and focus return. A click whose target is the `<dialog>` itself means the backdrop, so the content must stay inside `.sheet-body`.
- **8-week trend:** `renderTrend()` runs from `renderSummary()`, so it updates live while dragging. The window ends at the current week, or at the viewed week when that is older than 8 weeks; the scale is fixed at 0–5. Bar heights are set via the CSS custom property `--f` through CSSOM, because the CSP has no `'unsafe-inline'`: never put `style="…"` in HTML or templates.
- **Notifications:** all user feedback goes through `notify(msg, { ms, undo })` into `#toast`, which sits outside both views so it is visible on every tab. Every tap/drag that changes a score offers "Hoàn tác" (undo) for exactly that one gesture; keyboard changes don't (they are deliberate and screen readers already announce the slider value).
- **Backup:** on touch devices export uses `navigator.share` with a `File` (iOS home-screen apps can't reliably download blobs), otherwise an `<a download>` blob link. Import goes through `parseData` and `window.confirm`.
- **Dates:** local time only (never UTC/`toISOString`). Day keys are `YYYY-MM-DD`, built by `keyOf()` and compared as strings. Weeks start on Monday (`mondayOf`). Future days can't be rated and are excluded from stats.

## Data (data.js)

- `localStorage['giam-mo-bung:v2']` = `{ version: 1, days: { "YYYY-MM-DD": 1..5 } }`; an unrated day has no key. Changing `STORE_KEY` silently orphans existing data.
- `parseData()` is the single gate for both stored data and imported backups. It returns `ok` (migrated to `DATA_VERSION`, **unknown top-level fields preserved**), `newer` (written by a newer app version: the app goes read-only, `save()` refuses, export writes the raw stored string), or `invalid` (stored copy is moved to `giam-mo-bung:v2:hong-<timestamp>` and the app starts empty).
- To change the shape (e.g. ROADMAP's per-day notes): bump `DATA_VERSION` and add `MIGRATIONS[oldVersion]`. A test fails if a migration step is missing. Prefer adding new top-level fields (e.g. `notes`) over changing `days`, so old backups keep importing. Preserving unknown fields matters because a PWA can briefly run cached old code against data written by new code.

## Security constraints

- `index.html` has a CSP meta tag: `script-src 'self'` (no inline scripts or `on*` attributes), `style-src` without `'unsafe-inline'` (no `style=` attributes or `<style>` blocks; setting `el.style` from JS is fine), `connect-src 'none'` (any network feature, e.g. the AI idea in ROADMAP, must widen it), fonts only from Google Fonts.
- `innerHTML` templates interpolate only values generated from dates/constants; imported JSON is untrusted, so never render its contents through `innerHTML`.
- Never commit API keys (public repo); ROADMAP expects a user-supplied key stored on the device.

## Docs

- `ROADMAP.md`: planned features (iPhone app, daily notes, AI scoring, Apple Health), none implemented yet.
- `docs/code-review-2026-12-06.md`: review snapshot ranked by severity. Since then H1, M2, M3, L1, L2, L5, L8, L9, N1 and most of L10 (the hidden date input still has `aria-hidden`) have been addressed; the rest (multi-tab sync M1, PWA manifest/service worker L7, etc.) are still open.
