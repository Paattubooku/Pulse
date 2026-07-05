"use client";

interface WaterRingProps {
  current: number;
  goal: number;
  size?: number;
}

export default function WaterRing({ current, goal, size = 180 }: WaterRingProps) {
  const percentage = Math.min((current / goal) * 100, 100);
  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;
  const center = size / 2;

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        {/* Background ring */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="rgba(56,189,248,0.08)"
          strokeWidth="10"
        />
        {/* Progress ring */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="url(#waterGradient)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="progress-ring"
        />
        <defs>
          <linearGradient id="waterGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0ea5e9" />
            <stop offset="50%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#7dd3fc" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold text-water">{Math.round(percentage)}%</span>
        <span className="text-xs text-text-muted mt-1">
          {current >= 1000 ? `${(current / 1000).toFixed(1)}L` : `${current}ml`} /{" "}
          {goal >= 1000 ? `${(goal / 1000).toFixed(1)}L` : `${goal}ml`}
        </span>
      </div>
    </div>
  );
}
