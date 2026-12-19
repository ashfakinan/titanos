import { AlertTriangle, Download, Upload, Volume2, VolumeX } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function SettingsPage() {
  const { extras, updateExtras, resetAll, exportData, importData } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [defTimer, setDefTimer] = useState(String(extras.timerDefault));

  const handleExport = () => {
    const blob = new Blob([exportData()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `titan-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Backup downloaded");
  };

  const handleImport = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const ok = importData(String(reader.result));
      if (ok) toast.success("Backup restored");
      else toast.error("Invalid backup file");
    };
    reader.readAsText(file);
  };

  return (
    <div className="mx-auto max-w-3xl px-3 py-5 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
      <div className="mb-6">
        <div className="text-[11px] font-black uppercase tracking-[0.25em] text-brand">
          Settings
        </div>
        <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">Preferences</h1>
      </div>

      <div className="space-y-4">
        <Card>
          <Row title="Sound" desc="Play a chime when the rest timer completes.">
            <button
              onClick={() => updateExtras({ soundOn: !extras.soundOn })}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all",
                extras.soundOn
                  ? "border-brand/40 bg-brand/15 text-brand-glow"
                  : "border-white/10 bg-white/5 text-muted-foreground",
              )}
            >
              {extras.soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              {extras.soundOn ? "On" : "Muted"}
            </button>
          </Row>

          <Row title="Units" desc="Choose measurement units used across trackers.">
            <div className="flex gap-1.5">
              {(["metric", "imperial"] as const).map((u) => (
                <button
                  key={u}
                  onClick={() => updateExtras({ units: u })}
                  className={cn(
                    "min-h-11 rounded-lg border px-3 py-2 text-xs font-bold uppercase tracking-wider sm:min-h-0 sm:py-1.5",
                    extras.units === u
                      ? "border-brand/40 bg-brand/15 text-brand-glow"
                      : "border-white/10 bg-white/5 text-muted-foreground",
                  )}
                >
                  {u}
                </button>
              ))}
            </div>
          </Row>

          <Row title="Default rest interval" desc="Length used by the rest timer.">
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={defTimer}
                onChange={(e) => setDefTimer(e.target.value)}
                onBlur={() => {
                  const v = parseInt(defTimer);
                  if (isFinite(v) && v > 0) updateExtras({ timerDefault: v });
                }}
                className="min-h-11 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm focus:border-brand/40 focus:outline-none sm:min-h-0 sm:w-20 sm:py-1.5"
              />
              <span className="text-xs text-muted-foreground">seconds</span>
            </div>
          </Row>

          <Row title="Hydration goal" desc="Daily target in 250ml cups.">
            <input
              type="number"
              value={extras.hydrationGoal}
              onChange={(e) =>
                updateExtras({ hydrationGoal: Math.max(1, parseInt(e.target.value) || 1) })
              }
              className="min-h-11 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm focus:border-brand/40 focus:outline-none sm:min-h-0 sm:w-20 sm:py-1.5"
            />
          </Row>
        </Card>

        <Card>
          <Row title="Backup" desc="Export your entire progress as JSON.">
            <button
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-wider hover:text-brand-glow"
            >
              <Download className="h-4 w-4" /> Export
            </button>
          </Row>
          <Row title="Restore" desc="Load a backup JSON file, replacing current progress.">
            <>
              <input
                type="file"
                accept="application/json"
                ref={fileRef}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImport(f);
                  if (fileRef.current) fileRef.current.value = "";
                }}
                className="hidden"
              />
              <button
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-wider hover:text-brand-glow"
              >
                <Upload className="h-4 w-4" /> Restore
              </button>
            </>
          </Row>
        </Card>

        <Card>
          <Row title="Danger zone" desc="Wipe every tracked set, streak, and note.">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-red-300 hover:bg-red-500 hover:text-black">
                  <AlertTriangle className="h-4 w-4" /> Reset progress
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset all progress?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This clears your streak, completed days, notes, weight log, meals and hydration.
                    This cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      resetAll();
                      toast.success("Everything cleared");
                    }}
                    className="bg-red-500 text-black hover:bg-red-400"
                  >
                    Reset everything
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </Row>
        </Card>
      </div>
    </div>
  );
}

function Card({ children }: { children: ReactNode }) {
  return (
    <div className="glass-panel divide-y divide-white/5 rounded-3xl border border-white/5">
      {children}
    </div>
  );
}

function Row({ title, desc, children }: { title: string; desc: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 p-5">
      <div className="min-w-0">
        <div className="text-sm font-bold">{title}</div>
        <div className="text-xs text-muted-foreground">{desc}</div>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}
