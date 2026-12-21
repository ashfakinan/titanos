import { Check, Cloud, CloudOff, Flame, Loader2, LogIn, LogOut, RefreshCw } from "lucide-react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function SidebarAccountCard() {
  const { user, authReady, authBusy, syncStatus, signInWithGoogle, signOutGoogle, syncNow } =
    useStore();

  if (!authReady) {
    return (
      <div className="glass-panel rounded-2xl border border-white/5 p-3.5 text-xs text-muted-foreground">
        Checking account…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="glass-panel rounded-2xl border border-white/5 p-3.5">
        <div className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
          Cloud Backup
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          Sign in with Google to save progress across devices.
        </p>
        <button
          onClick={signInWithGoogle}
          disabled={authBusy}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-3 py-2 text-xs font-black uppercase tracking-wider text-black transition-all hover:brightness-110 disabled:opacity-60"
        >
          {authBusy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LogIn className="h-3.5 w-3.5" />
          )}
          Google Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-2xl border border-white/5 p-3.5">
      <div className="flex items-center gap-2.5">
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt={user.displayName || "Profile"}
            referrerPolicy="no-referrer"
            className="h-8 w-8 shrink-0 rounded-full border border-brand/30 object-cover"
          />
        ) : (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand/20 text-xs font-black text-brand-glow">
            {(user.displayName || user.email || "U")[0].toUpperCase()}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs font-bold text-foreground">
            {user.displayName || "Athlete"}
          </div>
          <div className="truncate text-[10px] text-muted-foreground">{user.email}</div>
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
        <span
          className={cn(
            "inline-flex items-center gap-1",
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
            ? "Syncing…"
            : syncStatus === "error"
              ? "Sync retry"
              : "Cloud synced"}
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={syncNow}
            disabled={syncStatus === "syncing"}
            title="Sync now"
            className="rounded-md p-1 text-muted-foreground hover:bg-white/5 hover:text-foreground"
          >
            <RefreshCw className={cn("h-3 w-3", syncStatus === "syncing" && "animate-spin")} />
          </button>
          <button
            onClick={signOutGoogle}
            disabled={authBusy}
            title="Sign out"
            className="rounded-md p-1 text-muted-foreground hover:bg-white/5 hover:text-red-300"
          >
            <LogOut className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function MobileTopHeader() {
  const { state, user, authReady, authBusy, syncStatus, signInWithGoogle, signOutGoogle } =
    useStore();

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-white/5 bg-black/75 px-3 py-2.5 backdrop-blur-xl lg:hidden">
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand/20 text-brand-glow shadow-[0_0_14px_rgba(190,242,100,0.3)]">
          <Flame className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-black tracking-widest text-foreground">TITAN</div>
          <div className="text-[10px] font-semibold text-brand-glow">
            {state.workoutStreak}d streak
          </div>
        </div>
      </div>

      {authReady &&
        (user ? (
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex min-w-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/5 py-1 pl-1 pr-2.5">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || "Profile"}
                  referrerPolicy="no-referrer"
                  className="h-6 w-6 shrink-0 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand/20 text-[10px] font-black text-brand-glow">
                  {(user.displayName || user.email || "U")[0].toUpperCase()}
                </div>
              )}
              <span className="max-w-[90px] truncate text-[11px] font-bold text-foreground">
                {user.displayName?.split(" ")[0] || "Account"}
              </span>
              {syncStatus === "syncing" ? (
                <Loader2 className="h-3 w-3 shrink-0 animate-spin text-brand-glow" />
              ) : syncStatus === "synced" ? (
                <Cloud className="h-3 w-3 shrink-0 text-brand-glow" />
              ) : null}
            </div>
            <button
              onClick={signOutGoogle}
              disabled={authBusy}
              aria-label="Sign out"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-muted-foreground hover:text-red-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={signInWithGoogle}
            disabled={authBusy}
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl bg-brand px-3 py-1.5 text-[11px] font-black uppercase tracking-wider text-black hover:brightness-110 disabled:opacity-60"
          >
            {authBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LogIn className="h-3.5 w-3.5" />
            )}
            Sign In
          </button>
        ))}
    </header>
  );
}
