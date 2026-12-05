export function Sparkline({ values, height = 48 }: { values: number[]; height?: number }) {
  if (values.length < 2) return <div className="spark-empty">Speed history appears once you move</div>;
  const w = 300;
  const max = Math.max(...values, 0.1);
  const step = w / (values.length - 1);
  const pts = values.map((v, i) => `${(i * step).toFixed(1)},${(height - (v / max) * (height - 4) - 2).toFixed(1)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="spark" role="img" aria-label="Speed over recorded track">
      <polyline points={`0,${height} ${pts} ${w},${height}`} className="spark-fill" />
      <polyline points={pts} className="spark-line" />
    </svg>
  );
}
