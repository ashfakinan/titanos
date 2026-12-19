import { Link, useLocation } from "react-router";
import {
  Activity,
  Brain,
  Dumbbell,
  Flame,
  Home,
  Library,
  Settings,
  SlidersHorizontal,
  Utensils,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";

const nav = [
  { to: "/", label: "Dashboard", icon: Home },
  { to: "/workout", label: "Workout", icon: Dumbbell },
  { to: "/coach", label: "AI Coach", icon: Brain },
  { to: "/calories", label: "Calories", icon: Utensils },
  { to: "/customize", label: "Customize", icon: SlidersHorizontal },
  { to: "/library", label: "Library", icon: Library },
  { to: "/progress", label: "Progress", icon: Activity },
  { to: "/tools", label: "Tools", icon: Wrench },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

export function AppSidebar() {
  const { pathname } = useLocation();
  const { state } = useStore();

  return (
    <aside className="hidden w-64 shrink-0 border-r border-white/5 bg-black/30 backdrop-blur-xl lg:flex lg:flex-col">
      <div className="flex items-center gap-2 border-b border-white/5 px-6 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand/20 text-brand-glow shadow-[0_0_18px_rgba(190,242,100,0.35)]">
          <Flame className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-black tracking-widest text-foreground">TITAN</div>
          <div className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
            Training OS
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {nav.map(({ to, label, icon: Icon }) => {
          const active = pathname === to;
          return (
            <Link
              key={to}
              to={to}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all",
                active
                  ? "bg-brand/15 text-brand-glow shadow-[inset_0_0_0_1px_var(--brand)/25%]"
                  : "text-muted-foreground hover:bg-white/5 hover:text-foreground",
              )}
            >
              {active && (
                <span className="absolute inset-y-2 left-0 w-0.5 rounded-r bg-brand shadow-[0_0_8px_var(--brand)]" />
              )}
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/5 p-4">
        <div className="glass-panel rounded-2xl border border-white/5 p-4">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            <Flame className="h-3.5 w-3.5 text-brand-glow" /> Streak
          </div>
          <div className="mt-1 text-2xl font-black text-brand-glow">
            {state.workoutStreak}{" "}
            <span className="text-xs font-semibold text-muted-foreground">
              day{state.workoutStreak === 1 ? "" : "s"}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function MobileNav() {
  const { pathname } = useLocation();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/5 bg-black/70 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      <div className="mx-auto grid max-w-2xl grid-cols-5 gap-1 px-2 py-1.5 sm:flex sm:items-center sm:justify-around">
        {nav.map(({ to, label, icon: Icon }) => {
          const active = pathname === to;
          return (
            <Link
              key={to}
              to={to}
              className={cn(
                "flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1.5 text-[10px] font-bold uppercase tracking-wider transition-colors sm:min-w-11 sm:flex-1 sm:px-2",
                active ? "text-brand-glow" : "text-muted-foreground",
              )}
            >
              <Icon className={cn("h-5 w-5", active && "drop-shadow-[0_0_6px_var(--brand)]")} />
              <span className="truncate">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
