import type { Exercise } from "@/data/routines";
import type { ParsedDayPlan } from "@/lib/workout-prompt";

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

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload?.error || `Request failed (${res.status})`);
  }
  return payload as T;
}

export function submitCoachApi(payload: {
  dayNum: number;
  soreness: Record<string, number>;
  sleepHours: number;
  energy: number;
  stress: number;
  injuries: string;
  notes: string;
  customExercises: Exercise[];
}): Promise<CoachResult> {
  return postJson<CoachResult>("/api/coach", payload);
}

export function analyzeMealApi(payload: {
  description: string;
  mealType: "breakfast" | "lunch" | "dinner" | "snack";
  consumedBeforeMeal: number;
  profile: {
    age: number;
    weightKg: number;
    heightCm: number;
    goal: "lose" | "maintain" | "gain";
    dailyLimit: number;
  };
}): Promise<MealAnalysisResult> {
  return postJson<MealAnalysisResult>("/api/calories", payload);
}

export function parseWorkoutApi(rawOutput: string): Promise<Record<number, ParsedDayPlan>> {
  return postJson<Record<number, ParsedDayPlan>>("/api/parse-workout", { rawOutput });
}
