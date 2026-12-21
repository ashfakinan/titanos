import { motion, AnimatePresence } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Flame,
  Loader2,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Utensils,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ProgressRing } from "@/components/progress-ring";
import { analyzeMealApi } from "@/lib/api";
import { calculateDailyCalorieLimit } from "@/lib/calories.utils";
import { useStore, type CalorieProfile, type MealLogEntry } from "@/lib/store";
import { cn } from "@/lib/utils";

type MealType = MealLogEntry["mealType"];

const MEAL_TYPES: { id: MealType; label: string }[] = [
  { id: "breakfast", label: "Breakfast" },
  { id: "lunch", label: "Lunch" },
  { id: "dinner", label: "Dinner" },
  { id: "snack", label: "Snack" },
];

const ACTIVITY_OPTIONS: { id: CalorieProfile["activityLevel"]; label: string; desc: string }[] = [
  { id: "sedentary", label: "Sedentary", desc: "Desk job, little exercise" },
  { id: "light", label: "Light", desc: "1–3 light workouts / week" },
  { id: "moderate", label: "Moderate", desc: "3–5 workouts / week" },
  { id: "active", label: "Active", desc: "6–7 intense workouts / week" },
  { id: "very_active", label: "Athlete", desc: "Daily heavy training / physical job" },
];

const GOAL_OPTIONS: { id: CalorieProfile["goal"]; label: string; delta: string }[] = [
  { id: "lose", label: "Lose Fat", delta: "-400 kcal" },
  { id: "maintain", label: "Maintain", delta: "0 kcal" },
  { id: "gain", label: "Build Muscle", delta: "+350 kcal" },
];

