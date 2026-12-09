import { useState } from 'react';
import type { StatKey } from '../game/types';
import { BONUS_POINTS, BASE_STAT, specialChoiceChance } from '../game/engine';

interface SetupScreenProps {
  onStart: (alloc: Record<StatKey, number>) => void;
}

const STATS: {
  key: StatKey;
  label: string;
  icon: string;
  accent: string;
  ring: string;
  desc: string;
}[] = [
  {
    key: 'observation',
    label: '관찰',
    icon: '◉',
    accent: 'text-emerald-300',
    ring: 'border-emerald-400/50 bg-emerald-400/10',
    desc: '숨겨진 단서를 포착합니다. 3 이상이면 단서가 자동으로 드러납니다.',
  },
  {
    key: 'response',
    label: '대응',
    icon: '⤫',
    accent: 'text-sky-300',
    ring: 'border-sky-400/50 bg-sky-400/10',
    desc: '위기에서 즉시 회피하는 특수 선택지의 등장 확률을 높입니다.',
  },
  {
    key: 'persuasion',
    label: '화술',
    icon: '❝',
    accent: 'text-violet-300',
    ring: 'border-violet-400/50 bg-violet-400/10',
    desc: '기만과 설득으로 손님을 돌려보내는 특수 선택지 확률을 높입니다.',
  },
];

export default function SetupScreen({ onStart }: SetupScreenProps) {
  const [alloc, setAlloc] = useState<Record<StatKey, number>>({
    observation: 0,
    response: 0,
    persuasion: 0,
  });

  const used = alloc.observation + alloc.response + alloc.persuasion;
  const remaining = BONUS_POINTS - used;

  const inc = (key: StatKey) => {
    if (remaining <= 0) return;
    setAlloc((a) => ({ ...a, [key]: a[key] + 1 }));
  };
  const dec = (key: StatKey) => {
    setAlloc((a) => ({ ...a, [key]: Math.max(0, a[key] - 1) }));
  };
  const reset = () =>
    setAlloc({ observation: 0, response: 0, persuasion: 0 });

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute inset-0 grid-floor opacity-40" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_-10%,rgba(95,242,208,0.16),transparent_55%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-full animate-scan bg-[linear-gradient(to_bottom,transparent,rgba(95,242,208,0.04),transparent)]" />
      <div className="noise pointer-events-none absolute inset-0" />

      <div className="relative z-10 w-full max-w-2xl animate-fade-up">
        <header className="text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.45em] text-fluor-500/60">
            night shift · 00:00 — 06:00
          </p>
          <h1 className="mt-3 font-serif text-4xl font-bold leading-tight text-fluor-50 text-balance sm:text-5xl">
            <span className="bg-gradient-to-b from-white via-fluor-100 to-fluor-400 bg-clip-text text-transparent">
              심야 편의점
              <br />
              괴담 생존기
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-md text-[13px] leading-relaxed text-slate-400">
            여섯 시간의 야간 근무. 스물세 명의 괴이한 손님과 이상 현상.
            <br />
            수칙을 지키고, 살아서 교대하라.
          </p>
        </header>

        <div className="panel mt-8 p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-200">근무 전 능력 배분</h2>
              <p className="mt-0.5 text-[11px] text-slate-500">
                모든 능력은 기본 {BASE_STAT}에서 시작합니다. 보너스 포인트를 분배하세요.
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
                남은 포인트
              </p>
              <p
                className={`font-mono text-3xl font-bold leading-none ${
                  remaining > 0 ? 'text-amber-300' : 'text-emerald-300'
                }`}
              >
                {remaining}
                <span className="text-base text-slate-600">/{BONUS_POINTS}</span>
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {STATS.map((s) => {
              const value = BASE_STAT + alloc[s.key];
              return (
                <div
                  key={s.key}
                  className={`rounded-xl border p-3 transition ${
                    alloc[s.key] > 0
                      ? s.ring
                      : 'border-white/5 bg-black/25'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`text-lg ${s.accent}`} aria-hidden>
                      {s.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-semibold text-slate-100">{s.label}</span>
                        <span className="font-mono text-[10px] text-slate-500">
                          기본 {BASE_STAT} + {alloc[s.key]}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500 sm:whitespace-normal">
                        {s.desc}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => dec(s.key)}
                        disabled={alloc[s.key] <= 0}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-300 transition hover:border-rose-300/40 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-25"
                        aria-label={`${s.label} 감소`}
                      >
                        −
                      </button>
                      <span
                        className={`w-9 text-center font-mono text-xl font-bold ${s.accent}`}
                      >
                        {value}
                      </span>
                      <button
                        onClick={() => inc(s.key)}
                        disabled={remaining <= 0}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-300 transition hover:border-fluor-400/50 hover:text-fluor-200 disabled:cursor-not-allowed disabled:opacity-25"
                        aria-label={`${s.label} 증가`}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="mt-2 flex items-center gap-3 border-t border-white/5 pt-2">
                    <span className="font-mono text-[10px] text-slate-500">
                      {s.key === 'observation'
                        ? value >= 3
                          ? '▸ 단서 자동 포착 활성'
                          : `▸ 단서 자동 포착까지 ${3 - value}pt`
                        : `▸ 특수 선택지 ${specialChoiceChance(value)}%`}
                    </span>
                    <span className="ml-auto flex gap-1">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <span
                          key={i}
                          className={`h-1 w-3 rounded-full ${
                            i < Math.min(6, value) ? 'bg-fluor-400/70' : 'bg-white/10'
                          }`}
                        />
                      ))}
                      {value > 6 && (
                        <span className="font-mono text-[9px] text-fluor-300/70">+{value - 6}</span>
                      )}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex gap-2">
            <button
              onClick={reset}
              className="rounded-xl border border-white/10 px-4 py-3 font-mono text-[11px] uppercase tracking-widest text-slate-400 transition hover:border-white/25 hover:text-slate-200"
            >
              초기화
            </button>
            <button
              onClick={() => onStart(alloc)}
              className="group relative flex-1 overflow-hidden rounded-xl border border-fluor-400/50 bg-gradient-to-r from-fluor-600/30 via-fluor-500/15 to-transparent px-6 py-3 font-medium text-fluor-50 transition hover:border-fluor-300/80 hover:shadow-fluor"
            >
              <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-fluor-200/10 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
              <span className="relative flex items-center justify-center gap-2">
                <span>00:00 근무 시작</span>
                <span className="animate-pulse">→</span>
              </span>
            </button>
          </div>

          {remaining > 0 && (
            <p className="mt-2 text-center font-mono text-[10px] text-amber-300/60">
              * 남은 포인트는 시작 전에 모두 분배하는 것을 권장합니다.
            </p>
          )}
        </div>

        <p className="mt-5 text-center font-mono text-[10px] tracking-wider text-slate-600">
          d20 판정 · 스탯 보정 없음 · 특수 선택지 = 10% + (스탯 × 15%)
        </p>
      </div>
    </div>
  );
}
