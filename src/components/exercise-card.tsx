import { motion } from "framer-motion";
import { Check } from "lucide-react";
import type { Exercise } from "@/data/routines";
import { cn } from "@/lib/utils";

interface Props {
  exercise: Exercise;
  index: number;
  dayNum: number;
  setStatus: Record<string, boolean>;
  onToggleSet: (setIdx: number) => void;
}

export function ExerciseCard({ exercise, index, dayNum, setStatus, onToggleSet }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.04 }}
      className="glass-panel group rounded-2xl border border-white/5 p-4 transition-colors hover:border-brand/25"
    >
      <div className="flex items-start justify-between gap-3 sm:gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <span className="mt-0.5 shrink-0 rounded-md bg-brand/15 px-1.5 py-0.5 text-[10px] font-black tracking-wider text-brand-glow">
              #{index + 1}
            </span>
            <h3 className="break-words text-base font-bold leading-snug text-foreground">
              {exercise.name}
            </h3>
          </div>
          {exercise.note && (
            <p className="mt-1 break-words text-xs text-muted-foreground">{exercise.note}</p>
          )}
        </div>
        <div className="shrink-0 text-right">
          <div className="text-xs font-bold uppercase tracking-wider text-brand-glow">
            {exercise.reps}
          </div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
            {exercise.sets} sets
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {Array.from({ length: exercise.sets }).map((_, s) => {
          const key = `day${dayNum}_ex${index}_set${s}`;
          const done = !!setStatus[key];
          return (
            <button
              key={s}
              onClick={() => onToggleSet(s)}
              className={cn(
                "flex h-11 min-w-11 items-center sm:h-9 sm:min-w-9 justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-all",
                done
                  ? "border-brand/30 bg-brand/15 text-brand-glow"
                  : "border-white/10 bg-white/5 text-muted-foreground hover:border-brand/20 hover:text-foreground",
              )}
              aria-pressed={done}
            >
              {done ? <Check className="h-3.5 w-3.5" /> : <span>{s + 1}</span>}
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
