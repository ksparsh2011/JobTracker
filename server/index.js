import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import cron from "node-cron";
import "dotenv/config";
import { store } from "./store.js";
import { anthropic, textOf, extractJson, ANTHROPIC_KEY } from "./anthropicClient.js";
import { extractRequirements, extractRequirementsStrict } from "./extract.js";
import { scoreJob } from "./matchEngine.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
// state blob carries the resume + every JD, so give it headroom
app.use(express.json({ limit: "10mb" }));

const APIFY_TOKEN = process.env.APIFY_TOKEN;
if (!APIFY_TOKEN) console.warn("[pipeline50] APIFY_TOKEN not set — job scanning will fail. Get one at https://console.apify.com/settings/integrations");

const TRIAGE_MODEL = process.env.TRIAGE_MODEL || "claude-haiku-4-5-20251001";
const STORAGE_KEY = "jobhunt-v2";

// ─── Anthropic helpers ────────────────────────────────────────────────────────
// anthropic()/textOf()/extractJson()/ANTHROPIC_KEY now live in ./anthropicClient.js
// (shared with server/extract.js).

// Generic proxy: client sends a full /v1/messages payload, server injects the key.
// Keeps the key out of the browser entirely.
app.post("/api/claude", async (req, res) => {
  try {
    const payload = { ...req.body };
    // hard caps so a bug can't burn tokens
    payload.max_tokens = Math.min(payload.max_tokens || 1000, 2000);
    payload.model = payload.model || "claude-sonnet-4-6";
    const headers = {
      "content-type": "application/json",
      "x-api-key": ANTHROPIC_KEY,
      "anthropic-version": "2023-06-01",
    };
    if (payload.mcp_servers) headers["anthropic-beta"] = "mcp-client-2025-04-04";
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
    const data = await r.json();
    res.status(r.status).json(data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: String(e) });
  }
});

// ─── Server-side storage ──────────────────────────────────────────────────────
// The client's storage.js talks to these; data lives in data/store.json so the
// daily auto-scan can write results while the browser is closed.
app.get("/api/storage/:key", (req, res) => {
  const value = store.get(req.params.key);
  if (value == null) return res.status(404).json({ error: "key not found" });
  res.json({ key: req.params.key, value });
});
app.put("/api/storage/:key", (req, res) => {
  const { value } = req.body || {};
  if (typeof value !== "string") return res.status(400).json({ error: "value must be a string" });
  store.set(req.params.key, value);
  res.json({ key: req.params.key, value: "ok" });
});

// ─── Job scanning ─────────────────────────────────────────────────────────────
const LINKEDIN_ACTOR = "curious_coder~linkedin-jobs-scraper";
const INDEED_ACTOR = "misceres~indeed-scraper";
const MIN_COMPANY_SIZE = 50; // filters out obvious small agencies/startups when Apify reports a headcount

// "Senior / Staff / Lead Full-Stack, Tech Lead, EM" is a criteria string, not a
// search keyword. Expand it into clean search titles LinkedIn/Indeed understand.
const ABBREV = { em: "Engineering Manager", tl: "Tech Lead", sde: "Software Development Engineer", swe: "Software Engineer" };
const ROLE_NOUN = /engineer|developer|manager|lead|architect|director|principal/i;
function expandKeywords(roles) {
  const parts = String(roles || "").split(/[,/]/).map((s) => s.trim()).filter(Boolean);
  const out = [];
  for (let p of parts) {
    const low = p.toLowerCase();
    if (ABBREV[low]) p = ABBREV[low];
    else if (!ROLE_NOUN.test(p)) p = `${p} Software Engineer`;
    if (!out.some((x) => x.toLowerCase() === p.toLowerCase())) out.push(p);
  }
  return out.length ? out.slice(0, 4) : ["Software Engineer"];
}

function buildLinkedInSearchUrl(keywords, location) {
  const params = new URLSearchParams({ keywords, sortBy: "DD", f_TPR: "r604800" });
  if (location.trim().toLowerCase() === "remote") {
    params.set("location", "India");
    params.set("f_WT", "2");
  } else {
    params.set("location", `${location}, India`);
  }
  return `https://www.linkedin.com/jobs/search/?${params.toString()}`;
}

