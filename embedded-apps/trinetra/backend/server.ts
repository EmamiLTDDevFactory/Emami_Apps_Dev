import "dotenv/config";
import path from "path";
import express from "express";
import cors from "cors";
import { getLatestTileRun, getTileSummary } from "./lib/store";
import { getTileConfig, TILE_IDS } from "./lib/tiles";
import { runTilePipeline } from "./lib/pipeline";
import type { TileId } from "./lib/types";

const app = express();
const port = process.env.BACKEND_PORT || process.env.PORT || 5001;

// Same convention as RC Portal's / Non CTC Expense's backends — allow local dev plus
// whatever production frontend origin(s) are configured.
const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:3001",
  "https://www.emamiapps.in",
  ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL] : []),
];
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error("Not allowed by CORS: " + origin));
    },
  })
);
app.use(express.json());

// GET /api/tiles — summary (count + last-run time) for every tile
app.get("/api/tiles", (_req, res) => {
  const summaries = TILE_IDS.map((id) => getTileSummary(id));
  res.json(summaries);
});

// GET /api/tiles/:tileId/latest — the most recent stored run for one tile
app.get("/api/tiles/:tileId/latest", (req, res) => {
  const { tileId } = req.params;
  const config = getTileConfig(tileId);
  if (!config) return res.status(400).json({ error: "Unknown tile" });

  const run = getLatestTileRun(tileId as TileId);
  res.json(run ?? { tile_id: tileId, generated_at: null, items: [] });
});

// POST /api/tiles/:tileId/run — runs the monitor -> extract -> map -> score -> store
// pipeline for one tile (calls the Groq API; can take a while)
app.post("/api/tiles/:tileId/run", async (req, res) => {
  const { tileId } = req.params;
  const config = getTileConfig(tileId);
  if (!config) return res.status(400).json({ error: "Unknown tile" });

  if (!process.env.GROQ_API_KEY) {
    return res.status(500).json({ error: "GROQ_API_KEY is not set on the server" });
  }

  try {
    const run = await runTilePipeline(tileId as TileId);
    res.json(run);
  } catch (err) {
    console.error(`Pipeline run failed for tile ${tileId}:`, err);
    res.status(500).json({ error: err instanceof Error ? err.message : "Pipeline run failed" });
  }
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "OK", message: "Trinetra Backend is running" });
});

// Serve the statically-exported Next.js frontend built next to this backend (same layout
// as RC Portal's / Non CTC Expense's backends) — lets this backend double as a standalone
// deployment of the whole app, independent of the hub's own /apps/trinetra merge.
app.use(express.static(path.join(__dirname, "../dist")));

app.listen(port, () => {
  console.log(`\n✓ Trinetra Backend listening on port ${port}`);
  console.log(`✓ CORS enabled for: ${allowedOrigins.join(", ")}`);
  console.log(`\nAPI Endpoints available:`);
  console.log(`  GET    /api/tiles`);
  console.log(`  GET    /api/tiles/:tileId/latest`);
  console.log(`  POST   /api/tiles/:tileId/run`);
  console.log(`  GET    /api/health\n`);
});
