import { useEffect, useRef } from "react";

// A bulb's brightness as a dimmed incandescent: a warm amber when low, up to the bulbs' cream at full
const AMBER = [255, 150, 50], CREAM = [255, 246, 208];
const color = (b: number) => AMBER.map((c, i) => Math.round(c + (CREAM[i]! - c) * b)) as [number, number, number];

const DIM = 0.08;
const FLASH = 1.8; // s: 4 flashes, the reveal's rhythm (bw-flash)
const swell = (i: number, t: number) => 0.14 + 0.86 * ((Math.sin(2 * Math.PI * (i / 9 - t / 3.2)) + 1) / 2) ** 3;

// The column of bulbs in a pilaster's slot (.pil). meter (0..1, the share of players who have answered) turns it
// into an answer meter that fills from the floor, its top bulb shimmering; when the question closes the columns flash
// 4 times. Without a meter a soft band of light swells up the column every 3 s. Bulbs ease toward their target, so
// every change fades like a filament. Drawn on a canvas 3× the pilaster's width so the halos fall on the gold.
// Reduced motion: no swell, shimmer or flash; a steady glow, or the meter's fill.
export const SideLights = ({ meter }: { meter?: number }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const meterRef = useRef(meter);
  meterRef.current = meter;

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lit = new Float32Array(0);
    let W = 0, H = 0, w = 0, pitch = 0, raf = 0, last = 0, flashFrom = -Infinity, hadMeter = meterRef.current !== undefined;

    const target = (i: number, n: number, t: number) => {
      const m = meterRef.current;
      if (m !== undefined) {
        const top = m > 0 ? Math.max(1, Math.round(m * n)) : 0;
        if (i < top - 1) return 1;
        return i === top - 1 ? (still ? 1 : 0.7 + 0.3 * Math.abs(Math.sin(t * 7))) : DIM;
      }
      if (t - flashFrom < FLASH && !still) return Math.floor((t - flashFrom) / (FLASH / 8)) % 2 ? 0.12 : 1;
      return still ? 0.6 : swell(i, t);
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const cx = W / 2, core = w * 0.11;
      lit.forEach((b, i) => {
        const y = H - pitch / 2 - i * pitch;
        ctx.fillStyle = "#4a2208";
        ctx.beginPath(); ctx.arc(cx, y, core * 1.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(201,136,58,.32)";
        ctx.beginPath(); ctx.arc(cx, y, core, 0, Math.PI * 2); ctx.fill();
        if (b < 0.03) return;
        const [r, g, bl] = color(b), a = Math.min(1, b * 1.8);
        const halo = ctx.createRadialGradient(cx, y, 0, cx, y, core * 4.5);
        halo.addColorStop(0, `rgba(${r},${g},${bl},${0.55 * a})`); halo.addColorStop(1, `rgba(${r},${g},${bl},0)`);
        ctx.fillStyle = halo;
        ctx.fillRect(cx - core * 4.5, y - core * 4.5, core * 9, core * 9);
        ctx.fillStyle = `rgba(${r},${g},${bl},${a})`;
        ctx.beginPath(); ctx.arc(cx, y, core, 0, Math.PI * 2); ctx.fill();
      });
    };

    const fit = () => {
      const dpr = Math.min(devicePixelRatio, 2);
      W = canvas.clientWidth; H = canvas.clientHeight; w = canvas.parentElement!.clientWidth;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pitch = w * 0.86;
      const n = w > 0 ? Math.floor(H / pitch) : 0;
      if (n !== lit.length) lit = new Float32Array(n);
      draw();
    };

    const tick = (now: number) => {
      const t = now / 1000, dt = last ? Math.min(t - last, 0.1) : 1;
      last = t;
      const hasMeter = meterRef.current !== undefined;
      if (hadMeter && !hasMeter) flashFrom = t; // the question just closed
      hadMeter = hasMeter;
      const ease = still ? 1 : Math.min(1, dt * 14);
      lit.forEach((b, i) => { lit[i] = b + (target(i, lit.length, t) - b) * ease; });
      draw();
      raf = requestAnimationFrame(tick);
    };

    const observer = new ResizeObserver(fit);
    observer.observe(canvas);
    raf = requestAnimationFrame(tick);
    return () => { observer.disconnect(); cancelAnimationFrame(raf); };
  }, []);

  return <canvas ref={ref} className="lights" />;
};
