import { type User } from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "@/lib/firebase";
import type { AppState, CalorieProfile, ExtrasState } from "@/lib/store";

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

export async function syncUserAccount(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, "users", user.uid);
  const email = (user.email || `${user.uid}@users.local`).slice(0, 320);
  const displayName = (user.displayName || "").slice(0, 120);
  const photoURL = (user.photoURL || "").slice(0, 2048);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }

  if (!snap.exists()) {
    try {
      await setDoc(ref, {
        uid: user.uid,
        email,
        displayName,
        photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
    return;
  }

  const data = snap.data();
  if (data.email !== email || data.displayName !== displayName || data.photoURL !== photoURL) {
    try {
      await updateDoc(ref, {
        email,
        displayName,
        photoURL,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }
}

export function buildTrainingPayload(uid: string, state: AppState, extras: ExtrasState) {
  const viewingDay = Math.max(1, Math.min(7, Math.floor(Number(state.viewingDay) || 1)));
  const workoutStreak = Math.max(0, Math.min(36500, Math.floor(Number(state.workoutStreak) || 0)));
  const lastLoggedDay =
    state.lastLoggedDay && state.lastLoggedDay >= 1 && state.lastLoggedDay <= 7
      ? Math.floor(state.lastLoggedDay)
      : 0;

  return stripUndefined({
    uid,
    viewingDay,
    workoutStreak,
    lastLoggedDay,
    completedDays: state.completedDays ?? {},
    activeDaySetStatus: state.activeDaySetStatus ?? {},
    sessionLogs: state.sessionLogs ?? {},
    customRoutines: extras.customRoutines ?? {},
    customDayMeta: extras.customDayMeta ?? {},
    notes: extras.notes ?? {},
  });
}

export function buildWellnessPayload(uid: string, extras: ExtrasState) {
  const hydrationGoal = Math.max(1, Math.min(50, Math.floor(Number(extras.hydrationGoal) || 8)));
  const heightCm =
    extras.heightCm !== null && isFinite(extras.heightCm)
      ? Math.max(0, Math.min(300, Number(extras.heightCm)))
      : 0;
  const timerDefault = Math.max(5, Math.min(3600, Math.floor(Number(extras.timerDefault) || 60)));
  const units = extras.units === "imperial" ? "imperial" : "metric";

  return stripUndefined({
    uid,
    weightEntries: (extras.weightEntries ?? []).slice(-1000),
    hydration: extras.hydration ?? {},
    hydrationGoal,
    heightCm,
    units,
    timerDefault,
    soundOn: Boolean(extras.soundOn),
    calorieProfile: extras.calorieProfile ? stripUndefined(extras.calorieProfile) : {},
    mealLogs: extras.mealLogs ?? {},
    coachCheckins: extras.coachCheckins ?? {},
  });
}

export interface CloudLoadResult {
  trainingExists: boolean;
  wellnessExists: boolean;
  corePatch: Partial<AppState>;
  extrasPatch: Partial<ExtrasState>;
}

export async function fetchUserCloudData(uid: string): Promise<CloudLoadResult> {
  const trainingPath = `training_states/${uid}`;
  const wellnessPath = `wellness_states/${uid}`;

  let trainingSnap;
  try {
    trainingSnap = await getDoc(doc(db, "training_states", uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, trainingPath);
  }

  let wellnessSnap;
  try {
    wellnessSnap = await getDoc(doc(db, "wellness_states", uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, wellnessPath);
  }

  const corePatch: Partial<AppState> = {};
  const extrasPatch: Partial<ExtrasState> = {};

  if (trainingSnap.exists()) {
    const t = trainingSnap.data();
    corePatch.viewingDay = typeof t.viewingDay === "number" ? t.viewingDay : 1;
    corePatch.workoutStreak = typeof t.workoutStreak === "number" ? t.workoutStreak : 0;
    corePatch.lastLoggedDay =
      typeof t.lastLoggedDay === "number" && t.lastLoggedDay > 0 ? t.lastLoggedDay : null;
    corePatch.completedDays = (t.completedDays as AppState["completedDays"]) ?? {};
    corePatch.activeDaySetStatus = (t.activeDaySetStatus as AppState["activeDaySetStatus"]) ?? {};
    corePatch.sessionLogs = (t.sessionLogs as AppState["sessionLogs"]) ?? {};
    extrasPatch.customRoutines = (t.customRoutines as ExtrasState["customRoutines"]) ?? {};
    extrasPatch.customDayMeta = (t.customDayMeta as ExtrasState["customDayMeta"]) ?? {};
    extrasPatch.notes = (t.notes as ExtrasState["notes"]) ?? {};
  }

  if (wellnessSnap.exists()) {
    const w = wellnessSnap.data();
    extrasPatch.weightEntries = (w.weightEntries as ExtrasState["weightEntries"]) ?? [];
    extrasPatch.hydration = (w.hydration as ExtrasState["hydration"]) ?? {};
    extrasPatch.hydrationGoal = typeof w.hydrationGoal === "number" ? w.hydrationGoal : 8;
    extrasPatch.heightCm = typeof w.heightCm === "number" && w.heightCm > 0 ? w.heightCm : null;
    extrasPatch.units = w.units === "imperial" ? "imperial" : "metric";
    extrasPatch.timerDefault = typeof w.timerDefault === "number" ? w.timerDefault : 60;
    extrasPatch.soundOn = typeof w.soundOn === "boolean" ? w.soundOn : true;
    const rawCal = w.calorieProfile as Record<string, unknown> | undefined;
    extrasPatch.calorieProfile =
      rawCal && typeof rawCal.dailyLimit === "number"
        ? (rawCal as unknown as CalorieProfile)
        : null;
    extrasPatch.mealLogs = (w.mealLogs as ExtrasState["mealLogs"]) ?? {};
    extrasPatch.coachCheckins = (w.coachCheckins as ExtrasState["coachCheckins"]) ?? {};
  }

  return {
    trainingExists: trainingSnap.exists(),
    wellnessExists: wellnessSnap.exists(),
    corePatch,
    extrasPatch,
  };
}

export async function saveTrainingToCloud(
  uid: string,
  state: AppState,
  extras: ExtrasState,
  existsInCloud: boolean,
): Promise<void> {
  const path = `training_states/${uid}`;
  const ref = doc(db, "training_states", uid);
  const payload = buildTrainingPayload(uid, state, extras);

  if (!existsInCloud) {
    try {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
    return;
  }

  const { uid: _uid, ...mutableFields } = payload;
  try {
    await updateDoc(ref, {
      ...mutableFields,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function saveWellnessToCloud(
  uid: string,
  extras: ExtrasState,
  existsInCloud: boolean,
): Promise<void> {
  const path = `wellness_states/${uid}`;
  const ref = doc(db, "wellness_states", uid);
  const payload = buildWellnessPayload(uid, extras);

  if (!existsInCloud) {
    try {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
    return;
  }

  const { uid: _uid, ...mutableFields } = payload;
  try {
    await updateDoc(ref, {
      ...mutableFields,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}
