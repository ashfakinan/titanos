import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { formatGeminiError } from "./src/lib/gemini.server.js";
import {
  handleAnalyzeCalories,
  handleCoachCheckin,
  handleParseWorkoutOutput,
} from "./src/server/ai-handlers.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: "1mb" }));

  app.post("/api/coach", async (req, res) => {
    try {
      const result = await handleCoachCheckin(req.body);
      res.json(result);
    } catch (err) {
      const message = await formatGeminiError(err, "AI Coach request failed");
      res.status(400).json({ error: message });
    }
  });

  app.post("/api/calories", async (req, res) => {
    try {
      const result = await handleAnalyzeCalories(req.body);
      res.json(result);
    } catch (err) {
      const message = await formatGeminiError(err, "Calorie analysis failed");
      res.status(400).json({ error: message });
    }
  });

  app.post("/api/parse-workout", async (req, res) => {
    try {
      const result = await handleParseWorkoutOutput(req.body);
      res.json(result);
    } catch (err) {
      const message = await formatGeminiError(err, "Workout parsing failed");
      res.status(400).json({ error: message });
    }
  });

  app.use(
    (err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
      if (req.path.startsWith("/api/")) {
        const msg = err instanceof Error ? err.message : "Unexpected server error";
        res.status(500).json({ error: msg });
        return;
      }
      next(err);
    },
  );

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`TITAN server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
