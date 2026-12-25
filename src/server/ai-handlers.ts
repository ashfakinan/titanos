import { z } from "zod";
import { gymRoutines } from "../data/routines.js";
import { getGeminiClient, GEMINI_MODEL } from "../lib/gemini.server.js";
import { normalizeParsedDays, type ParsedDayPlan } from "../lib/workout-prompt.js";

export interface CoachAdjustment {
  exerciseIndex: number;
  action: "keep" | "skip" | "reduce";
  targetSets?: number;
  note?: string;
}

export interface CoachResult {
  date: string;
  dayNumber: number;
  adjustments: CoachAdjustment[];
  rationale: string;
}

const CheckInSchema = z.object({
  dayNum: z.number().int().min(1).max(7),
  soreness: z.record(z.string(), z.number().min(0).max(5)),
  sleepHours: z.number().min(0).max(24),
  energy: z.number().min(0).max(5),
  stress: z.number().min(0).max(5),
  injuries: z.string().max(500).optional().default(""),
  notes: z.string().max(500).optional().default(""),
  customExercises: z
    .array(
      z.object({
        name: z.string(),
        sets: z.number().int().min(0).max(20),
        reps: z.string(),
        note: z.string(),
      }),
    )
    .optional(),
});

export async function handleCoachCheckin(rawBody: unknown): Promise<CoachResult> {
  const data = CheckInSchema.parse(rawBody);
  const baseRoutine = gymRoutines.find((r) => r.day === data.dayNum);
  if (!baseRoutine) throw new Error("Invalid day");
  const routine =
    data.customExercises && data.customExercises.length
      ? { ...baseRoutine, exercises: data.customExercises }
      : baseRoutine;

  const ai = getGeminiClient();
  const exercisesForPrompt = routine.exercises
    .map((e, i) => `#${i}: ${e.name} — ${e.sets}x${e.reps} (${e.note})`)
    .join("\n");

  const prompt = `You are TITAN AI Coach, an expert strength coach adjusting today's session for one athlete based on their check-in.

Today's plan — Day ${routine.day} (${routine.title}, ${routine.focus}):
${exercisesForPrompt}

Athlete check-in:
- Sleep: ${data.sleepHours} hours
- Energy (0-5): ${data.energy}
- Stress (0-5): ${data.stress}
- Soreness by area (0=none, 5=very sore): ${JSON.stringify(data.soreness)}
- Injuries / pain: ${data.injuries || "none"}
- Notes: ${data.notes || "none"}

Decide per exercise: keep, reduce (with a smaller integer targetSets between 1 and original sets), or skip (only when it directly loads a very sore or injured area, or when sleep/energy is critically low).
Do NOT skip everything. Be encouraging but honest. Prefer "reduce" over "skip" when possible.
Return exercises in original order and cover every exercise index (0..${Math.max(0, routine.exercises.length - 1)}).

Also write a 2-3 sentence rationale that speaks to the athlete directly ("you", not "the athlete").`;

  const interaction = await ai.interactions.create({
    model: GEMINI_MODEL,
    input: prompt,
    store: false,
    generation_config: { thinking_level: "minimal" },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          rationale: { type: "string" },
          adjustments: {
            type: "array",
            items: {
              type: "object",
              properties: {
                exerciseIndex: { type: "integer" },
                action: { type: "string", enum: ["keep", "skip", "reduce"] },
                targetSets: { type: "integer" },
                note: { type: "string" },
              },
              required: ["exerciseIndex", "action"],
            },
          },
        },
        required: ["rationale", "adjustments"],
      },
    },
  });

  const jsonText = interaction.output_text?.trim();
  if (!jsonText) {
    throw new Error("Coach could not generate adjustments. Please try again.");
  }

  const output = JSON.parse(jsonText) as {
    rationale: string;
    adjustments: CoachAdjustment[];
  };

  const byIndex = new Map((output.adjustments ?? []).map((a) => [a.exerciseIndex, a]));
  const final: CoachAdjustment[] = routine.exercises.map((ex, i) => {
    const a = byIndex.get(i) ?? { exerciseIndex: i, action: "keep" as const };
    if (a.action === "reduce") {
      const t = Math.max(
        1,
        Math.min(Math.max(1, ex.sets - 1), Math.floor(a.targetSets ?? Math.max(1, ex.sets - 1))),
      );
      return { ...a, targetSets: t };
    }
    return a;
  });

  return {
    date: new Date().toISOString().slice(0, 10),
    dayNumber: data.dayNum,
    adjustments: final,
    rationale: output.rationale || "Today's plan has been tuned to your readiness.",
  };
}

