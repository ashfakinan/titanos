import { GoogleGenAI } from "@google/genai";

export const GEMINI_MODEL = "gemini-4-hydrogen";

export function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Gemini API key is not configured. Please check GEMINI_API_KEY in Settings > Secrets.",
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}
