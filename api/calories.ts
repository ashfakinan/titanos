import type { IncomingMessage, ServerResponse } from "http";
import { formatGeminiError } from "../src/lib/gemini.server";
import { handleAnalyzeCalories } from "../src/server/ai-handlers";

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
    const result = await handleAnalyzeCalories(req.body);
    res.status(200).json(result);
  } catch (err) {
    const message = await formatGeminiError(err, "Calorie analysis failed");
    res.status(400).json({ error: message });
  }
}
