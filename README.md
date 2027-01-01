# getfreako.com

Static site for Freako, served by GitHub Pages from `docs/`.

- `docs/` is the published site (landing `/`, example story `/gopi/`, `/privacy/`, `/terms/`, `404.html`, SEO files).
- `tools/build.py` regenerates `docs/` pages and `docs/js/quiz.js` from `tools/freako-page.html` (the merged story page + quiz) and `tools/templates/`. Settings (endpoint, GA ID, contact details) are in `tools/config.json`.
- `tools/apps-script.gs` is the Google Apps Script bound to the "Freako beta submissions" Google Sheet. It receives quiz submissions and saves photos to Drive.
- `docs/js/voice.js` is hand-written (not generated): the voice story at `/speak/` (template `tools/templates/speak.html`). It uses the browser's Web Speech API (en-IN, ta-IN, hi-IN), falls back to typing, and posts to the same Apps Script endpoint. Voice rows arrive with Freaks = "Voice story (<language>)", the words in Message, and `source`, `language`, `inputMethod`, `instagram`, `ref` in Raw JSON.
- Referrals: any `?ref=` or `?utm_source=` on first visit is kept in localStorage (`freako-ref`) and sent with quiz and voice submissions.
- `tools/render-assets.js` renders the favicons and social image (Playwright).
- `docs/tools/` (getfreako.com/tools/) is the tool catalogue: one hand-kept `index.html` plus picture sheets in `sheets/`. `build.py` does not generate it, only its sitemap entry. Not to be confused with the `tools/` source folder. Freako's own tools (Life OS, Fresh Coach, Freako Desk, Build planner, Project pipeline) are listed at the top. Each new one gets its own page in `docs/<name>/` and an entry there. Set `PICTURES` to `false` in its script to show icons instead of project pictures.
- `docs/desk/` (getfreako.com/desk/) is Freako Desk, the free website check. Hand-kept: `index.html`, `desk.js` (the `CHECKS` list drives the form and the report) and `desk.css`. No server and no analytics; answers stay in the visitor's browser. `build.py` only writes its sitemap entry.
- `docs/build/` (getfreako.com/build/) is the build planner. Hand-kept: `index.html`, `build.js` (`NEEDS` drives the stack suggestion, `STEPS` the plan) and `build.css`. It also uses `docs/desk/desk.css`, so check both pages after changing that file. No server and no analytics; plans stay in the visitor's browser. `build.py` only writes its sitemap entry.
- `docs/pipeline/` (getfreako.com/pipeline/) is the Project pipeline. Hand-kept: `index.html`, `pipeline.js` (the `S` list holds the stages and checks; keep the ids) and `pipeline.css`. No server and no analytics; projects stay in the visitor's browser, with backup and restore. It reads a plan saved by `docs/build/`. `build.py` only writes its sitemap entry.

- Creator reel pages (e.g. getfreako.com/suryaontherun/): private pages to show a creator the reel we made and ask their OK. Make one with `python3 tools/new_creator_page.py --handle <ig handle> --name <first name> --video <approved reel>`; it writes `docs/<handle>/` (index.html, compressed reel.mp4, poster.jpg) from `tools/creator-page/template.html`. Pages are noindex, not in the sitemap and not linked anywhere. Take one down by deleting its folder.

Rebuild: `python3 tools/build.py`

## Deploy
GitHub Pages serves `docs/` on `main` at https://getfreako.com (custom domain via `docs/CNAME`, DNS at Hostinger). Every push to `main` redeploys.
`docs/fitness/` (getfreako.com/fitness/, the Fresh Coach app) is copied in by the `Sync to getfreako.com` workflow in `gopisekar-dev/getfreako-fitness` on every merge there. Don't edit it by hand.

`docs/life-os/` (getfreako.com/life-os/, the Life OS planner) is built in `life-os/` of `gopisekar-dev/getfreako-fitness` with `npm run build:web` and copied in. Don't edit it by hand.