const AnalyzeMealSchema = z.object({
  description: z.string().min(2, "Please describe what you ate.").max(2000),
  mealType: z.enum(["breakfast", "lunch", "dinner", "snack"]),
  consumedBeforeMeal: z.number().min(0).max(30000),
  profile: z.object({
    age: z.number().min(10).max(120),
    weightKg: z.number().min(20).max(400),
    heightCm: z.number().min(80).max(260),
    goal: z.enum(["lose", "maintain", "gain"]),
    dailyLimit: z.number().min(800).max(10000),
  }),
});

export interface MealAnalysisResult {
  items: {
    name: string;
    quantity: string;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  }[];
  totalCalories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  aiFeedback: string;
}

export async function handleAnalyzeCalories(rawBody: unknown): Promise<MealAnalysisResult> {
  const data = AnalyzeMealSchema.parse(rawBody);
  const ai = getGeminiClient();

  const prompt = `Analyze this meal and estimate its calories and macronutrients accurately based on standard USDA nutritional data.

User profile & today's status:
- Age: ${data.profile.age} years
- Weight: ${data.profile.weightKg} kg
- Height: ${data.profile.heightCm} cm
- Goal: ${data.profile.goal}
- Daily Calorie Limit: ${data.profile.dailyLimit} kcal
- Calories already consumed today before this meal: ${data.consumedBeforeMeal} kcal

Meal (${data.mealType}):
"${data.description}"

Break down each food item mentioned with realistic portion estimates if exact weights aren't given. Sum them into totalCalories, proteinG, carbsG, and fatG (all rounded integers).
Then write "aiFeedback" (1-2 friendly, direct sentences speaking to "you"): state how many calories this meal has, what your new daily total is (${data.consumedBeforeMeal} + meal calories), and clearly state whether you are UNDER or OVER your ${data.profile.dailyLimit} kcal daily limit and by how many calories.`;

  const interaction = await ai.interactions.create({
    model: GEMINI_MODEL,
    system_instruction:
      "You are TITAN Nutrition AI, an accurate and practical calorie & macro analyst. Estimate realistic portion calories and macros. Keep feedback concise, encouraging, and mathematically consistent with the user's daily calorie limit.",
    input: prompt,
    store: false,
    generation_config: { thinking_level: "minimal" },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                quantity: { type: "string" },
                calories: { type: "integer" },
                proteinG: { type: "integer" },
                carbsG: { type: "integer" },
                fatG: { type: "integer" },
              },
              required: ["name", "quantity", "calories", "proteinG", "carbsG", "fatG"],
            },
          },
          totalCalories: { type: "integer" },
          proteinG: { type: "integer" },
          carbsG: { type: "integer" },
          fatG: { type: "integer" },
          aiFeedback: { type: "string" },
        },
        required: ["items", "totalCalories", "proteinG", "carbsG", "fatG", "aiFeedback"],
      },
    },
  });

  const jsonText = interaction.output_text?.trim();
  if (!jsonText) {
    throw new Error("AI could not analyze the meal. Please try again.");
  }

  const parsed = JSON.parse(jsonText) as MealAnalysisResult;
  const items = (parsed.items ?? []).map((item) => ({
    name: String(item.name || "Food item"),
    quantity: String(item.quantity || "1 serving"),
    calories: Math.max(0, Math.round(Number(item.calories) || 0)),
    proteinG: Math.max(0, Math.round(Number(item.proteinG) || 0)),
    carbsG: Math.max(0, Math.round(Number(item.carbsG) || 0)),
    fatG: Math.max(0, Math.round(Number(item.fatG) || 0)),
  }));

  const summedCalories = items.reduce((sum, item) => sum + item.calories, 0);
  const totalCalories = Math.max(0, Math.round(Number(parsed.totalCalories) || summedCalories));
  const proteinG = Math.max(
    0,
    Math.round(Number(parsed.proteinG) || items.reduce((s, i) => s + i.proteinG, 0)),
  );
  const carbsG = Math.max(
    0,
    Math.round(Number(parsed.carbsG) || items.reduce((s, i) => s + i.carbsG, 0)),
  );
  const fatG = Math.max(
    0,
    Math.round(Number(parsed.fatG) || items.reduce((s, i) => s + i.fatG, 0)),
  );

  const newTotal = data.consumedBeforeMeal + totalCalories;
  const diff = data.profile.dailyLimit - newTotal;
  const statusLine =
    diff >= 0
      ? `You are ${diff} kcal under your ${data.profile.dailyLimit} kcal limit (${newTotal} / ${data.profile.dailyLimit} kcal).`
      : `You are ${Math.abs(diff)} kcal over your ${data.profile.dailyLimit} kcal limit (${newTotal} / ${data.profile.dailyLimit} kcal).`;

  return {
    items,
    totalCalories,
    proteinG,
    carbsG,
    fatG,
    aiFeedback: parsed.aiFeedback?.trim() || `This meal is ~${totalCalories} kcal. ${statusLine}`,
  };
}

