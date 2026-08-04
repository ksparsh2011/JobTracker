import { useState, useEffect, useRef } from "react";
import { storage } from "./storage.js";
import "./App.css";

// ─── Defaults ─────────────────────────────────────────────────────────────────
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
  showOffRole: false,
  showLowAts: false,
  atsFloor: 55,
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

const DEFAULT_SKILL_PROFILE = {
  nodejs: "core", react: "core", nextjs: "core", nestjs: "core", express: "core",
  angular: "working", redux: "working", graphql: "working", dynamodb: "working",
  azure: "working", kubernetes: "working", cicd: "working", jest: "working",
  typescript: "core", javascript: "core", postgresql: "core", mongodb: "core",
  redis: "core", sql: "core", gcp: "core", aws: "core", docker: "core",
  rest: "core", microservices: "core", systemdesign: "core",
};

const SEED_JOBS = [
  { id: "okta-staff", company: "Okta (Auth0)", role: "Staff Software Engineer — Node.js", location: "Bengaluru (Hybrid)", source: "Indeed", posted: "Mar 17, 2026", link: "https://to.indeed.com/aazdjlpvcx4n", compFixed: 52, compTotal: 84,
    compNote: "levels.fyi: Staff median ₹83.8L total, base ~₹52L. Glassdoor Staff avg ₹84.8L.",
    jd: `Staff Software Engineer, Core Frontier team (new team, Bengaluru) within Core Identity — owns authentication pipeline, identity protocols, user sessions for Auth0 (100M+ daily logins). NodeJS backend (TypeScript/JavaScript), MongoDB, PostgreSQL, Redis, multi-cloud AWS + Azure. Responsibilities: founding staff member setting technical bar; lead design and delivery of features (Native to Web, Cross-App Access, Custom Token Exchange); own technical quality, security, reliability, scalability; drive architectural improvements; mentor engineers; on-call rotation. Requirements: 8+ years professional software development; proficiency designing and building services with Node.js (JS or TS); experience creating public secure APIs and front ends; distributed systems in cloud (AWS, Azure); testing strategies (unit, integration, e2e); track record driving technical alignment across teams and mentoring senior ICs; product-oriented mindset. Nice to have: IAM domain, security engineering principles, application security.` },
  { id: "equinix-srstaff", company: "Equinix", role: "Senior Staff Software Engineer (Full-Stack)", location: "Bengaluru (Hybrid)", source: "Indeed", posted: "Jun 22, 2026", link: "https://to.indeed.com/aah7gfw8k49x", compFixed: 50, compTotal: 75,
    compNote: "6figr: SWE avg ₹48.4L, top 10% ₹69L+. levels.fyi T4 ~₹82L total. Sr Staff should land above these.",
    jd: `Senior Staff Software Engineer (Full-Stack), Bengaluru, hybrid. Lead design and architecture of scalable distributed full-stack applications. Stack: Java (Spring Boot), React/Redux, PostgreSQL, Redis, Solr, AWS cloud-native. Define engineering standards; own CI/CD pipelines, release processes, deployments; observability via logging, monitoring, performance tracking; code reviews; mentor engineers; architecture documents and runbooks. Requirements: 9+ years full stack; strong Java/Spring Boot and React/Redux; deep system design and distributed systems; workflow engines (Temporal); rules engines (Drools, GoRules); PostgreSQL, Redis, Solr; Git and CI/CD; AWS cloud-native architecture; stakeholder management. Good to have: microservices, event-driven architecture, AI-assisted development, observability tools.` },
  { id: "equinix-staff", company: "Equinix", role: "Staff Software Engineer (Full-Stack)", location: "Bengaluru (Hybrid)", source: "Indeed", posted: "Jun 19, 2026", link: "https://to.indeed.com/aay88jgxd2lx", compFixed: 45, compTotal: 65,
    compNote: "Glassdoor Staff base ₹30–40L; 6figr avg ₹48–53L overall. Negotiable at top of band.",
    jd: `Staff Software Engineer (Full-Stack), Bengaluru. Java Spring Boot + React/Redux, PostgreSQL, Redis, Solr, AWS, Temporal workflow engine, CI/CD ownership, mentorship, architecture documentation.` },
  { id: "citi-lead", company: "Citi", role: "Lead Full Stack Engineer — React/Node.js", location: "Pune (Finance Tech)", source: "Indeed", posted: "Jun 09, 2026", link: "https://to.indeed.com/aaz9z9nggm8g", compFixed: 42, compTotal: 50,
    compNote: "6figr Citi SWE top 10% ₹39L+, top 1% ₹56L. VP grade ~₹55L total. Ask the grade (C12 vs C13/VP) in call one.",
    jd: `Lead Full Stack Engineer, Citi Finance Technology, Pune. 7–10 years application development. Must have: 7+ years full stack with React, TypeScript, Node.js, plus Java/JVM (Java, Kotlin), microservices; UI framework design with React; API development; Spring / Spring Cloud / Spring Data JPA / Spring Boot microservices; TDD with Jest, Cypress, JUnit, Mockito; AWS or GCP advantage; OpenShift, Docker, Kubernetes; Jenkins, Tekton, uDeploy, Harness, NPM, Maven, Gradle; SQL, MongoDB, Oracle. Responsibilities: manage technology standards; IT project leadership; coaching team members; negotiate with senior leaders.` },
  { id: "synopsys-staff", company: "Synopsys", role: "Staff Engineer, Software Engineering", location: "Bengaluru", source: "Indeed", posted: "Jun 05, 2026", link: "https://to.indeed.com/aazd2ww8k484", compFixed: null, compTotal: null, compNote: "Not verified — Synopsys India staff bands typically ₹40–65L total.", jd: "" },
  { id: "cba-senior", company: "Commonwealth Bank of Australia", role: "Senior Software Engineer", location: "Bengaluru", source: "Indeed", posted: "Mar 25, 2026", link: "https://to.indeed.com/aav6plvjglxc", compFixed: null, compTotal: null, compNote: "Not verified — CBA India tech hub pays competitively for senior roles.", jd: "" },
  { id: "zendesk-sr", company: "Zendesk", role: "Senior Software Engineer (Backend/Fullstack)", location: "Pune", source: "Indeed", posted: "Mar 06, 2026", link: "https://to.indeed.com/aa7llfcpqfyx", compFixed: 30, compTotal: 40, compNote: "levels.fyi Pune Senior SE ₹37.2L total, max reported ₹41.8L.", jd: "" },
  { id: "optum-sr", company: "Optum (UnitedHealth)", role: "Senior SE — React Native + Node.js", location: "Pune", source: "Indeed", posted: "Jun 16, 2026", link: "https://to.indeed.com/aazj98ccfrlm", compFixed: 22, compTotal: 28, compNote: "levels.fyi Optum India SWE median ₹21.8L total, max ₹35.4L.", jd: "" },
  { id: "rippling-srstaff", company: "Rippling", role: "Senior Staff Software Engineer", location: "Bengaluru", source: "Indeed", posted: "Mar 06, 2026", link: "https://to.indeed.com/aa8s8qhxpmwb", compFixed: null, compTotal: null, compNote: "Top-of-market India payer at staff levels. Ask me to verify exact bands.", jd: "" },
  { id: "databricks-em", company: "Databricks", role: "Senior Engineering Manager — Backend", location: "Bengaluru", source: "Indeed", posted: "May 29, 2026", link: "https://to.indeed.com/aav6gjsg8tn2", compFixed: null, compTotal: null, compNote: "Top-of-market payer; EM bands in India are typically well above your floor.", jd: "" },
  { id: "expedia-srmgr", company: "Expedia Group", role: "Senior Manager, Software Development Engineering", location: "Bengaluru", source: "Indeed", posted: "Apr 24, 2026", link: "https://to.indeed.com/aar27nxxztg8", compFixed: null, compTotal: null, compNote: "People-management track. Expedia India senior manager bands not verified yet.", jd: "" },
  { id: "lowes-srmgr", company: "Lowe's (India Tech Hub)", role: "Senior Manager, Software Engineering — Full Stack", location: "Bengaluru", source: "Indeed", posted: "Jun 07, 2026", link: "https://to.indeed.com/aapms2bjdqy9", compFixed: null, compTotal: null, compNote: "Large GCC, management track, full-stack scope matches yours. Bands unverified.", jd: "" },
  { id: "mastercard-srprin", company: "Mastercard", role: "Sr. Principal Software Engineer", location: "Pune", source: "Indeed", posted: "Feb 27, 2026", link: "https://to.indeed.com/aaqxpjglz8d6", compFixed: null, compTotal: null, compNote: "Sr Principal is a high band — verify, likely clears. Older posting; may be evergreen.", jd: "" },
  { id: "zendesk-staff-fe", company: "Zendesk", role: "Staff Software Engineer (Frontend)", location: "Pune", source: "Indeed", posted: "Mar 06, 2026", link: "https://to.indeed.com/aag4j7zh64pb", compFixed: null, compTotal: null, compNote: "Staff may reach ~₹50L total — verify before investing.", jd: "" },
];

const PIPELINE_COLS = ["Not applied", "Applied", "Screening", "Interview", "Offer"];
const ALL_STATUSES  = [...PIPELINE_COLS, "Rejected", "Skipped"];
const STORAGE_KEY   = "jobhunt-v2";
const NUDGE_DAYS    = 7;