async function scanLinkedIn(keywords, locs) {
  const urls = [];
  for (const kw of keywords) {
    for (const loc of locs) {
      if (urls.length >= 6) break;
      urls.push(buildLinkedInSearchUrl(kw, loc));
    }
  }
  const r = await fetch(
    `https://api.apify.com/v2/acts/${LINKEDIN_ACTOR}/run-sync-get-dataset-items?token=${APIFY_TOKEN}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ urls, count: 40, scrapeCompany: true }),
    }
  );
  if (!r.ok) throw new Error(`LinkedIn actor failed (${r.status}): ${(await r.text()).slice(0, 300)}`);
  const items = await r.json();
  return items.map((item) => ({
    company: item.companyName || item.company || "Unknown",
    role: item.title || item.jobTitle || "Unknown role",
    location: item.location || item.jobLocation || "—",
    link: item.link || item.jobUrl || item.url || "#",
    posted: item.postedAt || item.postedDate || "recent",
    jd: item.descriptionText || item.description || "",
    headcount: item.companyEmployeesCount ?? item.employeeCount ?? null,
    source: "LinkedIn scan",
  }));
}

async function scanIndeed(keywords, locs) {
  const r = await fetch(
    `https://api.apify.com/v2/acts/${INDEED_ACTOR}/run-sync-get-dataset-items?token=${APIFY_TOKEN}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        position: keywords[0],
        country: "IN",
        location: locs[0] && locs[0].toLowerCase() !== "remote" ? locs[0] : "",
        maxItems: 15,
        parseCompanyDetails: false,
        saveOnlyUniqueItems: true,
      }),
    }
  );
  if (!r.ok) throw new Error(`Indeed actor failed (${r.status}): ${(await r.text()).slice(0, 300)}`);
  const items = await r.json();
  return items.map((item) => ({
    company: item.company || item.companyName || "Unknown",
    role: item.positionName || item.title || "Unknown role",
    location: item.location || "—",
    link: item.url || item.externalApplyLink || "#",
    posted: item.postedAt || "recent",
    jd: item.description || item.descriptionText || "",
    headcount: null,
    source: "Indeed scan",
  }));
}

const jobKey = (company, role) => (company + role).toLowerCase().replace(/\s+/g, "");

async function runScan(criteria, excludeKeys = new Set()) {
  const keywords = expandKeywords(criteria.roles);
  const locs = ((criteria.locations || []).length ? criteria.locations : ["India"]).slice(0, 3);

  const settled = await Promise.allSettled([scanLinkedIn(keywords, locs), scanIndeed(keywords, locs)]);
  const raw = [];
  const errors = [];
  for (const s of settled) {
    if (s.status === "fulfilled") raw.push(...s.value);
    else { errors.push(String(s.reason?.message || s.reason)); console.warn("[pipeline50] scan source failed:", s.reason?.message || s.reason); }
  }
  if (raw.length === 0 && errors.length) throw new Error(errors.join(" | "));

  const seenLinks = new Set();
  const seenKeys = new Set();
  const jobs = [];
  for (const item of raw) {
    const key = jobKey(item.company, item.role);
    // prefer canonical URL dedupe; fall back to company+role for "#" links
    const linkKey = item.link && item.link !== "#" ? item.link.split("?")[0] : null;
    if (excludeKeys.has(key) || seenKeys.has(key)) continue;
    if (linkKey && seenLinks.has(linkKey)) continue;
    if (item.headcount != null && item.headcount < MIN_COMPANY_SIZE) continue;
    seenKeys.add(key);
    if (linkKey) seenLinks.add(linkKey);
    const { headcount, ...job } = item;
    jobs.push(job);
    if (jobs.length >= 30) break;
  }
  return { jobs, errors };
}

