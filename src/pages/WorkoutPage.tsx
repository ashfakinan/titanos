import { Link } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import { Brain, Check, CheckCircle2, RefreshCw, RotateCcw, StickyNote } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { gymRoutines } from "@/data/routines";
import { isDayCompletedInLog, useStore } from "@/lib/store";
import { ExerciseCard } from "@/components/exercise-card";
import { MuscleMap } from "@/components/muscle-map";
import { ProgressRing } from "@/components/progress-ring";
import { RestTimer, triggerRestTimer } from "@/components/rest-timer";
import { fireConfetti } from "@/components/confetti";
import type { CoachAdjustment } from "@/lib/api";
import { AddByPromptDialog } from "@/components/add-by-prompt-dialog";
import { cn } from "@/lib/utils";

export function WorkoutPage() {
  const {
    state,
    extras,
    setViewingDay,
    toggleSet,
    logSession,
    getTodaySessionLog,
    clearDayChecks,
    setNote,
    getNote,
    getEffectiveRoutine,
    isDayCustomized,
    getTodayCoachResult,
  } = useStore();

  const active = getEffectiveRoutine(state.viewingDay);
  const customized = isDayCustomized(state.viewingDay);
  const todayCoach = getTodayCoachResult();
  const isToday = active.day === (new Date().getDay() === 0 ? 7 : new Date().getDay());
  const coach = isToday && todayCoach?.dayNumber === active.day ? todayCoach : null;

  const adjMap = useMemo(() => {
    const m = new Map<number, CoachAdjustment>();
    coach?.adjustments.forEach((a) => m.set(a.exerciseIndex, a));
    return m;
  }, [coach]);

  const effectiveSets = useCallback(
    (i: number) => {
      const adj = adjMap.get(i);
      if (!adj || adj.action === "keep") return active.exercises[i].sets;
      if (adj.action === "skip") return 0;
      return adj.targetSets ?? active.exercises[i].sets;
    },
    [adjMap, active.exercises],
  );

  const totalSets = active.exercises.reduce((a, _e, i) => a + effectiveSets(i), 0);

  const currentCheckedKeys = useMemo(() => {
    const prefix = `day${active.day}_`;
    return Object.entries(state.activeDaySetStatus)
      .filter(([k, v]) => v && k.startsWith(prefix))
      .map(([k]) => k)
      .sort();
  }, [state.activeDaySetStatus, active.day]);

  const doneSets = useMemo(() => {
    let n = 0;
    active.exercises.forEach((_ex, i) => {
      const limit = effectiveSets(i);
      for (let s = 0; s < limit; s++) {
        if (state.activeDaySetStatus[`day${active.day}_ex${i}_set${s}`]) n++;
      }
    });
    return n;
  }, [state.activeDaySetStatus, active, effectiveSets]);

  const ratio = totalSets ? doneSets / totalSets : 0;
  const dateStr = new Date().toISOString().slice(0, 10);
  const todayLog = getTodaySessionLog(active.day);
  const isLoggedToday = Boolean(todayLog);
  const hasUnloggedChanges = useMemo(() => {
    if (!todayLog) return false;
    const saved = [...todayLog.sets].sort();
    if (saved.length !== currentCheckedKeys.length) return true;
    return saved.some((k, idx) => k !== currentCheckedKeys[idx]);
  }, [todayLog, currentCheckedKeys]);

  const [notesOpen, setNotesOpen] = useState(false);
  const noteVal = getNote(dateStr, active.day);

  const handleToggle = (exIdx: number, setIdx: number) => {
    const newVal = toggleSet(active.day, exIdx, setIdx);
    if (newVal && active.day !== 7) {
      triggerRestTimer(extras.timerDefault);
    }
  };

  const handleCompleteOrUpdate = () => {
    const res = logSession(active.day);
    if (!res.logged) {
      toast.error("Check off at least one set first", {
        description: "Only exercises you actually did will be logged.",
      });
      return;
    }
    if (res.updated) {
      toast.success(`Day ${active.day} log updated`, {
        description: `${res.setsDone} set${res.setsDone === 1 ? "" : "s"} now saved — ${active.title}`,
      });
    } else {
      fireConfetti();
      toast.success(`Day ${active.day} logged`, {
        description: `${res.setsDone} set${res.setsDone === 1 ? "" : "s"} recorded — keep checking off remaining sets anytime to update!`,
      });
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
      <div className="mb-5 flex snap-x snap-mandatory gap-2 overflow-x-auto pb-2">
        {gymRoutines.map((r) => {
          const done = isDayCompletedInLog(state.completedDays, r.day);
          const activeSel = r.day === state.viewingDay;
          return (
            <button
              key={r.day}
              onClick={() => setViewingDay(r.day)}
              className={cn(
                "snap-start min-h-14 min-w-[126px] shrink-0 rounded-2xl border px-3.5 py-2.5 text-left transition-all sm:min-w-[140px] sm:px-4 sm:py-3",
                activeSel
                  ? "border-brand/40 bg-brand/15 shadow-[0_0_25px_-5px_var(--brand)]"
                  : "border-white/5 bg-white/5 hover:border-brand/20",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "text-[10px] font-black uppercase tracking-widest",
                    activeSel ? "text-brand-glow" : "text-muted-foreground",
                  )}
                >
                  Day {r.day}
                </span>
                {done && <Check className="h-4 w-4 shrink-0 text-brand-glow" />}
              </div>
              <div className="mt-1 truncate text-sm font-bold">
                {getEffectiveRoutine(r.day).title}
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-4">
          <div className="glass-panel rounded-2xl border border-white/5 p-4 sm:rounded-3xl sm:p-6">
            <div className="flex items-start justify-between gap-3 sm:gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <span className="rounded-full bg-brand px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-black">
                    Day {active.day}
                  </span>
                  <span className="text-xs font-semibold text-muted-foreground">
                    {active.focus}
                  </span>
                  {isLoggedToday && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-emerald-300">
                      <Check className="h-3 w-3" /> Logged Today
                    </span>
                  )}
                  {coach && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand/15 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-brand-glow">
                      <Brain className="h-3 w-3" /> Coach-adjusted
                    </span>
                  )}
                  {customized && (
                    <Link
                      to="/customize"
                      className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-amber-300 hover:brightness-110"
                    >
                      Customized
                    </Link>
                  )}
                </div>
                <h1 className="mt-2 break-words text-2xl font-black tracking-tight sm:text-3xl">
                  {active.title}
                </h1>
                {coach?.rationale && (
                  <p className="mt-2 text-xs text-muted-foreground">{coach.rationale}</p>
                )}
                {isToday && !coach && (
                  <Link
                    to="/coach"
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest text-brand-glow hover:text-brand"
                  >
                    <Brain className="h-3 w-3" /> Run today&apos;s coach check-in
                  </Link>
                )}
              </div>
              <div className="shrink-0">
                <ProgressRing
                  value={ratio}
                  label={`${Math.round(ratio * 100)}%`}
                  sublabel="sets"
                  size={84}
                  stroke={7}
                />
              </div>
            </div>

            {isLoggedToday && todayLog && (
              <div className="mt-3 rounded-xl border border-brand/20 bg-brand/[0.06] px-3 py-2 text-xs text-muted-foreground">
                <span className="font-bold text-brand-glow">
                  {todayLog.sets.length} set{todayLog.sets.length === 1 ? "" : "s"} saved today
                </span>
                {todayLog.updatedAt
                  ? ` (updated ${new Date(todayLog.updatedAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })})`
                  : ""}
                {" — "}check any remaining exercises below and tap{" "}
                <strong className="text-foreground">Update Log</strong>.
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2 sm:gap-3">
              {isLoggedToday ? (
                <button
                  onClick={handleCompleteOrUpdate}
                  disabled={!hasUnloggedChanges || currentCheckedKeys.length === 0}
                  className={cn(
                    "inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black uppercase tracking-widest transition-all sm:min-h-0 sm:w-auto sm:px-5",
                    hasUnloggedChanges && currentCheckedKeys.length > 0
                      ? "bg-brand text-black shadow-[0_10px_40px_-10px_rgba(190,242,100,0.6)] hover:brightness-110"
                      : "border border-brand/25 bg-brand/10 text-brand-glow opacity-80",
                  )}
                >
                  <RefreshCw className="h-4 w-4" />
                  {hasUnloggedChanges
                    ? `Update Log (${currentCheckedKeys.length} sets)`
                    : "Log Up To Date"}
                </button>
              ) : (
                <button
                  onClick={handleCompleteOrUpdate}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-black uppercase tracking-widest text-black shadow-[0_10px_40px_-10px_rgba(190,242,100,0.6)] transition-all hover:brightness-110 sm:min-h-0 sm:w-auto sm:px-5"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Log My Session
                </button>
              )}

              <button
                onClick={() => setNotesOpen((o) => !o)}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground sm:min-h-0 sm:flex-none sm:px-4"
              >
                <StickyNote className="h-3.5 w-3.5" /> {noteVal ? "Edit note" : "Add note"}
              </button>

              <div className="flex-1 sm:flex-none">
                <AddByPromptDialog />
              </div>

              {currentCheckedKeys.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    clearDayChecks(active.day);
                    toast.success(`Cleared Day ${active.day} checkboxes`);
                  }}
                  title="Clear current set checkmarks for this day"
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground sm:min-h-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Clear
                </button>
              )}

              <div className="w-full text-right text-xs font-semibold text-muted-foreground sm:ml-auto sm:w-auto">
                {doneSets}/{totalSets} sets
              </div>
            </div>

            <AnimatePresence>
              {notesOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-4 overflow-hidden"
                >
                  <textarea
                    value={noteVal}
                    onChange={(e) => setNote(dateStr, active.day, e.target.value)}
                    placeholder="How did the session feel? Loads, RPE, tweaks…"
                    className="min-h-24 w-full rounded-xl border border-white/10 bg-black/30 p-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand/40 focus:outline-none"
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="space-y-3">
            {active.exercises.length === 0 ? (
              <div className="glass-panel rounded-2xl border border-white/5 p-6 text-center text-sm text-muted-foreground">
                Full recovery day — no scheduled exercises. Hydrate, stretch, and rest up!
              </div>
            ) : (
              active.exercises.map((ex, i) => {
                const adj = adjMap.get(i);
                const skipped = adj?.action === "skip";
                const adjustedSets = effectiveSets(i);
                const shown = skipped
                  ? { ...ex, sets: 0 }
                  : adjustedSets !== ex.sets
                    ? { ...ex, sets: adjustedSets }
                    : ex;
                return (
                  <div key={`${active.day}-${i}`} className={cn(skipped && "opacity-60")}>
                    {adj && adj.action !== "keep" && (
                      <div
                        className={cn(
                          "mb-1 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-black uppercase tracking-widest",
                          skipped ? "bg-red-500/15 text-red-300" : "bg-amber-500/15 text-amber-300",
                        )}
                      >
                        <Brain className="h-3 w-3 shrink-0" />
                        <span>
                          {skipped ? "Coach: Skip today" : `Coach: Reduce to ${adjustedSets} sets`}
                          {adj.note ? ` — ${adj.note}` : ""}
                        </span>
                      </div>
                    )}
                    <ExerciseCard
                      exercise={shown}
                      index={i}
                      dayNum={active.day}
                      setStatus={state.activeDaySetStatus}
                      onToggleSet={(s) => handleToggle(i, s)}
                    />
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <RestTimer />
          <div className="glass-panel rounded-2xl border border-white/5 p-4 sm:rounded-3xl sm:p-5">
            <div className="mb-2 text-[11px] font-black uppercase tracking-widest text-brand">
              Activation
            </div>
            <div className="flex items-center justify-center">
              <MuscleMap active={active.muscles} className="h-56" />
            </div>
            <div className="mt-1 break-words text-center text-xs text-muted-foreground">
              {active.muscles.length ? active.muscles.join(" · ") : "Recovery day"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
