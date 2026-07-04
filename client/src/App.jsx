import { useState, useEffect, useRef } from "react";
import { storage } from "./storage.js";

// ---------- embedded defaults (unchanged from v2; storage key shared so data persists) ----------
const DEFAULT_PROFILE = {
  name: "Sparsh Khandelwal",
  headline: "Senior Full-Stack Developer · 7 yrs · Node/TS/React/GCP",
  email: "s11khandelwal@gmail.com",
  phone: "+91 9571139962",
  linkedin: "linkedin.com/in/ksparsh11",
  github: "github.com/ksparsh2011",
  location: "Pune, India",
  currentCompany: "GfK-NielsenIQ (NIQ)",
  experience: "7 years",
  noticePeriod: "",
  expectedCtc: "50+ LPA fixed",
  workAuth: "Indian citizen — no sponsorship needed in India",
};

const DEFAULT_CRITERIA = {
  minFixed: 50,
  roles: "Senior / Staff / Lead Full-Stack, Tech Lead, EM",
  locations: ["Pune", "Bengaluru", "Remote"],
  companyBar: "Large, established, recognizable names only",
  showBelow: false,
};

const DEFAULT_RESUME = `SPARSH KHANDELWAL — Senior Full-Stack Developer, 7 yrs
Pune, India | s11khandelwal@gmail.com | linkedin.com/in/ksparsh11 | github.com/ksparsh2011

SUMMARY: Full-stack engineer with 7 years designing, building, deploying scalable web applications with JavaScript, TypeScript, Node.js, React. System design, data aggregation pipelines, UX-rich front-ends, reliable backend services on GCP and AWS. Writes and reviews design docs (HLDs, ADRs, OpenAPI). Integrates Claude API and GitHub Copilot into daily workflows.

SKILLS: JavaScript ES6+, TypeScript, SQL, Node.js, React.js, Next.js 14, Angular, Redux, Micro-Frontends, PWA, NestJS, REST APIs, GraphQL, Microservices, BFF pattern, Express, PostgreSQL, MongoDB, DynamoDB, Redis, GCP (GKE, Cloud Run), AWS (Lambda, ECS, S3, Lambda Edge), Azure, Docker, Kubernetes, GitLab CI, GitHub Actions, SonarQube, Helm, Prometheus, OpenTelemetry, Jest, TDD.

GfK-NielsenIQ (Oct 2024–Present) Senior Full-Stack Developer, Newron platform:
- Built two production services from scratch: Forecasting REST API and BFF aggregation layer; multiple PostgreSQL sources, React dashboards on GKE.
- Data pipelines across 3 DB domains with Kysely + tuned pg-pool; page load 8s to 2s (75% improvement).
- Dual-KPI background caching via process.nextTick(); halved subsequent response times.
- Shared filter tray reused across 5 pages; Highcharts-based analytics.
- Observability: Prometheus metrics, OpenTelemetry tracing, Winston structured logging.
- Security middleware: JWKS-RSA JWT, XSS sanitisation, HSTS + CSP, CORS whitelist.
- HLDs, ADRs, OpenAPI specs; documentation practices adopted by adjacent teams.

EPAM Systems (Jul 2022–Oct 2024) Software Engineer:
- Full-stack apps in TS/React/Node on AWS and Azure; 30% microservice perf gain via profiling, SQL/Mongo query optimisation, Redis caching.
- 15% checkout conversion lift via AWS Lambda Edge at CDN layer.
- Zero-downtime Strapi CMS v3→v4 migration across 50,000+ entries.
- 85%+ test coverage with Jest and React Testing Library.

NIUM fintech (Oct 2021–Jun 2022): REST APIs for Beneficiary/Validation payment workflows; JWT auth, OAuth2 patterns; introduced Jest unit testing, 23% quality improvement.

Infosys (Feb 2019–Sep 2021): REST APIs and SQL models for government transportation licensing system; full-stack delivery with business stakeholders.

PROJECT — FitNXT (AI fitness PWA): Next.js 14 + NestJS + PostgreSQL + Claude API; sole engineer end to end; AI coaching via LLM prompt engineering.

EDUCATION: B.Tech, Electronics & Communication, SKIT Jaipur, 2014–2018.`;

