import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Pause, Play, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { playChime } from "@/lib/audio";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const PRESETS = [30, 60, 90, 120, 180];

let restTriggerRef: ((seconds?: number) => void) | null = null;
export function triggerRestTimer(seconds?: number) {
  restTriggerRef?.(seconds);
}

export function RestTimer() {
  const { extras, updateExtras } = useStore();
  const [total, setTotal] = useState(extras.timerDefault || 60);
  const [left, setLeft] = useState(extras.timerDefault || 60);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setTotal(extras.timerDefault);
    setLeft(extras.timerDefault);
  }, [extras.timerDefault]);

  const stop = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = null;
    setRunning(false);
  }, []);

  const start = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setRunning(true);
    intervalRef.current = setInterval(() => {
      setLeft((l) => {
        if (l <= 1) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          intervalRef.current = null;
          setRunning(false);
          if (extras.soundOn) playChime();
          toast.success("Rest complete", { description: "Back to your next set!" });
          return total;
        }
        return l - 1;
      });
    }, 1000);
  }, [total, extras.soundOn]);

  const reset = useCallback(() => {
    stop();
    setLeft(total);
  }, [stop, total]);

  const setPreset = useCallback(
    (s: number) => {
      stop();
      setTotal(s);
      setLeft(s);
      updateExtras({ timerDefault: s });
    },
    [stop, updateExtras],
  );

  useEffect(() => {
    restTriggerRef = (seconds?: number) => {
      const t = seconds ?? total;
      stop();
      setTotal(t);
      setLeft(t);
      // small microtask delay to start
      requestAnimationFrame(() => start());
    };
    return () => {
      restTriggerRef = null;
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total, extras.soundOn]);

  const r = 44;
  const c = 2 * Math.PI * r;
  const pct = left / total;
  const offset = c - pct * c;

  return (
    <div className="glass-panel rounded-2xl border border-white/5 p-4 sm:rounded-3xl sm:p-5">
      <div className="flex flex-col items-center gap-4 min-[400px]:flex-row">
        <div className="relative shrink-0">
          <svg width={104} height={104} className="-rotate-90">
            <circle
              cx={52}
              cy={52}
              r={r}
              stroke="rgba(255,255,255,0.08)"
              strokeWidth={6}
              fill="none"
            />
            <motion.circle
              cx={52}
              cy={52}
              r={r}
              stroke="var(--brand)"
              strokeWidth={6}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={c}
              animate={{ strokeDashoffset: offset }}
              transition={{ duration: 0.4 }}
              style={{ filter: "drop-shadow(0 0 8px var(--brand))" }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-xl font-black tracking-tight text-brand-glow">{left}s</span>
          </div>
        </div>
        <div className="w-full min-w-0 flex-1 text-center min-[400px]:text-left">
          <div className="mb-1 text-xs font-bold uppercase tracking-widest text-muted-foreground">
            Rest Timer
          </div>
          <div className="mb-3 truncate text-sm text-foreground/80">
            {running ? "Recovering…" : "Ready when you are"}
          </div>
          <div className="flex flex-wrap justify-center gap-1.5 min-[400px]:justify-start">
            {PRESETS.map((p) => (
              <button
                key={p}
                onClick={() => setPreset(p)}
                className={cn(
                  "min-h-10 min-w-10 rounded-lg border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider transition-all sm:min-h-0 sm:min-w-0",
                  total === p
                    ? "border-brand/40 bg-brand/20 text-brand-glow"
                    : "border-white/10 bg-white/5 text-muted-foreground hover:text-foreground",
                )}
              >
                {p}s
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <button
          onClick={() => (running ? stop() : start())}
          className={cn(
            "flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider transition-all",
            running
              ? "bg-red-500/15 text-red-300 hover:bg-red-500 hover:text-black"
              : "bg-brand/15 text-brand-glow hover:bg-brand hover:text-black",
          )}
        >
          {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {running ? "Pause" : "Start"}
        </button>
        <button
          onClick={reset}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-muted-foreground transition-all hover:text-foreground"
        >
          <RotateCcw className="h-4 w-4" /> Reset
        </button>
      </div>
    </div>
  );
}
