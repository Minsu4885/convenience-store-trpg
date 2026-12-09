import type { Choice } from '../game/types';
import { STAT_LABEL } from '../game/types';
import { costResourceOf, GAUGE_KO } from '../game/engine';

interface ChoiceButtonProps {
  choice: Choice;
  disabled?: boolean;
  onClick: () => void;
  /** 특수 선택지 등장 확률(참고 표시) */
  chance?: number;
}

/**
 * 일반 / 특수 / 정상 손님 선택지를 색상·뱃지로 명확히 구분합니다.
 * - 일반: 행동 성격에 따라 소모 자원(HP/SAN) 표기
 * - 특수: 주사위 없이 확정 성공
 * - 정상: 주사위 없이 즉시 해결 + 회복 보상
 */
export default function ChoiceButton({ choice, disabled, onClick, chance }: ChoiceButtonProps) {
  const stat = choice.stat;

  // ── 특수 선택지 ──────────────────────────────────────────────────────
  if (choice.type === 'special') {
    return (
      <button
        onClick={onClick}
        disabled={disabled}
        className="btn-choice btn-special group animate-slide-in disabled:cursor-not-allowed disabled:opacity-40"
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

  // ── 정상 손님 응대 ───────────────────────────────────────────────────
  if (choice.type === 'calm') {
    return (
      <button
        onClick={onClick}
        disabled={disabled}
        className="btn-choice group animate-slide-in border-emerald-300/25 bg-gradient-to-r from-emerald-500/10 to-transparent transition hover:border-emerald-300/60 hover:from-emerald-400/15 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <div className="flex items-center gap-2">
          <span className="rounded-md border border-emerald-300/40 bg-emerald-400/10 px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-emerald-200">
            응대
          </span>
          {stat && (
            <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-300/50">
              [{STAT_LABEL[stat]}]
            </span>
          )}
          <span className="ml-auto font-mono text-[9px] text-emerald-200/50">
            판정 없음 · 회복 보상
          </span>
        </div>
        <p className="mt-1.5 text-[13.5px] font-medium leading-snug text-emerald-50/90 group-hover:text-white">
          {choice.label}
        </p>
      </button>
    );
  }

  // ── 일반 선택지 ──────────────────────────────────────────────────────
  const resource = costResourceOf(stat);
  const how = resource === 'hp' ? '육체' : '정신';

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
        <span className="ml-auto font-mono text-[9px] text-slate-500">{how} 판정</span>
      </div>
      <p className="mt-1.5 text-[13.5px] font-medium leading-snug text-slate-200 group-hover:text-white">
        {choice.label}
      </p>
      <p className="mt-1 font-mono text-[10px] text-slate-500">
        주사위 판정 · 성공 시 {GAUGE_KO[resource]} −1 · 실패 시 {GAUGE_KO[resource]} −1
      </p>
    </button>
  );
}
