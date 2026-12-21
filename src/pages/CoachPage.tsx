import { Link } from "react-router";
import { motion } from "framer-motion";
import { Activity, Brain, ChevronRight, Loader2, Moon, Sparkles, Zap } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { todayDayNumber } from "@/data/routines";
import { submitCoachApi } from "@/lib/api";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const AREAS = ["chest", "back", "arms", "legs", "shoulders", "core"] as const;

export function CoachPage() {
  const { getEffectiveRoutine, saveCoachResult, getTodayCoachResult } = useStore();
  const dayNum = todayDayNumber();
  const routine = getEffectiveRoutine(dayNum);
  const today = getTodayCoachResult();

  const [soreness, setSoreness] = useState<Record<string, number>>(
    Object.fromEntries(AREAS.map((a) => [a, 0])),
  );
  const [sleepHours, setSleep] = useState(7);
  const [energy, setEnergy] = useState(3);
  const [stress, setStress] = useState(2);
  const [injuries, setInjuries] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const result = await submitCoachApi({
        dayNum,
        soreness,
        sleepHours,
        energy,
        stress,
        injuries,
        notes,
        customExercises: routine.exercises,
      });
      saveCoachResult(result);
      toast.success("Coach adjusted today's session");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Coach failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-3 py-5 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <div className="text-[11px] font-black uppercase tracking-[0.25em] text-brand">
            AI Coach
          </div>
          <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
            Daily readiness check-in
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Log how you feel and your coach will tailor today&apos;s Day {dayNum} — {routine.title}.
          </p>
        </div>
        <div className="hidden h-11 w-11 items-center justify-center rounded-xl bg-brand/20 text-brand-glow shadow-[0_0_18px_rgba(190,242,100,0.35)] sm:flex">
          <Brain className="h-5 w-5" />
        </div>
      </div>

      {today && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 glass-panel rounded-3xl border border-brand/25 p-6"
        >
          <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-brand-glow">
            <Sparkles className="h-3.5 w-3.5" /> Today&apos;s plan (adjusted)
          </div>
          <p className="mt-2 text-sm text-foreground">{today.rationale}</p>
          <div className="mt-4 space-y-2">
            {routine.exercises.map((ex, i) => {
              const adj = today.adjustments.find((a) => a.exerciseIndex === i);
              const action = adj?.action ?? "keep";
              const sets =
                action === "reduce"
                  ? (adj?.targetSets ?? ex.sets)
                  : action === "skip"
                    ? 0
                    : ex.sets;
              return (
                <div
                  key={i}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 sm:px-4",
                    action === "skip"
                      ? "border-red-500/25 bg-red-500/5 opacity-70"
                      : action === "reduce"
                        ? "border-amber-500/30 bg-amber-500/5"
                        : "border-white/5 bg-white/5",
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div
                      className={cn(
                        "break-words text-sm font-bold leading-snug",
                        action === "skip" && "line-through",
                      )}
                    >
                      {ex.name}
                    </div>
                    {adj?.note && (
                      <div className="mt-0.5 break-words text-[11px] text-muted-foreground">
                        {adj.note}
                      </div>
                    )}
                  </div>
                  <div className="shrink-0 text-right text-xs font-black uppercase tracking-wider">
                    {action === "skip" ? (
                      <span className="text-red-300">Skip</span>
                    ) : action === "reduce" ? (
                      <span className="text-amber-300">{sets} sets</span>
                    ) : (
                      <span className="text-brand-glow">{sets} sets</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <Link
            to="/workout"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-glow hover:text-brand"
          >
            Start adjusted session <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </motion.div>
      )}

      <div className="glass-panel rounded-2xl border border-white/5 p-4 sm:rounded-3xl sm:p-6">
        <div className="mb-4 text-[11px] font-black uppercase tracking-widest text-brand">
          {today ? "Re-run today's check-in" : "How do you feel today?"}
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <Metric
            icon={<Moon className="h-4 w-4" />}
            label="Sleep hours"
            value={sleepHours}
            min={0}
            max={12}
            step={0.5}
            onChange={setSleep}
            suffix="h"
          />
          <Metric
            icon={<Zap className="h-4 w-4" />}
            label="Energy"
            value={energy}
            min={0}
            max={5}
            step={1}
            onChange={setEnergy}
            suffix="/5"
          />
          <Metric
            icon={<Activity className="h-4 w-4" />}
            label="Stress"
            value={stress}
            min={0}
            max={5}
            step={1}
            onChange={setStress}
            suffix="/5"
          />
        </div>

        <div className="mt-6">
          <div className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
            Soreness by area (0 none → 5 very sore)
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {AREAS.map((a) => (
              <div key={a} className="rounded-xl border border-white/5 bg-white/5 p-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold capitalize">{a}</div>
                  <div className="text-xs font-black text-brand-glow">{soreness[a]}</div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={5}
                  step={1}
                  value={soreness[a]}
                  onChange={(e) => setSoreness((s) => ({ ...s, [a]: Number(e.target.value) }))}
                  className="mt-2 w-full accent-brand"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
              Injuries / pain
            </label>
            <input
              value={injuries}
              onChange={(e) => setInjuries(e.target.value)}
              placeholder="e.g. sore left knee"
              className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm focus:border-brand/40 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
              Notes
            </label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="anything relevant"
              className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm focus:border-brand/40 focus:outline-none"
            />
          </div>
        </div>

        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-xs font-black uppercase tracking-widest text-black transition-all hover:brightness-110 disabled:opacity-60 sm:w-auto"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          Get today&apos;s plan
        </button>
      </div>
    </div>
  );
}

function Metric({
  icon,
  label,
  value,
  min,
  max,
  step,
  onChange,
  suffix,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (n: number) => void;
  suffix: string;
}) {
  return (
    <div className="rounded-2xl border border-white/5 bg-white/5 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
          <span className="text-brand-glow">{icon}</span> {label}
        </div>
        <div className="text-lg font-black text-brand-glow">
          {value}
          <span className="text-xs text-muted-foreground">{suffix}</span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-3 w-full accent-brand"
      />
    </div>
  );
}
