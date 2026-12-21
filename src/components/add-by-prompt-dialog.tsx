import { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  Loader2,
  RotateCcw,
  Sparkles,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  MASTER_WORKOUT_PROMPT,
  tryParseWorkoutPlanOutput,
  type ParsedDayPlan,
} from "@/lib/workout-prompt";
import { parseWorkoutApi } from "@/lib/api";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function AddByPromptDialog() {
  const { extras, setBulkCustomPlan, resetAllCustomDays, setViewingDay } = useStore();

  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showPromptText, setShowPromptText] = useState(false);
  const [pastedOutput, setPastedOutput] = useState("");
  const [parsing, setParsing] = useState(false);
  const [previewPlan, setPreviewPlan] = useState<Record<number, ParsedDayPlan> | null>(null);

  const hasCustomizations =
    Object.keys(extras.customRoutines ?? {}).length > 0 ||
    Object.keys(extras.customDayMeta ?? {}).length > 0;

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(MASTER_WORKOUT_PROMPT);
      setCopied(true);
      toast.success("Prompt copied!", {
        description: "Paste it into any AI, answer its questions, then paste the output below.",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy automatically — please expand and copy manually.");
      setShowPromptText(true);
    }
  };

  const handleParse = async () => {
    const text = pastedOutput.trim();
    if (!text) {
      toast.error("Paste the AI output first");
      return;
    }

    // Try fast deterministic JSON extraction first
    const direct = tryParseWorkoutPlanOutput(text);
    if (direct) {
      setPreviewPlan(direct);
      toast.success("Workout structure detected", {
        description: `Parsed ${Object.keys(direct).length} day(s). Review and apply below.`,
      });
      return;
    }

    // Fall back to Gemini AI parser for plain-text or non-standard AI outputs
    setParsing(true);
    try {
      const aiParsed = await parseWorkoutApi(text);
      setPreviewPlan(aiParsed);
      toast.success("AI parsed your workout plan", {
        description: `Structured ${Object.keys(aiParsed).length} day(s). Review and apply below.`,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not parse the pasted output");
    } finally {
      setParsing(false);
    }
  };

  const handleApplyPlan = () => {
    if (!previewPlan) return;
    setBulkCustomPlan(previewPlan);
    const firstActiveDay = Object.values(previewPlan).find((d) => d.exercises.length > 0)?.day ?? 1;
    setViewingDay(firstActiveDay);
    toast.success("Workout plan applied!", {
      description: "All days, exercise names, sets, and reps have been updated.",
    });
    setOpen(false);
    setPastedOutput("");
    setPreviewPlan(null);
  };

  const handleResetAll = () => {
    resetAllCustomDays();
    setPreviewPlan(null);
    toast.success("All workout days reset to defaults");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-brand/35 bg-brand/15 px-3 py-2.5 text-xs font-black uppercase tracking-wider text-brand-glow transition-all hover:bg-brand/25 sm:min-h-0 sm:w-auto sm:px-4">
          <Wand2 className="h-3.5 w-3.5 shrink-0" /> Add by Prompt
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[88dvh] w-[calc(100vw-1.25rem)] max-w-2xl overflow-y-auto overflow-x-hidden rounded-2xl border-white/10 bg-[#0d121d] p-4 text-foreground sm:p-6">
        <DialogHeader>
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.25em] text-brand">
            <Sparkles className="h-3.5 w-3.5" /> Prompt-to-Workout Builder
          </div>
          <DialogTitle className="text-xl font-black tracking-tight">
            Add Workout by Prompt
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Copy our structured prompt to any AI (ChatGPT, Claude, Gemini). It will ask your goals
            and schedule, then give you an output to paste right back here.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 space-y-5">
          {/* Step 1: Copy Prompt */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-black uppercase tracking-widest text-brand">
                  Step 1
                </div>
                <div className="text-sm font-bold">Copy the prompt &amp; send it to any AI</div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  The AI will ask how many days/week, which days, time per session, goal, and
                  equipment.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyPrompt}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black uppercase tracking-wider transition-all",
                  copied ? "bg-emerald-400 text-black" : "bg-brand text-black hover:brightness-110",
                )}
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <ClipboardCopy className="h-3.5 w-3.5" />
                )}
                {copied ? "Copied!" : "Copy Prompt"}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowPromptText((v) => !v)}
              className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground"
            >
              {showPromptText ? (
                <>
                  Hide prompt text <ChevronUp className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  View prompt text <ChevronDown className="h-3.5 w-3.5" />
                </>
              )}
            </button>

            {showPromptText && (
              <pre className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-black/50 p-3 font-mono text-[11px] leading-relaxed text-muted-foreground">
                {MASTER_WORKOUT_PROMPT}
              </pre>
            )}
          </div>

          {/* Step 2: Paste AI Output */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="text-[10px] font-black uppercase tracking-widest text-brand">
              Step 2
            </div>
            <label
              htmlFor="workout-paste-output"
              className="mt-0.5 block text-sm font-bold text-foreground"
            >
              Paste the AI output here
            </label>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Paste the JSON block (or even plain-text workout plan) your AI generated — TITAN will
              automatically adjust every day&apos;s exercises, sets, reps, and notes.
            </p>
            <textarea
              id="workout-paste-output"
              value={pastedOutput}
              onChange={(e) => {
                setPastedOutput(e.target.value);
                if (previewPlan) setPreviewPlan(null);
              }}
              placeholder='Paste the output from your AI here (e.g. {"days": [...]})...'
              className="mt-3 min-h-36 w-full rounded-xl border border-white/10 bg-black/40 p-3 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-brand/40 focus:outline-none"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              {hasCustomizations ? (
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset to default plan
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={handleParse}
                disabled={parsing || !pastedOutput.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-xs font-black uppercase tracking-wider text-black transition-all hover:brightness-110 disabled:opacity-50"
              >
                {parsing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {parsing ? "Parsing with AI..." : "Analyze Output"}
              </button>
            </div>
          </div>

          {/* Step 3: Preview & Apply */}
          {previewPlan && (
            <div className="rounded-2xl border border-brand/30 bg-brand/[0.06] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-black uppercase tracking-widest text-brand-glow">
                    Step 3 — Ready to Apply
                  </div>
                  <div className="text-sm font-bold">
                    {Object.keys(previewPlan).length}-Day Plan Preview
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleApplyPlan}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-xs font-black uppercase tracking-wider text-black shadow-[0_10px_40px_-10px_rgba(190,242,100,0.6)] hover:brightness-110"
                >
                  <Check className="h-4 w-4" /> Apply to Workout
                </button>
              </div>

              <div className="mt-3 max-h-60 space-y-2 overflow-y-auto pr-1">
                {Object.values(previewPlan)
                  .sort((a, b) => a.day - b.day)
                  .map((d) => (
                    <div
                      key={d.day}
                      className="rounded-xl border border-white/10 bg-black/40 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-bold text-foreground">
                          <span className="mr-2 text-[10px] font-black uppercase tracking-widest text-brand-glow">
                            Day {d.day} ({DAY_NAMES[d.day - 1] ?? ""})
                          </span>
                          {d.title}
                        </div>
                        <span className="shrink-0 text-[11px] font-semibold text-muted-foreground">
                          {d.exercises.length} exercise{d.exercises.length === 1 ? "" : "s"}
                        </span>
                      </div>
                      {d.exercises.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {d.exercises.map((ex, idx) => (
                            <span
                              key={idx}
                              className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-muted-foreground"
                            >
                              {ex.name} ·{" "}
                              <strong className="text-brand-glow">
                                {ex.sets}×{ex.reps}
                              </strong>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