// ─── Helpers ──────────────────────────────────────────────────────────────────
function computeVerdict(job, minFixed) {
  if (job.compFixed == null) return "verify";
  if (job.compFixed >= minFixed) return "clears";
  if (job.compFixed >= minFixed * 0.8) return "borderline";
  return "below";
}
// Comp research is cached per company+level so one Okta Staff verification
// covers every future Okta Staff listing. Must mirror levelOf in server/index.js.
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
const VERDICT_META = {
  clears:     { label: "Clears floor", color: "#065F46", bg: "#ECFDF5", dot: "#059669" },
  borderline: { label: "Borderline",   color: "#92400E", bg: "#FFFBEB", dot: "#D97706" },
  verify:     { label: "Verify comp",  color: "#1E40AF", bg: "#EFF6FF", dot: "#2563EB" },
  below:      { label: "Below floor",  color: "#991B1B", bg: "#FEF2F2", dot: "#DC2626" },
};
const STATUS_COLORS = {
  "Not applied": "#475569", Applied: "#2563EB", Screening: "#7C3AED",
  Interview: "#D97706", Offer: "#059669", Rejected: "#DC2626", Skipped: "#94A3B8",
};
function daysSince(ts) { return ts ? Math.floor((Date.now() - ts) / 86400000) : 0; }
function roleKeywords(rolesStr) {
  return Array.from(new Set((rolesStr || "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 2)));
}
function roleMatchesCriteria(jobRole, rolesStr) {
  const words = roleKeywords(rolesStr);
  if (words.length === 0) return true;
  const role = (jobRole || "").toLowerCase();
  return words.some((w) => new RegExp(`\\b${w}\\b`).test(role));
}
async function copyText(t) {
  try {
    await navigator.clipboard.writeText(t);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = t; ta.style.cssText = "position:fixed;opacity:0;pointer-events:none";
    document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta);
  }
}
async function callClaude(body) {
  const response = await fetch("/api/claude", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 1000, ...body }),
  });
  const data = await response.json();
  if (!response.ok) {
    const errMsg = data.error?.message || (typeof data.error === "string" ? data.error : null) || `API error ${response.status}`;
    throw new Error(String(errMsg));
  }
  const texts = (data.content || []).filter((b) => b.type === "text").map((b) => b.text);
  const raw = (texts[texts.length - 1] || "").trim();
  if (!raw) throw new Error("Empty response from Claude — try again");
  // Strip markdown code fences, then find the JSON object/array anywhere in the text
  const stripped = raw.replace(/```json\n?|```\n?/g, "").trim();
  const match = stripped.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("Claude did not return valid JSON — try again");
  return match[0];
}
const atsPrompt      = (resume, jd) => `You are a strict ATS matching engine. Compare resume vs job description. Score 0-100 (85+ only for near-perfect stack overlap).\n\nRESUME:\n${resume}\n\nJOB DESCRIPTION:\n${jd}\n\nRespond ONLY valid JSON, no markdown:\n{"score": <int>, "matched": [<up to 8 matched keywords>], "missing": [<up to 8 missing/weak JD keywords>], "summary": "<one blunt sentence on fit>"}`;
const tailorPrompt   = (resume, jd, company, role) => `Tailor a senior engineer's resume for: ${role} at ${company}. Style: plain, human, confident, zero AI-sounding language. Bullets start with a verb, concrete metrics where true. Do NOT invent experience.\n\nRESUME:\n${resume}\n\nJOB DESCRIPTION:\n${jd}\n\nRespond ONLY valid JSON:\n{"summary": "<3-sentence resume summary targeting this JD>", "skillsLine": "<10-12 comma-separated skills, JD-critical first>", "bullets": [<5 rewritten bullets from real resume facts>], "gaps": "<one honest sentence on what he lacks vs JD and how to handle it in interviews>"}`;
const outreachPrompt = (resume, jd, company, role) => `Write a short LinkedIn note (under 110 words) from a senior engineer to the likely hiring manager for ${role} at ${company}. Tone: human, direct, specific — no flattery, no AI phrasing, no "I hope this finds you well". Reference one concrete JD requirement, connect it to one real resume achievement with a number, end asking for a 15-minute chat.\n\nRESUME:\n${resume}\n\nJOB DESCRIPTION:\n${jd}\n\nRespond ONLY valid JSON: {"note": "<the message>"}`;
const followupPrompt = (company, role, days) => `Write a polite, short (under 70 words) follow-up message for a job application: ${role} at ${company}, applied ${days} days ago, no response. Human tone, not needy, restates interest in one line, offers availability. Respond ONLY valid JSON: {"note": "<the message>"}`;

// ─── Icons ────────────────────────────────────────────────────────────────────
const ICONS = {
  home:      <path d="M3 9.5L10 4l7 5.5V17a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z" />,
  list:      <><line x1="4" y1="6" x2="16" y2="6"/><line x1="4" y1="10" x2="16" y2="10"/><line x1="4" y1="14" x2="16" y2="14"/></>,
  board:     <><rect x="3" y="4" width="4" height="12" rx="1"/><rect x="8" y="4" width="4" height="8" rx="1"/><rect x="13" y="4" width="4" height="10" rx="1"/></>,
  file:      <><path d="M13 2H6a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V7z"/><polyline points="13 2 13 7 18 7"/></>,
  copy:      <><rect x="6" y="3" width="8" height="3" rx="1"/><rect x="4" y="5" width="12" height="13" rx="2"/></>,
  settings:  <><line x1="4" y1="6" x2="16" y2="6"/><circle cx="12" cy="6" r="1.6"/><line x1="4" y1="10" x2="16" y2="10"/><circle cx="7" cy="10" r="1.6"/><line x1="4" y1="14" x2="16" y2="14"/><circle cx="13" cy="14" r="1.6"/></>,
  refresh:   <path d="M4 10a6 6 0 106-6H8m0 0L5 1m3 3L5 7" strokeLinejoin="round"/>,
  plus:      <><line x1="10" y1="4" x2="10" y2="16"/><line x1="4" y1="10" x2="16" y2="10"/></>,
  external:  <><path d="M14 3h3v3M10 10l7-7"/><path d="M7 5H4a1 1 0 00-1 1v10a1 1 0 001 1h10a1 1 0 001-1v-3"/></>,
  close:     <><line x1="5" y1="5" x2="15" y2="15"/><line x1="15" y1="5" x2="5" y2="15"/></>,
  check:     <polyline points="4 10 8 14 16 6"/>,
  clock:     <><circle cx="10" cy="10" r="7"/><path d="M10 6v4l3 2"/></>,
  brief:     <><rect x="3" y="7" width="14" height="9" rx="1.5"/><path d="M7 7V5a1 1 0 011-1h4a1 1 0 011 1v2"/></>,
  rupee:     <><path d="M6 4h8M6 8h8M10 8v8M6 16h4"/><path d="M6 6a4 4 0 004 0"/></>,
  bell:      <><path d="M10 3a4 4 0 00-4 4v2.5c0 .8-.3 1.6-.9 2.2L4 13h12l-1.1-1.3c-.6-.6-.9-1.4-.9-2.2V7a4 4 0 00-4-4z"/><path d="M8.5 16a1.5 1.5 0 003 0"/></>,
  upload:    <><polyline points="16 16 10 10 4 16"/><line x1="10" y1="10" x2="10" y2="20"/></>,
};
function Icon({ name, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor"
      strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {ICONS[name]}
    </svg>
  );
}

