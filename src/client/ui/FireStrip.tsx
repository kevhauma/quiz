import { useEffect, useRef } from "react";

// Fire 2012 (Mark Kriegsman, FastLED; WLED's "Fire 2012"), run on the bulbs down a pilaster as if they were an LED strip.
const COOLING = 120; // how fast heat bleeds away; higher is shorter flames. 120: usually the lower 40%, rarely past 70%
const SPARKING = 120; // chance out of 255 per step of a new spark near the bottom; higher is a roaring fire
const STEP = 1 / 30; // steps a second; the original runs 60, half speed reads as a slow burn

const rand = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo));

// Heat as a dimmed incandescent bulb: a warm amber when cool, up to the bulb's cream at full heat
const AMBER = [255, 150, 50], CREAM = [255, 246, 208];
const heatColor = (heat: number) => AMBER.map((c, i) => Math.round(c + (CREAM[i]! - c) * (heat / 255))) as [number, number, number];

const step = (heat: Uint8Array) => {
  const n = heat.length;
  for (let i = 0; i < n; i++) heat[i] = Math.max(0, heat[i]! - rand(0, Math.floor((COOLING * 10) / n) + 2));
  for (let k = n - 1; k >= 2; k--) heat[k] = (heat[k - 1]! + 2 * heat[k - 2]!) / 3; // heat drifts up and diffuses
  if (rand(0, 255) < SPARKING) {
    const y = rand(0, Math.min(7, n));
    heat[y] = Math.min(255, heat[y]! + rand(160, 255));
  }
};

// The column of bulbs in a pilaster's slot (.pil), lit by the fire sim: the flame swells and shrinks, and hot pockets
// break off and rise like cinders. Drawn on a canvas 3× the pilaster's width so each bulb's halo falls on the gold.
// Bulbs sit at the pitch they always had. Reduced motion: a steady glow, hottest at the bottom.
export const FireStrip = () => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let heat = new Uint8Array(0);
    let W = 0, H = 0, w = 0, pitch = 0, raf = 0, last = 0, owed = 0;

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const cx = W / 2, core = w * 0.11;
      heat.forEach((h, i) => {
        const y = H - pitch / 2 - i * pitch;
        ctx.fillStyle = "#4a2208";
        ctx.beginPath(); ctx.arc(cx, y, core * 1.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(201,136,58,.32)";
        ctx.beginPath(); ctx.arc(cx, y, core, 0, Math.PI * 2); ctx.fill();
        if (h < 8) return;
        const [r, g, b] = heatColor(h), a = Math.min(1, h / 140);
        const halo = ctx.createRadialGradient(cx, y, 0, cx, y, core * 4.5);
        halo.addColorStop(0, `rgba(${r},${g},${b},${0.55 * a})`); halo.addColorStop(1, `rgba(${r},${g},${b},0)`);
        ctx.fillStyle = halo;
        ctx.fillRect(cx - core * 4.5, y - core * 4.5, core * 9, core * 9);
        ctx.fillStyle = `rgba(${r},${g},${b},${a})`;
        ctx.beginPath(); ctx.arc(cx, y, core, 0, Math.PI * 2); ctx.fill();
      });
    };

    const fit = () => {
      const dpr = Math.min(devicePixelRatio, 2);
      W = canvas.clientWidth; H = canvas.clientHeight; w = canvas.parentElement!.clientWidth;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pitch = w * 0.86;
      const n = w > 0 ? Math.max(0, Math.floor(H / pitch)) : 0;
      if (n !== heat.length) heat = still ? Uint8Array.from({ length: n }, (_, i) => 230 * (1 - i / n) ** 1.5) : new Uint8Array(n);
      draw();
    };

    const tick = (now: number) => {
      owed += last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      for (; owed >= STEP; owed -= STEP) step(heat);
      draw();
      raf = requestAnimationFrame(tick);
    };

    const observer = new ResizeObserver(fit);
    observer.observe(canvas);
    if (!still) raf = requestAnimationFrame(tick);
    return () => { observer.disconnect(); cancelAnimationFrame(raf); };
  }, []);

  return <canvas ref={ref} className="fire" />;
};
