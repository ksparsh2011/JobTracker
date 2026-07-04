import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import "dotenv/config";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: "2mb" }));

const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY;
if (!ANTHROPIC_KEY) console.warn("[pipeline50] ANTHROPIC_API_KEY not set — AI features will fail. Copy .env.example to .env");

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
    // Remote MCP servers (e.g. job sources) need the beta header when present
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

// TODO(v0.2): /api/scan — server-side job fetching (Apify actor call or JobSpy),
// so the scan button doesn't depend on remote-MCP auth. See README roadmap.

// serve built client in production
const dist = path.join(__dirname, "..", "client", "dist");
app.use(express.static(dist));
app.get("*", (_req, res) => res.sendFile(path.join(dist, "index.html")));

const PORT = process.env.PORT || 3050;
app.listen(PORT, () => console.log(`[pipeline50] running on http://localhost:${PORT}`));
