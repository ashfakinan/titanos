import type { CalorieProfile } from "@/lib/store";

export function calculateDailyCalorieLimit(params: {
  age: number;
  weightKg: number;
  heightCm: number;
  sex: CalorieProfile["sex"];
  activityLevel: CalorieProfile["activityLevel"];
  goal: CalorieProfile["goal"];
}): number {
  const { age, weightKg, heightCm, sex, activityLevel, goal } = params;
  const sexOffset = sex === "male" ? 5 : sex === "female" ? -161 : -78;
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + sexOffset;

  const multipliers: Record<CalorieProfile["activityLevel"], number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
  };

  const tdee = bmr * multipliers[activityLevel];
  const goalDelta = goal === "lose" ? -400 : goal === "gain" ? 350 : 0;

  return Math.max(1200, Math.round((tdee + goalDelta) / 10) * 10);
}
