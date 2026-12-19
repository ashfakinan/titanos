export type MuscleId = "chest" | "core" | "arms-left" | "arms-right" | "legs-left" | "legs-right";

export interface Exercise {
  name: string;
  sets: number;
  reps: string;
  note: string;
}

export interface Routine {
  day: number;
  title: string;
  focus: string;
  muscles: MuscleId[];
  exercises: Exercise[];
}

export const gymRoutines: Routine[] = [
  {
    day: 1,
    title: "Biceps & Forearms",
    focus: "Bag Curls • Arm Flexors & Grip",
    muscles: ["arms-left", "arms-right"],
    exercises: [
      {
        name: "Bag Bicep Curls",
        sets: 4,
        reps: "12 reps",
        note: "Both hands on straps, palms up.",
      },
      {
        name: "Single-Arm Bag Curl",
        sets: 3,
        reps: "10 each arm",
        note: "One hand on strap, alternate left / right.",
      },
      {
        name: "Bag Reverse Curls",
        sets: 3,
        reps: "10 reps",
        note: "Both hands on straps, palms facing down.",
      },
      {
        name: "Wrist Curls",
        sets: 3,
        reps: "15 each arm",
        note: "One hand holds strap, forearm on thigh, curl wrist up.",
      },
      {
        name: "Slow Negative Curl",
        sets: 3,
        reps: "8 each arm",
        note: "One hand, 4 sec to lower the bag.",
      },
    ],
  },
  {
    day: 2,
    title: "Triceps & Shoulders",
    focus: "Overhead Press Block • Delts & Triceps",
    muscles: ["chest", "arms-left", "arms-right"],
    exercises: [
      {
        name: "Bag Overhead Press",
        sets: 4,
        reps: "12 reps",
        note: "Both hands on straps, press straight up.",
      },
      {
        name: "Bag Overhead Tricep Extension",
        sets: 4,
        reps: "10 reps",
        note: "Both hands on straps, hold behind head, extend up.",
      },
      {
        name: "Bag Front Raise",
        sets: 3,
        reps: "10 reps",
        note: "Both hands on straps, raise to shoulder height.",
      },
      {
        name: "Bag Lateral Raise",
        sets: 3,
        reps: "12 each arm",
        note: "One hand grips strap, raise arm out to side.",
      },
      {
        name: "Bag Upright Row",
        sets: 3,
        reps: "12 reps",
        note: "Both hands on straps, pull to chin.",
      },
    ],
  },
  {
    day: 3,
    title: "Core (Standing)",
    focus: "Standing Core • Rotation & Obliques",
    muscles: ["core"],
    exercises: [
      {
        name: "Bag Twist",
        sets: 3,
        reps: "20 reps",
        note: "Both hands on straps, arms extended, rotate left to right.",
      },
      {
        name: "Bag Woodchopper",
        sets: 3,
        reps: "12 each side",
        note: "Both hands on straps, swing diagonally high to low.",
      },
      {
        name: "Standing Oblique Crunch",
        sets: 3,
        reps: "15 each side",
        note: "One hand holds strap at side, crunch sideways.",
      },
      {
        name: "Standing Knee Raises",
        sets: 3,
        reps: "20 reps",
        note: "No bag — alternate knees to chest fast.",
      },
      {
        name: "Bag Side Bends",
        sets: 3,
        reps: "15 each side",
        note: "One hand holds strap, bend sideways slowly.",
      },
    ],
  },
  {
    day: 4,
    title: "Back & Upper Pull",
    focus: "Rows & Shrugs • Posterior Chain",
    muscles: ["chest", "arms-left", "arms-right", "core"],
    exercises: [
      {
        name: "Bag Bent-Over Row",
        sets: 4,
        reps: "12 reps",
        note: "Both hands on straps, hinge forward, row to chest.",
      },
      {
        name: "Bag Single-Arm Row",
        sets: 3,
        reps: "10 each arm",
        note: "One hand on strap, hinge forward, row to hip.",
      },
      {
        name: "Bag Shrugs",
        sets: 4,
        reps: "15 reps",
        note: "Both hands on straps, shrug up and hold 1 sec.",
      },
      {
        name: "Bag High Pull",
        sets: 3,
        reps: "10 reps",
        note: "Both hands on straps, pull explosively to chin.",
      },
      {
        name: "Bag Rear Delt Row",
        sets: 3,
        reps: "10 reps",
        note: "Both hands on straps, elbows wide, pull to chest.",
      },
    ],
  },
  {
    day: 5,
    title: "Full Arm + Core Burn",
    focus: "Complexes • Arms & Midline Endurance",
    muscles: ["arms-left", "arms-right", "core"],
    exercises: [
      {
        name: "Bag Curl to Press",
        sets: 4,
        reps: "10 reps",
        note: "Both hands on straps, curl up then press overhead.",
      },
      {
        name: "Bag Tricep Kickback",
        sets: 3,
        reps: "12 each arm",
        note: "One hand on strap, hinge forward, extend arm back.",
      },
      {
        name: "Bag Single-Arm Curl",
        sets: 3,
        reps: "10 each arm",
        note: "One hand, slow and controlled.",
      },
      {
        name: "Bag Twist",
        sets: 3,
        reps: "20 reps",
        note: "Both hands, slow controlled rotation.",
      },
      {
        name: "Bag Overhead Hold",
        sets: 3,
        reps: "30 sec",
        note: "Both hands on straps, hold overhead still.",
      },
    ],
  },
  {
    day: 6,
    title: "Rest",
    focus: "Rest Focus • Recovery & Soft Stretching",
    muscles: [],
    exercises: [
      {
        name: "Light Walk",
        sets: 1,
        reps: "15–20 min",
        note: "Light walk or full rest — recovery is part of the plan.",
      },
      {
        name: "Full Body Stretch",
        sets: 1,
        reps: "5–10 min",
        note: "Decompress joints, long slow breathing cycles.",
      },
    ],
  },
  {
    day: 7,
    title: "Rest",
    focus: "Rest Focus • Recovery & Soft Stretching",
    muscles: [],
    exercises: [
      {
        name: "Light Walk",
        sets: 1,
        reps: "15–20 min",
        note: "Light walk or full rest — recovery is part of the plan.",
      },
      {
        name: "Full Body Stretch",
        sets: 1,
        reps: "5–10 min",
        note: "Decompress joints, long slow breathing cycles.",
      },
    ],
  },
];

export function getRoutine(day: number): Routine | undefined {
  return gymRoutines.find((r) => r.day === day);
}

export function todayDayNumber(): number {
  // Map JS day-of-week (Sun=0..Sat=6) to routine day 1..7 (Mon=1..Sun=7)
  const js = new Date().getDay();
  return js === 0 ? 7 : js;
}
