import { useEffect, useMemo, useState } from 'react';
import type { GameState } from '../game/types';
import { STAT_LABEL } from '../game/types';
import { formatClock } from '../game/engine';

interface EndingScreenProps {
  state: GameState;
  onRestart: () => void;
}

export default function EndingScreen({ state, onRestart }: EndingScreenProps) {
  const ending = state.ending!;
  const [shown, setShown] = useState(0);
  const [statsShown, setStatsShown] = useState(false);

  const paragraphs = useMemo(() => ending.paragraphs, [ending]);

  useEffect(() => {
    setShown(0);
    setStatsShown(false);
    let i = 0;
    const timer = window.setInterval(() => {
      i += 1;
      setShown(i);
      if (i >= paragraphs.length) {
        window.clearInterval(timer);
        window.setTimeout(() => setStatsShown(true), 400);
      }
    }, 1200);
    return () => window.clearInterval(timer);
  }, [paragraphs]);

  const allShown = shown >= paragraphs.length;

  const accent = ending.bad
    ? 'from-rose-500/20 via-transparent to-transparent'
    : 'from-emerald-400/20 via-transparent to-transparent';

  return (
    <div className="relative min-h-screen overflow-hidden px-4 py-10">
      <div className={`pointer-events-none absolute inset-0 bg-gradient-to-b ${accent}`} />
      <div className="pointer-events-none absolute inset-0 grid-floor opacity-20" />
      <div className="noise pointer-events-none absolute inset-0" />
      {ending.bad && (
        <div className="pointer-events-none absolute inset-0 animate-pulse-slow bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(120,0,20,0.25))]" />
      )}

      <div className="relative z-10 mx-auto max-w-2xl">
        <div className="animate-fade-up text-center">
          <p
            className={`font-mono text-[10px] uppercase tracking-[0.4em] ${
              ending.bad ? 'text-rose-300/70' : 'text-emerald-300/80'
            }`}
          >
            {ending.bad ? 'bad ending' : 'good ending'}
          </p>
          <h1
            className={`mt-3 font-serif text-4xl font-bold sm:text-5xl ${
              ending.bad ? 'text-rose-100' : 'text-emerald-50'
            }`}
          >
            {ending.title}
          </h1>
          <p className="mt-2 font-mono text-[11px] tracking-widest text-slate-400">
            {ending.subtitle}
          </p>
        </div>

        <div className="panel mt-8 p-6">
          <div className="screen-text space-y-4 text-[13.5px] leading-[1.95] text-slate-200/90">
            {paragraphs.map((p, i) => (
              <p
                key={i}
                className={`transition-all duration-700 ${
                  i < shown ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
                } ${p.startsWith('—') ? 'text-center font-serif text-slate-400' : ''}`}
              >
                {i < shown ? p : '\u00A0'}
              </p>
            ))}
          </div>

          {!allShown && (
            <button
              onClick={() => {
                setShown(paragraphs.length);
                setStatsShown(true);
              }}
              className="mt-4 font-mono text-[10px] uppercase tracking-widest text-slate-500 transition hover:text-slate-300"
            >
              ▸ 전체 문장 보기
            </button>
          )}
        </div>

        {statsShown && (
          <div className="panel mt-4 animate-fade-up p-5">
            <p className="panel-label mb-3">근무 기록</p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <Stat label="퇴근 시각" value={formatClock(state.minutes)} tone="text-slate-200" />
              <Stat label="해결한 사건" value={`${state.resolvedEvents.length}건`} tone="text-slate-200" />
              <Stat
                label="남은 체력"
                value={`${state.hp}/${state.maxHp}`}
                tone={state.hp <= 3 ? 'text-rose-300' : 'text-rose-200'}
              />
              <Stat
                label="남은 정신력"
                value={`${state.san}/${state.maxSan}`}
                tone={state.san <= 3 ? 'text-rose-300' : 'text-cyan-200'}
              />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              {(['observation', 'response', 'persuasion'] as const).map((s) => (
                <div key={s} className="rounded-lg border border-white/5 bg-black/30 p-2.5">
                  <p className="font-mono text-[10px] text-slate-500">{STAT_LABEL[s]}</p>
                  <p className="font-mono text-lg font-bold text-slate-200">{state.stats[s]}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-1.5 border-t border-white/5 pt-3">
              <Line label="주사위 성공 / 실패" value={`${state.totals.successes} / ${state.totals.failures}`} />
              <Line label="특수 선택지 사용" value={`${state.totals.specials}회`} />
              <Line label="크리티컬 / 대실패" value={`${state.totals.crits} / ${state.totals.critFails}`} />
              <Line label="총 피해 (HP / SAN)" value={`−${state.totals.hpLost} / −${state.totals.sanLost}`} />
            </div>

            <div className="mt-4 flex gap-2">
              <button
                onClick={onRestart}
                className="flex-1 rounded-xl border border-fluor-400/50 bg-gradient-to-r from-fluor-600/30 to-transparent py-3 text-sm font-medium text-fluor-50 transition hover:border-fluor-300/80 hover:shadow-fluor"
              >
                다시 야간 근무 지원하기
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="rounded-lg border border-white/5 bg-black/30 p-2.5">
      <p className="font-mono text-[10px] text-slate-500">{label}</p>
      <p className={`font-mono text-lg font-bold ${tone}`}>{value}</p>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="font-mono text-[10.5px] text-slate-500">{label}</span>
      <span className="font-mono text-[10.5px] text-slate-300">{value}</span>
    </div>
  );
}
