# Pipeline50 — job-hunt console

Filters jobs by whether the company can actually pay your floor (₹50L fixed by default), scores your resume against each JD with an ATS scan, generates tailored resume patches and outreach notes, and tracks the pipeline on a table + kanban board.

Born as a Claude artifact; this repo is the local version that removes the artifact's ceilings.

## Quick start

```bash
git clone git@github.com:ksparsh2011/pipeline50.git
cd pipeline50
cp .env.example .env        # paste your Anthropic API key + Apify token
npm run setup               # install + build client
npm start                   # http://localhost:3050
```

Dev mode (hot reload): `npm run dev` → client on :5173 proxying API to :3050.

## Architecture

```
client/  Vite + React single-component app (App.jsx, ported from the artifact)
         src/storage.js — localStorage adapter behind the artifact's storage API
server/  Express — /api/claude proxies Anthropic /v1/messages, injects API key
         /api/scan proxies an Apify LinkedIn-jobs actor, injects Apify token
         (keys never reach the browser)
```

State lives in localStorage under `jobhunt-v2`. Swap `storage.js` for a DB-backed
implementation without touching App.jsx.

## What works today

- Criteria-driven verdicts (edit floor → every job re-grades live)
- Scan button pulls fresh LinkedIn postings server-side via an Apify actor,
  filtered by your target roles/locations and deduped against tracked jobs
  (needs `APIFY_TOKEN` in `.env`)
- ATS scan + tailored-resume patch + rescan delta (JD auto-filled when the
  scan finds one, otherwise paste it per job)
- Outreach + follow-up note drafts (7-day silence nudges)
- Table + drag-drop kanban, quick-fill copy fields, add-job from any platform

## Known limitations (honest list)

- **Scan quality**: LinkedIn's public search doesn't expose a strict
  "large/established company" filter, so scan results are softly filtered by
  reported headcount (skips clearly small companies) rather than a hard
  allowlist — some noise is expected, verify comp before applying.
- **No autofill**: browser pages can't be touched from this app. Roadmap: extension.
- **Status is manual**: mark jobs Applied yourself; Gmail auto-detection is roadmap.
- Comp figures are self-reported estimates (levels.fyi / 6figr / Glassdoor) — anchors, not offers.

## Roadmap

1. ~~`/api/scan` — server-side job fetch~~ — done: Apify LinkedIn-jobs actor via `APIFY_TOKEN`
2. Browser extension — reads the active tab's form, fills from quick-fill profile; you press submit
3. Gmail watcher — flips status to Applied/Screening/Interview from confirmation emails (Gmail API, readonly scope)
4. JD auto-fetch from posting URL (server-side, no CORS limits) — partially covered by scan already returning descriptions
5. SQLite storage adapter + multi-resume management
6. Score-delta history per job (did tailoring actually move interviews?)

## Cost note

Every ATS scan / tailor / note call hits your Anthropic key (~1k output tokens each,
Sonnet pricing — fractions of a cent per click, but it's your meter now). The job
scan hits your Apify account at $1 per 1,000 results (a scan is ~40 results max,
so a few cents a month — comfortably inside Apify's free monthly usage credit).
