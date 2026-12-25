export function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const points = values.map((v, i) => [(i / (values.length - 1)) * 112 + 4, 32 - ((v - min) / span) * 26] as const);
  const [x, y] = points[points.length - 1];
  return (
    <svg viewBox="0 0 120 38" preserveAspectRatio="xMinYMid meet" className="h-10 w-full" aria-hidden>
      <polyline points={points.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--foreground)" strokeWidth="1.25" strokeLinejoin="round" />
      <circle cx={x} cy={y} r="3.5" fill="var(--primary)" stroke="var(--foreground)" strokeWidth="1" />
    </svg>
  );
}