// ─── Small shared components ───────────────────────────────────────────────────
function AtsBadge({ score }) {
  const color = score >= 75 ? "#059669" : score >= 55 ? "#D97706" : "#DC2626";
  const bg    = score >= 75 ? "#ECFDF5" : score >= 55 ? "#FFFBEB" : "#FEF2F2";
  return (
    <span className="ats-badge" style={{ background: bg, color }}
      role="img" aria-label={`ATS score ${score}`}>{score}</span>
  );
}
function VerdictPill({ verdict }) {
  const m = VERDICT_META[verdict];
  return (
    <span className="pill" style={{ color: m.color, background: m.bg }}>
      <span className="pill-dot" style={{ background: m.dot || m.color }} aria-hidden="true" />
      {m.label}
    </span>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function Pipeline50() {
  const [state,         setState]         = useState(null);
  const [nav,           setNav]           = useState("overview");
  const [locFilter,     setLocFilter]     = useState("All");
  const [sortBy,        setSortBy]        = useState({ key: "compFixed", dir: -1 });
  const [busy,          setBusy]          = useState({});
  const [modal,         setModal]         = useState(null);
  const [dragId,        setDragId]        = useState(null);
  const [scanBusy,      setScanBusy]      = useState(false);
  const [scanMsg,       setScanMsg]       = useState({ text: "", type: "" });
  const [scoreAllBusy,  setScoreAllBusy]  = useState(false);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [settingsTab,   setSettingsTab]   = useState("criteria");
  const [jdText,        setJdText]        = useState("");
  const [copyStates,    setCopyStates]    = useState({});
  const [newJob,        setNewJob]        = useState({ company: "", role: "", location: "", link: "", source: "", compFixed: "", jd: "" });
  const [newJobErrs,    setNewJobErrs]    = useState({});
  const saveTimer = useRef(null);
  const [colWidths, setColWidths] = useState({ dot: 10, company: 190, role: 180, location: 76, comp: 66, ats: 52, status: 118, apply: 32 });
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const [noteDraft, setNoteDraft] = useState("");

  function showToast(text, type = "err") {
    setToast({ text, type });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 6000);
  }

  // ── Init ───────────────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      let loaded = null;
      try {
        const res = await storage.get(STORAGE_KEY);
        if (res && res.value) loaded = JSON.parse(res.value);
      } catch { /* first run */ }
      if (loaded) {
        const known = new Set((loaded.jobs || []).map((j) => j.id));
        SEED_JOBS.forEach((seed) => { if (!known.has(seed.id)) loaded.jobs.push(seed); });
        loaded.criteria    = loaded.criteria    || DEFAULT_CRITERIA;
        loaded.skillProfile = loaded.skillProfile || DEFAULT_SKILL_PROFILE;
        loaded.statusAt    = loaded.statusAt    || {};
        loaded.atsT        = loaded.atsT        || {};
        loaded.notes       = loaded.notes       || {};
        loaded.events      = loaded.events      || {};
        loaded.compCache   = loaded.compCache   || {};
        loaded.snoozeUntil = loaded.snoozeUntil || {};
        // the daily auto-scan may have added jobs while the browser was closed
        if (loaded.lastAutoScan && !loaded.lastAutoScan.seen && loaded.lastAutoScan.added > 0) {
          setScanMsg({ text: `Daily auto-scan added ${loaded.lastAutoScan.added} new job${loaded.lastAutoScan.added > 1 ? "s" : ""} while you were away`, type: "ok" });
          setTimeout(() => setScanMsg({ text: "", type: "" }), 10000);
          loaded.lastAutoScan.seen = true;
        }
      }
      setState(loaded || {
        profile: DEFAULT_PROFILE, resume: DEFAULT_RESUME,
        jobs: SEED_JOBS, statuses: {}, statusAt: {}, ats: {}, atsT: {}, tailored: {}, notes: {},
        events: {}, compCache: {}, snoozeUntil: {},
        criteria: DEFAULT_CRITERIA, skillProfile: DEFAULT_SKILL_PROFILE,
      });
    })();
  }, []);

  // ── State mutator ──────────────────────────────────────────────────────────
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
  const pushEvent = (s, jobId, type, text) => { (s.events[jobId] = s.events[jobId] || []).push({ ts: Date.now(), type, text }); };
  const setStatus = (jobId, status) => update((s) => {
    s.statuses[jobId] = status; s.statusAt[jobId] = Date.now();
    pushEvent(s, jobId, "status", `Status → ${status}`);
    return s;
  });
  const logNote = (jobId, text) => update((s) => { pushEvent(s, jobId, "note", text); return s; });
  const snooze  = (jobId, days = 3) => update((s) => { s.snoozeUntil[jobId] = Date.now() + days * 86400000; return s; });

  // ── AI actions ─────────────────────────────────────────────────────────────
  async function runAts(job, useTailored = false) {
    if (!job.jd || !job.jd.trim()) { setJdText(""); setModal({ type: "jd", job }); return; }
    setBusy((b) => ({ ...b, [job.id]: "ats" }));
    try {
      if (useTailored) {
        let resume = state.resume;
        if (state.tailored[job.id]) {
          const t = state.tailored[job.id];
          resume = `${state.resume}\n\n[TAILORED SUMMARY]\n${t.summary}\n[TAILORED SKILLS]\n${t.skillsLine}\n[TAILORED BULLETS]\n${(t.bullets || []).join("\n")}`;
        }
        const result = JSON.parse(await callClaude({ messages: [{ role: "user", content: atsPrompt(resume, job.jd) }] }));
        update((s) => { s.atsT[job.id] = result; return s; });
      } else {
        const r = await fetch("/api/score-job", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jd: job.jd, skillProfile: state.skillProfile }),
        });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "scoring failed");
        update((s) => { s.ats[job.id] = data; return s; });
      }
    } catch (e) { console.error(e); showToast(`ATS scan failed — ${e.message}`); }
    setBusy((b) => ({ ...b, [job.id]: null }));
  }
  async function runTailor(job) {
    if (!job.jd || !job.jd.trim()) { setJdText(""); setModal({ type: "jd", job }); return; }
    setBusy((b) => ({ ...b, [job.id]: "tailor" }));
    try {
      const result = JSON.parse(await callClaude({ messages: [{ role: "user", content: tailorPrompt(state.resume, job.jd, job.company, job.role) }] }));
      update((s) => { s.tailored[job.id] = result; return s; });
      setModal({ type: "tailor", job, data: result });
    } catch (e) { console.error(e); showToast(`Tailoring failed — ${e.message}`); }
    setBusy((b) => ({ ...b, [job.id]: null }));
  }
  async function runOutreach(job) {
    if (!job.jd || !job.jd.trim()) { setJdText(""); setModal({ type: "jd", job }); return; }
    setBusy((b) => ({ ...b, [job.id]: "note" }));
    try {
      const result = JSON.parse(await callClaude({ messages: [{ role: "user", content: outreachPrompt(state.resume, job.jd, job.company, job.role) }] }));
      update((s) => { s.notes[job.id] = result.note; pushEvent(s, job.id, "outreach", result.note); return s; });
      setModal({ type: "note", job, data: result.note, title: "Outreach note" });
    } catch (e) { console.error(e); showToast(`Outreach draft failed — ${e.message}`); }
    setBusy((b) => ({ ...b, [job.id]: null }));
  }
  async function runFollowup(job, days) {
    setBusy((b) => ({ ...b, [job.id]: "note" }));
    try {
      const result = JSON.parse(await callClaude({ messages: [{ role: "user", content: followupPrompt(job.company, job.role, days) }] }));
      update((s) => { pushEvent(s, job.id, "followup", result.note); return s; });
      setModal({ type: "note", job, data: result.note, title: "Follow-up draft" });
    } catch (e) { console.error(e); showToast(`Follow-up draft failed — ${e.message}`); }
    setBusy((b) => ({ ...b, [job.id]: null }));
  }
  async function verifyComp(job) {
    setBusy((b) => ({ ...b, [job.id]: "comp" }));
    try {
      const key = compCacheKey(job.company, job.role);
      let result = state.compCache[key];
      if (!result || result.fixedLpa == null) {
        const r = await fetch("/api/verify-comp", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ company: job.company, role: job.role, location: job.location }),
        });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "verification failed");
        result = data;
      }
      update((s) => {
        s.compCache[key] = result;
        const j = s.jobs.find((x) => x.id === job.id);
        if (j) {
          if (result.fixedLpa != null) j.compFixed = result.fixedLpa;
          if (result.totalLpa != null) j.compTotal = result.totalLpa;
          j.compNote = `[web-verified, ${result.confidence || "?"} confidence] ${result.note || ""}`;
        }
        pushEvent(s, job.id, "comp", result.fixedLpa != null ? `Comp verified — ₹${result.fixedLpa}L fixed` : "Comp research found no reliable figure");
        return s;
      });
      showToast(
        result.fixedLpa != null
          ? `${job.company}: ₹${result.fixedLpa}L fixed (${result.confidence} confidence)`
          : `${job.company}: no reliable comp figure found — see comp note`,
        result.fixedLpa != null ? "ok" : "neutral"
      );
    } catch (e) { console.error(e); showToast(`Comp verification failed — ${e.message}`); }
    setBusy((b) => ({ ...b, [job.id]: null }));
  }
  async function scoreAll() {
    const pending = state.jobs.filter((j) => j.jd && j.jd.trim() && !state.ats[j.id]);
    if (!pending.length) return;
    setScoreAllBusy(true);
    let succeeded = 0;
    let lastError = null;
    for (const job of pending) {
      setBusy((b) => ({ ...b, [job.id]: "ats" }));
      try {
        const r = await fetch("/api/score-job", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jd: job.jd, skillProfile: state.skillProfile }),
        });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "scoring failed");
        update((s) => { s.ats[job.id] = data; return s; });
        succeeded++;
      } catch (e) { console.error("scoreAll:", job.company, e); lastError = e.message; }
      setBusy((b) => ({ ...b, [job.id]: null }));
    }
    setScoreAllBusy(false);
    // Summarize once, with the real error, instead of a toast per failed job
    // or silence — the last real failure reason is almost always the whole
    // story (e.g. every job fails identically when the Anthropic account has
    // no credit balance).
    if (lastError) {
      const failed = pending.length - succeeded;
      showToast(`Scored ${succeeded}/${pending.length} — ${failed} failed: ${lastError}`, succeeded ? "neutral" : "err");
    }
  }
  async function scanJobs() {
    setScanBusy(true); setScanMsg({ text: "", type: "" });
    try {
      const crit = state.criteria;
      const exclude = state.jobs.map((j) => `${j.company}${j.role}`);
      const response = await fetch("/api/scan", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roles: crit.roles, locations: crit.locations, exclude, companyBar: crit.companyBar, skillProfile: state.skillProfile }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "scan failed");
      const arr = data.jobs || [];
      let added = 0;
      update((s) => {
        arr.forEach((job, i) => {
          if (!job.company || !job.role) return;
          const key = (job.company + job.role).toLowerCase().replace(/\s+/g, "");
          if (!s.jobs.some((x) => (x.company + x.role).toLowerCase().replace(/\s+/g, "") === key)) {
            const cached = s.compCache[compCacheKey(job.company, job.role)];
            const id = "scan-" + Date.now() + "-" + i;
            s.jobs.unshift({
              id, company: job.company, role: job.role,
              location: job.location || "—", link: job.link || "#",
              source: job.source || "LinkedIn scan", posted: job.posted || "recent",
              compFixed: cached?.fixedLpa ?? null, compTotal: cached?.totalLpa ?? null,
              compNote: cached ? `[cached comp research] ${cached.note || ""}` : "Fresh from scan — comp unverified.",
              jd: job.jd || "", fit: job.fit, fitReason: job.fitReason,
            });
            if (job.matchScore) { s.ats = s.ats || {}; s.ats[id] = job.matchScore; }
            added++;
          }
        });
        s.lastScan = Date.now();
        return s;
      });
      // scoreError carries the real underlying reason skill-scoring didn't run
      // for this scan (e.g. Anthropic's own "credit balance too low" message)
      // rather than leaving jobs silently unscored with no explanation.
      const scoreNote = data.scoreError ? ` Skill-scoring unavailable — ${data.scoreError}.` : "";
      setScanMsg(added
        ? { text: `Scan complete — ${added} new job${added > 1 ? "s" : ""} added to your pipeline.${scoreNote}`, type: data.scoreError ? "neutral" : "ok" }
        : { text: `Scan complete — no new matches found.${scoreNote}`, type: "neutral" });
    } catch (e) {
      console.error(e);
      setScanMsg({ text: `Scan failed — ${e.message}`, type: "err" });
    }
    setScanBusy(false);
    setTimeout(() => setScanMsg({ text: "", type: "" }), 7000);
  }
  function submitNewJob() {
    const errs = {};
    if (!newJob.company.trim()) errs.company = "Company name is required";
    if (!newJob.role.trim())    errs.role    = "Role title is required";
    if (Object.keys(errs).length) { setNewJobErrs(errs); return; }
    const fixedVal = parseFloat(newJob.compFixed);
    update((s) => {
      s.jobs.unshift({
        id: "custom-" + Date.now(),
        company: newJob.company.trim(), role: newJob.role.trim(),
        location: newJob.location.trim() || "—", link: newJob.link.trim() || "#",
        source: newJob.source.trim() || "Manual",
        posted: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
        compFixed: isNaN(fixedVal) ? null : fixedVal,
        compTotal: isNaN(fixedVal) ? null : Math.round(fixedVal * 1.25),
        compNote: isNaN(fixedVal) ? "Comp not verified." : "User-entered estimate.",
        jd: newJob.jd,
      });
      return s;
    });
    setNewJob({ company: "", role: "", location: "", link: "", source: "", compFixed: "", jd: "" });
    setNewJobErrs({});
    setModal(null);
  }
  function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `pipeline50-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  function importData(file) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (!Array.isArray(parsed.jobs) || !parsed.criteria) throw new Error("not a Pipeline50 backup file");
        for (const k of ["statuses", "statusAt", "ats", "atsT", "tailored", "notes", "events", "compCache", "snoozeUntil"]) parsed[k] = parsed[k] || {};
        update(() => parsed);
        showToast(`Backup restored — ${parsed.jobs.length} jobs`, "ok");
      } catch (e) { showToast(`Import failed — ${e.message}`); }
    };
    reader.readAsText(file);
  }
  // Wipes the job list (scanned + manually-added) back to the seed set, along
  // with every per-job derivative (status, ATS scores, notes, events, comp
  // cache, snooze). Profile/resume/criteria/skillProfile are untouched —
  // this only clears out accumulated scan noise, not your settings.
  function resetJobs() {
    const removed = state.jobs.length;
    update((s) => {
      s.jobs = SEED_JOBS;
      s.statuses = {}; s.statusAt = {}; s.ats = {}; s.atsT = {}; s.tailored = {};
      s.notes = {}; s.events = {}; s.compCache = {}; s.snoozeUntil = {};
      s.lastScan = null; s.lastAutoScan = null;
      return s;
    });
    setModal(null);
    showToast(`Job list reset — removed ${removed}, back to ${SEED_JOBS.length} seed jobs`, "ok");
  }

  // ── Loading screen ─────────────────────────────────────────────────────────
  if (!state) return (
    <div style={{ minHeight: "100dvh", background: "#F4F6FA", display: "flex", alignItems: "center", justifyContent: "center", color: "#64748B", fontFamily: "Inter,system-ui,sans-serif", fontSize: 14, gap: 10 }}>
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: "spin 1s linear infinite" }}>
        <circle cx="10" cy="10" r="7" strokeOpacity=".3"/><path d="M10 3a7 7 0 017 7"/>
      </svg>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      Loading your pipeline…
    </div>
  );

  // ── Derived data ───────────────────────────────────────────────────────────
  const crit     = state.criteria;
  const enriched = state.jobs.map((j) => ({
    ...j,
    verdict:   computeVerdict(j, crit.minFixed),
    // LLM triage verdict (from scan) wins over naive keyword matching
    roleMatch: j.fit ? j.fit !== "off" : roleMatchesCriteria(j.role, crit.roles),
    status:    state.statuses[j.id] || "Not applied",
    ats:       state.ats[j.id],
    atsT:      state.atsT[j.id],
    age:       daysSince(state.statusAt[j.id]),
  }));
  let visible = enriched.filter((j) => {
    if (!crit.showBelow   && j.verdict === "below") return false;
    if (!crit.showOffRole && !j.roleMatch)           return false;
    const score = (j.atsT || j.ats || {}).score;
    if (!crit.showLowAts && score != null && score < crit.atsFloor) return false;
    if (locFilter !== "All" && !j.location.toLowerCase().includes(locFilter.toLowerCase())) return false;
    return true;
  });
  const sortVal = (j) => sortBy.key === "ats" ? ((j.atsT || j.ats || {}).score ?? -1) : sortBy.key === "compFixed" ? (j.compFixed ?? -1) : (j.company || "").toLowerCase();
  visible = [...visible].sort((a, b) => (sortVal(a) < sortVal(b) ? 1 : -1) * sortBy.dir);

  const inPlay     = enriched.filter((j) => ["Applied", "Screening", "Interview", "Offer"].includes(j.status));
  const clears     = enriched.filter((j) => j.verdict === "clears");
  const nudgeJobs  = enriched.filter((j) => ["Applied", "Screening"].includes(j.status) && j.age >= NUDGE_DAYS
    && (!state.snoozeUntil[j.id] || state.snoozeUntil[j.id] < Date.now()));
  const topMatches = [...enriched].filter((j) => j.verdict !== "below" && j.roleMatch && j.status === "Not applied")
    .sort((a, b) => ((b.compFixed ?? 0) - (a.compFixed ?? 0)) || (((b.atsT || b.ats || {}).score ?? 0) - ((a.atsT || a.ats || {}).score ?? 0))).slice(0, 5);
  const pendingAts = state.jobs.filter((j) => j.jd && j.jd.trim() && !state.ats[j.id]).length;
  const selectedJob = selectedJobId ? enriched.find((j) => j.id === selectedJobId) : null;
  const initials = (state.profile.name || "?").split(" ").map((w) => w[0]).slice(0, 2).join("");
  const firstName = (state.profile.name || "there").split(" ")[0];

  // ── Column resize ──────────────────────────────────────────────────────────
  const gridCols = `${colWidths.dot}px ${colWidths.company}px ${colWidths.role}px ${colWidths.location}px ${colWidths.comp}px ${colWidths.ats}px ${colWidths.status}px ${colWidths.apply}px`;
  const COL_MIN = { dot: 16, company: 70, role: 80, location: 50, comp: 44, ats: 40, status: 70, apply: 24 };
  function startResize(e, col) {
    e.preventDefault();
    e.stopPropagation();
    const startX  = e.clientX;
    const startW  = colWidths[col];
    const minW    = COL_MIN[col] ?? 40;
    function onMove(ev) {
      setColWidths((prev) => ({ ...prev, [col]: Math.max(minW, startW + (ev.clientX - startX)) }));
    }
    function onUp() {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup",   onUp);
    }
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup",   onUp);
  }

  function SortHd({ label, k, col }) {
    const active = sortBy.key === k;
    return (
      <div className="jt-hc">
        <button className="sort-btn" onClick={() => setSortBy((s) => ({ key: k, dir: s.key === k ? -s.dir : -1 }))}
          aria-sort={active ? (sortBy.dir === -1 ? "descending" : "ascending") : "none"}>
          {label}{active ? (sortBy.dir === -1 ? " ↓" : " ↑") : ""}
        </button>
        {col && <div className="col-resize-handle" onMouseDown={(e) => startResize(e, col)} />}
      </div>
    );
  }

  async function copyField(key, value) {
    await copyText(value);
    setCopyStates((p) => ({ ...p, [key]: true }));
    setTimeout(() => setCopyStates((p) => ({ ...p, [key]: false })), 1200);
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="app">

      {/* ── Top nav ─────────────────────────────────────────── */}
      <header className="topnav" role="banner">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">P50</div>
          <span className="brand-name">Pipeline50</span>
        </div>

        <nav className="tabnav" aria-label="Main navigation">
          {[
            ["overview",  "home",     "Overview"],
            ["jobs",      "list",     "Jobs",     visible.length],
            ["board",     "board",    "Board",    null, nudgeJobs.length > 0 ? nudgeJobs.length : 0],
            ["resume",    "file",     "Resume"],
            ["autofill",  "copy",     "Autofill"],
            ["settings",  "settings", "Settings"],
          ].map(([k, ic, label, count, warn]) => (
            <button key={k} className={"tabitem" + (nav === k ? " on" : "")}
              onClick={() => setNav(k)} aria-current={nav === k ? "page" : undefined}>
              <Icon name={ic} size={15} />
              {label}
              {count != null && <span className="tab-count">{count}</span>}
              {warn > 0 && <span className="tab-warn" aria-label={`${warn} overdue`}>{warn}</span>}
            </button>
          ))}
        </nav>

        <div className="nav-right">
          {pendingAts > 0 && (
            <button className="nav-scan" disabled={scoreAllBusy} onClick={scoreAll}>
              {scoreAllBusy ? "Scoring…" : `Score ATS (${pendingAts})`}
            </button>
          )}
          <button className="nav-scan" disabled={scanBusy} onClick={scanJobs}>
            <Icon name="refresh" size={14} />
            {scanBusy ? "Scanning…" : "Scan jobs"}
          </button>
          <button className="btn btn-sm btn-primary" style={{ height: 32 }}
            onClick={() => { setNewJob({ company: "", role: "", location: "", link: "", source: "", compFixed: "", jd: "" }); setNewJobErrs({}); setModal({ type: "addjob" }); }}>
            <Icon name="plus" size={14} /> Add job
          </button>
          <div className="nav-avatar" aria-label={state.profile.name}>{initials}</div>
        </div>
      </header>

      {/* ── Scan progress bar (indeterminate) ──────────────── */}
      {scanBusy && (
        <div className="scan-bar" role="progressbar" aria-label="Scanning for jobs…" aria-valuetext="indeterminate">
          <div className="scan-bar-fill" />
        </div>
      )}

      {/* ── Scan result banner ──────────────────────────────── */}
      {scanMsg.text && !scanBusy && (
        <div className={`scan-banner ${scanMsg.type}`} role="status" aria-live="polite">
          {scanMsg.type === "ok"  && <Icon name="check" size={15} />}
          {scanMsg.text}
        </div>
      )}

      {/* ── Content ─────────────────────────────────────────── */}
      <main className="content" id="main-content">

        {/* ─── OVERVIEW ───────────────────────────────────── */}
        {nav === "overview" && (
          <div className="page">
            <div className="page-hd">
              <h1 className="page-title">Welcome back, {firstName}.</h1>
              <p className="page-sub">{clears.length} jobs clear your ₹{crit.minFixed}L floor · {inPlay.length} in play · {nudgeJobs.length} need a follow-up</p>
            </div>

            <div className="stat-grid">
              {[
                { icon: "brief",   label: "Jobs tracked",      val: enriched.length, note: `${visible.length} visible`,         bg: "#EFF6FF", c: "#1E40AF" },
                { icon: "rupee",   label: "Clear floor",        val: clears.length,   note: `≥ ₹${crit.minFixed}L fixed`,       bg: "#ECFDF5", c: "#065F46" },
                { icon: "clock",   label: "In play",            val: inPlay.length,   note: "applied → offer",                   bg: "#F5F3FF", c: "#5B21B6" },
                { icon: "bell",    label: "Need follow-up",     val: nudgeJobs.length, note: `${NUDGE_DAYS}+ days silent`,       bg: "#FFFBEB", c: "#92400E" },
              ].map(({ icon, label, val, note, bg, c }) => (
                <div key={label} className="card stat-card" style={{ "--stat-accent": c }}>
                  <div className="stat-lbl">{label}</div>
                  <div className="stat-val">{val}</div>
                  {note && <div className="stat-note" style={{ background: bg, color: c }}>{note}</div>}
                </div>
              ))}
            </div>

            <div className="ov-grid">
              <div style={{ display: "grid", gap: 12 }}>
                {/* Do now */}
                <div className="card">
                  <div className="section-hd"><h2 className="section-title">Act now</h2><button className="link-btn" onClick={() => setNav("jobs")}>All jobs →</button></div>
                  {topMatches.length === 0
                    ? <p style={{ fontSize: 13, color: "var(--t3)", padding: "8px 0" }}>Nothing pending — scan for fresh jobs or loosen criteria.</p>
                    : topMatches.map((j) => {
                        const score = (j.atsT || j.ats || {}).score;
                        return (
                          <div key={j.id} className="do-now-row" role="button" tabIndex={0}
                            onClick={() => { setNav("jobs"); setSelectedJobId(j.id); }}
                            onKeyDown={(e) => e.key === "Enter" && (() => { setNav("jobs"); setSelectedJobId(j.id); })()}>
                            <div className="do-now-icon" style={{ background: VERDICT_META[j.verdict].bg }}
                              aria-hidden="true">
                              <span style={{ fontWeight: 800, fontSize: 11, color: VERDICT_META[j.verdict].color }}>{j.company.slice(0, 2).toUpperCase()}</span>
                            </div>
                            <div className="do-now-text">
                              <div className="do-now-t">{j.company}</div>
                              <div className="do-now-s">{j.role} · {j.location}</div>
                            </div>
                            {score != null && <AtsBadge score={score} />}
                            <VerdictPill verdict={j.verdict} />
                            <a className="btn btn-primary btn-sm" href={j.link} target="_blank" rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}>Apply ↗</a>
                          </div>
                        );
                      })
                  }
                </div>

                {/* Nudge */}
                {nudgeJobs.length > 0 && (
                  <div className="card">
                    <div className="section-hd"><h2 className="section-title">Waiting on a reply</h2></div>
                    {nudgeJobs.map((j) => (
                      <div key={j.id} className="do-now-row">
                        <div className="do-now-icon" style={{ background: "#FFFBEB" }} aria-hidden="true">
                          <Icon name="clock" size={14} style={{ color: "#D97706" }} />
                        </div>
                        <div className="do-now-text">
                          <div className="do-now-t">{j.company}</div>
                          <div className="do-now-s">{j.role} · {j.status.toLowerCase()} {j.age}d ago</div>
                        </div>
                        <button className="nudge-btn" disabled={busy[j.id] === "note"}
                          onClick={() => runFollowup(j, j.age)}>
                          {busy[j.id] === "note" ? "Drafting…" : "Draft follow-up"}
                        </button>
                        <button className="snooze-btn" onClick={() => snooze(j.id)}>Snooze 3d</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Right: pipeline + quick criteria */}
              <div style={{ display: "grid", gap: 12 }}>
                <div className="card">
                  <div className="section-hd" style={{ marginBottom: 14 }}><h2 className="section-title">Pipeline</h2></div>
                  {PIPELINE_COLS.map((col) => {
                    const n = enriched.filter((j) => j.status === col).length;
                    const pct = enriched.length ? Math.round((n / enriched.length) * 100) : 0;
                    const colors = { "Not applied": "#3B7BF5", Applied: "#7C3AED", Screening: "#D97706", Interview: "#059669", Offer: "#059669" };
                    return (
                      <div key={col} className="pipe-row">
                        <span className="pipe-lbl">{col}</span>
                        <div className="pipe-bg"><div className="pipe-fill" style={{ width: pct + "%", background: colors[col] || "#3B7BF5" }} /></div>
                        <span className="pipe-n">{n}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="card">
                  <div className="section-hd"><h2 className="section-title">Criteria</h2><button className="link-btn" onClick={() => { setNav("settings"); setSettingsTab("criteria"); }}>Edit</button></div>
                  {[["Floor", `₹${crit.minFixed}L fixed`], ["Roles", crit.roles], ["Locations", crit.locations.join(", ")], ["Bar", crit.companyBar]].map(([k, v]) => (
                    <div key={k} style={{ display: "flex", gap: 8, fontSize: 13, marginBottom: 7 }}>
                      <span style={{ color: "var(--t3)", minWidth: 60 }}>{k}</span>
                      <span style={{ fontWeight: 600, color: "var(--t1)" }}>{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <p className="footnote">Comp figures are self-reported estimates (levels.fyi / 6figr / Glassdoor, Jun 2026). Negotiation anchors, not offers. You review everything and press submit yourself.</p>
          </div>
        )}

        {/* ─── JOBS ───────────────────────────────────────── */}
        {nav === "jobs" && (
          <div className="jobs-shell">
            <div className="jobs-panel">
              {/* Toolbar */}
              <div className="jobs-bar">
                <div className="jobs-bar-meta">{visible.length} jobs</div>
                <div style={{ display: "flex", gap: 4, flexWrap: "nowrap", overflowX: "auto", scrollbarWidth: "none" }}>
                  {["All", ...crit.locations].map((l) => (
                    <button key={l} className={"fchip" + (locFilter === l ? " on" : "")}
                      onClick={() => setLocFilter(l)} aria-pressed={locFilter === l}>{l}</button>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 4, marginLeft: "auto" }}>
                  {[["Company", "company"], ["Comp ₹", "compFixed"], ["ATS", "ats"]].map(([label, k]) => (
                    <button key={k} className={"fchip" + (sortBy.key === k ? " on" : "")}
                      onClick={() => setSortBy((s) => ({ key: k, dir: s.key === k ? -s.dir : -1 }))}>
                      {label} {sortBy.key === k ? (sortBy.dir === -1 ? "↓" : "↑") : ""}
                    </button>
                  ))}
                </div>
              </div>

              {/* Column header */}
              <div className="jt-head jt-cols" style={{ gridTemplateColumns: gridCols }}>
                <div className="jt-hc"><div className="col-resize-handle" onMouseDown={(e) => startResize(e, "dot")} /></div>
                <SortHd label="Company" k="company" col="company" />
                <div className="jt-hc">Role<div className="col-resize-handle" onMouseDown={(e) => startResize(e, "role")} /></div>
                <div className="jt-hc">Location<div className="col-resize-handle" onMouseDown={(e) => startResize(e, "location")} /></div>
                <SortHd label="Comp ₹L" k="compFixed" col="comp" />
                <SortHd label="ATS" k="ats" col="ats" />
                <div className="jt-hc">Status<div className="col-resize-handle" onMouseDown={(e) => startResize(e, "status")} /></div>
                <div className="jt-hc"></div>
              </div>

              {/* Rows */}
              <div className="jobs-scroll">
                {visible.length === 0 && (
                  <div className="empty-msg">Nothing matches these filters. Scan for fresh jobs, add one manually, or loosen criteria.</div>
                )}
                {visible.map((j) => {
                  const score   = (j.atsT || j.ats || {}).score;
                  const compOk  = j.compFixed != null && j.compFixed >= crit.minFixed;
                  const compBad = j.compFixed != null && j.compFixed < crit.minFixed;
                  const railColor = j.status === "Offer" || j.status === "Interview"
                    ? "#059669"
                    : j.status === "Rejected" ? "#DC2626"
                    : j.status === "Skipped"  ? "#94A3B8"
                    : VERDICT_META[j.verdict]?.dot ?? "#CBD5E1";
                  return (
                    <div key={j.id}
                      className={`job-row jt-cols${selectedJobId === j.id ? " sel" : ""}${j.verdict === "below" && !crit.showBelow ? " dim" : ""}`}
                      style={{ gridTemplateColumns: gridCols, "--row-rail": railColor }}
                      onClick={() => setSelectedJobId(j.id === selectedJobId ? null : j.id)}
                      role="button" tabIndex={0}
                      onKeyDown={(e) => e.key === "Enter" && setSelectedJobId(j.id === selectedJobId ? null : j.id)}
                      aria-pressed={selectedJobId === j.id}>
                      <div className="jr-dot" aria-hidden="true" />
                      <div className="jr-co" title={j.company}>{j.company}</div>
                      <div className="jr-role" title={j.role}>{j.role}</div>
                      <div className="jr-loc" title={j.location}>{j.location}</div>
                      <div className={"jr-comp" + (compOk ? " ok" : compBad ? " bad" : "")}>
                        {j.compFixed != null ? `₹${j.compFixed}L` : <span style={{ color: "var(--t4)", fontSize: 11.5, fontWeight: 500 }} title={j.compNote || "Comp not yet verified"}>—</span>}
                      </div>
                      <div className="jr-ats" onClick={(e) => e.stopPropagation()}>
                        {score != null
                          ? <AtsBadge score={score} />
                          : j.jd
                            ? <button className="ats-scan-btn" disabled={busy[j.id] === "ats"}
                                onClick={(e) => { e.stopPropagation(); runAts(j); }}>
                                {busy[j.id] === "ats" ? "…" : "Scan"}
                              </button>
                            : <span style={{ color: "var(--t4)", fontSize: 11, padding: "2px 6px" }}>no JD</span>
                        }
                      </div>
                      <div className="jr-status" onClick={(e) => e.stopPropagation()}>
                        <label htmlFor={"st-" + j.id} className="sr-only">Status for {j.company}</label>
                        <select id={"st-" + j.id} className="status-sel"
                          value={j.status} onChange={(e) => setStatus(j.id, e.target.value)}>
                          {ALL_STATUSES.map((st) => <option key={st}>{st}</option>)}
                        </select>
                      </div>
                      <div className="jr-apply" onClick={(e) => e.stopPropagation()}>
                        <a href={j.link} target="_blank" rel="noreferrer" className="apply-link"
                          aria-label={`Apply at ${j.company}`}>
                          <Icon name="external" size={13} />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Detail pane */}
            {selectedJob && (
              <aside className="detail-pane" aria-label="Job details">
                <div className="detail-head">
                  <div>
                    <div className="detail-co">{selectedJob.company}</div>
                    <div className="detail-role">{selectedJob.role} · {selectedJob.location}</div>
                  </div>
                  <button className="detail-close" onClick={() => setSelectedJobId(null)} aria-label="Close details">
                    <Icon name="close" size={14} />
                  </button>
                </div>

                <div className="detail-body">
                  {/* Quick info */}
                  <div>
                    <div className="detail-sec-t">Job info</div>
                    <div className="detail-kv"><span className="detail-k">Source</span><span className="detail-v">{selectedJob.source}</span></div>
                    <div className="detail-kv"><span className="detail-k">Posted</span><span className="detail-v">{selectedJob.posted}</span></div>
                    <div className="detail-kv"><span className="detail-k">Fixed CTC</span><span className="detail-v">
                      {selectedJob.compFixed != null ? `₹${selectedJob.compFixed}L` : (
                        <button className="verify-btn" disabled={busy[selectedJob.id] === "comp"}
                          onClick={() => verifyComp(selectedJob)}>
                          {busy[selectedJob.id] === "comp" ? "Researching…" : "Verify via web"}
                        </button>
                      )}
                    </span></div>
                    {selectedJob.compTotal != null && <div className="detail-kv"><span className="detail-k">Total comp</span><span className="detail-v">₹{selectedJob.compTotal}L</span></div>}
                    <div className="detail-kv"><span className="detail-k">Verdict</span><VerdictPill verdict={selectedJob.verdict} /></div>
                    {selectedJob.fit && (
                      <div className="detail-kv"><span className="detail-k">Triage</span>
                        <span className="detail-v" style={{ textTransform: "capitalize", textAlign: "right", maxWidth: 240 }}>
                          {selectedJob.fit}{selectedJob.fitReason ? ` — ${selectedJob.fitReason}` : ""}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Comp note */}
                  {selectedJob.compNote && (
                    <div>
                      <div className="detail-sec-t">Comp intelligence</div>
                      <div className="comp-note-box">{selectedJob.compNote}</div>
                    </div>
                  )}

                  {/* Follow-up nudge */}
                  {["Applied", "Screening"].includes(selectedJob.status) && selectedJob.age >= NUDGE_DAYS && (
                    <div className="nudge-bar">
                      <span className="nudge-t">{selectedJob.age} days since status change — send a follow-up?</span>
                      <button className="nudge-btn" disabled={busy[selectedJob.id] === "note"}
                        onClick={() => runFollowup(selectedJob, selectedJob.age)}>
                        {busy[selectedJob.id] === "note" ? "Drafting…" : "Draft it"}
                      </button>
                      <button className="snooze-btn" onClick={() => snooze(selectedJob.id)}>Snooze 3d</button>
                    </div>
                  )}

                  {/* ATS */}
                  <div>
                    <div className="detail-sec-t">ATS score</div>
                    {(selectedJob.ats || selectedJob.atsT) ? (() => {
                      const a = selectedJob.atsT || selectedJob.ats;
                      const barColor = a.score >= 75 ? "#059669" : a.score >= 55 ? "#D97706" : "#DC2626";
                      return (
                        <div className="ats-block">
                          <div className="ats-score-line">
                            <span className="ats-num" style={{ color: barColor }}>{a.score}</span>
                            <span className="ats-denom">/100</span>
                            {selectedJob.ats && selectedJob.atsT && (
                              <span className="ats-delta">default {selectedJob.ats.score} → tailored {selectedJob.atsT.score} ({selectedJob.atsT.score - selectedJob.ats.score >= 0 ? "+" : ""}{selectedJob.atsT.score - selectedJob.ats.score})</span>
                            )}
                          </div>
                          <div className="ats-bar"><div className="ats-bar-fill" style={{ width: a.score + "%", background: barColor }} /></div>
                          <div className="ats-summary">{a.summary}</div>
                          {a.gated && (
                            <p style={{ fontSize: 12.5, fontWeight: 700, color: "var(--error-text)", marginTop: 8 }}>
                              Gated — hard skill-stack mismatch
                            </p>
                          )}
                          {(a.matched?.length > 0 || a.missing?.length > 0 || a.adjacent?.length > 0) && (
                            <div className="kw-tags" style={{ marginTop: 10 }}>
                              {(a.matched || []).map((kw) => <span key={kw} className="kw kw-match">{kw}</span>)}
                              {(a.missing || []).map((kw) => <span key={kw} className="kw kw-miss">{kw}</span>)}
                              {(a.adjacent || []).map((kw) => <span key={kw} className="kw kw-gap">{kw}</span>)}
                            </div>
                          )}
                        </div>
                      );
                    })() : (
                      <p style={{ fontSize: 12.5, color: "var(--t3)" }}>{selectedJob.jd ? "Not scored yet — run ATS below." : "No JD — paste it first to enable scoring."}</p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="detail-actions">
                    <div className="detail-sec-t">Actions</div>
                    <div className="detail-act-row">
                      <button className="btn btn-ghost btn-sm" disabled={busy[selectedJob.id] === "ats"}
                        onClick={() => runAts(selectedJob)}>
                        {busy[selectedJob.id] === "ats" ? "Scanning…" : selectedJob.ats ? "Re-scan" : "ATS scan"}
                      </button>
                      <button className="btn btn-ghost btn-sm" disabled={busy[selectedJob.id] === "tailor"}
                        onClick={() => state.tailored[selectedJob.id] ? setModal({ type: "tailor", job: selectedJob, data: state.tailored[selectedJob.id] }) : runTailor(selectedJob)}>
                        {busy[selectedJob.id] === "tailor" ? "Working…" : state.tailored[selectedJob.id] ? "View tailored ✓" : "Tailor resume"}
                      </button>
                      {state.tailored[selectedJob.id] && !selectedJob.atsT && (
                        <button className="btn btn-ghost btn-sm" disabled={busy[selectedJob.id] === "ats"}
                          onClick={() => runAts(selectedJob, true)}>Score tailored</button>
                      )}
                    </div>
                    <div className="detail-act-row">
                      <button className="btn btn-ghost btn-sm" disabled={busy[selectedJob.id] === "note"}
                        onClick={() => runOutreach(selectedJob)}>
                        {busy[selectedJob.id] === "note" ? "Working…" : "Write outreach"}
                      </button>
                      <a href={selectedJob.link} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
                        Apply ↗
                      </a>
                    </div>
                    <button className="btn btn-ghost btn-sm" style={{ width: "100%", justifyContent: "center" }}
                      onClick={() => { setJdText(selectedJob.jd || ""); setModal({ type: "jd", job: selectedJob }); }}>
                      {selectedJob.jd ? "Edit JD" : "Paste JD (needed for AI actions)"}
                    </button>
                  </div>

                  {/* Timeline */}
                  <div>
                    <div className="detail-sec-t">Timeline</div>
                    {(state.events[selectedJob.id] || []).length === 0 && (
                      <p style={{ fontSize: 12.5, color: "var(--t3)" }}>No activity yet — status changes, drafts, and your notes land here.</p>
                    )}
                    {[...(state.events[selectedJob.id] || [])].reverse().map((ev, i) => (
                      <div key={i} className="tl-row">
                        <span className="tl-dot" data-type={ev.type} aria-hidden="true" />
                        <div>
                          <div className="tl-text">{ev.text}</div>
                          <div className="tl-ts">{new Date(ev.ts).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} · {ev.type}</div>
                        </div>
                      </div>
                    ))}
                    <input className="tl-input" placeholder="Add a note — recruiter name, call summary… (Enter to save)"
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && noteDraft.trim()) { logNote(selectedJob.id, noteDraft.trim()); setNoteDraft(""); }
                      }}
                      aria-label={`Add note for ${selectedJob.company}`} />
                  </div>

                  {/* JD */}
                  {selectedJob.jd && (
                    <div>
                      <div className="detail-sec-t">Job description</div>
                      <div className="jd-box">{selectedJob.jd}</div>
                    </div>
                  )}
                </div>
              </aside>
            )}
          </div>
        )}

        {/* ─── BOARD ──────────────────────────────────────── */}
        {nav === "board" && (
          <div className="board-page">
            <div className="kanban" role="region" aria-label="Pipeline board">
              {PIPELINE_COLS.map((col) => {
                const colJobs = visible.filter((j) => j.status === col);
                return (
                  <div key={col} className="k-col"
                    onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add("drag-over"); }}
                    onDragLeave={(e) => e.currentTarget.classList.remove("drag-over")}
                    onDrop={(e) => { e.currentTarget.classList.remove("drag-over"); if (dragId) setStatus(dragId, col); setDragId(null); }}>
                    <div className="k-col-hd">
                      <span className="k-col-lbl">{col}</span>
                      <span className="k-col-n" aria-label={`${colJobs.length} jobs`}>{colJobs.length}</span>
                    </div>
                    {colJobs.map((j) => {
                      const score      = (j.atsT || j.ats || {}).score;
                      const needsNudge = ["Applied", "Screening"].includes(j.status) && j.age >= NUDGE_DAYS;
                      return (
                        <div key={j.id} className="k-card" draggable onDragStart={() => setDragId(j.id)}>
                          <div className="k-co">{j.company}</div>
                          <div className="k-role">{j.role}</div>
                          <div className="k-foot">
                            <VerdictPill verdict={j.verdict} />
                            {score != null && <AtsBadge score={score} />}
                          </div>
                          <label htmlFor={"ks-" + j.id} className="sr-only">Move {j.company} to stage</label>
                          <select id={"ks-" + j.id} className="status-sel"
                            style={{ width: "100%", marginTop: 8 }}
                            value={j.status} onChange={(e) => setStatus(j.id, e.target.value)}>
                            {ALL_STATUSES.map((st) => <option key={st}>{st}</option>)}
                          </select>
                          {needsNudge && (
                            <button className="nudge-btn" style={{ width: "100%", marginTop: 8 }}
                              disabled={busy[j.id] === "note"} onClick={() => runFollowup(j, j.age)}>
                              {busy[j.id] === "note" ? "Drafting…" : `${j.age}d silent — follow up`}
                            </button>
                          )}
                        </div>
                      );
                    })}
                    {colJobs.length === 0 && <p className="k-empty">Drag cards here</p>}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ─── RESUME ─────────────────────────────────────── */}
        {nav === "resume" && (
          <div className="page">
            <div className="page-hd">
              <h1 className="page-title">Resume</h1>
              <p className="page-sub">Base resume · ATS stats · Tailored versions. Changes save automatically.</p>
            </div>

            <div className="resume-grid">
              {/* Left: meta */}
              <div style={{ display: "grid", gap: 12 }}>
                <div className="card resume-on-file">
                  <div className="rof-name">{state.profile.name}</div>
                  <div className="rof-sub">{state.profile.headline}</div>
                  <div className="rof-sub" style={{ marginTop: 4 }}>Saved to local storage</div>
                  <div style={{ marginTop: 12 }}>
                    <label className="upload-file-label">
                      <Icon name="upload" size={14} /> Load .txt file
                      <input type="file" accept=".txt" className="file-input"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const reader = new FileReader();
                          reader.onload = (ev) => update((s) => { s.resume = ev.target.result; return s; });
                          reader.readAsText(f);
                          e.target.value = "";
                        }} />
                    </label>
                  </div>
                </div>

                {/* ATS performance */}
                {(() => {
                  const scored = enriched.filter((j) => j.ats || j.atsT);
                  if (!scored.length) return null;
                  const avg = Math.round(scored.reduce((s, j) => s + ((j.atsT || j.ats).score), 0) / scored.length);
                  const best = [...scored].sort((a, b) => ((b.atsT || b.ats).score) - ((a.atsT || a.ats).score))[0];
                  return (
                    <div className="card">
                      <div className="detail-sec-t">ATS performance</div>
                      <div className="detail-kv" style={{ marginBottom: 8 }}><span className="detail-k">Avg score</span><span className="detail-v">{avg}/100</span></div>
                      <div className="detail-kv" style={{ marginBottom: 8 }}><span className="detail-k">Jobs scored</span><span className="detail-v">{scored.length}</span></div>
                      {best && <div className="detail-kv"><span className="detail-k">Best match</span><span className="detail-v">{best.company} ({(best.atsT || best.ats).score})</span></div>}
                    </div>
                  );
                })()}

                {/* Tailored list */}
                {Object.keys(state.tailored).length > 0 && (
                  <div className="card">
                    <div className="detail-sec-t">Tailored versions</div>
                    {Object.entries(state.tailored).map(([jid, t]) => {
                      const job = enriched.find((j) => j.id === jid);
                      if (!job || !t) return null;
                      return (
                        <div key={jid} className="tailored-row">
                          <div className="tailored-info">
                            <div className="tailored-co">{job.company}</div>
                            <div className="tailored-meta">{job.role}</div>
                          </div>
                          <button className="btn btn-ghost btn-xs"
                            onClick={() => setModal({ type: "tailor", job, data: t })}>View</button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right: resume editor */}
              <div className="card" style={{ padding: 16 }}>
                <div className="section-hd" style={{ marginBottom: 10 }}>
                  <h2 className="section-title">Base resume text</h2>
                  <button className="btn btn-ghost btn-sm" onClick={() => copyText(state.resume)}>Copy</button>
                </div>
                <textarea className="resume-textarea"
                  value={state.resume}
                  onChange={(e) => update((s) => { s.resume = e.target.value; return s; })}
                  aria-label="Base resume text" />
                <p className="footnote">Edit inline. All AI tools (ATS scan, Tailor, Outreach) use this as the base.</p>
              </div>
            </div>
          </div>
        )}

        {/* ─── AUTOFILL ───────────────────────────────────── */}
        {nav === "autofill" && (
          <div className="page">
            <div className="page-hd">
              <h1 className="page-title">Autofill fields</h1>
              <p className="page-sub">Click Copy next to any field, then paste into the application form. All edits save automatically.</p>
            </div>
            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
              <table className="fill-table">
                <thead>
                  <tr>
                    <th style={{ width: 160 }}>Field</th>
                    <th>Value</th>
                    <th style={{ width: 90 }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(state.profile).map(([k, v]) => {
                    const label = k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
                    return (
                      <tr key={k}>
                        <td><span className="fill-key">{label}</span></td>
                        <td>
                          <input className="fill-input" value={v} aria-label={label}
                            onChange={(e) => update((s) => { s.profile[k] = e.target.value; return s; })} />
                        </td>
                        <td>
                          <button className={"copy-btn" + (copyStates[k] ? " copied" : "")}
                            onClick={() => copyField(k, v)}
                            aria-label={copyStates[k] ? "Copied" : `Copy ${label}`}>
                            {copyStates[k] ? <><Icon name="check" size={13} /> Copied</> : "Copy"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="footnote">Name, email, phone, LinkedIn, GitHub — keep these current. They drive the outreach templates too.</p>
          </div>
        )}

        {/* ─── SETTINGS ───────────────────────────────────── */}
        {nav === "settings" && (
          <div className="page">
            <div className="page-hd">
              <h1 className="page-title">Settings</h1>
              <p className="page-sub">Criteria drive job verdicts. Profile info feeds outreach templates.</p>
            </div>

            <div className="stab-row">
              {[["criteria", "Criteria"], ["profile", "Profile"], ["data", "Data"]].map(([k, label]) => (
                <button key={k} className={"stab" + (settingsTab === k ? " on" : "")}
                  onClick={() => setSettingsTab(k)}>{label}</button>
              ))}
            </div>

            {settingsTab === "criteria" && (
              <div className="card">
                <div className="crit-grid">
                  <div className="crit-field">
                    <label className="crit-lbl" htmlFor="cr-floor">Min fixed CTC (₹ lakhs)</label>
                    <input id="cr-floor" className="crit-input" type="number" value={crit.minFixed}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        if (!isNaN(v)) update((s) => { s.criteria.minFixed = v; return s; });
                      }} />
                  </div>
                  <div className="crit-field">
                    <label className="crit-lbl" htmlFor="cr-roles">Target roles</label>
                    <input id="cr-roles" className="crit-input" type="text" value={crit.roles}
                      onChange={(e) => update((s) => { s.criteria.roles = e.target.value; return s; })} />
                  </div>
                  <div className="crit-field">
                    <label className="crit-lbl" htmlFor="cr-locs">Locations (comma-separated)</label>
                    <input id="cr-locs" className="crit-input" type="text" value={crit.locations.join(", ")}
                      onChange={(e) => update((s) => { s.criteria.locations = e.target.value.split(",").map((x) => x.trim()).filter(Boolean); return s; })} />
                  </div>
                  <div className="crit-field">
                    <label className="crit-lbl" htmlFor="cr-bar">Company bar</label>
                    <input id="cr-bar" className="crit-input" type="text" value={crit.companyBar}
                      onChange={(e) => update((s) => { s.criteria.companyBar = e.target.value; return s; })} />
                  </div>
                  <div className="crit-field">
                    <label className="crit-lbl" htmlFor="cr-atsfloor">Min match score</label>
                    <input id="cr-atsfloor" className="crit-input" type="number" value={crit.atsFloor}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        if (!isNaN(v)) update((s) => { s.criteria.atsFloor = v; return s; });
                      }} />
                  </div>
                  <div className="crit-field">
                    <span className="crit-lbl">Below-floor jobs</span>
                    <button className={"toggle-field" + (crit.showBelow ? " on" : "")}
                      onClick={() => update((s) => { s.criteria.showBelow = !s.criteria.showBelow; return s; })}>
                      <span className="toggle-dot" />
                      {crit.showBelow ? "Shown — click to hide" : "Hidden — click to show"}
                    </button>
                  </div>
                  <div className="crit-field">
                    <span className="crit-lbl">Off-target role jobs</span>
                    <button className={"toggle-field" + (crit.showOffRole ? " on" : "")}
                      onClick={() => update((s) => { s.criteria.showOffRole = !s.criteria.showOffRole; return s; })}>
                      <span className="toggle-dot" />
                      {crit.showOffRole ? "Shown — click to hide" : "Hidden — click to show"}
                    </button>
                  </div>
                  <div className="crit-field">
                    <span className="crit-lbl">Low-match jobs</span>
                    <button className={"toggle-field" + (crit.showLowAts ? " on" : "")}
                      onClick={() => update((s) => { s.criteria.showLowAts = !s.criteria.showLowAts; return s; })}>
                      <span className="toggle-dot" />
                      {crit.showLowAts ? "Shown — click to hide" : "Hidden — click to show"}
                    </button>
                  </div>
                </div>
                <p className="footnote">Changing the floor re-grades every job instantly. "Target roles" is matched loosely — jobs matching none of those keywords are treated as off-target and hidden by default.</p>
              </div>
            )}

            {settingsTab === "data" && (
              <div className="card">
                <div className="detail-sec-t">Backup &amp; restore</div>
                <p style={{ fontSize: 13, color: "var(--t3)", margin: "8px 0 14px", lineHeight: 1.6 }}>
                  Your pipeline lives on the local server (<code>data/store.json</code>) with a browser mirror as fallback.
                  Export a JSON backup before big changes; import replaces everything with the backup's contents.
                </p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button className="btn btn-primary btn-sm" onClick={exportData}>Export JSON backup</button>
                  <label className="btn btn-ghost btn-sm" style={{ cursor: "pointer" }}>
                    Import backup
                    <input type="file" accept=".json,application/json" className="file-input"
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) importData(f); e.target.value = ""; }} />
                  </label>
                </div>
                <div className="detail-sec-t" style={{ marginTop: 20 }}>Auto-scan</div>
                <p style={{ fontSize: 13, color: "var(--t3)", marginTop: 8, lineHeight: 1.6 }}>
                  The server scans LinkedIn + Indeed daily at 8:00 and merges new matches into your pipeline
                  (set <code>AUTO_SCAN=false</code> in <code>.env</code> to disable, <code>SCAN_CRON</code> to reschedule).
                  {state.lastAutoScan && <> Last run: {new Date(state.lastAutoScan.at).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })} — {state.lastAutoScan.added} job{state.lastAutoScan.added === 1 ? "" : "s"} added.</>}
                  {state.lastAutoScan?.scoreError && <span style={{ color: "var(--warning-text)" }}> Skill-scoring failed — {state.lastAutoScan.scoreError}.</span>}
                </p>

                <div className="detail-sec-t" style={{ marginTop: 20, color: "var(--error-text)" }}>Danger zone</div>
                <p style={{ fontSize: 13, color: "var(--t3)", margin: "8px 0 14px", lineHeight: 1.6 }}>
                  Reset your job list back to the {SEED_JOBS.length} starter jobs — removes every scanned/manually-added
                  job along with its ATS scores, notes, and status history. Your profile, resume, and criteria are untouched.
                  Export a backup first if you want to keep anything.
                </p>
                <button className="btn btn-danger btn-sm" onClick={() => setModal({ type: "resetJobs" })}>
                  Reset job list ({state.jobs.length} → {SEED_JOBS.length})
                </button>
              </div>
            )}

            {settingsTab === "profile" && (
              <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                <table className="fill-table">
                  <thead>
                    <tr><th style={{ width: 160 }}>Field</th><th>Value</th></tr>
                  </thead>
                  <tbody>
                    {Object.entries(state.profile).map(([k, v]) => {
                      const label = k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
                      return (
                        <tr key={k}>
                          <td><span className="fill-key">{label}</span></td>
                          <td>
                            <input className="fill-input" value={v} aria-label={label}
                              onChange={(e) => update((s) => { s.profile[k] = e.target.value; return s; })} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>

      {/* ── MODALS ─────────────────────────────────────────── */}

      {/* ATS breakdown */}
      {modal?.type === "ats" && (() => {
        const j = enriched.find((x) => x.id === modal.job.id) || modal.job;
        const a = j.atsT || j.ats;
        return (
          <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="m-ats-t" onClick={() => setModal(null)}>
            <div className="sheet" onClick={(e) => e.stopPropagation()}>
              <h2 className="sheet-title" id="m-ats-t">Score {a.score}/100 — {j.company}</h2>
              <p className="sheet-sub">{j.atsT ? "Score of the tailored version" : "Score of your default resume"} · {a.summary}</p>
              {a.gated && (
                <p style={{ fontSize: 13, fontWeight: 700, color: "var(--error-text)", margin: "8px 0 0" }}>
                  Gated — hard skill-stack mismatch
                </p>
              )}
              <div className="block-lbl">Matched</div>
              <div className="block-body" style={{ color: "var(--success-text)" }}>{(a.matched || []).join(" · ") || "—"}</div>
              <div className="block-lbl">Missing / weak</div>
              <div className="block-body" style={{ color: "var(--error-text)" }}>{(a.missing || []).join(" · ") || "—"}</div>
              {a.adjacent?.length > 0 && (
                <>
                  <div className="block-lbl">Adjacent / learnable</div>
                  <div className="block-body" style={{ color: "var(--warning-text)" }}>{a.adjacent.join(" · ")}</div>
                </>
              )}
              {j.ats && j.atsT && (
                <p style={{ fontSize: 13, marginTop: 12, fontWeight: 600, color: "var(--success-text)" }}>
                  Default {j.ats.score} → tailored {j.atsT.score} ({j.atsT.score - j.ats.score >= 0 ? "+" : ""}{j.atsT.score - j.ats.score})
                </p>
              )}
              <div className="sheet-foot">
                <button className="btn btn-ghost" onClick={() => setModal(null)}>Close</button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Tailored resume */}
      {modal?.type === "tailor" && (
        <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="m-tailor-t" onClick={() => setModal(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h2 className="sheet-title" id="m-tailor-t">Tailored for {modal.job.company}</h2>
            <p className="sheet-sub">{modal.job.role} — paste into your master docx, then "Score tailored" to see the delta.</p>
            <div className="block-lbl">Summary</div>
            <div className="block-body">{modal.data.summary}</div>
            <div className="block-lbl">Skills line</div>
            <div className="block-body">{modal.data.skillsLine}</div>
            <div className="block-lbl">Bullets</div>
            <div className="block-body">{(modal.data.bullets || []).map((b) => "— " + b).join("\n")}</div>
            {modal.data.gaps && (
              <>
                <div className="block-lbl" style={{ color: "var(--error)" }}>Honest gap</div>
                <div className="block-body" style={{ color: "var(--error-text)" }}>{modal.data.gaps}</div>
              </>
            )}
            <div className="sheet-foot">
              <button className="btn btn-primary"
                onClick={() => copyText(`SUMMARY\n${modal.data.summary}\n\nSKILLS\n${modal.data.skillsLine}\n\nBULLETS\n${(modal.data.bullets || []).map((b) => "— " + b).join("\n")}`)}>
                Copy all
              </button>
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Outreach / follow-up note */}
      {modal?.type === "note" && (
        <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="m-note-t" onClick={() => setModal(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h2 className="sheet-title" id="m-note-t">{modal.title} — {modal.job.company}</h2>
            <p className="sheet-sub">Review and edit to taste, then send it yourself.</p>
            <div className="block-body">{modal.data}</div>
            <div className="sheet-foot">
              <button className="btn btn-primary" onClick={() => copyText(modal.data)}>Copy</button>
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Reset job list confirmation */}
      {modal?.type === "resetJobs" && (
        <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="m-reset-t" onClick={() => setModal(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h2 className="sheet-title" id="m-reset-t">Reset job list?</h2>
            <p className="sheet-sub">
              This removes all {state.jobs.length} jobs currently in your pipeline — including their ATS scores,
              status history, notes, and outreach drafts — and replaces them with the {SEED_JOBS.length} starter jobs.
              Your profile, resume, and criteria are not affected. This cannot be undone; export a backup first if unsure.
            </p>
            <div className="sheet-foot">
              <button className="btn btn-danger" onClick={resetJobs}>Reset {state.jobs.length} jobs</button>
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* JD paste */}
      {modal?.type === "jd" && (
        <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="m-jd-t" onClick={() => setModal(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h2 className="sheet-title" id="m-jd-t">Paste the job description</h2>
            <p className="sheet-sub">{modal.job.company} — {modal.job.role}. ATS scans and AI drafts need the real JD text.</p>
            <div className="mfield">
              <label htmlFor="jdpaste">Job description <span className="req">*</span></label>
              <textarea id="jdpaste" className="m-textarea" rows={10}
                placeholder="Paste full JD text here…"
                value={jdText} onChange={(e) => setJdText(e.target.value)} />
            </div>
            <div className="sheet-foot">
              <button className="btn btn-primary" onClick={() => {
                if (!jdText.trim()) return;
                update((s) => { const j = s.jobs.find((x) => x.id === modal.job.id); if (j) j.jd = jdText; return s; });
                setModal(null);
              }}>Save JD</button>
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Add job */}
      {modal?.type === "addjob" && (
        <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="m-add-t" onClick={() => setModal(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h2 className="sheet-title" id="m-add-t">Add a job</h2>
            <p className="sheet-sub">LinkedIn, Naukri, company career page — paste the essentials.</p>

            <div className="mgroup-lbl">Required</div>
            <div className="mfield">
              <label htmlFor="aj-co">Company <span className="req">*</span></label>
              <input id="aj-co" className={"m-input" + (newJobErrs.company ? " err" : "")} type="text"
                value={newJob.company} placeholder="e.g. Stripe"
                onChange={(e) => { setNewJob((p) => ({ ...p, company: e.target.value })); setNewJobErrs((p) => ({ ...p, company: "" })); }} />
              {newJobErrs.company && <span className="field-err" role="alert">{newJobErrs.company}</span>}
            </div>
            <div className="mfield">
              <label htmlFor="aj-role">Role title <span className="req">*</span></label>
              <input id="aj-role" className={"m-input" + (newJobErrs.role ? " err" : "")} type="text"
                value={newJob.role} placeholder="e.g. Staff Software Engineer"
                onChange={(e) => { setNewJob((p) => ({ ...p, role: e.target.value })); setNewJobErrs((p) => ({ ...p, role: "" })); }} />
              {newJobErrs.role && <span className="field-err" role="alert">{newJobErrs.role}</span>}
            </div>

            <div className="mgroup-lbl">Optional</div>
            <div className="mfield">
              <label htmlFor="aj-loc">Location</label>
              <input id="aj-loc" className="m-input" type="text" value={newJob.location}
                placeholder="e.g. Bengaluru (Hybrid)"
                onChange={(e) => setNewJob((p) => ({ ...p, location: e.target.value }))} />
            </div>
            <div className="mfield">
              <label htmlFor="aj-link">Job URL</label>
              <input id="aj-link" className="m-input" type="url" value={newJob.link}
                placeholder="https://…"
                onChange={(e) => setNewJob((p) => ({ ...p, link: e.target.value }))} />
            </div>
            <div className="mfield">
              <label htmlFor="aj-src">Source</label>
              <input id="aj-src" className="m-input" type="text" value={newJob.source}
                placeholder="LinkedIn / Naukri / …"
                onChange={(e) => setNewJob((p) => ({ ...p, source: e.target.value }))} />
            </div>
            <div className="mfield">
              <label htmlFor="aj-ctc">Est. fixed CTC in ₹L (blank = unverified)</label>
              <input id="aj-ctc" className="m-input" type="number" value={newJob.compFixed}
                placeholder="e.g. 52"
                onChange={(e) => setNewJob((p) => ({ ...p, compFixed: e.target.value }))} />
            </div>
            <div className="mfield">
              <label htmlFor="aj-jd">Job description</label>
              <textarea id="aj-jd" className="m-textarea" value={newJob.jd}
                placeholder="Paste full JD text (needed for ATS scan)…"
                onChange={(e) => setNewJob((p) => ({ ...p, jd: e.target.value }))} />
            </div>

            <div className="sheet-foot">
              <button className="btn btn-primary" onClick={submitNewJob}>Add to pipeline</button>
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Toast ──────────────────────────────────────────── */}
      {toast && (
        <div className={`toast ${toast.type}`} role="alert" aria-live="assertive">
          {toast.text}
        </div>
      )}
    </div>
  );
}