const ParseWorkoutSchema = z.object({
  rawOutput: z.string().min(10, "Please paste the AI workout plan output first.").max(30000),
});

export async function handleParseWorkoutOutput(
  rawBody: unknown,
): Promise<Record<number, ParsedDayPlan>> {
  const data = ParseWorkoutSchema.parse(rawBody);
  const ai = getGeminiClient();

  const interaction = await ai.interactions.create({
    model: GEMINI_MODEL,
    system_instruction:
      "You convert any workout plan text or partial JSON into a structured 7-day weekly plan (days 1 through 7, Monday=1 to Sunday=7). Preserve exact exercise names, sets (integer 1-20), reps strings, and coaching notes. For rest days not explicitly detailed, set title to 'Rest Day', focus to 'Recovery & Mobility', muscles to [], and exercises to []. Only use allowed muscle IDs: chest, core, arms-left, arms-right, legs-left, legs-right.",
    input: `Convert the following workout plan output into a structured 7-day plan:\n\n${data.rawOutput}`,
    store: false,
    generation_config: { thinking_level: "minimal" },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          days: {
            type: "array",
            items: {
              type: "object",
              properties: {
                day: { type: "integer" },
                title: { type: "string" },
                focus: { type: "string" },
                muscles: {
                  type: "array",
                  items: {
                    type: "string",
                    enum: ["chest", "core", "arms-left", "arms-right", "legs-left", "legs-right"],
                  },
                },
                exercises: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      name: { type: "string" },
                      sets: { type: "integer" },
                      reps: { type: "string" },
                      note: { type: "string" },
                    },
                    required: ["name", "sets", "reps", "note"],
                  },
                },
              },
              required: ["day", "title", "focus", "muscles", "exercises"],
            },
          },
        },
        required: ["days"],
      },
    },
  });

  const jsonText = interaction.output_text?.trim();
  if (!jsonText) {
    throw new Error("Could not parse the workout output. Please try again.");
  }

  const parsed = JSON.parse(jsonText) as {
    days: Array<{
      day: number;
      title: string;
      focus: string;
      muscles: string[];
      exercises: Array<{ name: string; sets: number; reps: string; note: string }>;
    }>;
  };

  const normalized = normalizeParsedDays(parsed.days ?? []);
  if (Object.keys(normalized).length === 0) {
    throw new Error("No valid workout days found in the pasted output.");
  }
  return normalized;
}
