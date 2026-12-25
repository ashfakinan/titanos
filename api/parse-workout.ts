import type { IncomingMessage, ServerResponse } from "http";
import { formatGeminiError } from "../src/lib/gemini.server";
import { handleParseWorkoutOutput } from "../src/server/ai-handlers";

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
    const result = await handleParseWorkoutOutput(req.body);
    res.status(200).json(result);
  } catch (err) {
    const message = await formatGeminiError(err, "Workout parsing failed");
    res.status(400).json({ error: message });
  }
}
