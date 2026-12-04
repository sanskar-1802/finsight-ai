import type { z } from "zod";
import { env, features } from "@/lib/env";

/**
 * Thin wrapper around the Gemini API. Returns null on any failure (no key,
 * timeout, bad JSON, schema mismatch) so every caller can fall back to
 * templates. The LLM never produces a score; callers pass it engine numbers.
 */

const TIMEOUT_MS = 20_000;

export async function generateJson<T>(
  prompt: string,
  schema: z.ZodType<T>,
): Promise<T | null> {
  if (!features.llm) return null;
  try {
    const { GoogleGenAI } = await import("@google/genai");
    const ai = new GoogleGenAI({ apiKey: env.geminiKey });
    const call = ai.models.generateContent({
      model: env.geminiModel,
      contents: prompt,
      config: { temperature: 0.2, responseMimeType: "application/json" },
    });
    const timeout = new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), TIMEOUT_MS),
    );
    const res = await Promise.race([call, timeout]);
    if (!res || !res.text) return null;
    const parsed = schema.safeParse(JSON.parse(res.text));
    return parsed.success ? parsed.data : null;
  } catch (error) {
    console.error("[llm] request failed, using fallback:", (error as Error).message);
    return null;
  }
}

export const LANGUAGE_INSTRUCTION = {
  en: "Write in simple English.",
  hi: "Write in simple Hindi (Devanagari script).",
  hinglish: "Write in Hinglish: Hindi words in Latin script, mixed with common English business terms.",
} as const;

/**
 * True when every number in `text` matches one of `allowed` (within rounding).
 * Used to reject AI text that invents figures. Thousands separators are ignored.
 */
export function numbersAreGrounded(text: string, allowed: number[]): boolean {
  const found = text.match(/-?\d[\d,]*(?:\.\d+)?/g) ?? [];
  return found.every((raw) => {
    const n = Math.abs(Number.parseFloat(raw.replace(/,/g, "")));
    if (!Number.isFinite(n)) return true;
    return allowed.some((a) => {
      const b = Math.abs(a);
      return Math.abs(b - n) < 0.051 || (b > 0 && Math.abs(b - n) / b < 0.005);
    });
  });
}
