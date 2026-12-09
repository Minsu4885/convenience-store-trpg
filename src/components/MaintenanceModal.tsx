import type { MaintenanceChoice } from '../game/types';
import { MAINTENANCE_CARDS } from '../game/engine';
import { formatClock } from '../game/engine';
import type { GameState } from '../game/types';

interface MaintenanceModalProps {
  state: GameState;
  onChoose: (choice: MaintenanceChoice) => void;
}

export default function MaintenanceModal({ state, onChoose }: MaintenanceModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 animate-fade-in bg-black/85 backdrop-blur-md" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-full animate-scan bg-[linear-gradient(to_bottom,transparent,rgba(95,242,208,0.05),transparent)]" />

      <div className="relative z-10 w-full max-w-lg animate-slide-in">
        <div className="text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.4em] text-fluor-400/60">
            {formatClock(state.minutes)} · 정각 정비
          </p>
          <h2 className="mt-2 font-serif text-2xl font-bold text-fluor-50">쉬는 시간</h2>
          <p className="mx-auto mt-1.5 max-w-sm text-[12px] leading-relaxed text-slate-400">
            잠깐 숨을 고를 시간이다. 수칙 5번 — 정각에 무언가를 놓치면 그날 밤은 끝나지 않는다.
          </p>
        </div>

        <div className="mt-5 space-y-2">
          {MAINTENANCE_CARDS.map((card, idx) => {
            const isStat = !!card.stat;
            return (
              <button
                key={card.id}
                onClick={() => onChoose(card.id)}
                className={`group w-full rounded-xl border px-4 py-3 text-left transition-all ${
                  isStat
                    ? 'border-fluor-400/40 bg-gradient-to-r from-fluor-600/20 via-fluor-500/5 to-transparent hover:border-fluor-300/80'
                    : 'border-cyan-300/30 bg-gradient-to-r from-cyan-500/10 to-transparent hover:border-cyan-200/60'
                }`}
                style={{ animationDelay: `${idx * 60}ms` }}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] ${
                      isStat
                        ? 'bg-fluor-500/20 text-fluor-200'
                        : 'bg-cyan-400/20 text-cyan-200'
                    }`}
                  >
                    {isStat
                      ? card.stat === 'observation'
                        ? '◉'
                        : card.stat === 'response'
                          ? '⤫'
                          : '❝'
                      : card.id === 'hp-rest'
                        ? '♥'
                        : '☾'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-slate-100">{card.title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{card.desc}</p>
                  </div>
                  <span className="mt-1 shrink-0 font-mono text-base text-slate-700 transition group-hover:text-slate-400">
                    ▸
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex justify-center gap-4 font-mono text-[10px] text-slate-500">
          <span>HP {state.hp}/{state.maxHp}</span>
          <span className="text-slate-700">|</span>
          <span>SAN {state.san}/{state.maxSan}</span>
        </div>
      </div>
    </div>
  );
}
