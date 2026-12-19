import { motion } from "framer-motion";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { tutorials, type Tutorial } from "@/data/tutorials";
import { cn } from "@/lib/utils";

const CATS = ["All", "Push", "Pull", "Legs", "Core"] as const;

export function LibraryPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<(typeof CATS)[number]>("All");

  const filtered = useMemo(() => {
    return tutorials.filter((t) => {
      if (cat !== "All" && t.category !== cat) return false;
      if (q.trim() && !t.name.toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
  }, [q, cat]);

  return (
    <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
      <div className="mb-6">
        <div className="text-[11px] font-black uppercase tracking-[0.25em] text-brand">Library</div>
        <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">Movement Tutorials</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Setup · Execution · Finish — quick cues per lift.
        </p>
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search exercises…"
            className="w-full rounded-2xl border border-white/10 bg-black/30 py-3 pl-11 pr-4 text-sm placeholder:text-muted-foreground focus:border-brand/40 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATS.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={cn(
                "rounded-xl border px-3 py-2 text-xs font-bold uppercase tracking-wider transition-all",
                c === cat
                  ? "border-brand/40 bg-brand/15 text-brand-glow"
                  : "border-white/10 bg-white/5 text-muted-foreground hover:text-foreground",
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((t, i) => (
          <TutorialCard key={t.name} t={t} i={i} />
        ))}
        {!filtered.length && (
          <div className="col-span-full rounded-2xl border border-white/5 bg-white/5 p-8 text-center text-sm text-muted-foreground">
            No exercises match your search.
          </div>
        )}
      </div>
    </div>
  );
}

function TutorialCard({ t, i }: { t: Tutorial; i: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: i * 0.02 }}
      className="glass-panel rounded-2xl border border-white/5 p-5"
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[10px] font-black uppercase tracking-widest text-brand">
          {t.category}
        </span>
      </div>
      <h3 className="text-lg font-black">{t.name}</h3>
      <div className="mt-3 space-y-2">
        {t.steps.map((s) => (
          <div
            key={s.label}
            className="rounded-xl border border-white/5 bg-white/5 px-3 py-2 text-xs text-muted-foreground"
          >
            <span className="mr-1.5 font-black uppercase tracking-widest text-brand-glow">
              {s.label}:
            </span>
            {s.text}
          </div>
        ))}
      </div>
    </motion.div>
  );
}
