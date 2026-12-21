import { Link } from "react-router";
import { motion } from "framer-motion";
import { Activity, ArrowRight, Calendar, Dumbbell, Flame, Target } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import { gymRoutines, todayDayNumber } from "@/data/routines";
import { isDayCompletedInLog, useStore } from "@/lib/store";
import { ProgressRing } from "@/components/progress-ring";
import { MuscleMap } from "@/components/muscle-map";

export function DashboardPage() {
  const { state, setViewingDay, getEffectiveRoutine } = useStore();
  const today = todayDayNumber();
  const todayRoutine = getEffectiveRoutine(today);

  const totalCompleted = Object.keys(state.completedDays).length;
  const weekCoverage = useMemo(() => {
    const covered = new Set(Object.values(state.completedDays));
    return covered.size;
  }, [state.completedDays]);

  const todayProgress = useMemo(() => {
    if (!todayRoutine) return 0;
    const totalSets = todayRoutine.exercises.reduce((a, e) => a + e.sets, 0);
    let done = 0;
    todayRoutine.exercises.forEach((ex, i) => {
      for (let s = 0; s < ex.sets; s++) {
        if (state.activeDaySetStatus[`day${today}_ex${i}_set${s}`]) done++;
      }
    });
    return totalSets ? done / totalSets : 0;
  }, [state.activeDaySetStatus, todayRoutine, today]);

  return (
    <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8 lg:px-10 lg:py-12">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <div className="text-xs font-black uppercase tracking-[0.25em] text-brand">
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              month: "short",
              day: "numeric",
            })}
          </div>
          <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">
            Good to see you, athlete.
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Today is <span className="font-semibold text-brand-glow">Day {today}</span> —{" "}
            {todayRoutine?.title}.
          </p>
        </div>
        <Link
          to="/workout"
          className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-black uppercase tracking-wider text-black shadow-[0_10px_40px_-10px_rgba(190,242,100,0.6)] transition-all hover:brightness-110 sm:w-auto sm:justify-start"
        >
          Start Workout
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </motion.div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          icon={<Flame className="h-4 w-4" />}
          label="Streak"
          value={`${state.workoutStreak}`}
          sub={`day${state.workoutStreak === 1 ? "" : "s"}`}
        />
        <StatCard
          icon={<Calendar className="h-4 w-4" />}
          label="Sessions"
          value={`${totalCompleted}`}
          sub="all-time"
        />
        <StatCard
          icon={<Target className="h-4 w-4" />}
          label="Week coverage"
          value={`${weekCoverage}/7`}
          sub="unique days"
        />
        <StatCard
          icon={<Dumbbell className="h-4 w-4" />}
          label="Last logged"
          value={state.lastLoggedDay ? `Day ${state.lastLoggedDay}` : "—"}
          sub={
            state.lastLoggedDay ? getEffectiveRoutine(state.lastLoggedDay).title : "no sessions yet"
          }
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="glass-panel rounded-2xl border border-white/5 p-4 sm:rounded-3xl sm:p-6 lg:col-span-2"
        >
          <div className="flex items-start justify-between gap-3 sm:gap-4">
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-black uppercase tracking-widest text-brand">
                Today&apos;s Session
              </div>
              <h2 className="mt-1 break-words text-xl font-black sm:text-2xl">
                {todayRoutine?.title}
              </h2>
              <p className="break-words text-xs text-muted-foreground sm:text-sm">
                {todayRoutine?.focus}
              </p>
            </div>
            <div className="shrink-0">
              <ProgressRing
                value={todayProgress}
                label={`${Math.round(todayProgress * 100)}%`}
                sublabel="today"
                size={84}
                stroke={7}
              />
            </div>
          </div>
          <div className="mt-5 grid gap-2">
            {todayRoutine?.exercises.slice(0, 4).map((ex) => (
              <div
                key={ex.name}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/5 px-3 py-2.5 sm:px-4"
              >
                <span className="min-w-0 break-words text-sm font-semibold">{ex.name}</span>
                <span className="shrink-0 text-xs font-bold text-brand-glow">
                  {ex.sets} × {ex.reps}
                </span>
              </div>
            ))}
          </div>
          <Link
            to="/workout"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-glow hover:text-brand"
          >
            Open workout <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-panel rounded-2xl border border-white/5 p-4 sm:rounded-3xl sm:p-6"
        >
          <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-brand">
            <Activity className="h-3.5 w-3.5" /> Muscle Activation
          </div>
          <div className="my-2 flex items-center justify-center">
            <MuscleMap active={todayRoutine.muscles} className="h-56" />
          </div>
          <div className="text-center text-xs text-muted-foreground">
            <div className="font-semibold text-brand-glow">{todayRoutine.title}</div>
            {todayRoutine.muscles.length ? todayRoutine.muscles.join(" · ") : "Full recovery day"}
          </div>
        </motion.div>
      </div>

      <div className="mt-6 glass-panel rounded-2xl border border-white/5 p-4 sm:rounded-3xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-black uppercase tracking-widest text-brand">
              This Week
            </div>
            <h3 className="text-lg font-black">7-Day Plan</h3>
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-7">
          {gymRoutines.map((r) => {
            const done = isDayCompletedInLog(state.completedDays, r.day);
            const isToday = r.day === today;
            const eff = getEffectiveRoutine(r.day);
            return (
              <Link
                key={r.day}
                to="/workout"
                onClick={() => setViewingDay(r.day)}
                className={`group relative rounded-2xl border p-4 transition-all ${
                  isToday
                    ? "border-brand/40 bg-brand/10"
                    : "border-white/5 bg-white/5 hover:border-brand/25"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[10px] font-black uppercase tracking-widest ${isToday ? "text-brand-glow" : "text-muted-foreground"}`}
                  >
                    Day {r.day}
                  </span>
                  {done && (
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-brand text-[10px] text-black">
                      ✓
                    </span>
                  )}
                </div>
                <div className="mt-2 text-sm font-bold">{eff.title}</div>
                <div className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                  {eff.focus}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-panel rounded-2xl border border-white/5 p-4 sm:p-5"
    >
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        <span className="shrink-0 text-brand-glow">{icon}</span>{" "}
        <span className="truncate">{label}</span>
      </div>
      <div className="mt-2 text-2xl font-black text-brand-glow sm:text-3xl">{value}</div>
      <div className="truncate text-xs text-muted-foreground">{sub}</div>
    </motion.div>
  );
}
