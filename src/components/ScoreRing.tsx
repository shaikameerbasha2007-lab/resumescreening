import { useEffect, useState } from 'react';

interface ScoreRingProps {
  score: number | null;
  size?: number;
  strokeWidth?: number;
  showOutOf?: boolean;
}

export function ScoreRing({
  score,
  size = 84,
  strokeWidth = 7,
  showOutOf = true,
}: ScoreRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const [animatedPct, setAnimatedPct] = useState(0);

  const clamped = score === null ? 0 : Math.max(0, Math.min(100, score));

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setAnimatedPct(clamped);
    });
    return () => cancelAnimationFrame(frame);
  }, [clamped]);

  const dashOffset = circumference - (animatedPct / 100) * circumference;

  let strokeColor = 'stroke-slate-300 dark:stroke-slate-700';
  let textColor = 'text-slate-400 dark:text-slate-500';
  if (score !== null) {
    if (score >= 80) {
      strokeColor = 'stroke-emerald-600 dark:stroke-emerald-500';
      textColor = 'text-slate-900 dark:text-slate-100';
    } else if (score >= 60) {
      strokeColor = 'stroke-blue-600 dark:stroke-blue-500';
      textColor = 'text-slate-900 dark:text-slate-100';
    } else {
      strokeColor = 'stroke-amber-600 dark:stroke-amber-500';
      textColor = 'text-slate-900 dark:text-slate-100';
    }
  }

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-label={score === null ? 'Not yet scored' : `Score ${score} out of 100`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-slate-200/80 dark:stroke-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className={`${strokeColor} transition-[stroke-dashoffset] duration-700 ease-out`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span
          className={`font-mono font-semibold tabular-nums ${textColor}`}
          style={{ fontSize: Math.round(size * 0.25) }}
        >
          {score === null ? '—' : score}
        </span>
        {showOutOf && score !== null && (
          <span
            className="font-mono text-slate-400 dark:text-slate-500 mt-0.5 tabular-nums"
            style={{ fontSize: Math.max(10, Math.round(size * 0.12)) }}
          >
            /100
          </span>
        )}
      </div>
    </div>
  );
}
