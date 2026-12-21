import { useState } from "react";
import { Check, Download, FileSpreadsheet, FileJson } from "lucide-react";
import { toast } from "sonner";
import {
  ALL_EXPORT_SECTIONS,
  buildBodyMetricsCsv,
  buildMealsCsv,
  buildSelectiveJsonExport,
  buildWorkoutsCsv,
  downloadTextFile,
  type ExportSections,
} from "@/lib/export-utils";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const SECTION_LABELS: { key: keyof ExportSections; label: string; desc: string }[] = [
  { key: "workouts", label: "Workouts & Logs", desc: "Sessions, completed sets, streaks & notes" },
  { key: "customPlans", label: "Custom Plans", desc: "Edited routines & AI-generated splits" },
  { key: "nutrition", label: "Calories & Meals", desc: "Calorie profile & saved meal logs" },
  {
    key: "bodyMetrics",
    label: "Body & Hydration",
    desc: "Weight entries, height & hydration cups",
  },
  { key: "preferences", label: "Preferences", desc: "Units, sound & timer defaults" },
];

export function ExportPanel() {
  const { state, extras } = useStore();
  const [sections, setSections] = useState<ExportSections>(ALL_EXPORT_SECTIONS);

  const today = new Date().toISOString().slice(0, 10);
  const selectedCount = Object.values(sections).filter(Boolean).length;

  const toggle = (key: keyof ExportSections) => {
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleJsonExport = () => {
    if (selectedCount === 0) {
      toast.error("Select at least one data category to export");
      return;
    }
    const content = buildSelectiveJsonExport(state, extras, sections);
    const suffix = selectedCount === 5 ? "full" : "custom";
    downloadTextFile(`titan-${suffix}-backup-${today}.json`, content, "application/json");
    toast.success(
      selectedCount === 5 ? "Full JSON backup downloaded" : "Custom JSON export downloaded",
    );
  };

  const handleCsvExport = (kind: "workouts" | "meals" | "metrics") => {
    if (kind === "workouts") {
      downloadTextFile(`titan-workouts-${today}.csv`, buildWorkoutsCsv(state, extras), "text/csv");
      toast.success("Workouts CSV downloaded");
    } else if (kind === "meals") {
      downloadTextFile(`titan-calories-${today}.csv`, buildMealsCsv(extras), "text/csv");
      toast.success("Calories & meals CSV downloaded");
    } else {
      downloadTextFile(`titan-body-metrics-${today}.csv`, buildBodyMetricsCsv(extras), "text/csv");
      toast.success("Body metrics CSV downloaded");
    }
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <div>
        <div className="text-sm font-bold">Custom JSON Export</div>
        <div className="text-xs text-muted-foreground">
          Choose which sections to include. Select all 5 for a full restore-compatible backup.
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {SECTION_LABELS.map((item) => {
            const active = sections[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => toggle(item.key)}
                className={cn(
                  "flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all",
                  active
                    ? "border-brand/40 bg-brand/10 text-foreground"
                    : "border-white/10 bg-white/[0.02] text-muted-foreground hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                    active ? "border-brand bg-brand text-black" : "border-white/20",
                  )}
                >
                  {active && <Check className="h-3 w-3" />}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold">{item.label}</div>
                  <div className="text-[11px] opacity-75">{item.desc}</div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() =>
              setSections(
                selectedCount === 5
                  ? {
                      workouts: false,
                      customPlans: false,
                      nutrition: false,
                      bodyMetrics: false,
                      preferences: false,
                    }
                  : ALL_EXPORT_SECTIONS,
              )
            }
            className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground"
          >
            {selectedCount === 5 ? "Deselect all" : "Select all"}
          </button>
          <button
            type="button"
            onClick={handleJsonExport}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-black uppercase tracking-wider text-black hover:brightness-110 sm:w-auto"
          >
            <FileJson className="h-4 w-4" />
            Export {selectedCount === 5 ? "Full Backup" : `${selectedCount} Selected`} (JSON)
          </button>
        </div>
      </div>

      <div className="border-t border-white/5 pt-4">
        <div className="text-sm font-bold">Spreadsheet Reports (CSV)</div>
        <div className="text-xs text-muted-foreground">
          Download clean tables ready for Excel or Google Sheets.
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => handleCsvExport("workouts")}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold uppercase tracking-wider hover:border-brand/30 hover:text-brand-glow"
          >
            <FileSpreadsheet className="h-4 w-4" /> Workouts CSV
          </button>
          <button
            type="button"
            onClick={() => handleCsvExport("meals")}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold uppercase tracking-wider hover:border-brand/30 hover:text-brand-glow"
          >
            <FileSpreadsheet className="h-4 w-4" /> Calories CSV
          </button>
          <button
            type="button"
            onClick={() => handleCsvExport("metrics")}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold uppercase tracking-wider hover:border-brand/30 hover:text-brand-glow"
          >
            <Download className="h-4 w-4" /> Body Metrics CSV
          </button>
        </div>
      </div>
    </div>
  );
}
