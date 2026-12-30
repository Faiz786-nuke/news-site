/** Slightly irregular closed curves, like depth contours on a chart. */
function contour(cx: number, cy: number, r: number, seed: number, wobble: number, stretch = 1): string {
  const points: string[] = [];
  const n = 40;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + wobble * (Math.sin(a * 2 + seed) * 0.6 + Math.sin(a * 3 + seed * 1.7) * 0.4);
    points.push(`${(cx + Math.cos(a) * r * k * stretch).toFixed(1)},${(cy + Math.sin(a) * r * k).toFixed(1)}`);
  }
  return `M${points.join("L")}Z`;
}

export const IMPACT_LABEL = ["", "Low impact", "Moderate impact", "High impact", "Severe impact"];

export function PressureRings({ level }: { level: number }) {
  return (
    <span className="rings">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        {[2.4, 5, 7.6, 10.2].map((r, i) => (
          <path key={r} d={contour(12, 12, r, 1.3, 0.09)} className={i < level ? "on" : undefined} />
        ))}
      </svg>
      {IMPACT_LABEL[level]}
    </span>
  );
}

export function ContourArt({ id }: { id: string }) {
  let seed = 0;
  for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) % 997;
  const cx = 110 + (seed % 180);
  const cy = 60 + (seed % 100);
  return (
    <svg className="contour-art" viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {Array.from({ length: 11 }, (_, i) => (
        <path key={i} d={contour(cx, cy, 12 + i * 24, seed / 50 + i * 0.12, 0.13, 1.35)} />
      ))}
    </svg>
  );
}
