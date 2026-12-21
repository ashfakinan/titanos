import { motion } from "framer-motion";
import { useMemo } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Award, Flame, Sparkles, Star, Trophy } from "lucide-react";
import { getRoutine } from "@/data/routines";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function ProgressPage() {
  const { state } = useStore();
  const total = Object.keys(state.completedDays).length;

  const days = useMemo(() => {
    const arr: { date: string; day?: number }[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = 12 * 7 - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      arr.push({ date: iso, day: state.completedDays[iso] });
    }
    return arr;
  }, [state.completedDays]);

  const last7 = useMemo(() => {
    const arr: { name: string; done: number }[] = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      arr.push({
        name: d.toLocaleDateString(undefined, { weekday: "short" }),
        done: state.completedDays[iso] ? 1 : 0,
      });
    }
    return arr;
  }, [state.completedDays]);

  const achievements = [
    { id: "first", label: "First Session", icon: Sparkles, unlocked: total >= 1 },
    { id: "streak3", label: "3-Day Streak", icon: Flame, unlocked: state.workoutStreak >= 3 },
    { id: "streak7", label: "7-Day Streak", icon: Flame, unlocked: state.workoutStreak >= 7 },
    { id: "ten", label: "10 Sessions", icon: Star, unlocked: total >= 10 },
    { id: "twentyfive", label: "25 Sessions", icon: Award, unlocked: total >= 25 },
    { id: "century", label: "100 Club", icon: Trophy, unlocked: total >= 100 },
  ];

  return (
    <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
      <div className="mb-6">
        <div className="text-[11px] font-black uppercase tracking-[0.25em] text-brand">
          Progress
        </div>
        <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
          Analytics &amp; Achievements
        </h1>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <Stat label="Streak" value={`${state.workoutStreak}d`} />
        <Stat label="Total Sessions" value={`${total}`} />
        <div className="col-span-2 sm:col-span-1">
          <Stat
            label="Last Day"
            value={state.lastLoggedDay ? (getRoutine(state.lastLoggedDay)?.title ?? "—") : "—"}
          />
        </div>
      </div>

      <div className="mt-6 glass-panel rounded-2xl border border-white/5 p-4 sm:rounded-3xl sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-black uppercase tracking-widest text-brand">
              Last 12 Weeks
            </div>
            <h3 className="text-lg font-black">Activity Heatmap</h3>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Less
            <span className="h-3 w-3 rounded bg-white/5" />
            <span className="h-3 w-3 rounded bg-brand/25" />
            <span className="h-3 w-3 rounded bg-brand/60" />
            <span className="h-3 w-3 rounded bg-brand" />
            More
          </div>
        </div>
        <div className="overflow-x-auto pb-2">
          <div className="grid w-max grid-flow-col grid-rows-7 gap-1.5">
            {days.map((d) => (
              <div
                key={d.date}
                title={`${d.date}${d.day ? ` — Day ${d.day}` : ""}`}
                className={cn(
                  "h-4 w-4 rounded-sm transition-all",
                  d.day ? "bg-brand" : "bg-white/5",
                )}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="glass-panel rounded-2xl border border-white/5 p-4 sm:rounded-3xl sm:p-6">
          <div className="mb-4">
            <div className="text-[11px] font-black uppercase tracking-widest text-brand">
              Last 7 Days
            </div>
            <h3 className="text-lg font-black">Session Consistency</h3>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={last7}>
                <XAxis
                  dataKey="name"
                  stroke="rgba(255,255,255,0.4)"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis hide domain={[0, 1]} />
                <Tooltip
                  contentStyle={{
                    background: "rgba(19,25,38,0.9)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 12,
                    color: "#fff",
                  }}
                  formatter={(v) => (v ? ["✓ Done", ""] : ["Rest", ""])}
                />
                <Bar dataKey="done" fill="var(--brand)" radius={[8, 8, 8, 8]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel rounded-2xl border border-white/5 p-4 sm:rounded-3xl sm:p-6">
          <div className="mb-4">
            <div className="text-[11px] font-black uppercase tracking-widest text-brand">
              Milestones
            </div>
            <h3 className="text-lg font-black">Achievements</h3>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {achievements.map((a, i) => {
              const Icon = a.icon;
              return (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className={cn(
                    "rounded-2xl border p-4 text-center transition-all",
                    a.unlocked
                      ? "border-brand/40 bg-brand/10 shadow-[0_0_25px_-10px_var(--brand)]"
                      : "border-white/5 bg-white/5 opacity-50",
                  )}
                >
                  <Icon
                    className={cn(
                      "mx-auto h-6 w-6",
                      a.unlocked ? "text-brand-glow" : "text-muted-foreground",
                    )}
                  />
                  <div className="mt-2 text-xs font-bold">{a.label}</div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass-panel rounded-2xl border border-white/5 p-5">
      <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 text-2xl font-black text-brand-glow">{value}</div>
    </div>
  );
}
