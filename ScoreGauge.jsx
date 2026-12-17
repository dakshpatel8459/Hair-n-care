import { useEffect, useState } from 'react';

/**
 * Animated radial SVG gauge displaying a visual hair health score (0-100).
 */
export default function ScoreGauge({ score, size = 128, label = 'Visual Score' }) {
  const [animatedScore, setAnimatedScore] = useState(0);
  const hasScore = typeof score === 'number' && !Number.isNaN(score);
  const clamped = hasScore ? Math.max(0, Math.min(100, Math.round(score))) : 0;

  useEffect(() => {
    const id = requestAnimationFrame(() => setAnimatedScore(clamped));
    return () => cancelAnimationFrame(id);
  }, [clamped]);

  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (animatedScore / 100) * circumference;

  return (
    <div className="inline-flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90 transform">
          <defs>
            <linearGradient id="scoreGaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#9333ea" />
              <stop offset="100%" stopColor="#2563eb" />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#ede9fe"
            strokeWidth={strokeWidth}
          />
          {hasScore && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="url(#scoreGaugeGrad)"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-1000 ease-out"
            />
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-bold text-slate-900">
            {hasScore ? clamped : '—'}
          </span>
          <span className="text-[11px] font-medium text-slate-500">
            {hasScore ? 'out of 100' : 'Unclear'}
          </span>
        </div>
      </div>
      {label && <span className="mt-2 text-xs font-medium text-slate-600">{label}</span>}
    </div>
  );
}
