import { useEffect, useRef } from "react";
import { Snowflake } from "lucide-react";
import { useIntonix } from "@/lib/intonix-store";
import { CHRISTMAS_THEMES, isChristmasTheme } from "@/lib/christmas";

export function ChristmasSnow() {
  const { settings } = useIntonix();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const active = isChristmasTheme(settings.theme) && settings.themeFx;

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    let time = 0;
    let flakes: { x: number; y: number; radius: number; speed: number; phase: number }[] = [];
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      flakes = Array.from({ length: Math.min(90, Math.max(28, Math.floor(width * height / 18000))) }, () => ({
        x: Math.random() * width, y: Math.random() * height,
        radius: 0.7 + Math.random() * 2.3, speed: 12 + Math.random() * 24, phase: Math.random() * Math.PI * 2,
      }));
    };
    const draw = (timestamp: number) => {
      const delta = last ? Math.min((timestamp - last) / 1000, 0.05) : 0;
      last = timestamp;
      time += delta;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--holiday-snow").trim();
      for (const flake of flakes) {
        if (!motion.matches) {
          flake.y += flake.speed * delta;
          flake.x += Math.sin(time * 0.5 + flake.phase) * delta * 9;
          if (flake.y > height + 6) { flake.y = -6; flake.x = Math.random() * width; }
        }
        ctx.globalAlpha = 0.25 + flake.radius * 0.15;
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!motion.matches && !document.hidden) frame = requestAnimationFrame(draw);
    };
    const restart = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (!document.hidden) draw(performance.now());
    };
    const onResize = () => { resize(); restart(); };
    resize();
    restart();
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", restart);
    motion.addEventListener("change", restart);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", restart);
      motion.removeEventListener("change", restart);
    };
  }, [active, settings.theme]);

  if (!active) return null;
  return <>
    <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-0 h-full w-full" aria-hidden="true" data-christmas-snow />
    <div className="holiday-ribbon relative z-10 flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold uppercase">
      <Snowflake className="size-3.5" /> Christmas Edition <span className="text-muted-foreground">· {CHRISTMAS_THEMES.find((theme) => theme.id === settings.theme)?.label}</span>
    </div>
  </>;
}