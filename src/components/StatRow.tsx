import type { StatKey } from '../game/types';
import { EXP_PER_LEVEL, specialChoiceChance } from '../game/engine';

const META: Record<
  StatKey,
  { label: string; icon: string; accent: string; glow: string; desc: string }
> = {
  observation: {
    label: '관찰',
    icon: '◉',
    accent: 'text-emerald-300',
    glow: 'from-emerald-400 to-teal-300',
    desc: '단서 포착',
  },
  response: {
    label: '대응',
    icon: '⤫',
    accent: 'text-sky-300',
    glow: 'from-sky-400 to-cyan-300',
    desc: '즉시 회피',
  },
  persuasion: {
    label: '화술',
    icon: '❝',
    accent: 'text-violet-300',
    glow: 'from-violet-400 to-fuchsia-300',
    desc: '기만/설득',
  },
};

interface StatRowProps {
  stat: StatKey;
  value: number;
  exp: number;
  /** 이 스탯이 방금 상승했는지 (강조 애니메이션) */
  highlighted?: boolean;
  onClick?: () => void;
  showChance?: boolean;
}

export default function StatRow({
  stat,
  value,
  exp,
  highlighted,
  onClick,
  showChance = true,
}: StatRowProps) {
  const m = META[stat];
  const chance = specialChoiceChance(value);
  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      onClick={onClick}
      className={`group w-full rounded-xl border p-2.5 text-left transition-all ${
        highlighted
          ? 'border-amber-300/60 bg-amber-400/10 shadow-[0_0_20px_-6px_rgba(251,191,36,0.6)]'
          : 'border-white/5 bg-black/25 hover:border-white/15'
      } ${onClick ? 'cursor-pointer' : ''}`}
    >
      <div className="flex items-center gap-2">
        <span className={`w-4 text-center text-sm ${m.accent}`} aria-hidden>
          {m.icon}
        </span>
        <span className="flex-1 text-[13px] font-medium text-slate-200">{m.label}</span>
        <span className="text-[10px] text-slate-500">{m.desc}</span>
        <span className={`ml-1 font-mono text-xl font-bold leading-none ${m.accent}`}>
          {value}
        </span>
      </div>

      <div className="mt-2 flex items-center gap-2">
        <div className="flex flex-1 gap-1">
          {Array.from({ length: EXP_PER_LEVEL }).map((_, i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                i < exp ? `bg-gradient-to-r ${m.glow}` : 'bg-white/10'
              }`}
            />
          ))}
        </div>
        <span className="font-mono text-[10px] tabular-nums text-slate-500">
          {exp} / {EXP_PER_LEVEL}
        </span>
      </div>

      {showChance && (stat === 'response' || stat === 'persuasion') && (
        <p className="mt-1 font-mono text-[9.5px] tracking-wide text-slate-500">
          특수 선택지 등장 {chance}%
        </p>
      )}
      {showChance && stat === 'observation' && (
        <p className="mt-1 font-mono text-[9.5px] tracking-wide text-slate-500">
          {value >= 3 ? '단서 자동 포착' : `단서 자동 포착까지 ${3 - value}pt`}
        </p>
      )}
    </Tag>
  );
}
