import { useEffect } from 'react';
import {
  NIGHT_SHIFT_RULES,
  RULES_NOTE_SUBTITLE,
  RULES_NOTE_TITLE,
} from '../game/data';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

/** 심야 근무 수칙 메모장 모달 */
export default function RulesModal({ open, onClose }: RulesModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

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

      <div className="relative z-10 max-h-[86vh] w-full max-w-lg animate-slide-in overflow-hidden rounded-2xl border border-amber-200/20 bg-[#0a1417] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.95)]">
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
              className="rounded-lg border border-white/10 px-2.5 py-1.5 font-mono text-xs text-slate-300 transition hover:border-rose-300/40 hover:text-rose-200"
              aria-label="닫기"
            >
              ESC ✕
            </button>
          </div>
        </div>

        <div className="relative max-h-[58vh] overflow-y-auto px-6 py-5">
          <ol className="space-y-3.5">
            {NIGHT_SHIFT_RULES.map((rule, i) => (
              <li
                key={i}
                className="group relative rounded-lg border-l-2 border-amber-300/30 bg-amber-100/[0.03] py-2 pl-3 pr-2 transition hover:border-amber-300/60 hover:bg-amber-100/[0.06]"
              >
                <span className="mr-1.5 font-mono text-[10px] text-amber-300/50">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="font-serif text-[13.5px] leading-relaxed text-amber-50/85">
                  {rule.replace(/^\d+\.\s*/, '')}
                </span>
              </li>
            ))}
          </ol>

          <div className="mt-6 rounded-lg border border-white/5 bg-black/30 p-3">
            <p className="font-mono text-[10px] leading-relaxed text-slate-500">
              * 이 수칙들은 <span className="text-slate-400">src/game/data.ts</span>의{' '}
              <span className="text-fluor-400/80">NIGHT_SHIFT_RULES</span> 배열에서 수정할 수
              있습니다.
            </p>
          </div>
        </div>

        <div className="relative border-t border-amber-200/10 px-6 py-3.5">
          <button
            onClick={onClose}
            className="w-full rounded-xl border border-amber-300/30 bg-amber-300/10 py-2.5 text-sm font-medium text-amber-100 transition hover:border-amber-300/60 hover:bg-amber-300/20"
          >
            메모를 접는다
          </button>
        </div>
      </div>
    </div>
  );
}
