interface GaugeProps {
  label: string;
  sublabel: string;
  value: number;
  max: number;
  tone: 'hp' | 'san';
  icon: string;
}

const TONES = {
  hp: {
    bar: 'from-rose-500 via-red-400 to-orange-400',
    glow: 'shadow-[0_0_16px_-2px_rgba(244,63,94,0.55)]',
    text: 'text-rose-300',
    tick: 'bg-rose-200/30',
    pips: 'bg-rose-400',
    pipsDim: 'bg-rose-950/70 border-rose-500/20',
  },
  san: {
    bar: 'from-cyan-400 via-sky-400 to-violet-400',
    glow: 'shadow-[0_0_16px_-2px_rgba(56,189,248,0.55)]',
    text: 'text-cyan-300',
    tick: 'bg-cyan-200/30',
    pips: 'bg-cyan-400',
    pipsDim: 'bg-cyan-950/70 border-cyan-500/20',
  },
} as const;

export default function Gauge({ label, sublabel, value, max, tone, icon }: GaugeProps) {
  const t = TONES[tone];
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const critical = value <= 3;

  return (
    <div className="rounded-xl border border-white/5 bg-black/25 p-3">
      <div className="mb-2 flex items-end justify-between">
        <div className="flex items-center gap-1.5">
          <span className="text-sm" aria-hidden>
            {icon}
          </span>
          <span className="font-mono text-[11px] uppercase tracking-widest text-slate-300">
            {label}
          </span>
          <span className="text-[10px] text-slate-500">{sublabel}</span>
        </div>
        <div className="flex items-baseline gap-1">
          <span
            className={`font-mono text-lg font-bold leading-none ${t.text} ${
              critical ? 'animate-pulse' : ''
            }`}
          >
            {value}
          </span>
          <span className="font-mono text-[10px] text-slate-500">/ {max}</span>
        </div>
      </div>

      <div className="relative h-2.5 overflow-hidden rounded-full bg-black/60 ring-1 ring-inset ring-white/5">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${t.bar} ${t.glow} transition-all duration-500`}
          style={{ width: `${pct}%` }}
        />
        <div className="pointer-events-none absolute inset-0 flex justify-between px-[2px]">
          {Array.from({ length: max - 1 }).map((_, i) => (
            <span key={i} className={`w-px ${t.tick}`} />
          ))}
        </div>
      </div>

      <div className="mt-1.5 flex gap-[3px]">
        {Array.from({ length: max }).map((_, i) => (
          <span
            key={i}
            className={`h-1 flex-1 rounded-sm border ${
              i < value ? `${t.pips} border-transparent` : t.pipsDim
            }`}
          />
        ))}
      </div>

      {critical && (
        <p className="mt-1.5 font-mono text-[10px] tracking-wide text-rose-300/80">
          ⚠ 위험 — {tone === 'hp' ? '몸이 말을 듣지 않는다' : '시야가 흔들린다'}
        </p>
      )}
    </div>
  );
}
