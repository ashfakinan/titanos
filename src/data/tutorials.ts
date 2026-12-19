export interface TutorialStep {
  label: string;
  text: string;
}
export interface Tutorial {
  name: string;
  category: "Push" | "Pull" | "Legs" | "Core";
  steps: TutorialStep[];
}

export const tutorials: Tutorial[] = [
  // Push
  {
    name: "Wall Push-ups",
    category: "Push",
    steps: [
      {
        label: "Setup",
        text: "Stand arm's length from wall. Hands at shoulder height, slightly wider than shoulders.",
      },
      {
        label: "Execution",
        text: "Straight line head to heels. Bend elbows to lower chest to wall.",
      },
      { label: "Finish", text: "Push hard through palms back to start." },
    ],
  },
  {
    name: "Chair Dips",
    category: "Push",
    steps: [
      {
        label: "Setup",
        text: "Edge of sturdy chair. Hands next to hips. Butt off edge, legs forward.",
      },
      {
        label: "Execution",
        text: "Lower hips by bending elbows to parallel. Back close to chair.",
      },
      { label: "Finish", text: "Straighten arms to top." },
    ],
  },
  {
    name: "Overhead Triceps Extension",
    category: "Push",
    steps: [
      { label: "Setup", text: "Stand tall, weight in both hands. Arms locked overhead." },
      {
        label: "Execution",
        text: "Upper arms next to ears. Bend elbows to lower weight behind head.",
      },
      { label: "Finish", text: "Use triceps to press back up." },
    ],
  },
  {
    name: "Close-Grip Wall Push-ups",
    category: "Push",
    steps: [
      { label: "Setup", text: "Face wall. Hands close, thumbs touching under chest." },
      { label: "Execution", text: "Lower chest, elbows tucked tight." },
      { label: "Finish", text: "Push through base of hands back to start." },
    ],
  },
  // Pull
  {
    name: "Bicep Curls",
    category: "Pull",
    steps: [
      { label: "Setup", text: "Stand tall, palms forward, elbows tucked." },
      { label: "Execution", text: "Keep elbows locked, curl weights up." },
      { label: "Finish", text: "Lower slowly." },
    ],
  },
  {
    name: "Hammer Curls",
    category: "Pull",
    steps: [
      { label: "Setup", text: "Palms facing each other." },
      { label: "Execution", text: "Curl while keeping palms facing each other." },
      { label: "Finish", text: "Control down." },
    ],
  },
  {
    name: "Reverse Curls",
    category: "Pull",
    steps: [
      { label: "Setup", text: "Palms facing down." },
      { label: "Execution", text: "Keep elbows tight, curl up. Knuckles face up." },
      { label: "Finish", text: "Lower slowly." },
    ],
  },
  {
    name: "Wrist Curls",
    category: "Pull",
    steps: [
      { label: "Setup", text: "Forearms on thighs, palms up." },
      { label: "Execution", text: "Weight rolls to fingers, curl wrists up." },
      { label: "Finish", text: "Lower wrists smoothly." },
    ],
  },
  // Legs
  {
    name: "Backpack Squats",
    category: "Legs",
    steps: [
      { label: "Setup", text: "Backpack on, feet shoulder width." },
      { label: "Execution", text: "Hips back, sit deep, chest up." },
      { label: "Finish", text: "Drive through heels up." },
    ],
  },
  {
    name: "Bodyweight Squats",
    category: "Legs",
    steps: [{ label: "Execution", text: "Same as Backpack Squats, focus on speed/depth." }],
  },
  {
    name: "Bulgarian Split Squats",
    category: "Legs",
    steps: [
      { label: "Setup", text: "Rear foot on chair." },
      { label: "Execution", text: "Lower hips, knee over ankle." },
      { label: "Finish", text: "Push front heel up." },
    ],
  },
  {
    name: "Glute Bridge",
    category: "Legs",
    steps: [
      { label: "Setup", text: "Back on floor, knees bent." },
      { label: "Execution", text: "Squeeze glutes, lift hips straight." },
      { label: "Finish", text: "Pause, lower back down." },
    ],
  },
  {
    name: "Walking Lunges",
    category: "Legs",
    steps: [
      { label: "Setup", text: "Feet together." },
      { label: "Execution", text: "Big step forward, lower hips." },
      { label: "Finish", text: "Push off, repeat other leg." },
    ],
  },
  // Core
  {
    name: "Plank",
    category: "Core",
    steps: [
      { label: "Setup", text: "Forearms on floor." },
      { label: "Execution", text: "Squeeze glutes, tight core, straight body." },
    ],
  },
  {
    name: "Dead Bug",
    category: "Core",
    steps: [
      { label: "Setup", text: "Back flat on floor, arms/knees up." },
      { label: "Execution", text: "Lower opposite arm/leg while back stays flat." },
      { label: "Finish", text: "Alternate sides." },
    ],
  },
  {
    name: "Bird Dog",
    category: "Core",
    steps: [
      { label: "Setup", text: "Tabletop position." },
      { label: "Execution", text: "Right arm/left leg out, hips level." },
      { label: "Finish", text: "Return, repeat opposite." },
    ],
  },
  {
    name: "Heel Taps",
    category: "Core",
    steps: [
      { label: "Setup", text: "Back on floor, knees bent, crunch up." },
      { label: "Execution", text: "Crunch sideways to touch right heel then left." },
    ],
  },
  {
    name: "Lying Leg Raises",
    category: "Core",
    steps: [
      { label: "Setup", text: "Back flat, hands under glutes." },
      { label: "Execution", text: "Lift legs perpendicular to floor." },
      { label: "Finish", text: "Lower slowly to just above ground." },
    ],
  },
];
