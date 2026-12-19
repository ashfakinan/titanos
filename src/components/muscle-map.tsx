import { motion } from "framer-motion";
import type { MuscleId } from "@/data/routines";

interface Props {
  active: MuscleId[];
  className?: string;
}

function isActive(active: MuscleId[], id: MuscleId) {
  return active.includes(id);
}

export function MuscleMap({ active, className }: Props) {
  const glow = (id: MuscleId) => (isActive(active, id) ? 0.95 : 0.12);
  return (
    <svg
      viewBox="0 0 100 180"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Muscle activation map"
    >
      <defs>
        <radialGradient id="muscleGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.8" />
          <stop offset="100%" stopColor="var(--brand)" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Silhouette */}
      <g stroke="rgba(255,255,255,0.14)" strokeWidth="1" fill="rgba(255,255,255,0.03)">
        <circle cx="50" cy="20" r="12" />
        <path d="M32 34 L68 34 L72 90 L64 110 L60 155 L52 158 L48 158 L40 155 L36 110 L28 90 Z" />
        <path d="M32 40 L20 90 L24 100" />
        <path d="M68 40 L80 90 L76 100" />
      </g>

      {/* Chest */}
      <motion.path
        d="M38 40 L62 40 L58 58 L42 58 Z"
        fill="var(--brand)"
        animate={{ opacity: glow("chest") }}
        transition={{ duration: 0.5 }}
      />
      {/* Core */}
      <motion.path
        d="M42 60 L58 60 L56 88 L44 88 Z"
        fill="var(--brand)"
        animate={{ opacity: glow("core") }}
        transition={{ duration: 0.5 }}
      />
      {/* Arms */}
      <motion.path
        d="M32 44 L26 68 L22 92"
        stroke="var(--brand)"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
        animate={{ opacity: glow("arms-left") }}
        transition={{ duration: 0.5 }}
      />
      <motion.path
        d="M68 44 L74 68 L78 92"
        stroke="var(--brand)"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
        animate={{ opacity: glow("arms-right") }}
        transition={{ duration: 0.5 }}
      />
      {/* Legs */}
      <motion.path
        d="M43 112 L41 158"
        stroke="var(--brand)"
        strokeWidth="7"
        strokeLinecap="round"
        animate={{ opacity: glow("legs-left") }}
        transition={{ duration: 0.5 }}
      />
      <motion.path
        d="M57 112 L59 158"
        stroke="var(--brand)"
        strokeWidth="7"
        strokeLinecap="round"
        animate={{ opacity: glow("legs-right") }}
        transition={{ duration: 0.5 }}
      />
    </svg>
  );
}
