import { GoogleGenAI } from "@google/genai";

export const GEMINI_MODEL = "gemini-3.5-flash-lite";

export function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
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

function parseErrorPayload(body: string): { message?: string; reason?: string; status?: string } {
  const parsed = JSON.parse(body);
  const entry = Array.isArray(parsed) ? parsed[0] : parsed;
  const errObj = entry?.error ?? entry;
  const reason = Array.isArray(errObj?.details)
    ? errObj.details.find((d: { reason?: string }) => typeof d?.reason === "string")?.reason
    : undefined;
  return {
    message: typeof errObj?.message === "string" ? errObj.message : undefined,
    status: typeof errObj?.status === "string" ? errObj.status : undefined,
    reason,
  };
}

export async function formatGeminiError(err: unknown, fallback: string): Promise<string> {
  if (!err || typeof err !== "object") {
    return fallback;
  }

  const record = err as {
    message?: unknown;
    body?: unknown;
    error?: unknown;
    httpMeta?: { response?: Response };
  };

  let rawBody = typeof record.body === "string" && record.body.trim() ? record.body : "";
  if (
    !rawBody &&
    record.httpMeta?.response &&
    !record.httpMeta.response.bodyUsed &&
    typeof record.httpMeta.response.clone === "function"
  ) {
    try {
      rawBody = await record.httpMeta.response.clone().text();
    } catch {
      // ignore unreadable body
    }
  }

  if (rawBody.trim()) {
    try {
      const { message, reason } = parseErrorPayload(rawBody);
      if (reason === "API_KEY_INVALID" || message?.includes("API key not valid")) {
        return "Your Gemini API key is invalid. Please check or re-select GEMINI_API_KEY in Settings > Secrets.";
      }
      if (message?.trim()) return message;
    } catch {
      return rawBody.slice(0, 300);
    }
  }

  if (record.error && typeof record.error === "object") {
    const nested = record.error as { message?: unknown };
    if (typeof nested.message === "string" && nested.message.trim()) return nested.message;
  }

  if (typeof record.message === "string" && record.message.trim()) {
    return record.message;
  }

  return fallback;
}
