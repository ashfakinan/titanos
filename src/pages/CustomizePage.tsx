import { motion, AnimatePresence } from "framer-motion";
import { Plus, RotateCcw, Save, SlidersHorizontal, Trash2, GripVertical } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { gymRoutines, getRoutine, type Exercise, type MuscleId } from "@/data/routines";
import { MuscleMap } from "@/components/muscle-map";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

function emptyExercise(): Exercise {
  return { name: "New Exercise", sets: 3, reps: "10 reps", note: "" };
}

const MUSCLE_OPTIONS: { id: MuscleId; label: string }[] = [
  { id: "chest", label: "Chest" },
  { id: "core", label: "Core" },
  { id: "arms-left", label: "Left arm" },
  { id: "arms-right", label: "Right arm" },
  { id: "legs-left", label: "Left leg" },
  { id: "legs-right", label: "Right leg" },
];

export function CustomizePage() {
  const {
    getEffectiveExercises,
    setCustomExercises,
    resetCustomDay,
    isDayCustomized,
    getDayMeta,
    setDayMeta,
    getEffectiveRoutine,
  } = useStore();
  const [day, setDay] = useState<number>(1);
  const [draft, setDraft] = useState<Exercise[]>([]);
  const [title, setTitle] = useState("");
  const [focus, setFocus] = useState("");
  const [muscles, setMuscles] = useState<MuscleId[]>([]);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setDraft(getEffectiveExercises(day).map((e) => ({ ...e })));
    const meta = getDayMeta(day);
    setTitle(meta.title);
    setFocus(meta.focus);
    setMuscles([...meta.muscles]);
    setDirty(false);
  }, [day, getEffectiveExercises, getDayMeta]);

  const base = useMemo(() => getRoutine(day), [day]);
  const customized = isDayCustomized(day);

  const update = (i: number, patch: Partial<Exercise>) => {
    setDraft((d) => d.map((ex, idx) => (idx === i ? { ...ex, ...patch } : ex)));
    setDirty(true);
  };
  const remove = (i: number) => {
    setDraft((d) => d.filter((_, idx) => idx !== i));
    setDirty(true);
  };
  const add = () => {
    setDraft((d) => [...d, emptyExercise()]);
    setDirty(true);
  };
  const move = (i: number, dir: -1 | 1) => {
    setDraft((d) => {
      const j = i + dir;
      if (j < 0 || j >= d.length) return d;
      const copy = [...d];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });
    setDirty(true);
  };

  const toggleMuscle = (id: MuscleId) => {
    setMuscles((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
    setDirty(true);
  };

  const save = () => {
    const cleaned = draft.map((e) => ({
      name: e.name.trim() || "Untitled",
      sets: Math.max(1, Math.min(20, Math.floor(Number(e.sets) || 1))),
      reps: e.reps.trim() || "10 reps",
      note: e.note.trim(),
    }));
    if (!cleaned.length) {
      toast.error("Add at least one exercise before saving");
      return;
    }
    setCustomExercises(day, cleaned);
    setDayMeta(day, {
      title: title.trim() || getRoutine(day)?.title,
      focus: focus.trim() || getRoutine(day)?.focus,
      muscles,
    });
    setDraft(cleaned);
    setDirty(false);
    toast.success(`Day ${day} saved`, {
      description: `${cleaned.length} exercises · ${muscles.length} muscle groups mapped.`,
    });
  };

  const resetToDefault = () => {
    resetCustomDay(day);
    const b = getRoutine(day);
    setDraft((b?.exercises ?? []).map((e) => ({ ...e })));
    setTitle(b?.title ?? "");
    setFocus(b?.focus ?? "");
    setMuscles([...(b?.muscles ?? [])]);
    setDirty(false);
    toast.success(`Day ${day} reset to default plan`);
  };

  return (
    <div className="mx-auto max-w-5xl px-3 py-5 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <div className="text-[11px] font-black uppercase tracking-[0.25em] text-brand">
            Customize
          </div>
          <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
            Shape your weekly plan
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Defaults stay as they are — edit any day to make it yours. Add or remove exercises,
            adjust sets and reps, and your workout page will follow the new plan.
          </p>
        </div>
        <div className="hidden h-11 w-11 items-center justify-center rounded-xl bg-brand/20 text-brand-glow shadow-[0_0_18px_rgba(190,242,100,0.35)] sm:flex">
          <SlidersHorizontal className="h-5 w-5" />
        </div>
      </div>

      <div className="mb-6 flex snap-x snap-mandatory gap-2 overflow-x-auto pb-2">
        {gymRoutines.map((r) => {
          const isActive = r.day === day;
          const isCustom = isDayCustomized(r.day);
          const eff = getEffectiveRoutine(r.day);
          return (
            <button
              key={r.day}
              onClick={() => setDay(r.day)}
              className={cn(
                "snap-start min-h-14 min-w-[130px] rounded-2xl border px-4 py-3 text-left transition-all sm:min-w-[140px]",
                isActive
                  ? "border-brand/40 bg-brand/15 shadow-[0_0_25px_-5px_var(--brand)]"
                  : "border-white/5 bg-white/5 hover:border-brand/20",
              )}
            >
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    "text-[10px] font-black uppercase tracking-widest",
                    isActive ? "text-brand-glow" : "text-muted-foreground",
                  )}
                >
                  Day {r.day}
                </span>
                {isCustom && (
                  <span className="rounded-md bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-amber-300">
                    Custom
                  </span>
                )}
              </div>
              <div className="mt-1 text-sm font-bold">{eff.title}</div>
            </button>
          );
        })}
      </div>

      <div className="glass-panel rounded-2xl border border-white/5 p-4 sm:rounded-3xl sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-black uppercase tracking-widest text-brand">
              {focus || base?.focus}
            </div>
            <h2 className="mt-1 text-xl font-black">
              Day {day} — {title || base?.title}
            </h2>
            <div className="mt-1 text-xs text-muted-foreground">
              {customized
                ? "You're editing your customized plan."
                : "Editing the default plan — save to make it yours."}
            </div>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <button
              onClick={resetToDefault}
              disabled={!customized && !dirty}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] font-bold uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40 sm:min-h-0 sm:flex-none"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
            <button
              onClick={save}
              disabled={!dirty}
              className={cn(
                "inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-[11px] font-black uppercase tracking-widest transition-all sm:min-h-0 sm:flex-none",
                dirty
                  ? "bg-brand text-black shadow-[0_10px_40px_-10px_rgba(190,242,100,0.6)] hover:brightness-110"
                  : "bg-white/5 text-muted-foreground",
              )}
            >
              <Save className="h-3.5 w-3.5" /> Save changes
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_220px]">
          <div className="space-y-3 rounded-2xl border border-white/5 bg-black/30 p-4">
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                Day name
              </label>
              <input
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setDirty(true);
                }}
                placeholder="e.g. Push + Core"
                className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm font-bold text-foreground focus:border-brand/40 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                Focus line
              </label>
              <input
                value={focus}
                onChange={(e) => {
                  setFocus(e.target.value);
                  setDirty(true);
                }}
                placeholder="e.g. Push Focus • Upper Body Structure"
                className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-muted-foreground focus:border-brand/40 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                Muscle map targets
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {MUSCLE_OPTIONS.map((m) => {
                  const on = muscles.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      onClick={() => toggleMuscle(m.id)}
                      aria-pressed={on}
                      className={cn(
                        "min-h-11 rounded-lg border px-3 py-2 text-[11px] font-bold uppercase tracking-widest transition-all sm:min-h-0 sm:py-1.5",
                        on
                          ? "border-brand/40 bg-brand/15 text-brand-glow"
                          : "border-white/10 bg-white/5 text-muted-foreground hover:border-brand/20 hover:text-foreground",
                      )}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="flex flex-col items-center justify-center rounded-2xl border border-white/5 bg-black/30 p-4">
            <MuscleMap active={muscles} className="h-44" />
            <div className="mt-2 text-center text-[10px] uppercase tracking-widest text-muted-foreground">
              {muscles.length ? `${muscles.length} groups active` : "Recovery day"}
            </div>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <AnimatePresence initial={false}>
            {draft.map((ex, i) => (
              <motion.div
                key={i}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="rounded-2xl border border-white/5 bg-black/30 p-3 sm:p-4"
              >
                <div className="flex items-start gap-2 sm:gap-3">
                  <div className="flex shrink-0 flex-col items-center gap-1 pt-1 text-muted-foreground">
                    <button
                      onClick={() => move(i, -1)}
                      disabled={i === 0}
                      className="rounded-md p-1 hover:bg-white/5 hover:text-foreground disabled:opacity-30"
                      title="Move up"
                    >
                      ▲
                    </button>
                    <GripVertical className="h-3.5 w-3.5 opacity-40" />
                    <button
                      onClick={() => move(i, 1)}
                      disabled={i === draft.length - 1}
                      className="rounded-md p-1 hover:bg-white/5 hover:text-foreground disabled:opacity-30"
                      title="Move down"
                    >
                      ▼
                    </button>
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <span className="shrink-0 rounded-md bg-brand/15 px-1.5 py-0.5 text-[10px] font-black tracking-wider text-brand-glow">
                        #{i + 1}
                      </span>
                      <input
                        value={ex.name}
                        onChange={(e) => update(i, { name: e.target.value })}
                        placeholder="Exercise name"
                        className="min-h-11 min-w-0 flex-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-2 text-sm font-bold text-foreground focus:border-brand/40 focus:outline-none sm:min-h-0 sm:px-3 sm:py-1.5"
                      />
                      <button
                        onClick={() => remove(i)}
                        className="shrink-0 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-red-500/10 hover:text-red-300"
                        title="Remove exercise"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-[100px_1fr]">
                      <div>
                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                          Sets
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={ex.sets}
                          onChange={(e) => update(i, { sets: Number(e.target.value) })}
                          className="mt-1 min-h-11 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm font-bold text-brand-glow focus:border-brand/40 focus:outline-none sm:min-h-0 sm:py-1.5"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                          Reps / duration
                        </label>
                        <input
                          value={ex.reps}
                          onChange={(e) => update(i, { reps: e.target.value })}
                          placeholder="e.g. 10 reps · 30 sec · 12 per side"
                          className="mt-1 min-h-11 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-foreground focus:border-brand/40 focus:outline-none sm:min-h-0 sm:py-1.5"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                        Cue / note
                      </label>
                      <input
                        value={ex.note}
                        onChange={(e) => update(i, { note: e.target.value })}
                        placeholder="Form cue or reminder"
                        className="mt-1 min-h-11 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-muted-foreground focus:border-brand/40 focus:outline-none sm:min-h-0 sm:py-1.5"
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {draft.length === 0 && (
            <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center text-sm text-muted-foreground">
              No exercises yet — add one to build this day.
            </div>
          )}
        </div>

        <button
          onClick={add}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-4 py-3 text-xs font-black uppercase tracking-widest text-muted-foreground transition-colors hover:border-brand/40 hover:text-brand-glow"
        >
          <Plus className="h-4 w-4" /> Add exercise
        </button>
      </div>
    </div>
  );
}
