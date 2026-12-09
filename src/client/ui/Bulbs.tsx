import { useEffect, useRef, useState, type CSSProperties } from "react";

const CIRCUITS = [0, 1, 2];

// The bulbs ringing a gold frame (.mq-frame): round dots on one stroke that follows the ring, wired as a
// three-circuit chaser, so every third bulb is lit and the light hops one bulb per beat. Geometry is CSS (.bulbs);
// this only picks a bulb count that fits the ring at an even pitch and is a whole number of circuits.
export const Bulbs = () => {
  const ref = useRef<SVGSVGElement>(null);
  const [n, setN] = useState(0);

  useEffect(() => {
    const svg = ref.current!;
    const fit = () => {
      const ring = parseFloat(getComputedStyle(svg.parentElement!).paddingTop);
      const length = svg.querySelector("rect")!.getTotalLength();
      if (ring > 0) setN(Math.max(3, Math.round(length / (ring * 1.25) / 3) * 3));
    };
    const observer = new ResizeObserver(fit);
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  return (
    <svg ref={ref} className="bulbs" aria-hidden="true" style={n ? undefined : { visibility: "hidden" }}>
      <rect className="socket" pathLength={n || undefined} />
      <rect className="glass" pathLength={n || undefined} />
      <g className="lit">
        {CIRCUITS.map((k) => (
          <g key={k} strokeDasharray="0 3" strokeDashoffset={-k} style={{ "--k": k } as CSSProperties}>
            <rect className="halo" pathLength={n || undefined} />
            <rect pathLength={n || undefined} />
          </g>
        ))}
      </g>
    </svg>
  );
};
