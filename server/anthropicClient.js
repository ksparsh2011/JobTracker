// Shared Anthropic API helpers, used by server/index.js and server/extract.js.
//
// Kept in its own module rather than exported from index.js: index.js is the
// app entrypoint (it calls app.listen() at import time), so importing helpers
// FROM index.js into extract.js would boot the whole server as a side effect
// of a pure-logic import. This module has no side effects beyond reading env
// vars and warning once if the key is missing.
import "dotenv/config";

export const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY;
if (!ANTHROPIC_KEY) console.warn("[pipeline50] ANTHROPIC_API_KEY not set — AI features will fail. Copy .env.example to .env");

export async function anthropic(payload) {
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
  if (!r.ok) throw new Error(data.error?.message || `Anthropic API ${r.status}`);
  return data;
}

export const textOf = (data) =>
  (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n");

export function extractJson(text) {
  const stripped = String(text).replace(/```json\n?|```\n?/g, "").trim();
  const match = stripped.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("No JSON in model response");
  return JSON.parse(match[0]);
}
