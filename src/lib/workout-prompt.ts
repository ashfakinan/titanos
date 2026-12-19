import { z } from "zod";
import type { Exercise, MuscleId } from "@/data/routines";

const VALID_MUSCLES: MuscleId[] = [
  "chest",
  "core",
  "arms-left",
  "arms-right",
  "legs-left",
  "legs-right",
];

export const MASTER_WORKOUT_PROMPT = `You are an expert personal trainer building a custom 7-day weekly workout schedule for my fitness app (TITAN).

STEP 1 — ASK QUESTIONS FIRST (DO NOT generate the workout plan yet):
Before writing any workout plan, ask me these questions in a clear numbered list and wait for my answers:
1. How many days per week do you want to train? (1 to 7)
2. Which specific days of the week (Monday through Sunday) do you want as workout days vs. rest days?
3. How much time do you have per workout session? (e.g., 20, 30, 45, 60+ minutes)
4. What is your primary goal? (muscle gain/hypertrophy, strength, fat loss, endurance, athletic conditioning)
5. What equipment do you have available? (full gym, dumbbells only, resistance bands, weighted bag/backpack, bodyweight only)
6. Do you have any injuries, sore areas, or specific muscle groups you want to prioritize?

STEP 2 — OUTPUT FORMAT AFTER I ANSWER:
Once I reply with my answers, design my personalized 7-day weekly plan (Day 1 = Monday, Day 2 = Tuesday, Day 3 = Wednesday, Day 4 = Thursday, Day 5 = Friday, Day 6 = Saturday, Day 7 = Sunday).
For rest days, set title to "Rest Day" and include 1-2 optional light recovery items (e.g. Light Walk, Full Body Stretch) or an empty exercises array.

Output ONLY a single valid JSON code block (no extra text inside the JSON) matching this exact structure:
\`\`\`json
{
  "days": [
    {
      "day": 1,
      "title": "Upper Push",
      "focus": "Chest, Shoulders & Triceps • 45 min",
      "muscles": ["chest", "arms-left", "arms-right"],
      "exercises": [
        {
          "name": "Incline Dumbbell Press",
          "sets": 4,
          "reps": "10-12 reps",
          "note": "Control 2 sec down, press explosively."
        }
      ]
    }
  ]
}
\`\`\`

Rules for the JSON:
- "days" must contain all 7 days (day 1 through day 7).
- "muscles" may ONLY use values from: ["chest", "core", "arms-left", "arms-right", "legs-left", "legs-right"] (use [] for full rest days).
- "sets" must be a positive integer (1 to 20).
- "reps" must be a short string like "12 reps", "8-10 reps", "30 sec", or "12 each arm".
- "note" must be a short form cue or coaching tip.`;

export interface ParsedDayPlan {
  day: number;
  title: string;
  focus: string;
  muscles: MuscleId[];
  exercises: Exercise[];
}

const ExerciseSchema = z.object({
  name: z.string().min(1),
  sets: z.coerce.number().int().min(1).max(20),
  reps: z.union([z.string(), z.number()]).transform((v) => String(v)),
  note: z.string().optional().default(""),
});

const DayPlanSchema = z.object({
  day: z.coerce.number().int().min(1).max(7),
  title: z.string().min(1),
  focus: z.string().optional().default(""),
  muscles: z.array(z.string()).optional().default([]),
  exercises: z.array(ExerciseSchema).optional().default([]),
});

const PlanWrapperSchema = z.union([
  z.object({ days: z.array(DayPlanSchema).min(1) }),
  z.array(DayPlanSchema).min(1),
]);

function normalizeMuscles(raw: string[]): MuscleId[] {
  const mapped = new Set<MuscleId>();
  for (const m of raw) {
    const clean = m.trim().toLowerCase();
    if ((VALID_MUSCLES as string[]).includes(clean)) {
      mapped.add(clean as MuscleId);
    } else if (clean.includes("arm") || clean.includes("bicep") || clean.includes("tricep")) {
      mapped.add("arms-left");
      mapped.add("arms-right");
    } else if (
      clean.includes("leg") ||
      clean.includes("quad") ||
      clean.includes("hamstring") ||
      clean.includes("glute") ||
      clean.includes("calf")
    ) {
      mapped.add("legs-left");
      mapped.add("legs-right");
    } else if (
      clean.includes("chest") ||
      clean.includes("pec") ||
      clean.includes("push") ||
      clean.includes("back") ||
      clean.includes("shoulder")
    ) {
      mapped.add("chest");
    } else if (clean.includes("core") || clean.includes("ab") || clean.includes("oblique")) {
      mapped.add("core");
    }
  }
  return Array.from(mapped);
}

export function normalizeParsedDays(
  rawDays: z.infer<typeof DayPlanSchema>[],
): Record<number, ParsedDayPlan> {
  const result: Record<number, ParsedDayPlan> = {};
  for (const d of rawDays) {
    const dayNum = Math.max(1, Math.min(7, Math.round(d.day)));
    result[dayNum] = {
      day: dayNum,
      title: d.title.trim() || `Day ${dayNum}`,
      focus: d.focus.trim() || d.title.trim(),
      muscles: normalizeMuscles(d.muscles),
      exercises: d.exercises.map((ex) => ({
        name: ex.name.trim(),
        sets: Math.max(1, Math.min(20, Math.round(ex.sets))),
        reps: ex.reps.trim() || "10 reps",
        note: ex.note.trim(),
      })),
    };
  }
  return result;
}

export function tryParseWorkoutPlanOutput(rawText: string): Record<number, ParsedDayPlan> | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  const candidates: string[] = [];

  // 1. Extract from ```json ... ``` or ``` ... ``` fences
  const fenceRegex = /```(?:json)?\s*([\s\S]*?)```/gi;
  let match: RegExpExecArray | null;
  while ((match = fenceRegex.exec(trimmed)) !== null) {
    if (match[1]?.trim()) candidates.push(match[1].trim());
  }

  // 2. Raw text itself
  candidates.push(trimmed);

  // 3. First outermost {...} or [...]
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    candidates.push(trimmed.slice(firstBrace, lastBrace + 1));
  }
  const firstBracket = trimmed.indexOf("[");
  const lastBracket = trimmed.lastIndexOf("]");
  if (firstBracket !== -1 && lastBracket > firstBracket) {
    candidates.push(trimmed.slice(firstBracket, lastBracket + 1));
  }

  for (const candidate of candidates) {
    try {
      const parsedJson = JSON.parse(candidate);
      const validated = PlanWrapperSchema.safeParse(parsedJson);
      if (validated.success) {
        const daysArray = Array.isArray(validated.data) ? validated.data : validated.data.days;
        const normalized = normalizeParsedDays(daysArray);
        if (Object.keys(normalized).length > 0) {
          return normalized;
        }
      }
    } catch {
      // try next candidate
    }
  }

  return null;
}