// Cheap LLM gate: judge each listing against the criteria (role fit, seniority,
// company bar) before it enters the pipeline. Soft-fails — jobs pass untagged.
async function triageJobs(jobs, criteria) {
  if (!jobs.length || !ANTHROPIC_KEY) return jobs;
  const list = jobs.map((j, i) => `${i}. ${j.role} @ ${j.company} — ${j.location}`).join("\n");
  const prompt = `You are screening job listings for a senior engineering candidate.
Criteria:
- Target roles: ${criteria.roles || "senior software roles"}
- Company bar: ${criteria.companyBar || "any"}
- Locations: ${(criteria.locations || []).join(", ") || "any"}

Listings:
${list}

Judge each listing. "off" = wrong discipline, too junior, or clearly fails the company bar. "weak" = plausible but doubtful. "strong" = worth a close look.
Respond ONLY valid JSON, no markdown: {"results":[{"i":<index>,"fit":"strong|weak|off","reason":"<max 12 words>"}]}`;
  try {
    const data = await anthropic({ model: TRIAGE_MODEL, max_tokens: 1500, messages: [{ role: "user", content: prompt }] });
    const parsed = extractJson(textOf(data));
    for (const r of parsed.results || []) {
      if (jobs[r.i]) { jobs[r.i].fit = r.fit; jobs[r.i].fitReason = r.reason; }
    }
  } catch (e) {
    console.warn("[pipeline50] triage skipped:", e.message);
  }
  return jobs;
}

// Concurrency-capped map: runs fn(item, index) over items with at most
// `limit` in flight at once, returns results in original order. Hand-rolled
// worker pool — no new dependency.
async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const i = cursor++;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

// Structured skill-match scoring for jobs that survived triage. Soft-fails
// per job — one bad JD (extraction error, missing key, no credit balance)
// must never block the scan; a job simply stays unscored (job.matchScore
// left unset). The *real* underlying error (e.g. Anthropic's own "credit
// balance too low" message) is still captured and returned as `scoreError`
// so a human-triggered scan can tell the user why nothing got scored,
// instead of failing silently.
async function scoreJobs(jobs, skillProfile) {
  const survivors = jobs.filter((j) => j.fit !== "off" && j.jd && j.jd.trim());
  let scoreError = null;
  await mapLimit(survivors, 5, async (job) => {
    try {
      const requirements = await extractRequirementsStrict(job.jd);
      if (requirements && skillProfile) {
        job.matchScore = scoreJob(requirements, skillProfile);
      }
    } catch (e) {
      scoreError = e.message;
      console.warn("[pipeline50] scoreJobs skipped a job:", e.message);
    }
  });
  return { jobs, scoreError };
}

app.post("/api/scan", async (req, res) => {
  if (!APIFY_TOKEN) return res.status(500).json({ error: "APIFY_TOKEN not configured on server" });
  try {
    const { roles = "", locations = [], exclude = [], companyBar = "", skillProfile } = req.body;
    const excludeKeys = new Set(exclude.map((s) => String(s).toLowerCase().replace(/\s+/g, "")));
    const { jobs, errors } = await runScan({ roles, locations, companyBar }, excludeKeys);
    await triageJobs(jobs, { roles, locations, companyBar });
    const { scoreError } = await scoreJobs(jobs, skillProfile);
    res.json({ jobs, errors, scoreError });
  } catch (e) {
    console.error("[pipeline50] /api/scan failed:", e);
    res.status(500).json({ error: String(e.message || e) });
  }
});

// One-off extraction+scoring for a single JD — backs the client's manual
// "ATS scan"/"Re-scan" and bulk "Score ATS" actions (default-resume score).
// Uses the *strict* (throwing) extractor deliberately: this endpoint answers
// a single user click, so the user should see the real reason a score
// couldn't be produced (e.g. Anthropic's own "credit balance too low"
// message) rather than a generic, uninformative failure string.
app.post("/api/score-job", async (req, res) => {
  const { jd, skillProfile } = req.body || {};
  if (!jd) return res.status(400).json({ error: "jd required" });
  try {
    const requirements = await extractRequirementsStrict(jd);
    const result = scoreJob(requirements, skillProfile || {});
    res.json(result);
  } catch (e) {
    console.error("[pipeline50] /api/score-job failed:", e.message);
    res.status(502).json({ error: e.message });
  }
});

