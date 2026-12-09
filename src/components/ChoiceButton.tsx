import type { Choice } from '../game/types';
import { STAT_LABEL } from '../game/types';
import { difficultyPercent } from '../game/engine';

interface ChoiceButtonProps {
  choice: Choice;
  disabled?: boolean;
  onClick: () => void;
  /** 특수 선택지 등장 확률(참고 표시) */
  chance?: number;
}

/** 일반 선택지 vs 특수 선택지를 색상/뱃지로 명확히 구분 */
export default function ChoiceButton({ choice, disabled, onClick, chance }: ChoiceButtonProps) {
  const isSpecial = choice.type === 'special';
  const stat = choice.stat;

  if (isSpecial) {
    return (
      <button
        onClick={onClick}
        disabled={disabled}
        className={`btn-choice btn-special group animate-slide-in disabled:cursor-not-allowed disabled:opacity-40`}
      >
        <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-amber-200/10 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
        <div className="relative flex items-center gap-2">
          <span className="rounded-md border border-amber-300/50 bg-amber-400/15 px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-amber-200">
            특수
          </span>
          <span className="font-mono text-[10px] uppercase tracking-widest text-amber-200/60">
            {stat ? STAT_LABEL[stat] : ''} · 확정
          </span>
          <span className="ml-auto rounded-md bg-amber-400/20 px-1.5 py-0.5 font-mono text-[9px] text-amber-100">
            100% 성공
          </span>
        </div>
        <p className="relative mt-1.5 text-[13.5px] font-medium leading-snug text-amber-50">
          {choice.label}
        </p>
        <p className="relative mt-1 font-mono text-[10px] text-amber-200/45">
          주사위 없음 · SAN +1 회복 · 실전 경험치 +1
          {typeof chance === 'number' && chance < 100 ? ` · 등장 ${chance}%` : ''}
        </p>
      </button>
    );
  }

  const pct = choice.difficulty ? difficultyPercent(choice.difficulty) : 50;

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="btn-choice btn-general group animate-slide-in disabled:cursor-not-allowed disabled:opacity-40"
    >
      <div className="flex items-center gap-2">
        <span className="rounded-md border border-fluor-500/40 bg-fluor-500/10 px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-fluor-300">
          일반
        </span>
        {stat && (
          <span className="font-mono text-[10px] uppercase tracking-widest text-fluor-400/60">
            [{STAT_LABEL[stat]}]
          </span>
        )}
        <span className="ml-auto flex items-center gap-1.5 font-mono text-[9px] text-slate-500">
          {choice.difficulty?.label}
          <span
            className={`rounded px-1 py-0.5 ${
              pct >= 60
                ? 'bg-emerald-500/10 text-emerald-300/80'
                : pct >= 45
                  ? 'bg-amber-500/10 text-amber-300/80'
                  : 'bg-rose-500/10 text-rose-300/80'
            }`}
          >
            {pct}%
          </span>
        </span>
      </div>
      <p className="mt-1.5 text-[13.5px] font-medium leading-snug text-slate-200 group-hover:text-white">
        {choice.label}
      </p>
      <p className="mt-1 font-mono text-[10px] text-slate-500">
        주사위 판정 · 성공 시 SAN −1 소모 · 실패 시 HP −1
      </p>
    </button>
  );
}
