import { cn } from "@/lib/utils";

interface Props { value: number; size?: number; }

export function HealthFactorGauge({ value, size = 120 }: Props) {
  const isCritical = value < 1;
  const color = value >= 2 ? "text-success" : value >= 1.5 ? "text-warning" : value >= 1 ? "text-danger" : "text-purple-400 font-bold";
  const stroke = value >= 2 ? "#10B981" : value >= 1.5 ? "#F59E0B" : value >= 1 ? "#EF4444" : "#7C3AED";
  const r = (size / 2) - 8;
  const c = 2 * Math.PI * r;
  const pct = Math.min(value / 3, 1);
  const dash = c * pct;
  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} role="img" aria-label={`Health Factor ${value.toFixed(2)}`} viewBox={`0 0 ${size} ${size}`} className={isCritical ? "animate-pulse" : ""}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--color-border)" strokeWidth={8} />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={stroke} strokeWidth={8}
          strokeDasharray={`${dash} ${c}`} strokeLinecap="round" transform={`rotate(-90 ${size/2} ${size/2})`}
          style={{ transition: "stroke-dasharray 300ms ease" }} />
        <text x="50%" y="50%" dominantBaseline="middle" textAnchor="middle" aria-live="polite" className={cn("font-mono", color)} style={{ fontSize: size * 0.22, fontWeight: 600 }}>
          {value.toFixed(2)}
        </text>
      </svg>
      <span className="text-xs text-text-muted mt-1">Health Factor</span>
      <div className="flex items-center gap-2 mt-2 text-[10px] text-text-muted">
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-success" />Safe</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-warning" />Caution</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-danger" />Danger</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-purple-500" />Critical</span>
      </div>
    </div>
  );
}

export default HealthFactorGauge;