const SEED_JOBS = [
  { id: "okta-staff", company: "Okta (Auth0)", role: "Staff Software Engineer — Node.js", location: "Bengaluru (Hybrid)", source: "Indeed", posted: "Mar 17, 2026", link: "https://to.indeed.com/aazdjlpvcx4n", compFixed: 52, compTotal: 84,
    compNote: "levels.fyi: Staff median ₹83.8L total, base ~₹52L. Glassdoor Staff avg ₹84.8L.",
    jd: `Staff Software Engineer, Core Frontier team (new team, Bengaluru) within Core Identity — owns authentication pipeline, identity protocols, user sessions for Auth0 (100M+ daily logins). NodeJS backend (TypeScript/JavaScript), MongoDB, PostgreSQL, Redis, multi-cloud AWS + Azure. Responsibilities: founding staff member setting technical bar; lead design and delivery of features (Native to Web, Cross-App Access, Custom Token Exchange); own technical quality, security, reliability, scalability; drive architectural improvements; mentor engineers; on-call rotation. Requirements: 8+ years professional software development; proficiency designing and building services with Node.js (JS or TS); experience creating public secure APIs and front ends; distributed systems in cloud (AWS, Azure); testing strategies (unit, integration, e2e); track record driving technical alignment across teams and mentoring senior ICs; product-oriented mindset. Nice to have: IAM domain, security engineering principles, application security.` },
  { id: "equinix-srstaff", company: "Equinix", role: "Senior Staff Software Engineer (Full-Stack)", location: "Bengaluru (Hybrid)", source: "Indeed", posted: "Jun 22, 2026", link: "https://to.indeed.com/aah7gfw8k49x", compFixed: 50, compTotal: 75,
    compNote: "6figr: SWE avg ₹48.4L, top 10% ₹69L+. levels.fyi T4 ~₹82L total. Sr Staff should land above these.",
    jd: `Senior Staff Software Engineer (Full-Stack), Bengaluru, hybrid. Lead design and architecture of scalable distributed full-stack applications. Stack: Java (Spring Boot), React/Redux, PostgreSQL, Redis, Solr, AWS cloud-native. Define engineering standards; own CI/CD pipelines, release processes, deployments; observability via logging, monitoring, performance tracking; code reviews; mentor engineers; architecture documents and runbooks. Requirements: 9+ years full stack; strong Java/Spring Boot and React/Redux; deep system design and distributed systems; workflow engines (Temporal); rules engines (Drools, GoRules); PostgreSQL, Redis, Solr; Git and CI/CD; AWS cloud-native architecture; stakeholder management. Good to have: microservices, event-driven architecture, AI-assisted development, observability tools.` },
  { id: "equinix-staff", company: "Equinix", role: "Staff Software Engineer (Full-Stack)", location: "Bengaluru (Hybrid)", source: "Indeed", posted: "Jun 19, 2026", link: "https://to.indeed.com/aay88jgxd2lx", compFixed: 45, compTotal: 65,
    compNote: "Glassdoor Staff base ₹30–40L; 6figr avg ₹48–53L overall. Negotiable at top of band.",
    jd: `Staff Software Engineer (Full-Stack), Bengaluru. Java Spring Boot + React/Redux, PostgreSQL, Redis, Solr, AWS, Temporal workflow engine, CI/CD ownership, mentorship, architecture documentation. Slightly lower band than Senior Staff.` },
  { id: "citi-lead", company: "Citi", role: "Lead Full Stack Engineer — React/Node.js", location: "Pune (Finance Tech)", source: "Indeed", posted: "Jun 09, 2026", link: "https://to.indeed.com/aaz9z9nggm8g", compFixed: 42, compTotal: 50,
    compNote: "6figr Citi SWE top 10% ₹39L+, top 1% ₹56L. VP grade ~₹55L total. Ask the grade (C12 vs C13/VP) in call one.",
    jd: `Lead Full Stack Engineer, Citi Finance Technology, Pune. 7–10 years application development. Must have: 7+ years full stack with React, TypeScript, Node.js, plus Java/JVM (Java, Kotlin), microservices; UI framework design with React; API development; Spring / Spring Cloud / Spring Data JPA / Spring Boot microservices; TDD with Jest, Cypress, JUnit, Mockito; AWS or GCP advantage; OpenShift, Docker, Kubernetes; Jenkins, Tekton, uDeploy, Harness, NPM, Maven, Gradle; SQL, MongoDB, Oracle. Responsibilities: manage technology standards; IT project leadership; coaching team members; negotiate with senior leaders. Nice to have: observability stack, Gen AI productivity tools, Kafka middleware, Python.` },
  { id: "synopsys-staff", company: "Synopsys", role: "Staff Engineer, Software Engineering", location: "Bengaluru", source: "Indeed", posted: "Jun 05, 2026", link: "https://to.indeed.com/aazd2ww8k484", compFixed: null, compTotal: null,
    compNote: "Not verified — Synopsys India staff bands typically ₹40–65L total. Ask me in chat to research.", jd: "" },
  { id: "cba-senior", company: "Commonwealth Bank of Australia", role: "Senior Software Engineer", location: "Bengaluru", source: "Indeed", posted: "Mar 25, 2026", link: "https://to.indeed.com/aav6plvjglxc", compFixed: null, compTotal: null,
    compNote: "Not verified — CBA India tech hub pays competitively for senior roles.", jd: "" },
  { id: "zendesk-sr", company: "Zendesk", role: "Senior Software Engineer (Backend/Fullstack)", location: "Pune", source: "Indeed", posted: "Mar 06, 2026", link: "https://to.indeed.com/aa7llfcpqfyx", compFixed: 30, compTotal: 40,
    compNote: "levels.fyi Pune Senior SE ₹37.2L total, max reported ₹41.8L.", jd: "" },
  { id: "optum-sr", company: "Optum (UnitedHealth)", role: "Senior SE — React Native + Node.js", location: "Pune", source: "Indeed", posted: "Jun 16, 2026", link: "https://to.indeed.com/aazj98ccfrlm", compFixed: 22, compTotal: 28,
    compNote: "levels.fyi Optum India SWE median ₹21.8L total, max ₹35.4L.", jd: "" },
  { id: "rippling-srstaff", company: "Rippling", role: "Senior Staff Software Engineer", location: "Bengaluru", source: "Indeed", posted: "Mar 06, 2026", link: "https://to.indeed.com/aa8s8qhxpmwb", compFixed: null, compTotal: null,
    compNote: "Top-of-market India payer at staff levels — you already have recruiter contact Sindur P Hegde. Ask me to verify exact bands.", jd: "" },
  { id: "databricks-em", company: "Databricks", role: "Senior Engineering Manager — Backend", location: "Bengaluru", source: "Indeed", posted: "May 29, 2026", link: "https://to.indeed.com/aav6gjsg8tn2", compFixed: null, compTotal: null,
    compNote: "Top-of-market payer; EM bands in India are typically well above your floor. Fits your EM-transition goal. Verify bands before applying.", jd: "" },
  { id: "expedia-srmgr", company: "Expedia Group", role: "Senior Manager, Software Development Engineering", location: "Bengaluru", source: "Indeed", posted: "Apr 24, 2026", link: "https://to.indeed.com/aar27nxxztg8", compFixed: null, compTotal: null,
    compNote: "People-management track. Expedia India senior manager bands not verified yet — ask me to research.", jd: "" },
  { id: "lowes-srmgr", company: "Lowe's (India Tech Hub)", role: "Senior Manager, Software Engineering — Full Stack", location: "Bengaluru", source: "Indeed", posted: "Jun 07, 2026", link: "https://to.indeed.com/aapms2bjdqy9", compFixed: null, compTotal: null,
    compNote: "Large GCC, management track, full-stack scope matches yours. Bands unverified.", jd: "" },
  { id: "mastercard-srprin", company: "Mastercard", role: "Sr. Principal Software Engineer", location: "Pune", source: "Indeed", posted: "Feb 27, 2026", link: "https://to.indeed.com/aaqxpjglz8d6", compFixed: null, compTotal: null,
    compNote: "You already have a Mastercard-tailored resume from earlier prep. Sr Principal is a high band — verify, likely clears. Older posting; may be evergreen.", jd: "" },
  { id: "zendesk-staff-fe", company: "Zendesk", role: "Staff Software Engineer (Frontend)", location: "Pune", source: "Indeed", posted: "Mar 06, 2026", link: "https://to.indeed.com/aag4j7zh64pb", compFixed: null, compTotal: null,
    compNote: "One band above the Senior role that missed your floor (₹37–42L). Staff may reach ~₹50L total — verify before investing.", jd: "" },
];

const PIPELINE_COLS = ["Not applied", "Applied", "Screening", "Interview", "Offer"];
const ALL_STATUSES = [...PIPELINE_COLS, "Rejected", "Skipped"];
const STORAGE_KEY = "jobhunt-v2";
const NUDGE_DAYS = 7;

// ---------- helpers ----------
function computeVerdict(job, minFixed) {
  if (job.compFixed == null) return "verify";
  if (job.compFixed >= minFixed) return "clears";
  if (job.compFixed >= minFixed * 0.8) return "borderline";
  return "below";
}
const VERDICT_META = {
  clears: { label: "Clears floor", color: "#0E9F6E", bg: "#E7F7F0", dot: "#10B981" },
  borderline: { label: "Borderline", color: "#B45309", bg: "#FEF3E2", dot: "#F59E0B" },
  verify: { label: "Verify comp", color: "#1D4ED8", bg: "#E8EFFD", dot: "#3B82F6" },
  below: { label: "Below floor", color: "#B91C1C", bg: "#FDEBEC", dot: "#EF4444" },
};
const STATUS_META = {
  "Not applied": { color: "#475569", bg: "#EEF2F7" },
  Applied: { color: "#1D4ED8", bg: "#E8EFFD" },
  Screening: { color: "#7C3AED", bg: "#F1EBFD" },
  Interview: { color: "#B45309", bg: "#FEF3E2" },
  Offer: { color: "#0E9F6E", bg: "#E7F7F0" },
  Rejected: { color: "#B91C1C", bg: "#FDEBEC" },
  Skipped: { color: "#64748B", bg: "#EEF2F7" },
};
function daysSince(ts) { return ts ? Math.floor((Date.now() - ts) / 86400000) : 0; }
function copyText(t) {
  const ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta);
  ta.select(); document.execCommand("copy"); document.body.removeChild(ta);
}
async function callClaude(body) {
  const response = await fetch("/api/claude", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 1000, ...body }),
  });
  const data = await response.json();
  const texts = (data.content || []).filter((b) => b.type === "text").map((b) => b.text);
  return (texts[texts.length - 1] || "").replace(/```json|```/g, "").trim();
}
const atsPrompt = (resume, jd) => `You are a strict ATS matching engine. Compare resume vs job description. Score 0-100 (85+ only for near-perfect stack overlap).\n\nRESUME:\n${resume}\n\nJOB DESCRIPTION:\n${jd}\n\nRespond ONLY valid JSON, no markdown:\n{"score": <int>, "matched": [<up to 8 matched keywords>], "missing": [<up to 8 missing/weak JD keywords>], "summary": "<one blunt sentence on fit>"}`;
const tailorPrompt = (resume, jd, company, role) => `Tailor a senior engineer's resume for: ${role} at ${company}. Style: plain, human, confident, zero AI-sounding language. Bullets start with a verb, concrete metrics where true. Do NOT invent experience.\n\nRESUME:\n${resume}\n\nJOB DESCRIPTION:\n${jd}\n\nRespond ONLY valid JSON:\n{"summary": "<3-sentence resume summary targeting this JD>", "skillsLine": "<10-12 comma-separated skills, JD-critical first>", "bullets": [<5 rewritten bullets from real resume facts>], "gaps": "<one honest sentence on what he lacks vs JD and how to handle it in interviews>"}`;
const outreachPrompt = (resume, jd, company, role) => `Write a short LinkedIn note (under 110 words) from a senior engineer to the likely hiring manager for ${role} at ${company}. Tone: human, direct, specific — no flattery, no AI phrasing, no "I hope this finds you well". Reference one concrete JD requirement, connect it to one real resume achievement with a number, end asking for a 15-minute chat.\n\nRESUME:\n${resume}\n\nJOB DESCRIPTION:\n${jd}\n\nRespond ONLY valid JSON: {"note": "<the message>"}`;
const followupPrompt = (company, role, days) => `Write a polite, short (under 70 words) follow-up message for a job application: ${role} at ${company}, applied ${days} days ago, no response. Human tone, not needy, restates interest in one line, offers availability. Respond ONLY valid JSON: {"note": "<the message>"}`;

