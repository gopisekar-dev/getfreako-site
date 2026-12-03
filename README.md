# getfreako.com

Static site for Freako, served by GitHub Pages from `docs/`.

- `docs/` is the published site (landing `/`, example story `/gopi/`, `/privacy/`, `/terms/`, `404.html`, SEO files).
- `tools/build.py` regenerates `docs/` pages and `docs/js/quiz.js` from `tools/freako-page.html` (the merged story page + quiz) and `tools/templates/`. Settings (endpoint, GA ID, contact details) are in `tools/config.json`.
- `tools/apps-script.gs` is the Google Apps Script bound to the "Freako beta submissions" Google Sheet. It receives quiz submissions and saves photos to Drive.
- `tools/render-assets.js` renders the favicons and social image (Playwright).

Rebuild: `python3 tools/build.py`

## Deploy
GitHub Pages serves `docs/` on `main` at https://getfreako.com (custom domain via `docs/CNAME`, DNS at Hostinger). Every push to `main` redeploys.
`docs/fitness/` (getfreako.com/fitness/, the Fresh Coach app) is copied in by the `Sync to getfreako.com` workflow in `gopisekar-dev/getfreako-fitness` on every merge there. Don't edit it by hand.
