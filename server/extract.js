// Turns raw JD prose into structured requirements the deterministic
// matchEngine can score. One narrow LLM call — reliable, cheap model.
// Soft-fails exactly like triageJobs() in server/index.js: on any error,
// missing API key, or unparsable response, warns and returns null. The
// caller must never fabricate a score for a failed extraction.
import { anthropic, textOf, extractJson, ANTHROPIC_KEY } from "./anthropicClient.js";

const EXTRACT_MODEL = process.env.EXTRACT_MODEL || "claude-haiku-4-5-20251001";

const EXTRACT_PROMPT = (jd) => `You are extracting structured skill requirements from a job description for an automated matching system.

Job description:
"""
${jd}
"""

Read the JD and identify:
- requiredSkills: technologies/skills the JD explicitly requires or strongly implies are mandatory. Mark each "primary" (core to the role — the main language/framework/database the JD centers on) or "secondary" (required but supporting).
- niceToHave: technologies/skills mentioned as a plus/preferred/nice-to-have, not mandatory.
- seniority: one word/phrase level implied by the JD (e.g. "junior", "mid", "senior", "staff", "principal").
- domain: the industry or product domain (e.g. "fintech", "healthcare", "saas", "identity").

Normalize every skill to a lowercase slug in the style: nodejs, typescript, javascript, python, java, csharp, dotnet, react, angular, vue, nextjs, nestjs, express, django, flask, spring, postgresql, mysql, sqlserver, mongodb, dynamodb, sql, redis, aws, gcp, azure, docker, kubernetes, graphql, rest, microservices, systemdesign, cicd, jest. For widely known technologies not in that list, still use a short common slug-style name (lowercase, no spaces, e.g. "kafka", "terraform").

Respond ONLY valid JSON, no markdown, no commentary:
{"requiredSkills":[{"skill":"<slug>","weight":"primary"|"secondary"}],"niceToHave":[{"skill":"<slug>"}],"seniority":"<level>","domain":"<industry/domain>"}`;

/**
 * Extract structured requirements from a job description via one LLM call.
 * Throws the real underlying error (Anthropic's own message — e.g. "Your
 * credit balance is too low...", rate limits, bad key, etc.) rather than a
 * generic string, so a caller answering a single user-clicked action (like
 * /api/score-job) can show the user what actually went wrong instead of a
 * fabricated "could not extract" message.
 */
export async function extractRequirementsStrict(jd) {
  if (!jd || !jd.trim()) throw new Error("Job description is empty — nothing to extract");
  if (!ANTHROPIC_KEY) throw new Error("ANTHROPIC_API_KEY not configured on server");
  const data = await anthropic({
    model: EXTRACT_MODEL,
    max_tokens: 1000,
    messages: [{ role: "user", content: EXTRACT_PROMPT(jd) }],
  });
  const parsed = extractJson(textOf(data));
  if (!Array.isArray(parsed.requiredSkills)) throw new Error("Model response missing requiredSkills array");
  return parsed;
}

/**
 * Soft-fail wrapper around extractRequirementsStrict() — returns null (never
 * throws) on missing key, request failure, or bad JSON. Used for batch/
 * background scoring (scoreJobs() in server/index.js), where one bad JD
 * (or a temporarily-empty Anthropic credit balance) must never block the
 * rest of a scan. Callers must leave the job unscored rather than fabricate
 * a result.
 */
export async function extractRequirements(jd) {
  try {
    return await extractRequirementsStrict(jd);
  } catch (e) {
    console.warn("[pipeline50] extraction skipped:", e.message);
    return null;
  }
}
