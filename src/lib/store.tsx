import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  gymRoutines,
  getRoutine,
  type Exercise,
  type MuscleId,
  type Routine,
} from "@/data/routines";
import type { CoachResult } from "@/lib/api";

export interface DayMeta {
  title?: string;
  focus?: string;
  muscles?: MuscleId[];
}

export interface WeightEntry {
  date: string; // YYYY-MM-DD
  kg: number;
}

export interface AppState {
  viewingDay: number;
  completedDays: Record<string, number>;
  workoutStreak: number;
  lastLoggedDay: number | null;
  activeDaySetStatus: Record<string, boolean>;
  sessionLogs: Record<string, { dayNum: number; sets: string[]; completedAt: string }>;
}

export interface CalorieProfile {
  age: number;
  weightKg: number;
  heightCm: number;
  sex: "male" | "female" | "other";
  activityLevel: "sedentary" | "light" | "moderate" | "active" | "very_active";
  goal: "lose" | "maintain" | "gain";
  dailyLimit: number;
  updatedAt: string;
}

export interface MealItem {
  name: string;
  quantity: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface MealLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
  mealType: "breakfast" | "lunch" | "dinner" | "snack";
  totalCalories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  items: MealItem[];
  aiFeedback: string;
  createdAt: string;
}

export interface ExtrasState {
  weightEntries: WeightEntry[];
  hydration: Record<string, number>;
  hydrationGoal: number;
  notes: Record<string, string>;
  heightCm: number | null;
  units: "metric" | "imperial";
  timerDefault: number;
  soundOn: boolean;
  customRoutines?: Record<number, Exercise[]>;
  customDayMeta?: Record<number, DayMeta>;
  calorieProfile?: CalorieProfile | null;
  mealLogs?: Record<string, MealLogEntry[]>;
  coachCheckins?: Record<string, CoachResult>;
}

const CORE_KEY = "titan_gym_state_v1";
const EXTRAS_KEY = "titan_gym_extras_v1";

const defaultCore: AppState = {
  viewingDay: 1,
  completedDays: {},
  workoutStreak: 0,
  lastLoggedDay: null,
  activeDaySetStatus: {},
  sessionLogs: {},
};

const defaultExtras: ExtrasState = {
  weightEntries: [],
  hydration: {},
  hydrationGoal: 8,
  notes: {},
  heightCm: null,
  units: "metric",
  timerDefault: 60,
  soundOn: true,
  customRoutines: {},
  customDayMeta: {},
  calorieProfile: null,
  mealLogs: {},
  coachCheckins: {},
};

function loadLocal<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) } as T;
  } catch {
    return fallback;
  }
}

