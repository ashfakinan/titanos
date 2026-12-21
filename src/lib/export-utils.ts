import { getRoutine } from "@/data/routines";
import type { AppState, ExtrasState } from "@/lib/store";

export interface ExportSections {
  workouts: boolean;
  customPlans: boolean;
  nutrition: boolean;
  bodyMetrics: boolean;
  preferences: boolean;
}

export const ALL_EXPORT_SECTIONS: ExportSections = {
  workouts: true,
  customPlans: true,
  nutrition: true,
  bodyMetrics: true,
  preferences: true,
};

function csvEscape(val: unknown): string {
  const str = String(val ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildSelectiveJsonExport(
  state: AppState,
  extras: ExtrasState,
  sections: ExportSections,
): string {
  const isFull =
    sections.workouts &&
    sections.customPlans &&
    sections.nutrition &&
    sections.bodyMetrics &&
    sections.preferences;

  if (isFull) {
    return JSON.stringify({ core: state, extras, exportedAt: new Date().toISOString() }, null, 2);
  }

  const core: Partial<AppState> = {};
  const outExtras: Partial<ExtrasState> = {};

  if (sections.workouts) {
    core.viewingDay = state.viewingDay;
    core.completedDays = state.completedDays;
    core.workoutStreak = state.workoutStreak;
    core.lastLoggedDay = state.lastLoggedDay;
    core.activeDaySetStatus = state.activeDaySetStatus;
    core.sessionLogs = state.sessionLogs;
    outExtras.notes = extras.notes;
    outExtras.coachCheckins = extras.coachCheckins;
  }

  if (sections.customPlans) {
    outExtras.customRoutines = extras.customRoutines;
    outExtras.customDayMeta = extras.customDayMeta;
  }

  if (sections.nutrition) {
    outExtras.calorieProfile = extras.calorieProfile;
    outExtras.mealLogs = extras.mealLogs;
  }

  if (sections.bodyMetrics) {
    outExtras.weightEntries = extras.weightEntries;
    outExtras.hydration = extras.hydration;
    outExtras.heightCm = extras.heightCm;
  }

  if (sections.preferences) {
    outExtras.hydrationGoal = extras.hydrationGoal;
    outExtras.units = extras.units;
    outExtras.timerDefault = extras.timerDefault;
    outExtras.soundOn = extras.soundOn;
  }

  return JSON.stringify(
    {
      core,
      extras: outExtras,
      sections,
      exportedAt: new Date().toISOString(),
    },
    null,
    2,
  );
}

export function buildWorkoutsCsv(state: AppState, extras: ExtrasState): string {
  const rows: string[] = [
    ["Date", "Day", "Routine Title", "Sets Completed", "Completed At", "Last Updated", "Note"]
      .map(csvEscape)
      .join(","),
  ];

  const entries: {
    date: string;
    dayNum: number;
    setsCount: number;
    completedAt: string;
    updatedAt: string;
  }[] = [];
  const seenDateDay = new Set<string>();

  for (const [key, log] of Object.entries(state.sessionLogs)) {
    const date = key.slice(0, 10);
    const id = `${date}_${log.dayNum}`;
    if (seenDateDay.has(id)) continue;
    seenDateDay.add(id);
    entries.push({
      date,
      dayNum: log.dayNum,
      setsCount: log.sets?.length ?? 0,
      completedAt: log.completedAt || "",
      updatedAt: log.updatedAt || "",
    });
  }

  for (const [date, dayNum] of Object.entries(state.completedDays)) {
    const id = `${date}_${dayNum}`;
    if (!seenDateDay.has(id)) {
      seenDateDay.add(id);
      entries.push({
        date,
        dayNum,
        setsCount: 0,
        completedAt: "",
        updatedAt: "",
      });
    }
  }

  entries.sort((a, b) => b.date.localeCompare(a.date));

  for (const e of entries) {
    const title =
      extras.customDayMeta?.[e.dayNum]?.title || getRoutine(e.dayNum)?.title || `Day ${e.dayNum}`;
    const note = extras.notes?.[`${e.date}_${e.dayNum}`] || "";
    rows.push(
      [e.date, `Day ${e.dayNum}`, title, e.setsCount, e.completedAt, e.updatedAt, note]
        .map(csvEscape)
        .join(","),
    );
  }

  return rows.join("\n");
}

export function buildMealsCsv(extras: ExtrasState): string {
  const rows: string[] = [
    [
      "Date",
      "Meal Type",
      "Description",
      "Calories (kcal)",
      "Protein (g)",
      "Carbs (g)",
      "Fat (g)",
      "AI Feedback",
    ]
      .map(csvEscape)
      .join(","),
  ];

  const dates = Object.keys(extras.mealLogs ?? {}).sort((a, b) => b.localeCompare(a));
  for (const date of dates) {
    const list = extras.mealLogs?.[date] ?? [];
    for (const m of list) {
      rows.push(
        [
          m.date,
          m.mealType,
          m.description,
          m.totalCalories,
          m.proteinG,
          m.carbsG,
          m.fatG,
          m.aiFeedback,
        ]
          .map(csvEscape)
          .join(","),
      );
    }
  }

  return rows.join("\n");
}

export function buildBodyMetricsCsv(extras: ExtrasState): string {
  const rows: string[] = [["Date", "Weight (kg)", "Hydration (cups)"].map(csvEscape).join(",")];
  const allDates = new Set<string>([
    ...extras.weightEntries.map((w) => w.date),
    ...Object.keys(extras.hydration ?? {}),
  ]);
  const weightByDate = new Map(extras.weightEntries.map((w) => [w.date, w.kg]));

  for (const date of [...allDates].sort((a, b) => b.localeCompare(a))) {
    const kg = weightByDate.get(date);
    const cups = extras.hydration?.[date];
    rows.push([date, kg ?? "", cups ?? ""].map(csvEscape).join(","));
  }

  return rows.join("\n");
}