// ---------- small components ----------
function Ring({ score, size = 40 }) {
  const r = size * 0.37, c = 2 * Math.PI * r, mid = size / 2;
  const color = score >= 75 ? "#10B981" : score >= 55 ? "#F59E0B" : "#EF4444";
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={mid} cy={mid} r={r} fill="none" stroke="#E5EAF1" strokeWidth="4" />
      <circle cx={mid} cy={mid} r={r} fill="none" stroke={color} strokeWidth="4"
        strokeDasharray={`${(score / 100) * c} ${c}`} strokeLinecap="round" transform={`rotate(-90 ${mid} ${mid})`} />
      <text x={mid} y={mid + 4} textAnchor="middle" fill="#1A2233" fontSize={size * 0.3} fontWeight="700">{score}</text>
    </svg>
  );
}
function Pill({ meta, children }) {
  return <span className="pill" style={{ color: meta.color, background: meta.bg }}>
    <span className="pill-dot" style={{ background: meta.dot || meta.color }} />{children}
  </span>;
}
function CompCell({ fixed, total, floor }) {
  if (fixed == null) return <span className="muted sm">not verified</span>;
  const ok = fixed >= floor;
  const pct = Math.min(fixed / 100, 1) * 100, fl = Math.min(floor / 100, 1) * 100;
  return (
    <div style={{ minWidth: 120 }}>
      <div className="sm" style={{ fontWeight: 700, color: ok ? "#0E9F6E" : "#B91C1C" }}>
        ₹{fixed}L <span className="muted" style={{ fontWeight: 500 }}>fixed · {total}L total</span>
      </div>
      <div className="cbar"><div className="cbar-fill" style={{ width: pct + "%", background: ok ? "#10B981" : "#EF4444" }} /><div className="cbar-floor" style={{ left: fl + "%" }} /></div>
    </div>
  );
}
function StatCard({ icon, label, value, note, tint }) {
  return (
    <div className="card statcard">
      <div className="stat-head">
        <span className="stat-icon" style={{ background: tint.bg, color: tint.color }}>{icon}</span>
        <span className="stat-label">{label}</span>
      </div>
      <div className="stat-row">
        <span className="stat-value">{value}</span>
        {note && <span className="stat-note" style={{ background: tint.bg, color: tint.color }}>{note}</span>}
      </div>
    </div>
  );
}
function CopyChip({ label, value, onEdit }) {
  const [c, setC] = useState(false);
  return (
    <div className="chip">
      <div className="chip-head"><span className="chip-label">{label}</span>
        <button className="chip-copy" onClick={() => { copyText(value); setC(true); setTimeout(() => setC(false), 1100); }}>{c ? "Copied ✓" : "Copy"}</button>
      </div>
      <input className="chip-input" value={value} onChange={(e) => onEdit(e.target.value)} placeholder="—" />
    </div>
  );
}