export function recalcStreak(completed: Record<string, number>): number {
  const sorted = Object.keys(completed).sort(
    (a, b) => new Date(b).getTime() - new Date(a).getTime(),
  );
  if (!sorted.length) return 0;
  let streak = 0;
  let expected = new Date();
  for (let i = 0; i < sorted.length; i++) {
    const d = new Date(sorted[i]);
    const diffDays = Math.ceil(Math.abs(expected.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
    if (i === 0 && diffDays > 2) break;
    streak++;
    expected = d;
  }
  return streak;
}

interface StoreContextValue {
  state: AppState;
  extras: ExtrasState;
  setViewingDay: (day: number) => void;
  toggleSet: (dayNum: number, exIdx: number, setIdx: number) => boolean;
  logSession: (dayNum: number) => { logged: boolean; setsDone: number };
  resetAll: () => void;
  updateExtras: (patch: Partial<ExtrasState>) => void;
  addWeight: (kg: number) => void;
  removeWeight: (date: string) => void;
  addHydration: (delta: number) => void;
  setNote: (date: string, dayNum: number, text: string) => void;
  getNote: (date: string, dayNum: number) => string;
  exportData: () => string;
  importData: (json: string) => boolean;
  getEffectiveExercises: (dayNum: number) => Exercise[];
  getEffectiveRoutine: (dayNum: number) => Routine;
  isDayCustomized: (dayNum: number) => boolean;
  setCustomExercises: (dayNum: number, exercises: Exercise[]) => void;
  resetCustomDay: (dayNum: number) => void;
  getDayMeta: (dayNum: number) => Required<DayMeta>;
  setDayMeta: (dayNum: number, meta: DayMeta) => void;
  setBulkCustomPlan: (
    days: Record<
      number,
      { title: string; focus: string; muscles: MuscleId[]; exercises: Exercise[] }
    >,
  ) => void;
  resetAllCustomDays: () => void;
  saveCalorieProfile: (profile: CalorieProfile) => void;
  addMealLog: (entry: MealLogEntry) => void;
  removeMealLog: (date: string, id: string) => void;
  saveCoachResult: (result: CoachResult) => void;
  getTodayCoachResult: () => CoachResult | null;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadLocal(CORE_KEY, defaultCore));
  const [extras, setExtras] = useState<ExtrasState>(() => loadLocal(EXTRAS_KEY, defaultExtras));

  useEffect(() => {
    try {
      localStorage.setItem(CORE_KEY, JSON.stringify(state));
      localStorage.setItem(EXTRAS_KEY, JSON.stringify(extras));
    } catch (err) {
      console.debug(err);
    }
  }, [state, extras]);

  const setViewingDay = useCallback(
    (day: number) => setState((s) => ({ ...s, viewingDay: day })),
    [],
  );

  const toggleSet = useCallback((dayNum: number, exIdx: number, setIdx: number) => {
    const key = `day${dayNum}_ex${exIdx}_set${setIdx}`;
    let newVal = false;
    setState((s) => {
      newVal = !s.activeDaySetStatus[key];
      return {
        ...s,
        activeDaySetStatus: { ...s.activeDaySetStatus, [key]: newVal },
      };
    });
    return newVal;
  }, []);

  const logSession = useCallback((dayNum: number) => {
    const today = new Date().toISOString().slice(0, 10);
    let result = { logged: false, setsDone: 0 };
    setState((s) => {
      const doneSets = Object.entries(s.activeDaySetStatus)
        .filter(([k, v]) => v && k.startsWith(`day${dayNum}_`))
        .map(([k]) => k);
      if (doneSets.length === 0) {
        result = { logged: false, setsDone: 0 };
        return s;
      }
      result = { logged: true, setsDone: doneSets.length };
      const completed = { ...s.completedDays, [today]: dayNum };
      const cleared: Record<string, boolean> = {};
      for (const k of Object.keys(s.activeDaySetStatus)) {
        if (!k.startsWith(`day${dayNum}_`)) cleared[k] = s.activeDaySetStatus[k];
      }
      return {
        ...s,
        completedDays: completed,
        lastLoggedDay: dayNum,
        workoutStreak: recalcStreak(completed),
        activeDaySetStatus: cleared,
        sessionLogs: {
          ...s.sessionLogs,
          [today]: { dayNum, sets: doneSets, completedAt: new Date().toISOString() },
        },
      };
    });
    return result;
  }, []);

  const resetAll = useCallback(() => {
    setState(defaultCore);
    setExtras(defaultExtras);
    try {
      localStorage.removeItem(CORE_KEY);
      localStorage.removeItem(EXTRAS_KEY);
    } catch (err) {
      console.debug(err);
    }
  }, []);

  const updateExtras = useCallback(
    (patch: Partial<ExtrasState>) => setExtras((e) => ({ ...e, ...patch })),
    [],
  );

  const addWeight = useCallback((kg: number) => {
    const date = new Date().toISOString().slice(0, 10);
    setExtras((e) => {
      const filtered = e.weightEntries.filter((w) => w.date !== date);
      return {
        ...e,
        weightEntries: [...filtered, { date, kg }].sort((a, b) => a.date.localeCompare(b.date)),
      };
    });
  }, []);

  const removeWeight = useCallback((date: string) => {
    setExtras((e) => ({ ...e, weightEntries: e.weightEntries.filter((w) => w.date !== date) }));
  }, []);

  const addHydration = useCallback((delta: number) => {
    const date = new Date().toISOString().slice(0, 10);
    setExtras((e) => ({
      ...e,
      hydration: { ...e.hydration, [date]: Math.max(0, (e.hydration[date] || 0) + delta) },
    }));
  }, []);

  const setNote = useCallback((date: string, dayNum: number, text: string) => {
    const key = `${date}_${dayNum}`;
    setExtras((e) => ({ ...e, notes: { ...e.notes, [key]: text } }));
  }, []);
  const getNote = useCallback(
    (date: string, dayNum: number) => extras.notes[`${date}_${dayNum}`] || "",
    [extras.notes],
  );

  const exportData = useCallback(
    () => JSON.stringify({ core: state, extras, exportedAt: new Date().toISOString() }, null, 2),
    [state, extras],
  );

  const importData = useCallback((json: string) => {
    try {
      const parsed = JSON.parse(json);
      if (parsed.core) setState({ ...defaultCore, ...parsed.core });
      if (parsed.extras) setExtras({ ...defaultExtras, ...parsed.extras });
      return true;
    } catch {
      return false;
    }
  }, []);

  const getEffectiveExercises = useCallback(
    (dayNum: number): Exercise[] => {
      const custom = extras.customRoutines?.[dayNum];
      if (custom !== undefined) return custom;
      return getRoutine(dayNum)?.exercises ?? [];
    },
    [extras.customRoutines],
  );
  const getEffectiveRoutine = useCallback(
    (dayNum: number): Routine => {
      const base = getRoutine(dayNum) ?? gymRoutines[0];
      const custom = extras.customRoutines?.[dayNum];
      const meta = extras.customDayMeta?.[dayNum];
      return {
        ...base,
        exercises: custom !== undefined ? custom : base.exercises,
        title: meta?.title?.trim() || base.title,
        focus: meta?.focus?.trim() || base.focus,
        muscles: meta?.muscles ?? base.muscles,
      };
    },
    [extras.customRoutines, extras.customDayMeta],
  );
  const isDayCustomized = useCallback(
    (dayNum: number) =>
      extras.customRoutines?.[dayNum] !== undefined || extras.customDayMeta?.[dayNum] !== undefined,
    [extras.customRoutines, extras.customDayMeta],
  );
  const getDayMeta = useCallback(
    (dayNum: number): Required<DayMeta> => {
      const base = getRoutine(dayNum) ?? gymRoutines[0];
      const meta = extras.customDayMeta?.[dayNum];
      return {
        title: meta?.title ?? base.title,
        focus: meta?.focus ?? base.focus,
        muscles: meta?.muscles ?? base.muscles,
      };
    },
    [extras.customDayMeta],
  );
  const setDayMeta = useCallback((dayNum: number, meta: DayMeta) => {
    setExtras((e) => ({
      ...e,
      customDayMeta: { ...(e.customDayMeta ?? {}), [dayNum]: meta },
    }));
  }, []);
  const setCustomExercises = useCallback((dayNum: number, exercises: Exercise[]) => {
    setExtras((e) => ({
      ...e,
      customRoutines: { ...(e.customRoutines ?? {}), [dayNum]: exercises },
    }));
  }, []);
  const resetCustomDay = useCallback((dayNum: number) => {
    setExtras((e) => {
      const next = { ...(e.customRoutines ?? {}) };
      delete next[dayNum];
      const nextMeta = { ...(e.customDayMeta ?? {}) };
      delete nextMeta[dayNum];
      return { ...e, customRoutines: next, customDayMeta: nextMeta };
    });
  }, []);
  const setBulkCustomPlan = useCallback(
    (
      days: Record<
        number,
        { title: string; focus: string; muscles: MuscleId[]; exercises: Exercise[] }
      >,
    ) => {
      setExtras((e) => {
        const nextRoutines = { ...(e.customRoutines ?? {}) };
        const nextMeta = { ...(e.customDayMeta ?? {}) };
        for (const [dayKey, plan] of Object.entries(days)) {
          const dayNum = Number(dayKey);
          if (dayNum >= 1 && dayNum <= 7) {
            nextRoutines[dayNum] = plan.exercises;
            nextMeta[dayNum] = {
              title: plan.title,
              focus: plan.focus,
              muscles: plan.muscles,
            };
          }
        }
        return { ...e, customRoutines: nextRoutines, customDayMeta: nextMeta };
      });
    },
    [],
  );
  const resetAllCustomDays = useCallback(() => {
    setExtras((e) => ({ ...e, customRoutines: {}, customDayMeta: {} }));
  }, []);
  const saveCalorieProfile = useCallback((profile: CalorieProfile) => {
    const today = new Date().toISOString().slice(0, 10);
    setExtras((e) => {
      const filteredWeight = e.weightEntries.filter((w) => w.date !== today);
      return {
        ...e,
        heightCm: profile.heightCm,
        weightEntries: [...filteredWeight, { date: today, kg: profile.weightKg }].sort((a, b) =>
          a.date.localeCompare(b.date),
        ),
        calorieProfile: profile,
      };
    });
  }, []);
  const addMealLog = useCallback((entry: MealLogEntry) => {
    setExtras((e) => {
      const prevForDate = e.mealLogs?.[entry.date] ?? [];
      return {
        ...e,
        mealLogs: {
          ...(e.mealLogs ?? {}),
          [entry.date]: [entry, ...prevForDate],
        },
      };
    });
  }, []);
  const removeMealLog = useCallback((date: string, id: string) => {
    setExtras((e) => {
      const prevForDate = e.mealLogs?.[date] ?? [];
      return {
        ...e,
        mealLogs: {
          ...(e.mealLogs ?? {}),
          [date]: prevForDate.filter((m) => m.id !== id),
        },
      };
    });
  }, []);
  const saveCoachResult = useCallback((result: CoachResult) => {
    setExtras((e) => ({
      ...e,
      coachCheckins: {
        ...(e.coachCheckins ?? {}),
        [result.date]: result,
      },
    }));
  }, []);
  const getTodayCoachResult = useCallback((): CoachResult | null => {
    const today = new Date().toISOString().slice(0, 10);
    return extras.coachCheckins?.[today] ?? null;
  }, [extras.coachCheckins]);

  const value = useMemo<StoreContextValue>(
    () => ({
      state,
      extras,
      setViewingDay,
      toggleSet,
      logSession,
      resetAll,
      updateExtras,
      addWeight,
      removeWeight,
      addHydration,
      setNote,
      getNote,
      exportData,
      importData,
      getEffectiveExercises,
      getEffectiveRoutine,
      isDayCustomized,
      setCustomExercises,
      resetCustomDay,
      getDayMeta,
      setDayMeta,
      setBulkCustomPlan,
      resetAllCustomDays,
      saveCalorieProfile,
      addMealLog,
      removeMealLog,
      saveCoachResult,
      getTodayCoachResult,
    }),
    [
      state,
      extras,
      setViewingDay,
      toggleSet,
      logSession,
      resetAll,
      updateExtras,
      addWeight,
      removeWeight,
      addHydration,
      setNote,
      getNote,
      exportData,
      importData,
      getEffectiveExercises,
      getEffectiveRoutine,
      isDayCustomized,
      setCustomExercises,
      resetCustomDay,
      getDayMeta,
      setDayMeta,
      setBulkCustomPlan,
      resetAllCustomDays,
      saveCalorieProfile,
      addMealLog,
      removeMealLog,
      saveCoachResult,
      getTodayCoachResult,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}

export function isDayCompletedInLog(completed: Record<string, number>, dayNum: number): boolean {
  return Object.values(completed).includes(dayNum);
}
