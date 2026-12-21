import {
  AlertTriangle,
  Check,
  Cloud,
  CloudOff,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  Upload,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { ExportPanel } from "@/components/export-panel";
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
  const {
    extras,
    user,
    authReady,
    authBusy,
    syncStatus,
    lastSyncedAt,
    signInWithGoogle,
    signOutGoogle,
    syncNow,
    updateExtras,
    resetAll,
    importData,
  } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [defTimer, setDefTimer] = useState(String(extras.timerDefault));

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
        <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
          Account, Export &amp; Preferences
        </h1>
      </div>

      <div className="space-y-4">
        <Card>
          <div className="p-4 sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="text-[10px] font-black uppercase tracking-widest text-brand">
                  Google Account &amp; Cloud Save
                </div>
                {!authReady ? (
                  <div className="mt-1 text-xs text-muted-foreground">Checking sign-in status…</div>
                ) : user ? (
                  <div className="mt-2 flex items-center gap-3">
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || "Profile"}
                        referrerPolicy="no-referrer"
                        className="h-10 w-10 shrink-0 rounded-full border border-brand/30 object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/20 text-sm font-black text-brand-glow">
                        {(user.displayName || user.email || "U")[0].toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-foreground">
                        {user.displayName || "Athlete"}
                      </div>
                      <div className="truncate text-xs text-muted-foreground">{user.email}</div>
                      <div
                        className={cn(
                          "mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider",
                          syncStatus === "synced"
                            ? "text-brand-glow"
                            : syncStatus === "error"
                              ? "text-red-300"
                              : "text-muted-foreground",
                        )}
                      >
                        {syncStatus === "syncing" ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : syncStatus === "error" ? (
                          <CloudOff className="h-3 w-3" />
                        ) : syncStatus === "synced" ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Cloud className="h-3 w-3" />
                        )}
                        {syncStatus === "syncing"
                          ? "Syncing to cloud…"
                          : syncStatus === "error"
                            ? "Sync error — retry"
                            : lastSyncedAt
                              ? `Synced ${new Date(lastSyncedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                              : "Cloud connected"}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Sign in with your Google account to save your workouts, custom plans, and
                    calories in the cloud and access them anywhere.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                {user ? (
                  <>
                    <button
                      onClick={syncNow}
                      disabled={syncStatus === "syncing"}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-wider hover:text-brand-glow disabled:opacity-60 sm:min-h-0 sm:flex-none"
                    >
                      <RefreshCw
                        className={cn("h-3.5 w-3.5", syncStatus === "syncing" && "animate-spin")}
                      />
                      Sync Now
                    </button>
                    <button
                      onClick={signOutGoogle}
                      disabled={authBusy}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-wider text-muted-foreground hover:border-red-500/30 hover:text-red-300 disabled:opacity-60 sm:min-h-0 sm:flex-none"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Sign Out
                    </button>
                  </>
                ) : (
                  <button
                    onClick={signInWithGoogle}
                    disabled={authBusy || !authReady}
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-xs font-black uppercase tracking-wider text-black transition-all hover:brightness-110 disabled:opacity-60 sm:w-auto"
                  >
                    {authBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <LogIn className="h-4 w-4" />
                    )}
                    Sign in with Google
                  </button>
                )}
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <Row title="Sound" desc="Play a chime when the rest timer completes.">
            <button
              onClick={() => updateExtras({ soundOn: !extras.soundOn })}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all sm:min-h-0",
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
                className="min-h-11 w-24 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm focus:border-brand/40 focus:outline-none sm:min-h-0 sm:w-20 sm:py-1.5"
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
              className="min-h-11 w-24 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm focus:border-brand/40 focus:outline-none sm:min-h-0 sm:w-20 sm:py-1.5"
            />
          </Row>
        </Card>

        <Card>
          <ExportPanel />
          <Row
            title="Restore from JSON"
            desc="Load a backup JSON file, merging or replacing progress."
          >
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
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-wider hover:text-brand-glow sm:min-h-0"
              >
                <Upload className="h-4 w-4" /> Restore JSON
              </button>
            </>
          </Row>
        </Card>

        <Card>
          <Row title="Danger zone" desc="Wipe every tracked set, streak, and note.">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-red-300 hover:bg-red-500 hover:text-black sm:min-h-0">
                  <AlertTriangle className="h-4 w-4" /> Reset progress
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent className="w-[calc(100vw-1.5rem)] max-w-md rounded-2xl">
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
    <div className="glass-panel divide-y divide-white/5 rounded-2xl border border-white/5 sm:rounded-3xl">
      {children}
    </div>
  );
}

function Row({ title, desc, children }: { title: string; desc: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-start justify-between gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
      <div className="min-w-0">
        <div className="text-sm font-bold">{title}</div>
        <div className="text-xs text-muted-foreground">{desc}</div>
      </div>
      <div className="w-full shrink-0 sm:w-auto">{children}</div>
    </div>
  );
}
