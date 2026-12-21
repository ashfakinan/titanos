import { motion } from "framer-motion";
import { Droplet, Minus, Plus, Scale, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function ToolsPage() {
  const { extras, addWeight, removeWeight, addHydration, updateExtras } = useStore();
  const [w, setW] = useState("");
  const [h, setH] = useState(extras.heightCm ? String(extras.heightCm) : "");
  const today = new Date().toISOString().slice(0, 10);
  const cups = extras.hydration[today] || 0;

  const latestWeight = extras.weightEntries.at(-1)?.kg;
  const bmi = useMemo(() => {
    if (!latestWeight || !extras.heightCm) return null;
    const m = extras.heightCm / 100;
    return latestWeight / (m * m);
  }, [latestWeight, extras.heightCm]);

  const bmiCategory = (b: number) => {
    if (b < 18.5) return { label: "Underweight", tone: "text-sky-300" };
    if (b < 25) return { label: "Healthy", tone: "text-brand-glow" };
    if (b < 30) return { label: "Overweight", tone: "text-amber-300" };
    return { label: "Obese", tone: "text-red-300" };
  };

  return (
    <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
      <div className="mb-6">
        <div className="text-[11px] font-black uppercase tracking-[0.25em] text-brand">Tools</div>
        <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
          Body Metrics &amp; Hydration
        </h1>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel rounded-2xl border border-white/5 p-4 sm:rounded-3xl sm:p-6"
        >
          <div className="mb-4 flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-brand">
            <Scale className="h-4 w-4" /> Weight Tracker
          </div>
          <div className="flex gap-2">
            <input
              type="number"
              step="0.1"
              value={w}
              onChange={(e) => setW(e.target.value)}
              placeholder="Weight (kg)"
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm focus:border-brand/40 focus:outline-none"
            />
            <button
              onClick={() => {
                const val = parseFloat(w);
                if (!isFinite(val) || val <= 0) return toast.error("Enter a valid weight");
                addWeight(val);
                setW("");
                toast.success("Weight logged");
              }}
              className="shrink-0 rounded-xl bg-brand px-4 py-2.5 text-xs font-black uppercase tracking-widest text-black hover:brightness-110"
            >
              Log
            </button>
          </div>

          {extras.weightEntries.length > 0 ? (
            <>
              <div className="mt-4 h-40">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={extras.weightEntries.slice(-30)}>
                    <XAxis dataKey="date" hide />
                    <YAxis
                      domain={["auto", "auto"]}
                      stroke="rgba(255,255,255,0.4)"
                      fontSize={11}
                      width={30}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "rgba(19,25,38,0.9)",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: 12,
                        color: "#fff",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="kg"
                      stroke="var(--brand)"
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: "var(--brand)" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 max-h-40 space-y-1 overflow-y-auto pr-1">
                {[...extras.weightEntries].reverse().map((e) => (
                  <div
                    key={e.date}
                    className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-1.5 text-xs"
                  >
                    <span className="text-muted-foreground">{e.date}</span>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-brand-glow">{e.kg} kg</span>
                      <button
                        onClick={() => removeWeight(e.date)}
                        className="text-muted-foreground hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              No entries yet. Log your first weigh-in.
            </p>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel rounded-2xl border border-white/5 p-4 sm:rounded-3xl sm:p-6"
        >
          <div className="mb-4 flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-brand">
            <Scale className="h-4 w-4" /> BMI Calculator
          </div>
          <div className="flex gap-2">
            <input
              type="number"
              value={h}
              onChange={(e) => {
                setH(e.target.value);
                const val = parseFloat(e.target.value);
                if (isFinite(val) && val > 0) updateExtras({ heightCm: val });
              }}
              placeholder="Height (cm)"
              className="flex-1 rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm focus:border-brand/40 focus:outline-none"
            />
          </div>
          <div className="mt-6 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                Current BMI
              </div>
              <div className="mt-1 text-5xl font-black text-brand-glow">
                {bmi ? bmi.toFixed(1) : "—"}
              </div>
              {bmi && (
                <div
                  className={cn(
                    "mt-1 text-xs font-bold uppercase tracking-wider",
                    bmiCategory(bmi).tone,
                  )}
                >
                  {bmiCategory(bmi).label}
                </div>
              )}
            </div>
            <div className="text-right text-xs text-muted-foreground">
              <div>Latest weight</div>
              <div className="font-bold text-brand-glow">
                {latestWeight ? `${latestWeight} kg` : "—"}
              </div>
              <div className="mt-2">Height</div>
              <div className="font-bold text-brand-glow">
                {extras.heightCm ? `${extras.heightCm} cm` : "—"}
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel rounded-2xl border border-white/5 p-4 sm:rounded-3xl sm:p-6 lg:col-span-2"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-brand">
                <Droplet className="h-4 w-4" /> Hydration
              </div>
              <h3 className="mt-1 text-xl font-black">
                {cups} of {extras.hydrationGoal} cups
              </h3>
              <p className="text-xs text-muted-foreground">Aim for 8 × 250ml cups per day</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => addHydration(-1)}
                className="rounded-xl border border-white/10 bg-white/5 p-2.5 hover:text-red-300"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                onClick={() => addHydration(1)}
                className="rounded-xl bg-brand p-2.5 text-black hover:brightness-110"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-8">
            {Array.from({ length: extras.hydrationGoal }).map((_, i) => (
              <div
                key={i}
                className={cn(
                  "h-12 rounded-xl border transition-all sm:h-16",
                  i < cups
                    ? "border-brand/40 bg-gradient-to-t from-brand/60 to-brand/20 shadow-[0_0_15px_-5px_var(--brand)]"
                    : "border-white/10 bg-white/5",
                )}
              />
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
