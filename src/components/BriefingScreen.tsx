import type { StatKey } from '../game/types';
import { STAT_LABEL } from '../game/types';
import { NIGHT_SHIFT_RULES, RULES_NOTE_SUBTITLE } from '../game/data';

interface BriefingScreenProps {
  stats: Record<StatKey, number>;
  onStart: () => void;
  onOpenRules: () => void;
  onBack: () => void;
}

export default function BriefingScreen({
  stats,
  onStart,
  onOpenRules,
  onBack,
}: BriefingScreenProps) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute inset-0 grid-floor opacity-30" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_-10%,rgba(95,242,208,0.14),transparent_55%)]" />
      <div className="noise pointer-events-none absolute inset-0" />

      <div className="relative z-10 w-full max-w-xl animate-fade-up">
        <div className="text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.45em] text-fluor-500/60">
            briefing · 23:58
          </p>
          <h1 className="mt-3 font-serif text-3xl font-bold text-fluor-50">
            근무 전 브리핑
          </h1>
          <p className="mt-2 text-[12.5px] text-slate-400">
            사장님이 계산대에 명찰과 함께 메모 하나를 붙여 두고 사라졌다.
          </p>
        </div>

        <div className="panel mt-6 p-5">
          <div className="grid grid-cols-3 gap-2">
            {(['observation', 'response', 'persuasion'] as const).map((s) => (
              <div key={s} className="rounded-lg border border-white/5 bg-black/30 p-2.5 text-center">
                <p className="font-mono text-[10px] text-slate-500">{STAT_LABEL[s]}</p>
                <p className="font-mono text-2xl font-bold text-fluor-200">{stats[s]}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-xl border border-amber-200/15 bg-amber-100/[0.03] p-4">
            <div className="flex items-center justify-between">
              <p className="font-serif text-sm font-bold text-amber-100">심야 근무 수칙</p>
              <span className="font-mono text-[10px] text-amber-200/40">{RULES_NOTE_SUBTITLE}</span>
            </div>
            <ol className="mt-2 space-y-1.5">
              {NIGHT_SHIFT_RULES.slice(0, 3).map((rule, i) => (
                <li key={i} className="text-[11.5px] leading-relaxed text-amber-50/70">
                  <span className="mr-1 font-mono text-[9px] text-amber-300/40">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  {rule.replace(/^\d+\.\s*/, '')}
                </li>
              ))}
              <li className="pl-4 text-[11px] text-amber-200/35">
                …외 {NIGHT_SHIFT_RULES.length - 3}개
              </li>
            </ol>
            <button
              onClick={onOpenRules}
              className="mt-3 w-full rounded-lg border border-amber-300/25 py-2 font-mono text-[11px] text-amber-100/80 transition hover:border-amber-300/50 hover:bg-amber-300/10"
            >
              수칙 메모 전체 열람
            </button>
          </div>

          <div className="mt-4 rounded-lg border border-white/5 bg-black/30 p-3">
            <p className="font-mono text-[10.5px] leading-relaxed text-slate-500">
              <span className="text-fluor-400/80">판정</span> · 일반 선택지는 d20을 굴립니다.
              스탯 보정은 없으며, 성공해도 긴장으로 SAN이 1 소모됩니다.
              <br />
              <span className="text-amber-300/80">특수</span> · 확률로 등장하는 히든 카드는
              주사위 없이 100% 성공하고 SAN을 1 회복합니다.
            </p>
          </div>

          <div className="mt-4 flex gap-2">
            <button
              onClick={onBack}
              className="rounded-xl border border-white/10 px-4 py-3 font-mono text-[11px] uppercase tracking-widest text-slate-400 transition hover:border-white/25 hover:text-slate-200"
            >
              이전
            </button>
            <button
              onClick={onStart}
              className="group relative flex-1 overflow-hidden rounded-xl border border-fluor-400/50 bg-gradient-to-r from-fluor-600/30 via-fluor-500/15 to-transparent px-6 py-3 font-medium text-fluor-50 transition hover:border-fluor-300/80 hover:shadow-fluor"
            >
              <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-fluor-200/10 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
              <span className="relative flex items-center justify-center gap-2">
                출근 <span className="animate-pulse">→</span>
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
