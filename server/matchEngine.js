// Deterministic skill-match scoring. Pure functions only — no I/O, no fetch,
// no imports of anthropic/store. Consumes the output of extract.js's
// extractRequirements() plus a candidate skill profile and produces an
// explainable, gated match score.

import { skillSimilarity, skillLabel } from "./skillGraph.js";

const TIER_PROFICIENCY = { core: 1.0, working: 0.7, familiar: 0.4 };

const MATCH_THRESHOLD = 0.65;
const ADJACENT_THRESHOLD = 0.30;

const PENALTY = {
  adjacent: { primary: 8, secondary: 4, niceToHave: 1 },
  hardGap: { primary: 22, secondary: 10, niceToHave: 2 },
};

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

/**
 * Best match for a single required skill against the full owned skill
 * profile: max over owned skills of similarity(reqSkill, ownedSkill) x
 * tierProficiency(ownedSkill).
 */
function bestMatch(reqSkill, skillProfile) {
  let best = 0;
  for (const [ownedSlug, tier] of Object.entries(skillProfile || {})) {
    const proficiency = TIER_PROFICIENCY[tier] ?? 0;
    if (proficiency === 0) continue;
    const candidate = skillSimilarity(reqSkill, ownedSlug) * proficiency;
    if (candidate > best) best = candidate;
  }
  return best;
}

function buildSummary({ gated, matched, missing, adjacent, primaryHardGapLabels }) {
  const parts = [];
  if (gated) {
    const gap = primaryHardGapLabels.length ? primaryHardGapLabels.join(", ") : "core requirement";
    parts.push(`Gated — primary requirement mismatch: ${gap}.`);
  }
  if (matched.length) parts.push(`Matched: ${matched.join(", ")}.`);
  if (!gated && missing.length) parts.push(`Missing: ${missing.join(", ")}.`);
  if (adjacent.length) parts.push(`Adjacent: ${adjacent.join(", ")}.`);
  return parts.join(" ") || "No requirements extracted.";
}

/**
 * Score a single job's extracted requirements against a candidate skill
 * profile. `requirements` shape:
 *   { requiredSkills: [{skill, weight: "primary"|"secondary"}], niceToHave: [{skill}], seniority, domain }
 * `skillProfile` shape: { slug: "core"|"working"|"familiar" }
 *
 * Returns { score, matched, missing, adjacent, hardGaps, gated, summary }.
 * `missing` and `hardGaps` are the same array (kept as two field names for
 * backward compat with the existing UI's `matched`/`missing` fields).
 */
export function scoreJob(requirements, skillProfile) {
  const req = requirements || {};
  const requiredSkills = req.requiredSkills || [];
  const niceToHave = req.niceToHave || [];

  let penalty = 0;
  let gated = false;

  const matched = [];
  const adjacent = [];
  const hardGaps = [];
  const primaryHardGapLabels = [];

  function classify(slug, weightKey) {
    if (!slug) return;
    const best = bestMatch(slug, skillProfile);
    const label = skillLabel(slug);
    if (best >= MATCH_THRESHOLD) {
      matched.push(label);
    } else if (best >= ADJACENT_THRESHOLD) {
      adjacent.push(label);
      penalty += PENALTY.adjacent[weightKey];
    } else {
      hardGaps.push(label);
      penalty += PENALTY.hardGap[weightKey];
      if (weightKey === "primary") {
        gated = true;
        primaryHardGapLabels.push(label);
      }
    }
  }

  for (const r of requiredSkills) {
    const weightKey = r.weight === "secondary" ? "secondary" : "primary";
    classify(r.skill, weightKey);
  }
  for (const n of niceToHave) {
    classify(n.skill, "niceToHave");
  }

  let score = clamp(100 - penalty, 0, 100);
  if (gated) score = Math.min(score, 35);

  const summary = buildSummary({ gated, matched, missing: hardGaps, adjacent, primaryHardGapLabels });

  return { score, matched, missing: hardGaps, adjacent, hardGaps, gated, summary };
}