// ─── Comp verification via web search ─────────────────────────────────────────
app.post("/api/verify-comp", async (req, res) => {
  if (!ANTHROPIC_KEY) return res.status(500).json({ error: "ANTHROPIC_API_KEY not configured on server" });
  const { company, role = "", location = "" } = req.body || {};
  if (!company) return res.status(400).json({ error: "company required" });
  try {
    const data = await anthropic({
      model: "claude-sonnet-4-6",
      max_tokens: 1500,
      tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 4 }],
      messages: [{
        role: "user",
        content: `Research current India compensation for "${role}" at ${company}${location ? ` (${location})` : ""}. Check levels.fyi, Glassdoor, AmbitionBox, 6figr. I need the FIXED base salary in INR lakhs per annum (not total comp) and separately the total comp, for this level at this company in India.

After researching, respond with ONLY this JSON (no other text):
{"fixedLpa": <number or null if genuinely unknown>, "totalLpa": <number or null>, "confidence": "high|medium|low", "note": "<one sentence: which source, what level assumed, what range you saw>"}`,
      }],
    });
    const parsed = extractJson(textOf(data));
    res.json(parsed);
  } catch (e) {
    console.error("[pipeline50] /api/verify-comp failed:", e);
    res.status(500).json({ error: String(e.message || e) });
  }
});

// ─── Daily auto-scan ──────────────────────────────────────────────────────────
// Runs while the browser is closed; merges new jobs straight into the stored
// state so the user opens the app to results, not a button.
function levelOf(role) {
  const r = (role || "").toLowerCase();
  if (/principal|distinguished/.test(r)) return "principal";
  if (/staff/.test(r)) return "staff";
  if (/manager|head of|director|\bem\b/.test(r)) return "manager";
  if (/lead/.test(r)) return "lead";
  if (/senior|sr\.?\s/.test(r)) return "senior";
  return "mid";
}
const compCacheKey = (company, role) => `${(company || "").toLowerCase().trim()}|${levelOf(role)}`;

async function autoScan() {
  if (!APIFY_TOKEN) return;
  const raw = store.get(STORAGE_KEY);
  if (!raw) return console.log("[pipeline50] auto-scan skipped — no saved state yet (open the app once)");
  const parsedState = JSON.parse(raw);
  const criteria = parsedState.criteria || {};
  const skillProfile = parsedState.skillProfile;
  const excludeKeys = new Set((parsedState.jobs || []).map((j) => jobKey(j.company, j.role)));

  const { jobs } = await runScan(criteria, excludeKeys);
  await triageJobs(jobs, criteria);
  const { scoreError } = await scoreJobs(jobs, skillProfile);

  // re-read just before writing — the browser may have saved while we scanned
  const fresh = JSON.parse(store.get(STORAGE_KEY) || raw);
  fresh.jobs = fresh.jobs || [];
  fresh.compCache = fresh.compCache || {};
  const existing = new Set(fresh.jobs.map((j) => jobKey(j.company, j.role)));
  let added = 0;
  for (const [i, job] of jobs.entries()) {
    if (existing.has(jobKey(job.company, job.role))) continue;
    const cached = fresh.compCache[compCacheKey(job.company, job.role)];
    const id = `scan-${Date.now()}-${i}`;
    fresh.jobs.unshift({
      id,
      company: job.company, role: job.role, location: job.location,
      link: job.link, source: job.source, posted: job.posted,
      compFixed: cached?.fixedLpa ?? null, compTotal: cached?.totalLpa ?? null,
      compNote: cached ? `[cached] ${cached.note || ""}` : "Fresh from auto-scan — comp unverified.",
      jd: job.jd || "", fit: job.fit, fitReason: job.fitReason,
    });
    fresh.ats = fresh.ats || {};
    if (job.matchScore) fresh.ats[id] = job.matchScore;
    added++;
  }
  fresh.lastScan = Date.now();
  fresh.lastAutoScan = { at: Date.now(), added, seen: false, scoreError };
  store.set(STORAGE_KEY, JSON.stringify(fresh));
  console.log(`[pipeline50] auto-scan complete — ${added} new job(s)`);
}

const SCAN_CRON = process.env.SCAN_CRON || "0 8 * * *";
if (process.env.AUTO_SCAN !== "false") {
  cron.schedule(SCAN_CRON, () => autoScan().catch((e) => console.error("[pipeline50] auto-scan failed:", e.message)));
  console.log(`[pipeline50] auto-scan scheduled: "${SCAN_CRON}" (set AUTO_SCAN=false to disable)`);
}

// serve built client in production
const dist = path.join(__dirname, "..", "client", "dist");
app.use(express.static(dist));
app.get("*", (_req, res) => res.sendFile(path.join(dist, "index.html")));

const PORT = process.env.PORT || 3050;
app.listen(PORT, () => console.log(`[pipeline50] running on http://localhost:${PORT}`));