function shiftDate(dateStr: string, deltaDays: number): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export function CaloriesPage() {
  const { extras, saveCalorieProfile, addMealLog, removeMealLog } = useStore();

  const profile = extras.calorieProfile ?? null;
  const [editingProfile, setEditingProfile] = useState(false);

  const todayStr = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(todayStr);

  const latestWeightKg = extras.weightEntries.at(-1)?.kg;
  const [age, setAge] = useState(String(profile?.age ?? 25));
  const [weightKg, setWeightKg] = useState(String(profile?.weightKg ?? latestWeightKg ?? 72));
  const [heightCm, setHeightCm] = useState(String(profile?.heightCm ?? extras.heightCm ?? 175));
  const [sex, setSex] = useState<CalorieProfile["sex"]>(profile?.sex ?? "male");
  const [activityLevel, setActivityLevel] = useState<CalorieProfile["activityLevel"]>(
    profile?.activityLevel ?? "moderate",
  );
  const [goal, setGoal] = useState<CalorieProfile["goal"]>(profile?.goal ?? "maintain");
  const [customLimit, setCustomLimit] = useState(profile ? String(profile.dailyLimit) : "");

  const [mealType, setMealType] = useState<MealType>("lunch");
  const [mealInput, setMealInput] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [expandedMealId, setExpandedMealId] = useState<string | null>(null);
  const [latestAnalysisId, setLatestAnalysisId] = useState<string | null>(null);

  const previewCalculatedLimit = useMemo(() => {
    const a = parseFloat(age);
    const w = parseFloat(weightKg);
    const h = parseFloat(heightCm);
    if (!isFinite(a) || !isFinite(w) || !isFinite(h) || a <= 0 || w <= 0 || h <= 0) {
      return 2200;
    }
    return calculateDailyCalorieLimit({
      age: a,
      weightKg: w,
      heightCm: h,
      sex,
      activityLevel,
      goal,
    });
  }, [age, weightKg, heightCm, sex, activityLevel, goal]);

  const handleSaveSetup = (e: FormEvent) => {
    e.preventDefault();
    const a = Math.round(parseFloat(age));
    const w = parseFloat(weightKg);
    const h = parseFloat(heightCm);
    if (!isFinite(a) || a < 10 || a > 120) return toast.error("Enter a valid age (10–120)");
    if (!isFinite(w) || w < 20 || w > 400) return toast.error("Enter a valid weight in kg");
    if (!isFinite(h) || h < 80 || h > 260) return toast.error("Enter a valid height in cm");

    const manualLimit = parseInt(customLimit, 10);
    const dailyLimit =
      customLimit.trim() && isFinite(manualLimit) && manualLimit >= 800 && manualLimit <= 10000
        ? manualLimit
        : previewCalculatedLimit;

    saveCalorieProfile({
      age: a,
      weightKg: Math.round(w * 10) / 10,
      heightCm: Math.round(h),
      sex,
      activityLevel,
      goal,
      dailyLimit,
      updatedAt: new Date().toISOString(),
    });
    setEditingProfile(false);
    toast.success("Calorie profile saved!", {
      description: `Daily calorie limit set to ${dailyLimit.toLocaleString()} kcal.`,
    });
  };

  const dayMeals = useMemo(
    () => extras.mealLogs?.[selectedDate] ?? [],
    [extras.mealLogs, selectedDate],
  );

  const totals = useMemo(() => {
    return dayMeals.reduce(
      (acc, m) => ({
        calories: acc.calories + m.totalCalories,
        protein: acc.protein + m.proteinG,
        carbs: acc.carbs + m.carbsG,
        fat: acc.fat + m.fatG,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
  }, [dayMeals]);

  const handleAnalyzeMeal = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile) {
      toast.error("Complete your setup first so AI knows your calorie limit");
      return;
    }
    const text = mealInput.trim();
    if (text.length < 2) {
      toast.error("Type what you ate and its quantity");
      return;
    }

    setAnalyzing(true);
    try {
      const result = await analyzeMealApi({
        description: text,
        mealType,
        consumedBeforeMeal: totals.calories,
        profile: {
          age: profile.age,
          weightKg: profile.weightKg,
          heightCm: profile.heightCm,
          goal: profile.goal,
          dailyLimit: profile.dailyLimit,
        },
      });

      const id =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      const entry: MealLogEntry = {
        id,
        date: selectedDate,
        description: text,
        mealType,
        totalCalories: result.totalCalories,
        proteinG: result.proteinG,
        carbsG: result.carbsG,
        fatG: result.fatG,
        items: result.items,
        aiFeedback: result.aiFeedback,
        createdAt: new Date().toISOString(),
      };

      addMealLog(entry);
      setMealInput("");
      setLatestAnalysisId(id);
      setExpandedMealId(id);

      const newTotal = totals.calories + result.totalCalories;
      const diff = profile.dailyLimit - newTotal;
      toast.success(`Saved ${result.totalCalories} kcal`, {
        description:
          diff >= 0
            ? `${diff} kcal under your daily limit`
            : `${Math.abs(diff)} kcal over your daily limit`,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not analyze meal");
    } finally {
      setAnalyzing(false);
    }
  };

  const showSetup = !profile || editingProfile;
  const diffCalories = profile ? profile.dailyLimit - totals.calories : 0;
  const isOverLimit = profile ? totals.calories > profile.dailyLimit : false;
  const progressRatio = profile ? Math.min(1, totals.calories / profile.dailyLimit) : 0;

  return (
    <div className="mx-auto max-w-5xl px-3 py-5 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[11px] font-black uppercase tracking-[0.25em] text-brand">
            Calories Calculator
          </div>
          <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
            AI Nutrition &amp; Calorie Tracker
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Describe what you ate in plain text — AI calculates your calories, saves your meal, and
            tracks whether you&apos;re under or over your daily limit.
          </p>
        </div>

        {profile && (
          <button
            onClick={() => {
              setAge(String(profile.age));
              setWeightKg(String(profile.weightKg));
              setHeightCm(String(profile.heightCm));
              setSex(profile.sex);
              setActivityLevel(profile.activityLevel);
              setGoal(profile.goal);
              setCustomLimit(String(profile.dailyLimit));
              setEditingProfile((v) => !v);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-muted-foreground transition-colors hover:border-brand/30 hover:text-brand-glow"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {editingProfile ? "Close Setup" : "Edit Setup"}
          </button>
        )}
      </div>

      <AnimatePresence initial={false}>
        {showSetup && (
          <motion.form
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onSubmit={handleSaveSetup}
            className="mb-6 glass-panel rounded-2xl border border-brand/25 p-5 sm:rounded-3xl sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-brand-glow">
                  <Sparkles className="h-3.5 w-3.5" /> AI Profile Setup
                </div>
                <h2 className="mt-1 text-lg font-black">Tell us your age, weight &amp; height</h2>
                <p className="text-xs text-muted-foreground">
                  This lets AI calculate your daily calorie limit and warn you if a meal puts you
                  over or under target.
                </p>
              </div>
              <div className="w-full rounded-2xl border border-brand/30 bg-brand/10 px-4 py-2 text-left sm:w-auto sm:text-right">
                <div className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  Estimated Daily Limit
                </div>
                <div className="text-xl font-black text-brand-glow">
                  {(customLimit.trim() && Number(customLimit) >= 800
                    ? Math.round(Number(customLimit))
                    : previewCalculatedLimit
                  ).toLocaleString()}{" "}
                  <span className="text-xs font-semibold text-muted-foreground">kcal</span>
                </div>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  Age (years)
                </label>
                <input
                  type="number"
                  min={10}
                  max={120}
                  required
                  value={age}
                  onChange={(e) => {
                    setAge(e.target.value);
                    setCustomLimit("");
                  }}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm font-bold focus:border-brand/40 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  Weight (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={20}
                  max={400}
                  required
                  value={weightKg}
                  onChange={(e) => {
                    setWeightKg(e.target.value);
                    setCustomLimit("");
                  }}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm font-bold focus:border-brand/40 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  Height (cm)
                </label>
                <input
                  type="number"
                  min={80}
                  max={260}
                  required
                  value={heightCm}
                  onChange={(e) => {
                    setHeightCm(e.target.value);
                    setCustomLimit("");
                  }}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm font-bold focus:border-brand/40 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <div className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  Biological Sex (for BMR formula)
                </div>
                <div className="mt-1.5 flex gap-1.5">
                  {(["male", "female", "other"] as const).map((s) => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => {
                        setSex(s);
                        setCustomLimit("");
                      }}
                      className={cn(
                        "flex-1 rounded-xl border px-3 py-2 text-xs font-bold uppercase tracking-wider transition-all",
                        sex === s
                          ? "border-brand/40 bg-brand/15 text-brand-glow"
                          : "border-white/10 bg-white/5 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {s === "other" ? "Neutral" : s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  Goal
                </div>
                <div className="mt-1.5 flex gap-1.5">
                  {GOAL_OPTIONS.map((g) => (
                    <button
                      type="button"
                      key={g.id}
                      onClick={() => {
                        setGoal(g.id);
                        setCustomLimit("");
                      }}
                      className={cn(
                        "flex-1 rounded-xl border px-2 py-2 text-center transition-all",
                        goal === g.id
                          ? "border-brand/40 bg-brand/15 text-brand-glow"
                          : "border-white/10 bg-white/5 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <div className="text-[11px] font-bold uppercase tracking-wider">
                        {g.label}
                      </div>
                      <div className="text-[10px] opacity-75">{g.delta}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <div className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                Activity Level
              </div>
              <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {ACTIVITY_OPTIONS.map((a) => (
                  <button
                    type="button"
                    key={a.id}
                    onClick={() => {
                      setActivityLevel(a.id);
                      setCustomLimit("");
                    }}
                    className={cn(
                      "rounded-xl border p-2.5 text-left transition-all",
                      activityLevel === a.id
                        ? "border-brand/40 bg-brand/15 text-brand-glow"
                        : "border-white/10 bg-white/5 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <div className="text-xs font-bold">{a.label}</div>
                    <div className="mt-0.5 text-[10px] leading-tight opacity-75">{a.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-white/5 pt-4">
              <div className="w-full sm:w-56">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  Custom limit override (optional)
                </label>
                <input
                  type="number"
                  min={800}
                  max={10000}
                  value={customLimit}
                  onChange={(e) => setCustomLimit(e.target.value)}
                  placeholder={`Auto (${previewCalculatedLimit} kcal)`}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-brand/40 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-xs font-black uppercase tracking-widest text-black shadow-[0_10px_40px_-10px_rgba(190,242,100,0.6)] transition-all hover:brightness-110 sm:w-auto"
              >
                <CheckCircle2 className="h-4 w-4" />
                Save Profile &amp; Calorie Limit
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {profile && (
        <div className="space-y-6">
          <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-panel rounded-2xl border border-white/5 p-5 sm:rounded-3xl sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedDate((d) => shiftDate(d, -1))}
                    className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-muted-foreground hover:text-foreground"
                    title="Previous day"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="text-xs font-black uppercase tracking-widest text-brand-glow">
                    {selectedDate === todayStr ? `Today (${selectedDate})` : selectedDate}
                  </span>
                  <button
                    onClick={() => setSelectedDate((d) => shiftDate(d, 1))}
                    disabled={selectedDate >= todayStr}
                    className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
                    title="Next day"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wider",
                    isOverLimit ? "bg-red-500/20 text-red-300" : "bg-brand/15 text-brand-glow",
                  )}
                >
                  {isOverLimit ? (
                    <>
                      <AlertCircle className="h-3.5 w-3.5" />
                      {Math.abs(diffCalories).toLocaleString()} kcal Over Limit
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {diffCalories.toLocaleString()} kcal Under Limit
                    </>
                  )}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-5">
                <div className="flex flex-col items-start gap-4 min-[400px]:flex-row min-[400px]:items-center">
                  <div className="shrink-0">
                    <ProgressRing
                      value={progressRatio}
                      label={`${Math.round((totals.calories / profile.dailyLimit) * 100)}%`}
                      sublabel="of limit"
                      size={96}
                      stroke={8}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      Calories Consumed
                    </div>
                    <div className="mt-0.5 break-words text-2xl font-black tracking-tight sm:text-4xl">
                      <span className={isOverLimit ? "text-red-300" : "text-brand-glow"}>
                        {totals.calories.toLocaleString()}
                      </span>
                      <span className="ml-1.5 text-sm font-semibold text-muted-foreground sm:text-base">
                        / {profile.dailyLimit.toLocaleString()} kcal
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      Profile: {profile.age}y · {profile.weightKg} kg · {profile.heightCm} cm
                    </div>
                  </div>
                </div>

                <div className="grid w-full grid-cols-3 gap-2 sm:w-auto sm:min-w-[240px]">
                  <MacroPill label="Protein" value={`${totals.protein}g`} />
                  <MacroPill label="Carbs" value={`${totals.carbs}g`} />
                  <MacroPill label="Fat" value={`${totals.fat}g`} />
                </div>
              </div>
            </motion.div>

            <motion.form
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              onSubmit={handleAnalyzeMeal}
              className="glass-panel flex flex-col justify-between rounded-2xl border border-white/5 p-5 sm:rounded-3xl sm:p-6"
            >
              <div>
                <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-brand">
                  <Utensils className="h-3.5 w-3.5" /> Log Meal with AI
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {MEAL_TYPES.map((t) => (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() => setMealType(t.id)}
                      className={cn(
                        "rounded-lg border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider transition-all",
                        mealType === t.id
                          ? "border-brand/40 bg-brand/15 text-brand-glow"
                          : "border-white/10 bg-white/5 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <textarea
                  value={mealInput}
                  onChange={(e) => setMealInput(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                      handleAnalyzeMeal(e);
                    }
                  }}
                  placeholder="Describe what you ate and the quantity (e.g., 150g grilled chicken breast, 1 cup cooked rice, 1 tbsp olive oil, and 1 apple)..."
                  className="mt-3 min-h-28 w-full rounded-xl border border-white/10 bg-black/35 p-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand/40 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={analyzing || mealInput.trim().length < 2}
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-xs font-black uppercase tracking-widest text-black shadow-[0_10px_40px_-10px_rgba(190,242,100,0.6)] transition-all hover:brightness-110 disabled:opacity-50"
              >
                {analyzing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {analyzing ? "Analyzing & Saving..." : "Analyze & Save Meal"}
              </button>
            </motion.form>
          </div>

          <div className="glass-panel rounded-2xl border border-white/5 p-5 sm:rounded-3xl sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-black uppercase tracking-widest text-brand">
                  Saved Meals
                </div>
                <h2 className="text-lg font-black">
                  {dayMeals.length} meal{dayMeals.length === 1 ? "" : "s"} logged{" "}
                  {selectedDate === todayStr ? "today" : `on ${selectedDate}`}
                </h2>
              </div>
              <Flame className="h-5 w-5 text-brand-glow" />
            </div>

            {dayMeals.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center text-sm text-muted-foreground">
                No meals logged yet for this day. Type what you ate above and AI will calculate
                &amp; save your calories!
              </div>
            ) : (
              <div className="space-y-3">
                {dayMeals.map((meal) => {
                  const isExpanded = expandedMealId === meal.id;
                  const isLatest = latestAnalysisId === meal.id;
                  return (
                    <div
                      key={meal.id}
                      className={cn(
                        "rounded-2xl border p-4 transition-all",
                        isLatest ? "border-brand/35 bg-brand/[0.05]" : "border-white/5 bg-black/30",
                      )}
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-brand/15 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-brand-glow">
                              {meal.mealType}
                            </span>
                            <span className="text-[11px] text-muted-foreground">
                              {new Date(meal.createdAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                          <div className="mt-1.5 break-words text-sm font-semibold text-foreground">
                            {meal.description}
                          </div>
                          {meal.aiFeedback && (
                            <p className="mt-1.5 break-words text-xs text-brand-glow/90">
                              {meal.aiFeedback}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-white/5 pt-2 sm:justify-end sm:border-t-0 sm:pt-0">
                          <div className="text-left sm:text-right">
                            <div className="text-xl font-black text-brand-glow">
                              {meal.totalCalories}{" "}
                              <span className="text-xs font-semibold text-muted-foreground">
                                kcal
                              </span>
                            </div>
                            <div className="text-[10px] text-muted-foreground">
                              P {meal.proteinG}g · C {meal.carbsG}g · F {meal.fatG}g
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setExpandedMealId(isExpanded ? null : meal.id)}
                              className="flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 p-2 text-muted-foreground hover:text-foreground"
                              title="Toggle food breakdown"
                            >
                              {isExpanded ? (
                                <ChevronUp className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                removeMealLog(meal.date, meal.id);
                                toast.success("Meal removed");
                              }}
                              className="flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 p-2 text-muted-foreground hover:border-red-500/30 hover:text-red-300"
                              title="Delete meal"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {isExpanded && meal.items.length > 0 && (
                        <div className="mt-3 space-y-1.5 border-t border-white/5 pt-3">
                          {meal.items.map((item, idx) => (
                            <div
                              key={idx}
                              className="flex items-start justify-between gap-2 rounded-xl bg-white/[0.03] px-3 py-2 text-xs"
                            >
                              <div className="min-w-0 flex-1">
                                <span className="break-words font-semibold text-foreground">
                                  {item.name}
                                </span>
                                <span className="ml-1.5 text-muted-foreground">
                                  ({item.quantity})
                                </span>
                                <div className="mt-0.5 text-[10px] text-muted-foreground sm:hidden">
                                  P {item.proteinG}g · C {item.carbsG}g · F {item.fatG}g
                                </div>
                              </div>
                              <div className="shrink-0 text-right">
                                <span className="font-bold text-brand-glow">
                                  {item.calories} kcal
                                </span>
                                <span className="ml-2 hidden text-[10px] text-muted-foreground sm:inline">
                                  P {item.proteinG}g · C {item.carbsG}g · F {item.fatG}g
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function MacroPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-center">
      <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        {label}
      </div>
      <div className="mt-0.5 text-sm font-black text-foreground">{value}</div>
    </div>
  );
}
