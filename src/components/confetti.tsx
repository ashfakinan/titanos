import { useEffect, useRef, useImperativeHandle, forwardRef } from "react";

export interface ConfettiHandle {
  burst: () => void;
}

class Particle {
  x = 0;
  y = 0;
  size = 0;
  sx = 0;
  sy = 0;
  color = "";
  rot = 0;
  rSpd = 0;
  gravity = 0.35;
  constructor(w: number, h: number) {
    this.x = Math.random() * w;
    this.y = h + 10;
    this.size = Math.random() * 10 + 6;
    this.sx = Math.random() * 6 - 3;
    this.sy = -Math.random() * 15 - 10;
    this.color = `hsl(${Math.random() * 360}, 100%, 70%)`;
    this.rot = Math.random() * 360;
    this.rSpd = Math.random() * 10 - 5;
  }
  update() {
    this.x += this.sx;
    this.sy += this.gravity;
    this.y += this.sy;
    this.rot += this.rSpd;
  }
  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate((this.rot * Math.PI) / 180);
    ctx.fillStyle = this.color;
    ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
    ctx.restore();
  }
}

export const ConfettiCanvas = forwardRef<ConfettiHandle>((_, ref) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  useImperativeHandle(ref, () => ({
    burst: () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      particlesRef.current = Array.from(
        { length: 150 },
        () => new Particle(canvas.width, canvas.height),
      );
      const animate = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        let active = false;
        for (const p of particlesRef.current) {
          p.update();
          p.draw(ctx);
          if (p.y < canvas.height + 20) active = true;
        }
        if (active) rafRef.current = requestAnimationFrame(animate);
        else ctx.clearRect(0, 0, canvas.width, canvas.height);
      };
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      animate();
    },
  }));

  return (
    <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-[100]" aria-hidden />
  );
});
ConfettiCanvas.displayName = "ConfettiCanvas";

// Global singleton pattern so any component can trigger burst
let globalHandle: ConfettiHandle | null = null;
export function registerConfetti(h: ConfettiHandle | null) {
  globalHandle = h;
}
export function fireConfetti() {
  globalHandle?.burst();
}
