import type { IncomingMessage, ServerResponse } from "http";
import { formatGeminiError } from "../src/lib/gemini.server.js";
import { handleParseWorkoutOutput } from "../src/server/ai-handlers.js";

interface Req extends IncomingMessage {
  method?: string;
  body?: unknown;
}
interface Res extends ServerResponse {
  status: (code: number) => Res;
  json: (data: unknown) => void;
}

export default async function handler(req: Req, res: Res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const result = await handleParseWorkoutOutput(body);
    res.status(200).json(result);
  } catch (err) {
    const message = await formatGeminiError(err, "Workout parsing failed");
    res.status(400).json({ error: message });
  }
}
