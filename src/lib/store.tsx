import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import { toast } from "sonner";
import {
  gymRoutines,
  getRoutine,
  type Exercise,
  type MuscleId,
  type Routine,
} from "@/data/routines";
import type { CoachResult } from "@/lib/api";
import {
  buildTrainingPayload,
  buildWellnessPayload,
  fetchUserCloudData,
  saveTrainingToCloud,
  saveWellnessToCloud,
  syncUserAccount,
} from "@/lib/cloud-sync";
import { auth, googleProvider } from "@/lib/firebase";

export interface DayMeta {
  title?: string;
  focus?: string;
  muscles?: MuscleId[];
}

export interface WeightEntry {
  date: string; // YYYY-MM-DD
  kg: number;
}

export interface SessionLogRecord {
  dayNum: number;
  sets: string[];
  completedAt: string;
  updatedAt?: string;
}

export interface AppState {
  viewingDay: number;
  completedDays: Record<string, number>;
  workoutStreak: number;
  lastLoggedDay: number | null;
  activeDaySetStatus: Record<string, boolean>;
  sessionLogs: Record<string, SessionLogRecord>;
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

export interface AuthUserSummary {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export type SyncStatus = "local" | "syncing" | "synced" | "error";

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

function hydrateLoggedChecksForToday(core: AppState): AppState {
  const today = new Date().toISOString().slice(0, 10);
  const nextChecks = { ...core.activeDaySetStatus };
  let changed = false;

  for (let dayNum = 1; dayNum <= 7; dayNum++) {
    const log = findSessionLogForDate(core.sessionLogs, today, dayNum);
    if (!log || log.sets.length === 0) continue;
    const prefix = `day${dayNum}_`;
    const hasAnyChecked = Object.entries(nextChecks).some(([k, v]) => v && k.startsWith(prefix));
    if (!hasAnyChecked) {
      for (const setKey of log.sets) {
        if (setKey.startsWith(prefix)) {
          nextChecks[setKey] = true;
          changed = true;
        }
      }
    }
  }

  return changed ? { ...core, activeDaySetStatus: nextChecks } : core;
}

function findSessionLogForDate(
  sessionLogs: Record<string, SessionLogRecord>,
  date: string,
  dayNum: number,
): SessionLogRecord | null {
  const composite = sessionLogs[`${date}_day${dayNum}`];
  if (composite) return composite;
  const legacy = sessionLogs[date];
  if (legacy && legacy.dayNum === dayNum) return legacy;
  return null;
}

function hasMeaningfulLocalProgress(core: AppState, extras: ExtrasState): boolean {
  return (
    Object.keys(core.completedDays).length > 0 ||
    Object.keys(core.sessionLogs).length > 0 ||
    Object.values(core.activeDaySetStatus).some(Boolean) ||
    extras.weightEntries.length > 0 ||
    Object.keys(extras.hydration).length > 0 ||
    Object.keys(extras.notes).length > 0 ||
    Object.keys(extras.customRoutines ?? {}).length > 0 ||
    Object.keys(extras.customDayMeta ?? {}).length > 0 ||
    Boolean(extras.calorieProfile) ||
    Object.keys(extras.mealLogs ?? {}).length > 0 ||
    Object.keys(extras.coachCheckins ?? {}).length > 0
  );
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
  user: AuthUserSummary | null;
  authReady: boolean;
  authBusy: boolean;
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutGoogle: () => Promise<void>;
  syncNow: () => Promise<void>;
  setViewingDay: (day: number) => void;
  toggleSet: (dayNum: number, exIdx: number, setIdx: number) => boolean;
  logSession: (dayNum: number) => { logged: boolean; setsDone: number; updated: boolean };
  getTodaySessionLog: (dayNum: number) => SessionLogRecord | null;
  clearDayChecks: (dayNum: number) => void;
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
  const [state, setState] = useState<AppState>(() =>
    hydrateLoggedChecksForToday(loadLocal(CORE_KEY, defaultCore)),
  );
  const [extras, setExtras] = useState<ExtrasState>(() => loadLocal(EXTRAS_KEY, defaultExtras));

  const [user, setUser] = useState<AuthUserSummary | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("local");
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const stateRef = useRef(state);
  const extrasRef = useRef(extras);
  stateRef.current = state;
  extrasRef.current = extras;

  const cloudHydratedRef = useRef(false);
  const trainingExistsRef = useRef(false);
  const wellnessExistsRef = useRef(false);
  const lastTrainingHashRef = useRef("");
  const lastWellnessHashRef = useRef("");
  const activeUidRef = useRef<string | null>(null);

  // Persist to localStorage (guest keys when signed out, user-scoped cache when signed in)
  useEffect(() => {
    try {
      const uid = activeUidRef.current;
      const coreKey = uid ? `titan_user_${uid}_core_v1` : CORE_KEY;
      const extrasKey = uid ? `titan_user_${uid}_extras_v1` : EXTRAS_KEY;
      localStorage.setItem(coreKey, JSON.stringify(state));
      localStorage.setItem(extrasKey, JSON.stringify(extras));
    } catch (err) {
      console.debug(err);
    }
  }, [state, extras]);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: User | null) => {
      if (!firebaseUser) {
        activeUidRef.current = null;
        cloudHydratedRef.current = false;
        trainingExistsRef.current = false;
        wellnessExistsRef.current = false;
        lastTrainingHashRef.current = "";
        lastWellnessHashRef.current = "";
        setUser(null);
        setSyncStatus("local");
        setAuthReady(true);
        setState(hydrateLoggedChecksForToday(loadLocal(CORE_KEY, defaultCore)));
        setExtras(loadLocal(EXTRAS_KEY, defaultExtras));
        return;
      }

      const summary: AuthUserSummary = {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: firebaseUser.displayName,
        photoURL: firebaseUser.photoURL,
      };
      activeUidRef.current = firebaseUser.uid;
      cloudHydratedRef.current = false;
      setUser(summary);
      setSyncStatus("syncing");

      try {
        await syncUserAccount(firebaseUser);
        const cloud = await fetchUserCloudData(firebaseUser.uid);

        trainingExistsRef.current = cloud.trainingExists;
        wellnessExistsRef.current = cloud.wellnessExists;

        const guestCore = loadLocal(CORE_KEY, defaultCore);
        const guestExtras = loadLocal(EXTRAS_KEY, defaultExtras);

        if (cloud.trainingExists || cloud.wellnessExists) {
          const mergedCore = hydrateLoggedChecksForToday({
            ...defaultCore,
            ...cloud.corePatch,
          });
          const mergedExtras: ExtrasState = {
            ...defaultExtras,
            ...cloud.extrasPatch,
          };

          lastTrainingHashRef.current = JSON.stringify(
            buildTrainingPayload(firebaseUser.uid, mergedCore, mergedExtras),
          );
          lastWellnessHashRef.current = JSON.stringify(
            buildWellnessPayload(firebaseUser.uid, mergedExtras),
          );
          setState(mergedCore);
          setExtras(mergedExtras);
          setLastSyncedAt(new Date().toISOString());
          setSyncStatus("synced");
        } else {
          // Brand new cloud account: preserve any existing guest progress by uploading it now
          const seedCore = hydrateLoggedChecksForToday(
            hasMeaningfulLocalProgress(guestCore, guestExtras) ? guestCore : stateRef.current,
          );
          const seedExtras = hasMeaningfulLocalProgress(guestCore, guestExtras)
            ? guestExtras
            : extrasRef.current;

          await saveTrainingToCloud(firebaseUser.uid, seedCore, seedExtras, false);
          trainingExistsRef.current = true;
          await saveWellnessToCloud(firebaseUser.uid, seedExtras, false);
          wellnessExistsRef.current = true;

          lastTrainingHashRef.current = JSON.stringify(
            buildTrainingPayload(firebaseUser.uid, seedCore, seedExtras),
          );
          lastWellnessHashRef.current = JSON.stringify(
            buildWellnessPayload(firebaseUser.uid, seedExtras),
          );

          setState(seedCore);
          setExtras(seedExtras);

          // Clear guest keys so another user signing in on this browser won't inherit this user's data
          try {
            localStorage.removeItem(CORE_KEY);
            localStorage.removeItem(EXTRAS_KEY);
          } catch {
            // ignore
          }

          setLastSyncedAt(new Date().toISOString());
          setSyncStatus("synced");
        }

        cloudHydratedRef.current = true;
      } catch (err) {
        console.error("Failed to sync account data:", err);
        setSyncStatus("error");
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  // Debounced cloud sync whenever training or wellness state changes
  useEffect(() => {
    if (!authReady || !user || !cloudHydratedRef.current) return;

    const uid = user.uid;
    const trainingHash = JSON.stringify(buildTrainingPayload(uid, state, extras));
    const wellnessHash = JSON.stringify(buildWellnessPayload(uid, extras));

    const trainingDirty = trainingHash !== lastTrainingHashRef.current;
    const wellnessDirty = wellnessHash !== lastWellnessHashRef.current;
    if (!trainingDirty && !wellnessDirty) return;

    setSyncStatus("syncing");
    const timer = setTimeout(async () => {
      try {
        if (trainingDirty) {
          await saveTrainingToCloud(uid, state, extras, trainingExistsRef.current);
          trainingExistsRef.current = true;
          lastTrainingHashRef.current = trainingHash;
        }
        if (wellnessDirty) {
          await saveWellnessToCloud(uid, extras, wellnessExistsRef.current);
          wellnessExistsRef.current = true;
          lastWellnessHashRef.current = wellnessHash;
        }
        setLastSyncedAt(new Date().toISOString());
        setSyncStatus("synced");
      } catch (err) {
        console.error("Cloud auto-sync failed:", err);
        setSyncStatus("error");
      }
    }, 1200);

    return () => clearTimeout(timer);
  }, [authReady, user, state, extras]);

  const syncNow = useCallback(async () => {
    if (!user) return;
    setSyncStatus("syncing");
    try {
      const curState = stateRef.current;
      const curExtras = extrasRef.current;
      await saveTrainingToCloud(user.uid, curState, curExtras, trainingExistsRef.current);
      trainingExistsRef.current = true;
      await saveWellnessToCloud(user.uid, curExtras, wellnessExistsRef.current);
      wellnessExistsRef.current = true;

      lastTrainingHashRef.current = JSON.stringify(
        buildTrainingPayload(user.uid, curState, curExtras),
      );
      lastWellnessHashRef.current = JSON.stringify(buildWellnessPayload(user.uid, curExtras));
      setLastSyncedAt(new Date().toISOString());
      setSyncStatus("synced");
      toast.success("Progress synced to your Google account");
    } catch (err) {
      console.error(err);
      setSyncStatus("error");
      toast.error("Could not sync right now. Your changes are still saved locally.");
    }
  }, [user]);

  const signInWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    try {
      const res = await signInWithPopup(auth, googleProvider);
      toast.success(`Signed in as ${res.user.displayName || res.user.email || "Athlete"}`);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code !== "auth/popup-closed-by-user" && code !== "auth/cancelled-popup-request") {
        toast.error(err instanceof Error ? err.message : "Google Sign-In failed");
      }
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOutGoogle = useCallback(async () => {
    setAuthBusy(true);
    try {
      if (user && cloudHydratedRef.current) {
        const curState = stateRef.current;
        const curExtras = extrasRef.current;
        const tHash = JSON.stringify(buildTrainingPayload(user.uid, curState, curExtras));
        const wHash = JSON.stringify(buildWellnessPayload(user.uid, curExtras));
        if (tHash !== lastTrainingHashRef.current) {
          await saveTrainingToCloud(user.uid, curState, curExtras, trainingExistsRef.current);
        }
        if (wHash !== lastWellnessHashRef.current) {
          await saveWellnessToCloud(user.uid, curExtras, wellnessExistsRef.current);
        }
      }
      await signOut(auth);
      toast.success("Signed out");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to sign out");
    } finally {
      setAuthBusy(false);
    }
  }, [user]);

  const setViewingDay = useCallback(
    (day: number) => setState((s) => ({ ...s, viewingDay: day })),
    [],
  );

  const toggleSet = useCallback((dayNum: number, exIdx: number, setIdx: number) => {
    const key = `day${dayNum}_ex${exIdx}_set${setIdx}`;
    const current = Boolean(stateRef.current.activeDaySetStatus[key]);
    const newVal = !current;
    setState((s) => ({
      ...s,
      activeDaySetStatus: { ...s.activeDaySetStatus, [key]: newVal },
    }));
    return newVal;
  }, []);

  const getTodaySessionLog = useCallback(
    (dayNum: number): SessionLogRecord | null => {
      const today = new Date().toISOString().slice(0, 10);
      return findSessionLogForDate(state.sessionLogs, today, dayNum);
    },
    [state.sessionLogs],
  );

  const logSession = useCallback((dayNum: number) => {
    const today = new Date().toISOString().slice(0, 10);
    const cur = stateRef.current;
    const doneSets = Object.entries(cur.activeDaySetStatus)
      .filter(([k, v]) => v && k.startsWith(`day${dayNum}_`))
      .map(([k]) => k)
      .sort();

    if (doneSets.length === 0) {
      return { logged: false, setsDone: 0, updated: false };
    }

    const existingToday = findSessionLogForDate(cur.sessionLogs, today, dayNum);
    const isUpdate = Boolean(existingToday);
    const nowIso = new Date().toISOString();
    const compositeKey = `${today}_day${dayNum}`;

    setState((s) => {
      const completed = { ...s.completedDays, [today]: dayNum };
      const prevLog = findSessionLogForDate(s.sessionLogs, today, dayNum);
      return {
        ...s,
        completedDays: completed,
        lastLoggedDay: dayNum,
        workoutStreak: recalcStreak(completed),
        sessionLogs: {
          ...s.sessionLogs,
          [compositeKey]: {
            dayNum,
            sets: doneSets,
            completedAt: prevLog?.completedAt ?? nowIso,
            ...(prevLog ? { updatedAt: nowIso } : {}),
          },
        },
      };
    });

    return { logged: true, setsDone: doneSets.length, updated: isUpdate };
  }, []);

  const clearDayChecks = useCallback((dayNum: number) => {
    const prefix = `day${dayNum}_`;
    setState((s) => {
      const next: Record<string, boolean> = {};
      for (const [k, v] of Object.entries(s.activeDaySetStatus)) {
        if (!k.startsWith(prefix)) next[k] = v;
      }
      return { ...s, activeDaySetStatus: next };
    });
  }, []);

  const resetAll = useCallback(() => {
    setState(defaultCore);
    setExtras(defaultExtras);
    try {
      const uid = activeUidRef.current;
      localStorage.removeItem(uid ? `titan_user_${uid}_core_v1` : CORE_KEY);
      localStorage.removeItem(uid ? `titan_user_${uid}_extras_v1` : EXTRAS_KEY);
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
      if (parsed.core) setState((prev) => hydrateLoggedChecksForToday({ ...prev, ...parsed.core }));
      if (parsed.extras) setExtras((prev) => ({ ...prev, ...parsed.extras }));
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
      user,
      authReady,
      authBusy,
      syncStatus,
      lastSyncedAt,
      signInWithGoogle,
      signOutGoogle,
      syncNow,
      setViewingDay,
      toggleSet,
      logSession,
      getTodaySessionLog,
      clearDayChecks,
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
      user,
      authReady,
      authBusy,
      syncStatus,
      lastSyncedAt,
      signInWithGoogle,
      signOutGoogle,
      syncNow,
      setViewingDay,
      toggleSet,
      logSession,
      getTodaySessionLog,
      clearDayChecks,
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
