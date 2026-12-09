import { useEffect } from 'react';
import { RULES_NOTE_SUBTITLE, RULES_NOTE_TITLE } from '../game/data';
import type { RuleEntry } from '../game/codex';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
  entries: RuleEntry[];
  unlockedCount: number;
  totalCount: number;
  /** 수칙 기록 초기화 (테스트/리셋용) */
  onReset: () => void;
}

/** 심야 근무 수칙 메모장 모달 — 점진적 해금 도감 */
export default function RulesModal({
  open,
  onClose,
  entries,
  unlockedCount,
  totalCount,
  onReset,
}: RulesModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const pct = Math.round((unlockedCount / totalCount) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={RULES_NOTE_TITLE}
    >
      <div
        className="absolute inset-0 animate-fade-in bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative z-10 flex max-h-[88vh] w-full max-w-lg animate-slide-in flex-col overflow-hidden rounded-2xl border border-amber-200/20 bg-[#0a1417] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.95)]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(95,242,208,0.1),transparent_60%)]" />

        <div className="relative border-b border-amber-200/10 px-6 pb-4 pt-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-amber-200/50">
                memo — do not remove
              </p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-amber-50">
                {RULES_NOTE_TITLE}
              </h2>
              <p className="mt-1 text-[11px] text-slate-400">{RULES_NOTE_SUBTITLE}</p>
            </div>
            <button
              onClick={onClose}
              className="shrink-0 rounded-lg border border-white/10 px-2.5 py-1.5 font-mono text-xs text-slate-300 transition hover:border-rose-300/40 hover:text-rose-200"
              aria-label="닫기"
            >
              ESC ✕
            </button>
          </div>

          {/* 수집 진행도 */}
          <div className="mt-3 flex items-center gap-2.5">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/60 ring-1 ring-inset ring-white/5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500/70 via-amber-300 to-amber-200 transition-all duration-700"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="font-mono text-[10px] tabular-nums text-amber-200/70">
              해금 {unlockedCount} / {totalCount}
            </span>
          </div>
        </div>

        <div className="relative flex-1 overflow-y-auto px-6 py-5">
          <ol className="space-y-2.5">
            {entries.map((entry) => (
              <li
                key={entry.index}
                className={`relative rounded-lg border-l-2 py-2 pl-3 pr-2 transition ${
                  entry.unlocked
                    ? 'border-amber-300/30 bg-amber-100/[0.03] hover:border-amber-300/60 hover:bg-amber-100/[0.06]'
                    : 'border-white/10 bg-white/[0.015]'
                }`}
              >
                <div className="flex items-start gap-1.5">
                  <span
                    className={`mt-[1px] font-mono text-[10px] ${
                      entry.unlocked ? 'text-amber-300/50' : 'text-slate-600'
                    }`}
                  >
                    {String(entry.index + 1).padStart(2, '0')}
                  </span>
                  {entry.unlocked ? (
                    <span className="font-serif text-[13.5px] leading-relaxed text-amber-50/85">
                      {entry.text}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 font-serif text-[13px] italic leading-relaxed text-slate-600">
                      <span aria-hidden className="not-italic text-slate-600">
                        🔒
                      </span>
                      {entry.text}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="relative border-t border-amber-200/10 px-6 py-3.5">
          <button
            onClick={onClose}
            className="w-full rounded-xl border border-amber-300/30 bg-amber-300/10 py-2.5 text-sm font-medium text-amber-100 transition hover:border-amber-300/60 hover:bg-amber-300/20"
          >
            메모를 접는다
          </button>
          <div className="mt-2 flex justify-end">
            <button
              onClick={onReset}
              className="font-mono text-[9.5px] text-slate-600 underline decoration-slate-700 underline-offset-2 transition hover:text-slate-400 hover:decoration-slate-500"
              title="저장된 수칙 해금 기록을 모두 지웁니다"
            >
              [수칙 기록 초기화]
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
