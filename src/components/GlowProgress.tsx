interface GlowProgressProps {
  value: number;
  max: number;
  color?: string;
}

export function GlowProgress({ value, max, color }: GlowProgressProps) {
  const percent = Math.min((value / max) * 100, 100);
  
  return (
    <div className="w-full h-3 rounded-full bg-secondary overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-700 ease-out progress-glow"
        style={{
          width: `${percent}%`,
          background: color || "linear-gradient(90deg, hsl(var(--neon-purple)), hsl(var(--neon-purple-glow)))",
        }}
      />
    </div>
  );
}