// ---------- main ----------
export default function Pipeline50() {
  const [state, setState] = useState(null);
  const [nav, setNav] = useState("dashboard"); // dashboard | table | board | quickfill | criteria
  const [locFilter, setLocFilter] = useState("All");
  const [sortBy, setSortBy] = useState({ key: "compFixed", dir: -1 });
  const [busy, setBusy] = useState({});
  const [modal, setModal] = useState(null);
  const [dragId, setDragId] = useState(null);
  const [scanBusy, setScanBusy] = useState(false);
  const [scanMsg, setScanMsg] = useState("");
  const saveTimer = useRef(null);

  useEffect(() => {
    (async () => {
      let loaded = null;
      try {
        const res = await storage.get(STORAGE_KEY);
        if (res && res.value) loaded = JSON.parse(res.value);
      } catch (e) { /* first run */ }
      if (loaded) {
        const known = new Set((loaded.jobs || []).map((j) => j.id));
        SEED_JOBS.forEach((seed) => { if (!known.has(seed.id)) loaded.jobs.push(seed); });
        loaded.criteria = loaded.criteria || DEFAULT_CRITERIA;
        loaded.statusAt = loaded.statusAt || {}; loaded.atsT = loaded.atsT || {}; loaded.notes = loaded.notes || {};
      }
      setState(loaded || { profile: DEFAULT_PROFILE, resume: DEFAULT_RESUME, jobs: SEED_JOBS, statuses: {}, statusAt: {}, ats: {}, atsT: {}, tailored: {}, notes: {}, criteria: DEFAULT_CRITERIA });
    })();
  }, []);

  function update(mutator) {
    setState((prev) => {
      const next = mutator(structuredClone(prev));
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(async () => {
        try { await storage.set(STORAGE_KEY, JSON.stringify(next)); } catch (e) { console.error("save failed", e); }
      }, 600);
      return next;
    });
  }
  const setStatus = (jobId, status) => update((s) => { s.statuses[jobId] = status; s.statusAt[jobId] = Date.now(); return s; });

  async function runAts(job, useTailored = false) {
    if (!job.jd || !job.jd.trim()) { setModal({ type: "jd", job }); return; }
    setBusy((b) => ({ ...b, [job.id]: "ats" }));
    try {
      let resume = state.resume;
      if (useTailored && state.tailored[job.id]) {
        const t = state.tailored[job.id];
        resume = `${state.resume}\n\n[TAILORED SUMMARY]\n${t.summary}\n[TAILORED SKILLS]\n${t.skillsLine}\n[TAILORED BULLETS]\n${(t.bullets || []).join("\n")}`;
      }
      const result = JSON.parse(await callClaude({ messages: [{ role: "user", content: atsPrompt(resume, job.jd) }] }));
      update((s) => { if (useTailored) s.atsT[job.id] = result; else s.ats[job.id] = result; return s; });
    } catch (e) { console.error(e); }
    setBusy((b) => ({ ...b, [job.id]: null }));
  }
  async function runTailor(job) {
    if (!job.jd || !job.jd.trim()) { setModal({ type: "jd", job }); return; }
    setBusy((b) => ({ ...b, [job.id]: "tailor" }));
    try {
      const result = JSON.parse(await callClaude({ messages: [{ role: "user", content: tailorPrompt(state.resume, job.jd, job.company, job.role) }] }));
      update((s) => { s.tailored[job.id] = result; return s; });
      setModal({ type: "tailor", job, data: result });
    } catch (e) { console.error(e); }
    setBusy((b) => ({ ...b, [job.id]: null }));
  }
  async function runOutreach(job) {
    if (!job.jd || !job.jd.trim()) { setModal({ type: "jd", job }); return; }
    setBusy((b) => ({ ...b, [job.id]: "note" }));
    try {
      const result = JSON.parse(await callClaude({ messages: [{ role: "user", content: outreachPrompt(state.resume, job.jd, job.company, job.role) }] }));
      update((s) => { s.notes[job.id] = result.note; return s; });
      setModal({ type: "note", job, data: result.note, title: "Outreach note" });
    } catch (e) { console.error(e); }
    setBusy((b) => ({ ...b, [job.id]: null }));
  }
  async function runFollowup(job, days) {
    setBusy((b) => ({ ...b, [job.id]: "note" }));
    try {
      const result = JSON.parse(await callClaude({ messages: [{ role: "user", content: followupPrompt(job.company, job.role, days) }] }));
      setModal({ type: "note", job, data: result.note, title: "Follow-up draft" });
    } catch (e) { console.error(e); }
    setBusy((b) => ({ ...b, [job.id]: null }));
  }
  const [scoreAllBusy, setScoreAllBusy] = useState(false);
  async function scoreAll() {
    const pending = state.jobs.filter((j) => j.jd && j.jd.trim() && !state.ats[j.id]);
    if (pending.length === 0) return;
    setScoreAllBusy(true);
    for (const job of pending) {
      setBusy((b) => ({ ...b, [job.id]: "ats" }));
      try {
        const result = JSON.parse(await callClaude({ messages: [{ role: "user", content: atsPrompt(state.resume, job.jd) }] }));
        update((s) => { s.ats[job.id] = result; return s; });
      } catch (e) { console.error("scoreAll failed for", job.company, e); }
      setBusy((b) => ({ ...b, [job.id]: null }));
    }
    setScoreAllBusy(false);
  }

  async function scanJobs() {
    setScanBusy(true); setScanMsg("");
    try {
      const crit = state.criteria;
      const existing = state.jobs.map((j) => `${j.company} — ${j.role}`).join("; ");
      const prompt = `Use the Indeed tools to find FRESH job postings in India (country_code IN).
Search 2-3 queries built from these target roles: ${crit.roles}. Locations: ${crit.locations.join(", ")} (treat "Remote" as remote-India).
STRICT filter: only large, established, well-known companies (${crit.companyBar}). Exclude startups, small agencies, staffing firms, unknown consultancies. Prefer product companies, big tech, large GCCs, major banks/fintechs.
Exclude anything already tracked: ${existing}
Respond with ONLY a valid JSON array, no markdown fences, no commentary, max 8 items:
[{"company":"","role":"","location":"","link":"","posted":""}]
If nothing new qualifies, respond with [].`;
      const raw = await callClaude({
        messages: [{ role: "user", content: prompt }],
        mcp_servers: [{ type: "url", url: "https://mcp.indeed.com/claude/mcp", name: "indeed-mcp" }],
      });
      const arr = JSON.parse(raw || "[]");
      let added = 0;
      update((s) => {
        arr.forEach((job, i) => {
          if (!job.company || !job.role) return;
          const key = (job.company + job.role).toLowerCase().replace(/\s+/g, "");
          if (!s.jobs.some((x) => (x.company + x.role).toLowerCase().replace(/\s+/g, "") === key)) {
            s.jobs.unshift({ id: "scan-" + Date.now() + "-" + i, company: job.company, role: job.role, location: job.location || "—", link: job.link || "#", source: "Indeed scan", posted: job.posted || "recent", compFixed: null, compTotal: null, compNote: "Fresh from scan — comp unverified. Ask me in chat to research this company.", jd: "" });
            added++;
          }
        });
        s.lastScan = Date.now();
        return s;
      });
      setScanMsg(added ? `+${added} new jobs added` : "No new matches");
    } catch (e) { console.error(e); setScanMsg("Scan failed — retry"); }
    setScanBusy(false);
    setTimeout(() => setScanMsg(""), 6000);
  }

  if (!state) return <div style={{ minHeight: "100vh", background: "#EEF1F6", display: "flex", alignItems: "center", justifyContent: "center", color: "#64748B", fontFamily: "system-ui" }}>Loading your pipeline…</div>;

  const crit = state.criteria;
  const enriched = state.jobs.map((j) => ({
    ...j, verdict: computeVerdict(j, crit.minFixed),
    status: state.statuses[j.id] || "Not applied",
    ats: state.ats[j.id], atsT: state.atsT[j.id],
    age: daysSince(state.statusAt[j.id]),
  }));
  let visible = enriched.filter((j) => {
    if (!crit.showBelow && j.verdict === "below") return false;
    if (locFilter !== "All" && !j.location.toLowerCase().includes(locFilter.toLowerCase())) return false;
    return true;
  });
  const sortVal = (j) => sortBy.key === "ats" ? ((j.atsT || j.ats || {}).score ?? -1) : sortBy.key === "compFixed" ? (j.compFixed ?? -1) : (j.company || "").toLowerCase();
  visible = [...visible].sort((a, b) => (sortVal(a) < sortVal(b) ? 1 : -1) * sortBy.dir);

  const inPlay = enriched.filter((j) => ["Applied", "Screening", "Interview", "Offer"].includes(j.status));
  const clears = enriched.filter((j) => j.verdict === "clears");
  const nudgeJobs = enriched.filter((j) => ["Applied", "Screening"].includes(j.status) && j.age >= NUDGE_DAYS);
  const topMatches = [...enriched].filter((j) => j.verdict !== "below" && j.status === "Not applied")
    .sort((a, b) => ((b.compFixed ?? 0) - (a.compFixed ?? 0)) || (((b.atsT || b.ats || {}).score ?? 0) - ((a.atsT || a.ats || {}).score ?? 0))).slice(0, 5);
  const firstName = (state.profile.name || "there").split(" ")[0];
  const initials = (state.profile.name || "?").split(" ").map((w) => w[0]).slice(0, 2).join("");

  const sortHeader = (label, key) => (
    <th className="sortable" onClick={() => setSortBy((s) => ({ key, dir: s.key === key ? -s.dir : -1 }))}>
      {label} {sortBy.key === key ? (sortBy.dir === -1 ? "↓" : "↑") : ""}
    </th>
  );
  const NAV = [["dashboard", "⌂", "Dashboard"], ["table", "☰", "Job table"], ["board", "▦", "Pipeline board"], ["quickfill", "⧉", "Quick-fill"], ["criteria", "⚙", "Criteria"]];

  const jobActions = (j) => (
    <div className="actions">
      <button className="btn ghost" disabled={busy[j.id] === "ats"} onClick={() => runAts(j)}>{busy[j.id] === "ats" ? "Scanning…" : j.ats ? "Re-scan" : "ATS scan"}</button>
      <button className="btn ghost" disabled={busy[j.id] === "tailor"} onClick={() => state.tailored[j.id] ? setModal({ type: "tailor", job: j, data: state.tailored[j.id] }) : runTailor(j)}>{busy[j.id] === "tailor" ? "Working…" : state.tailored[j.id] ? "Tailored ✓" : "Tailor"}</button>
      {state.tailored[j.id] && !j.atsT && <button className="btn ghost" disabled={busy[j.id] === "ats"} onClick={() => runAts(j, true)}>Score tailored</button>}
      <button className="btn ghost" disabled={busy[j.id] === "note"} onClick={() => runOutreach(j)}>{busy[j.id] === "note" ? "Working…" : "Outreach"}</button>
      <a className="btn dark" href={j.link} target="_blank" rel="noreferrer">Apply ↗</a>
    </div>
  );

  return (
    <div className="app">
      <style>{`
        * { box-sizing: border-box; }
        .app { min-height: 100vh; background: #EDF0F5; color: #1A2233; font-family: -apple-system, "Segoe UI", system-ui, Roboto, "Helvetica Neue", sans-serif; display: flex; }
        .sm { font-size: 12.5px; } .muted { color: #7A8699; }
        /* sidebar */
        .side { width: 218px; background: #fff; border-right: 1px solid #E6EAF0; padding: 22px 14px; display: flex; flex-direction: column; gap: 4px; position: sticky; top: 0; height: 100vh; }
        .logo { display: flex; align-items: center; gap: 9px; padding: 0 8px 18px; }
        .logo-mark { width: 30px; height: 30px; border-radius: 9px; background: #1F2A44; color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 13px; }
        .logo-name { font-weight: 800; font-size: 15.5px; letter-spacing: -0.02em; }
        .nav-item { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 10px; border: none; background: none; color: #5B6779; font-size: 13.5px; font-weight: 600; cursor: pointer; text-align: left; width: 100%; }
        .nav-item.on { background: #1F2A44; color: #fff; }
        .nav-item:not(.on):hover { background: #F1F4F9; }
        .nav-icon { width: 18px; text-align: center; opacity: 0.85; }
        .side-foot { margin-top: auto; display: flex; align-items: center; gap: 10px; padding: 10px 8px; border-top: 1px solid #EEF1F6; }
        .avatar { width: 36px; height: 36px; border-radius: 50%; background: #1F2A44; color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 13px; flex: none; }
        /* main */
        .main { flex: 1; padding: 26px 30px; max-width: 1120px; margin: 0 auto; min-width: 0; }
        .pagehead { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; flex-wrap: wrap; margin-bottom: 20px; }
        .pagehead h1 { margin: 0; font-size: 23px; letter-spacing: -0.02em; }
        .pagehead p { margin: 4px 0 0; color: #7A8699; font-size: 13.5px; }
        .btn { border-radius: 10px; padding: 9px 14px; font-size: 12.5px; font-weight: 700; cursor: pointer; border: 1px solid transparent; text-decoration: none; display: inline-flex; align-items: center; gap: 6px; }
        .btn.dark { background: #1F2A44; color: #fff; }
        .btn.dark:hover { background: #2A3757; }
        .btn.ghost { background: #fff; border-color: #DDE3EC; color: #33405A; }
        .btn.ghost:hover { border-color: #B9C3D4; }
        .btn:disabled { opacity: 0.55; cursor: wait; }
        .btn:focus-visible, .nav-item:focus-visible, .chip-copy:focus-visible { outline: 2px solid #1F2A44; outline-offset: 2px; }
        .scan-msg { font-size: 12px; color: #0E9F6E; font-weight: 600; }
        /* cards */
        .card { background: #fff; border: 1px solid #E9EDF3; border-radius: 16px; padding: 18px; }
        .statgrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; margin-bottom: 20px; }
        .stat-head { display: flex; align-items: center; gap: 9px; }
        .stat-icon { width: 32px; height: 32px; border-radius: 9px; display: flex; align-items: center; justify-content: center; font-size: 15px; }
        .stat-label { font-size: 13px; font-weight: 700; color: #33405A; }
        .stat-row { display: flex; align-items: baseline; gap: 10px; margin-top: 12px; }
        .stat-value { font-size: 30px; font-weight: 800; letter-spacing: -0.03em; }
        .stat-note { font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 20px; }
        /* layout */
        .cols { display: grid; grid-template-columns: 1fr 320px; gap: 16px; align-items: start; }
        @media (max-width: 1000px) { .cols { grid-template-columns: 1fr; } .side { display: none; } .mobilenav { display: flex !important; } .main { padding: 18px; } }
        .mobilenav { display: none; gap: 6px; overflow-x: auto; padding-bottom: 12px; }
        .section-title { display: flex; justify-content: space-between; align-items: center; margin: 0 0 12px; }
        .section-title h2 { margin: 0; font-size: 15.5px; letter-spacing: -0.01em; }
        .linkbtn { background: none; border: none; color: #1D4ED8; font-size: 12.5px; font-weight: 700; cursor: pointer; }
        /* pills */
        .pill { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 700; padding: 4px 10px; border-radius: 20px; white-space: nowrap; }
        .pill-dot { width: 6px; height: 6px; border-radius: 50%; }
        /* match rows (dashboard) */
        .match { display: flex; align-items: center; gap: 12px; padding: 12px 4px; border-bottom: 1px solid #F0F3F8; }
        .match:last-child { border-bottom: none; }
        .match-ava { width: 38px; height: 38px; border-radius: 10px; background: #F1F4F9; color: #33405A; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 13px; flex: none; }
        .match-co { font-weight: 700; font-size: 13.5px; }
        .match-role { font-size: 12px; color: #7A8699; margin-top: 1px; }
        /* table */
        .tablecard { background: #fff; border: 1px solid #E9EDF3; border-radius: 16px; overflow: hidden; }
        .tablewrap { overflow-x: auto; }
        table.jobs { width: 100%; border-collapse: collapse; min-width: 860px; }
        table.jobs th { text-align: left; font-size: 11px; letter-spacing: 0.05em; text-transform: uppercase; color: #8A94A6; padding: 13px 14px; background: #FAFBFD; border-bottom: 1px solid #EDF0F5; white-space: nowrap; user-select: none; }
        th.sortable { cursor: pointer; }
        table.jobs td { padding: 14px; border-bottom: 1px solid #F0F3F8; font-size: 13px; vertical-align: middle; }
        table.jobs tr:last-child td { border-bottom: none; }
        table.jobs tr:hover td { background: #FAFBFD; }
        tr.below { opacity: 0.55; }
        .co { font-weight: 700; }
        .role { font-size: 12px; color: #7A8699; margin-top: 2px; max-width: 250px; line-height: 1.4; }
        .srcline { font-size: 11px; color: #A0A9B8; margin-top: 3px; }
        .cbar { position: relative; height: 5px; background: #EDF0F5; border-radius: 3px; margin-top: 5px; max-width: 130px; }
        .cbar-fill { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 3px; }
        .cbar-floor { position: absolute; top: -2.5px; bottom: -2.5px; width: 2px; background: #1F2A44; border-radius: 1px; }
        .actions { display: flex; gap: 6px; flex-wrap: wrap; }
        .statussel { background: #fff; border: 1px solid #DDE3EC; color: #33405A; font-size: 12px; font-weight: 600; border-radius: 8px; padding: 6px 8px; }
        .nudge { font-size: 11px; color: #B45309; background: #FEF3E2; border: 1px solid #FBE0B8; padding: 4px 10px; border-radius: 14px; cursor: pointer; font-weight: 700; white-space: nowrap; }
        .delta { font-size: 11.5px; color: #0E9F6E; font-weight: 700; }
        /* board */
        .kanban { display: grid; grid-template-columns: repeat(5, minmax(212px, 1fr)); gap: 12px; overflow-x: auto; }
        .kcol { background: #F4F6FA; border: 1px solid #E9EDF3; border-radius: 14px; padding: 10px; min-height: 220px; }
        .kcol.over { border-color: #1F2A44; background: #EFF3FA; }
        .kcol h4 { margin: 2px 4px 10px; font-size: 12px; color: #5B6779; display: flex; justify-content: space-between; text-transform: uppercase; letter-spacing: 0.04em; }
        .kcard { background: #fff; border: 1px solid #E9EDF3; border-radius: 12px; padding: 12px; margin-bottom: 8px; cursor: grab; box-shadow: 0 1px 2px rgba(16,24,40,0.04); }
        .kcard:active { cursor: grabbing; }
        /* chips (quick-fill) */
        .chipgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 12px; }
        .chip { background: #fff; border: 1px solid #E9EDF3; border-radius: 12px; padding: 12px 14px; }
        .chip-head { display: flex; justify-content: space-between; align-items: center; }
        .chip-label { font-size: 10.5px; letter-spacing: 0.06em; text-transform: uppercase; color: #8A94A6; font-weight: 700; }
        .chip-copy { background: #F1F4F9; border: none; color: #1F2A44; font-size: 11px; font-weight: 700; border-radius: 7px; padding: 4px 10px; cursor: pointer; }
        .chip-input { width: 100%; background: transparent; border: none; color: #1A2233; font-size: 13.5px; font-weight: 600; margin-top: 5px; outline: none; }
        /* criteria */
        .critgrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; }
        .field label { display: block; font-size: 11px; letter-spacing: 0.05em; text-transform: uppercase; color: #8A94A6; font-weight: 700; margin-bottom: 6px; }
        .field input { width: 100%; background: #fff; border: 1px solid #DDE3EC; color: #1A2233; border-radius: 10px; padding: 10px 12px; font-size: 13.5px; font-weight: 600; }
        /* profile card */
        .pcard-head { display: flex; align-items: center; gap: 12px; }
        .pname { font-weight: 800; font-size: 15px; }
        .phead { font-size: 12px; color: #7A8699; margin-top: 2px; line-height: 1.4; }
        .pstats { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 14px; }
        .pstat { background: #F7F9FC; border-radius: 10px; padding: 10px; }
        .pstat b { display: block; font-size: 13px; }
        .pstat span { font-size: 10.5px; color: #8A94A6; text-transform: uppercase; letter-spacing: 0.04em; font-weight: 700; }
        /* modal */
        .overlay { position: fixed; inset: 0; background: rgba(16,24,40,0.45); display: flex; align-items: center; justify-content: center; padding: 20px; z-index: 50; }
        .sheet { background: #fff; border-radius: 18px; max-width: 620px; width: 100%; max-height: 84vh; overflow-y: auto; padding: 24px; box-shadow: 0 20px 50px rgba(16,24,40,0.2); }
        .sheet h3 { margin: 0 0 4px; font-size: 17px; }
        .sheet .sub { font-size: 13px; color: #7A8699; margin-bottom: 16px; }
        .sheet textarea, .sheet input[type=text] { width: 100%; background: #F7F9FC; border: 1px solid #DDE3EC; color: #1A2233; border-radius: 10px; padding: 11px; font-size: 13px; margin-bottom: 8px; }
        .block { background: #F7F9FC; border: 1px solid #EDF0F5; border-radius: 10px; padding: 13px; margin-bottom: 10px; font-size: 13px; line-height: 1.65; white-space: pre-wrap; }
        .blockhead { font-size: 11px; letter-spacing: 0.06em; text-transform: uppercase; color: #1D4ED8; font-weight: 800; margin: 14px 0 6px; }
        .footnote { font-size: 11.5px; color: #8A94A6; line-height: 1.6; margin-top: 18px; }
      `}</style>

      {/* sidebar */}
      <aside className="side">
        <div className="logo"><div className="logo-mark">P50</div><div className="logo-name">Pipeline50</div></div>
        {NAV.map(([k, ic, label]) => (
          <button key={k} className={"nav-item" + (nav === k ? " on" : "")} onClick={() => setNav(k)}>
            <span className="nav-icon">{ic}</span>{label}
            {k === "board" && nudgeJobs.length > 0 && <span className="pill" style={{ marginLeft: "auto", background: "#FEF3E2", color: "#B45309" }}>{nudgeJobs.length}</span>}
          </button>
        ))}
        <div className="side-foot">
          <div className="avatar">{initials}</div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{state.profile.name}</div>
            <div className="muted" style={{ fontSize: 11, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{state.profile.email}</div>
          </div>
        </div>
      </aside>

      <main className="main">
        {/* mobile nav */}
        <div className="mobilenav">
          {NAV.map(([k, ic, label]) => (
            <button key={k} className={"btn " + (nav === k ? "dark" : "ghost")} onClick={() => setNav(k)}>{label}</button>
          ))}
        </div>

        {/* header */}
        <div className="pagehead">
          <div>
            <h1>{nav === "dashboard" ? `Welcome back, ${firstName}.` : nav === "table" ? "Job table" : nav === "board" ? "Pipeline board" : nav === "quickfill" ? "Quick-fill fields" : "Matching criteria"}</h1>
            <p>{nav === "dashboard" ? `${clears.length} jobs clear your ₹${crit.minFixed}L floor · ${inPlay.length} in play · ${nudgeJobs.length} need a follow-up` :
                nav === "table" ? "Every tracked job, sortable. Below-floor jobs are hidden by default (Criteria → show)." :
                nav === "board" ? "Drag cards between stages. Amber chips mean a follow-up is overdue." :
                nav === "quickfill" ? "One-click copy for application forms. Edits save automatically." :
                "These drive everything — verdicts re-grade live when you change the floor."}</p>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            {scanMsg && <span className="scan-msg">{scanMsg}</span>}
            {!scanMsg && state.lastScan && <span className="muted sm">Scanned {new Date(state.lastScan).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</span>}
            <button className="btn ghost" onClick={() => setModal({ type: "addjob" })}>+ Add job</button>
            {(() => { const n = state.jobs.filter((j) => j.jd && j.jd.trim() && !state.ats[j.id]).length;
              return n > 0 ? <button className="btn ghost" disabled={scoreAllBusy} onClick={scoreAll}>{scoreAllBusy ? "Scoring…" : `Score all ATS (${n})`}</button> : null; })()}
            <button className="btn dark" disabled={scanBusy} onClick={scanJobs}>{scanBusy ? "Scanning Indeed…" : "⟳ Scan latest jobs"}</button>
          </div>
        </div>

        {/* ------- DASHBOARD ------- */}
        {nav === "dashboard" && (
          <>
            <div className="statgrid">
              <StatCard icon="▣" label="Jobs tracked" value={enriched.length} note={`${visible.length} visible`} tint={{ bg: "#E8EFFD", color: "#1D4ED8" }} />
              <StatCard icon="₹" label="Clear your floor" value={clears.length} note={`floor ₹${crit.minFixed}L`} tint={{ bg: "#E7F7F0", color: "#0E9F6E" }} />
              <StatCard icon="◷" label="In play" value={inPlay.length} note="applied → offer" tint={{ bg: "#F1EBFD", color: "#7C3AED" }} />
              <StatCard icon="!" label="Need follow-up" value={nudgeJobs.length} note={`${NUDGE_DAYS}+ days silent`} tint={{ bg: "#FEF3E2", color: "#B45309" }} />
            </div>
            <div className="cols">
              <div style={{ display: "grid", gap: 16 }}>
                <div className="card">
                  <div className="section-title"><h2>Top matches to act on</h2><button className="linkbtn" onClick={() => setNav("table")}>View all →</button></div>
                  {topMatches.length === 0 && <div className="muted sm">Nothing pending — scan for fresh jobs or loosen criteria.</div>}
                  {topMatches.map((j) => {
                    const vm = VERDICT_META[j.verdict];
                    const score = (j.atsT || j.ats || {}).score;
                    return (
                      <div key={j.id} className="match">
                        <div className="match-ava">{j.company.slice(0, 2).toUpperCase()}</div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="match-co">{j.company}</div>
                          <div className="match-role">{j.role} · {j.location}</div>
                        </div>
                        {score != null && <Ring score={score} size={36} />}
                        <Pill meta={vm}>{vm.label}</Pill>
                        <a className="btn dark" href={j.link} target="_blank" rel="noreferrer">Apply</a>
                      </div>
                    );
                  })}
                </div>
                {nudgeJobs.length > 0 && (
                  <div className="card">
                    <div className="section-title"><h2>Waiting on a reply</h2></div>
                    {nudgeJobs.map((j) => (
                      <div key={j.id} className="match">
                        <div className="match-ava">{j.company.slice(0, 2).toUpperCase()}</div>
                        <div style={{ flex: 1 }}>
                          <div className="match-co">{j.company}</div>
                          <div className="match-role">{j.role} · {j.status.toLowerCase()} {j.age} days ago</div>
                        </div>
                        <button className="nudge" disabled={busy[j.id] === "note"} onClick={() => runFollowup(j, j.age)}>{busy[j.id] === "note" ? "Drafting…" : "Draft follow-up"}</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {/* right: profile */}
              <div style={{ display: "grid", gap: 16 }}>
                <div className="card">
                  <div className="pcard-head">
                    <div className="avatar" style={{ width: 46, height: 46, fontSize: 16 }}>{initials}</div>
                    <div>
                      <div className="pname">{state.profile.name}</div>
                      <div className="phead">{state.profile.headline}</div>
                    </div>
                  </div>
                  <div className="pstats">
                    <div className="pstat"><b>{state.profile.currentCompany}</b><span>Current</span></div>
                    <div className="pstat"><b>{state.profile.experience}</b><span>Experience</span></div>
                    <div className="pstat"><b>{state.profile.location}</b><span>Location</span></div>
                    <div className="pstat"><b>{state.profile.expectedCtc}</b><span>Expected</span></div>
                  </div>
                  <div style={{ marginTop: 12 }}>
                    <button className="btn ghost" style={{ width: "100%", justifyContent: "center" }} onClick={() => setNav("quickfill")}>Open quick-fill fields</button>
                  </div>
                </div>
                <div className="card">
                  <div className="section-title"><h2>Matching on</h2><button className="linkbtn" onClick={() => setNav("criteria")}>Edit</button></div>
                  <div className="sm" style={{ display: "grid", gap: 8 }}>
                    <div><span className="muted">Floor</span> — <b>₹{crit.minFixed}L fixed</b></div>
                    <div><span className="muted">Roles</span> — {crit.roles}</div>
                    <div><span className="muted">Locations</span> — {crit.locations.join(", ")}</div>
                    <div><span className="muted">Companies</span> — {crit.companyBar}</div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* ------- TABLE ------- */}
        {nav === "table" && (
          <>
            <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
              {["All", ...crit.locations].map((l) => (
                <button key={l} className={"btn " + (locFilter === l ? "dark" : "ghost")} onClick={() => setLocFilter(l)}>{l}</button>
              ))}
            </div>
            <div className="tablecard"><div className="tablewrap">
              <table className="jobs">
                <thead><tr>
                  {sortHeader("Company / role", "company")}
                  <th>Location</th>
                  {sortHeader("Compensation", "compFixed")}
                  <th>Verdict</th>
                  {sortHeader("ATS fit", "ats")}
                  <th>Status</th>
                  <th>Actions</th>
                </tr></thead>
                <tbody>
                  {visible.length === 0 && <tr><td colSpan="7" style={{ padding: 36, textAlign: "center", color: "#8A94A6" }}>Nothing matches these filters. Scan for fresh jobs, add one manually, or loosen the criteria.</td></tr>}
                  {visible.map((j) => {
                    const vm = VERDICT_META[j.verdict];
                    const needsNudge = ["Applied", "Screening"].includes(j.status) && j.age >= NUDGE_DAYS;
                    return (
                      <tr key={j.id} className={j.verdict === "below" ? "below" : ""}>
                        <td>
                          <div className="co">{j.company}</div>
                          <div className="role">{j.role}</div>
                          <div className="srcline">{j.source} · {j.posted}</div>
                        </td>
                        <td className="sm" style={{ whiteSpace: "nowrap", color: "#5B6779" }}>{j.location}</td>
                        <td>
                          <CompCell fixed={j.compFixed} total={j.compTotal} floor={crit.minFixed} />
                          <div className="muted" style={{ fontSize: 11, maxWidth: 190, lineHeight: 1.45, marginTop: 4 }}>{j.compNote}</div>
                        </td>
                        <td><Pill meta={vm}>{vm.label}</Pill></td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            {j.ats ? <Ring score={j.ats.score} /> : <span className="muted sm">—</span>}
                            {j.atsT && <span className="delta">→ {j.atsT.score}</span>}
                          </div>
                          {j.ats && <button className="linkbtn" style={{ padding: 0, marginTop: 4 }} onClick={() => setModal({ type: "ats", job: j })}>Why this score?</button>}
                        </td>
                        <td>
                          <select className="statussel" value={j.status} onChange={(e) => setStatus(j.id, e.target.value)}>
                            {ALL_STATUSES.map((st) => <option key={st}>{st}</option>)}
                          </select>
                          {needsNudge && <div style={{ marginTop: 6 }}><button className="nudge" disabled={busy[j.id] === "note"} onClick={() => runFollowup(j, j.age)}>{busy[j.id] === "note" ? "Drafting…" : `${j.age}d silent`}</button></div>}
                        </td>
                        <td>{jobActions(j)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div></div>
          </>
        )}

        {/* ------- BOARD ------- */}
        {nav === "board" && (
          <div className="kanban">
            {PIPELINE_COLS.map((col) => {
              const colJobs = visible.filter((j) => j.status === col);
              return (
                <div key={col} className="kcol"
                  onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add("over"); }}
                  onDragLeave={(e) => e.currentTarget.classList.remove("over")}
                  onDrop={(e) => { e.currentTarget.classList.remove("over"); if (dragId) setStatus(dragId, col); setDragId(null); }}>
                  <h4><span>{col}</span><span>{colJobs.length}</span></h4>
                  {colJobs.map((j) => {
                    const vm = VERDICT_META[j.verdict];
                    const needsNudge = ["Applied", "Screening"].includes(j.status) && j.age >= NUDGE_DAYS;
                    const score = (j.atsT || j.ats || {}).score;
                    return (
                      <div key={j.id} className="kcard" draggable onDragStart={() => setDragId(j.id)}>
                        <div className="co" style={{ fontSize: 13 }}>{j.company}</div>
                        <div className="role" style={{ fontSize: 11.5 }}>{j.role}</div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
                          <Pill meta={vm}>{vm.label}</Pill>
                          {score != null && <span className="sm" style={{ fontWeight: 800, color: score >= 75 ? "#0E9F6E" : "#B45309" }}>{score}</span>}
                        </div>
                        {needsNudge && <button className="nudge" style={{ marginTop: 8, width: "100%" }} disabled={busy[j.id] === "note"} onClick={() => runFollowup(j, j.age)}>{busy[j.id] === "note" ? "Drafting…" : `${j.age}d silent — follow up`}</button>}
                      </div>
                    );
                  })}
                  {colJobs.length === 0 && <div className="muted" style={{ fontSize: 11.5, textAlign: "center", padding: "20px 0" }}>Drag cards here</div>}
                </div>
              );
            })}
          </div>
        )}

        {/* ------- QUICK-FILL ------- */}
        {nav === "quickfill" && (
          <div className="chipgrid">
            {Object.entries(state.profile).map(([k, v]) => (
              <CopyChip key={k} label={k.replace(/([A-Z])/g, " $1")} value={v}
                onEdit={(nv) => update((s) => { s.profile[k] = nv; return s; })} />
            ))}
          </div>
        )}

        {/* ------- CRITERIA ------- */}
        {nav === "criteria" && (
          <div className="card">
            <div className="critgrid">
              <div className="field">
                <label>Min fixed CTC (₹ lakhs)</label>
                <input type="number" value={crit.minFixed} onChange={(e) => update((s) => { s.criteria.minFixed = Number(e.target.value) || 0; return s; })} />
              </div>
              <div className="field">
                <label>Target roles</label>
                <input type="text" value={crit.roles} onChange={(e) => update((s) => { s.criteria.roles = e.target.value; return s; })} />
              </div>
              <div className="field">
                <label>Locations (comma separated)</label>
                <input type="text" value={crit.locations.join(", ")} onChange={(e) => update((s) => { s.criteria.locations = e.target.value.split(",").map((x) => x.trim()).filter(Boolean); return s; })} />
              </div>
              <div className="field">
                <label>Company bar</label>
                <input type="text" value={crit.companyBar} onChange={(e) => update((s) => { s.criteria.companyBar = e.target.value; return s; })} />
              </div>
              <div className="field">
                <label>Below-floor jobs</label>
                <button className="btn ghost" onClick={() => update((s) => { s.criteria.showBelow = !s.criteria.showBelow; return s; })}>
                  {crit.showBelow ? "Shown — click to hide" : "Hidden — click to show"}
                </button>
              </div>
            </div>
            <div className="footnote">Changing the floor re-grades every job instantly. The scan button also reads these — edit here, scan with the new rules.</div>
          </div>
        )}

        <div className="footnote">
          Comp figures are self-reported estimates (levels.fyi / 6figr / Glassdoor, Jun 2026) — negotiation anchors, not offers. You review everything and press submit yourself.
        </div>
      </main>

      {/* ------- modals ------- */}
      {modal && modal.type === "ats" && (() => {
        const j = enriched.find((x) => x.id === modal.job.id) || modal.job;
        const a = j.atsT || j.ats;
        return (
          <div className="overlay" onClick={() => setModal(null)}>
            <div className="sheet" onClick={(e) => e.stopPropagation()}>
              <h3>Why {a.score}? — {j.company}</h3>
              <div className="sub">{j.atsT ? "Score of the tailored version" : "Score of your default resume"} · {a.summary}</div>
              <div className="blockhead">Matched</div>
              <div className="block" style={{ color: "#0E9F6E" }}>{(a.matched || []).join(" · ") || "—"}</div>
              <div className="blockhead">Missing / weak</div>
              <div className="block" style={{ color: "#B91C1C" }}>{(a.missing || []).join(" · ") || "—"}</div>
              {j.ats && j.atsT && <div className="delta" style={{ fontSize: 13 }}>Default {j.ats.score} → tailored {j.atsT.score} ({j.atsT.score - j.ats.score >= 0 ? "+" : ""}{j.atsT.score - j.ats.score})</div>}
              <div style={{ marginTop: 14 }}><button className="btn ghost" onClick={() => setModal(null)}>Close</button></div>
            </div>
          </div>
        );
      })()}

      {modal && modal.type === "tailor" && (
        <div className="overlay" onClick={() => setModal(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h3>Tailored for {modal.job.company}</h3>
            <div className="sub">{modal.job.role} — paste into your master docx, then "Score tailored" to see the delta.</div>
            <div className="blockhead">Summary</div>
            <div className="block">{modal.data.summary}</div>
            <div className="blockhead">Skills line</div>
            <div className="block">{modal.data.skillsLine}</div>
            <div className="blockhead">Bullets</div>
            <div className="block">{(modal.data.bullets || []).map((b) => "— " + b).join("\n")}</div>
            {modal.data.gaps && <><div className="blockhead" style={{ color: "#B91C1C" }}>Honest gap</div><div className="block" style={{ color: "#B91C1C" }}>{modal.data.gaps}</div></>}
            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
              <button className="btn dark" onClick={() => copyText(`SUMMARY\n${modal.data.summary}\n\nSKILLS\n${modal.data.skillsLine}\n\nBULLETS\n${(modal.data.bullets || []).map((b) => "— " + b).join("\n")}`)}>Copy all</button>
              <button className="btn ghost" onClick={() => setModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {modal && modal.type === "note" && (
        <div className="overlay" onClick={() => setModal(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h3>{modal.title} — {modal.job.company}</h3>
            <div className="sub">Review, edit to taste, send it yourself.</div>
            <div className="block">{modal.data}</div>
            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
              <button className="btn dark" onClick={() => copyText(modal.data)}>Copy</button>
              <button className="btn ghost" onClick={() => setModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {modal && modal.type === "jd" && (
        <div className="overlay" onClick={() => setModal(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h3>Paste the job description</h3>
            <div className="sub">{modal.job.company} — {modal.job.role}. Scans and drafts need the real JD text.</div>
            <textarea rows={10} id="jdpaste" placeholder="Paste full JD text here…" />
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <button className="btn dark" onClick={() => {
                const val = document.getElementById("jdpaste").value;
                if (!val.trim()) return;
                update((s) => { const j = s.jobs.find((x) => x.id === modal.job.id); if (j) j.jd = val; return s; });
                setModal(null);
              }}>Save JD</button>
              <button className="btn ghost" onClick={() => setModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {modal && modal.type === "addjob" && (
        <div className="overlay" onClick={() => setModal(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h3>Add a job from any platform</h3>
            <div className="sub">LinkedIn, Naukri, company career page — paste the essentials.</div>
            {["Company", "Role title", "Location", "Job link (URL)", "Source (LinkedIn / Naukri / …)", "Est. fixed CTC in ₹L (blank = unverified)"].map((ph, i) => (
              <input key={i} type="text" id={"aj" + i} placeholder={ph} />
            ))}
            <textarea rows={6} id="aj-jd" placeholder="Paste full job description (needed for ATS scan)…" />
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <button className="btn dark" onClick={() => {
                const g = (i) => document.getElementById("aj" + i).value.trim();
                if (!g(0) || !g(1)) return;
                const fixedVal = parseFloat(g(5));
                update((s) => {
                  s.jobs.unshift({
                    id: "custom-" + Date.now(), company: g(0), role: g(1), location: g(2) || "—",
                    link: g(3) || "#", source: g(4) || "Manual",
                    posted: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
                    compFixed: isNaN(fixedVal) ? null : fixedVal, compTotal: isNaN(fixedVal) ? null : Math.round(fixedVal * 1.25),
                    compNote: isNaN(fixedVal) ? "Comp not verified — ask me in chat to research this company." : "User-entered estimate.",
                    jd: document.getElementById("aj-jd").value,
                  });
                  return s;
                });
                setModal(null);
              }}>Add to pipeline</button>
              <button className="btn ghost" onClick={() => setModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
