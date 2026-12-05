import { toCardinal } from '../lib/geo';

export function CompassDial({ heading, label }: { heading: number | null; label: string }) {
  return (
    <div className="compass">
      <svg viewBox="-50 -50 100 100" width="96" height="96" aria-label={label}>
        <circle r="46" className="compass-ring" />
        {['N', 'E', 'S', 'W'].map((d, i) => (
          <text key={d} className={d === 'N' ? 'compass-n' : 'compass-d'} x={[0, 36, 0, -36][i]} y={[-32, 4, 40, 4][i]} textAnchor="middle">
            {d}
          </text>
        ))}
        {heading != null && (
          <g transform={`rotate(${heading})`}>
            <path d="M0,-28 L7,4 L0,-2 L-7,4 Z" className="compass-needle" />
          </g>
        )}
      </svg>
      <div className="compass-read">{heading != null ? `${Math.round(heading)}° ${toCardinal(heading)}` : '—'}</div>
      <div className="card-label">{label}</div>
    </div>
  );
}
