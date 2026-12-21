import { hashSeed, mandana } from "@/lib/mandana-core.js";

type Geometry = {
  size: number;
  lines: { pts: [number, number][]; closed: boolean; w: number; o: number }[];
  dots: { x: number; y: number; r: number; o: number }[];
};

const f = (n: number) => Math.round(n * 10) / 10;

/** Server-rendered generative mandala, unique and stable per seed (memorial slug). */
export function Mandana({ seed, className, color = "currentColor" }: { seed: string; className?: string; color?: string }) {
  const g = mandana(hashSeed(seed), { size: 600 }) as Geometry;
  return (
    <svg viewBox={`0 0 ${g.size} ${g.size}`} className={className} role="img" aria-hidden="true" fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round">
      {g.lines.map((l, i) => (
        <path key={i} d={"M" + l.pts.map(([x, y]) => `${f(x)} ${f(y)}`).join("L") + (l.closed ? "Z" : "")} strokeWidth={f(l.w)} strokeOpacity={l.o} />
      ))}
      <g fill={color} stroke="none">
        {g.dots.map((d, i) => <circle key={i} cx={f(d.x)} cy={f(d.y)} r={f(d.r)} fillOpacity={d.o} />)}
      </g>
    </svg>
  );
}
