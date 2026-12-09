import { useEffect, useRef, useState } from 'react';
import type { StatKey } from '../game/types';
import { STAT_LABEL } from '../game/types';
import { rollD20 } from '../game/engine';

interface DiceRollProps {
  stat: StatKey;
  /** 내부 판정용 목표치 (화면에 수치로 노출하지 않음) */
  target: number;
  difficultyLabel: string;
  /** 애니메이션이 끝나고 최종 눈금을 확정할 때 호출 */
  onSettle: (roll: number) => void;
  /** 애니메이션 총 길이(ms) */
  duration?: number;
}

/**
 * d20 주사위 굴림 연출.
 * - 스탯 보정 없음: 순수 눈금과 고정 목표치만 비교합니다.
 * - 애니메이션 중에는 랜덤 눈금이 빠르게 바뀌고, 종료 시 실제 판정값이 확정됩니다.
 */
export default function DiceRoll({
  stat,
  target,
  difficultyLabel,
  onSettle,
  duration = 1700,
}: DiceRollProps) {
  const [face, setFace] = useState(() => rollD20());
  const [phase, setPhase] = useState<'tumble' | 'settle'>('tumble');
  const finalRef = useRef<number>(rollD20());
  const settledRef = useRef(false);

  useEffect(() => {
    settledRef.current = false;
    setPhase('tumble');

    let tick = 0;
    const spin = window.setInterval(() => {
      tick += 1;
      setFace(rollD20());
    }, 72);

    const settleTimer = window.setTimeout(() => {
      window.clearInterval(spin);
      const value = finalRef.current;
      setFace(value);
      setPhase('settle');
      if (!settledRef.current) {
        settledRef.current = true;
        onSettle(value);
      }
    }, duration);

    return () => {
      window.clearInterval(spin);
      window.clearTimeout(settleTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const success = face >= target;
  const crit = face === 20;
  const critFail = face === 1;

  const accent = crit
    ? 'border-amber-300 text-amber-200 shadow-[0_0_50px_-6px_rgba(252,211,77,0.75)]'
    : critFail
      ? 'border-rose-500 text-rose-300 shadow-[0_0_44px_-8px_rgba(244,63,94,0.7)]'
      : phase === 'tumble'
        ? 'border-fluor-400/70 text-fluor-300 shadow-fluor'
        : success
          ? 'border-emerald-400 text-emerald-300 shadow-[0_0_44px_-8px_rgba(52,211,153,0.7)]'
          : 'border-rose-400 text-rose-300 shadow-[0_0_44px_-8px_rgba(251,113,133,0.7)]';

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-3">
      <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-slate-400">
        <span className="text-fluor-400/80">[{STAT_LABEL[stat]}]</span>
        <span className="text-slate-600">·</span>
        <span>d20 판정</span>
        <span className="text-slate-600">·</span>
        <span className="text-amber-200/70">{difficultyLabel}</span>
      </div>

      {/* d20 아이콘(이십면체 느낌) */}
      <div className="relative flex h-36 w-36 items-center justify-center">
        <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full opacity-25" aria-hidden>
          <polygon
            points="60,6 110,34 110,86 60,114 10,86 10,34"
            fill="none"
            stroke="#5ff2d0"
            strokeWidth="1"
          />
          <polygon points="60,22 96,43 96,79 60,100 24,79 24,43" fill="none" stroke="#5ff2d0" strokeWidth="0.6" />
          <line x1="60" y1="6" x2="60" y2="22" stroke="#5ff2d0" strokeWidth="0.6" />
          <line x1="110" y1="34" x2="96" y2="43" stroke="#5ff2d0" strokeWidth="0.6" />
          <line x1="110" y1="86" x2="96" y2="79" stroke="#5ff2d0" strokeWidth="0.6" />
          <line x1="60" y1="114" x2="60" y2="100" stroke="#5ff2d0" strokeWidth="0.6" />
          <line x1="10" y1="86" x2="24" y2="79" stroke="#5ff2d0" strokeWidth="0.6" />
          <line x1="10" y1="34" x2="24" y2="43" stroke="#5ff2d0" strokeWidth="0.6" />
        </svg>

        <div
          className={`relative flex h-[92px] w-[92px] rotate-[8deg] items-center justify-center rounded-2xl border-2 bg-gradient-to-br from-midnight-800 to-midnight-950 transition-all duration-300 ${accent} ${
            phase === 'tumble' ? 'animate-dice-tumble' : 'rotate-0 scale-105'
          }`}
        >
          <span className="font-mono text-5xl font-bold tabular-nums">{face}</span>
          <span className="absolute bottom-1.5 font-mono text-[8px] uppercase tracking-widest text-slate-500">
            d20
          </span>
        </div>

        {/* 후광 */}
        <div
          className={`absolute inset-0 rounded-full blur-2xl transition-opacity duration-500 ${
            phase === 'tumble' ? 'opacity-30' : crit ? 'opacity-70' : 'opacity-40'
          } ${success ? 'bg-emerald-400/30' : 'bg-rose-400/30'}`}
        />
      </div>

      {phase === 'tumble' ? (
        <p className="animate-pulse font-mono text-[11px] tracking-widest text-fluor-400/70">
          주사위가 굴러간다…
        </p>
      ) : (
        <div className="animate-fade-up text-center">
          <p
            className={`font-mono text-sm font-bold tracking-widest ${
              crit
                ? 'text-amber-300'
                : critFail
                  ? 'text-rose-300'
                  : success
                    ? 'text-emerald-300'
                    : 'text-rose-300'
            }`}
          >
            {crit ? '★ CRITICAL SUCCESS ★' : critFail ? '✕ CRITICAL FAILURE ✕' : success ? 'SUCCESS' : 'FAILURE'}
          </p>
          <p className="mt-1 font-mono text-[10px] text-slate-500">
            {face} — {success ? '성공' : '실패'} (스탯 보정 없음)
          </p>
        </div>
      )}
    </div>
  );
}
