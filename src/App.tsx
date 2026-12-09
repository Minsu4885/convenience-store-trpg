import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  END_MINUTES,
  MAX_TURN,
  activeClues,
  advanceAfterResult,
  afterMaintenance,
  applyCalmChoice,
  applyGeneralChoice,
  applyMaintenance,
  applySetup,
  applySpecialChoice,
  beginEvent,
  costResourceOf,
  createInitialState,
  createSeededRng,
  formatClock,
  getEvent,
  isClueAutoRevealed,
  minutesToClock,
  parseClueSegments,
  progressRatio,
  remainingText,
  ruleUnlocksForEvent,
  shouldShowClueAction,
  specialChoiceChance,
  stripClueMarkers,
  timeOfNightLabel,
  turnsUntilMaintenance,
  GAUGE_KO,
} from './game/engine';
import type {
  Choice,
  GameState,
  LogEntry,
  MaintenanceChoice,
  StatKey,
} from './game/types';
import { STAT_LABEL } from './game/types';
import {
  buildRuleEntries,
  endingUnlocks,
  loadUnlockedRules,
  resetUnlockedRules,
  TOTAL_RULES,
  unlockRules,
  unlockedCount as countUnlocked,
} from './game/codex';
import { NIGHT_SHIFT_RULES } from './game/data';
import Gauge from './components/Gauge';
import StatRow from './components/StatRow';
import RulesModal from './components/RulesModal';
import StoreScene from './components/StoreScene';
import ChoiceButton from './components/ChoiceButton';
import DiceRoll from './components/DiceRoll';
import SetupScreen from './components/SetupScreen';
import BriefingScreen from './components/BriefingScreen';
import MaintenanceModal from './components/MaintenanceModal';
import EndingScreen from './components/EndingScreen';
import Typewriter from './components/Typewriter';

let logSeq = 0;
const mkLog = (message: string, tone: LogEntry['tone'] = 'info'): LogEntry => ({
  id: ++logSeq,
  at: Date.now(),
  tone,
  message,
});

export default function App() {
  const [state, setState] = useState<GameState>(() => createInitialState());
  const [rulesOpen, setRulesOpen] = useState(false);
  const [, setAlloc] = useState<Record<StatKey, number>>({
    observation: 0,
    response: 0,
    persuasion: 0,
  });
  const [pendingChoice, setPendingChoice] = useState<Choice | null>(null);
  const [rollingKey, setRollingKey] = useState(0);
  const [rolling, setRolling] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [highlightStat, setHighlightStat] = useState<StatKey | null>(null);
  const [justMaintenance, setJustMaintenance] = useState<string | null>(null);
  const [showEnding, setShowEnding] = useState(false);
  /** 수칙 도감 해금 상태 (localStorage 연동) */
  const [unlockedRules, setUnlockedRules] = useState<Set<number>>(() =>
    loadUnlockedRules(),
  );

  const rngRef = useRef<() => number>(() => Math.random());
  const narrativeRef = useRef<HTMLDivElement | null>(null);

  // ── 로그 ───────────────────────────────────────────────────────────────
  const pushLogs = useCallback((entries: LogEntry[]) => {
    if (entries.length === 0) return;
    setLogs((prev) => [...prev, ...entries.map((e) => ({ ...e, id: ++logSeq }))].slice(-6));
  }, []);

  useEffect(() => {
    if (logs.length === 0) return;
    const timer = window.setTimeout(() => setLogs((prev) => prev.slice(1)), 5200);
    return () => window.clearTimeout(timer);
  }, [logs]);

  useEffect(() => {
    if (!highlightStat) return;
    const t = window.setTimeout(() => setHighlightStat(null), 1600);
    return () => window.clearTimeout(t);
  }, [highlightStat]);

  useEffect(() => {
    if (state.phase === 'ending') {
      const t = window.setTimeout(() => setShowEnding(true), 500);
      return () => window.clearTimeout(t);
    }
    setShowEnding(false);
    return undefined;
  }, [state.phase]);

  // ── 수칙 해금 헬퍼 ─────────────────────────────────────────────────────
  const grantRules = useCallback((indices: number[]) => {
    if (indices.length === 0) return;
    setUnlockedRules((prev) => {
      const { unlocked, newlyUnlocked } = unlockRules(prev, indices);
      if (newlyUnlocked.length > 0) {
        pushLogs(
          newlyUnlocked.map((i) =>
            mkLog(
              `새로운 근무 수칙이 기록되었다 — ${String(i + 1).padStart(2, '0')}. ${
                NIGHT_SHIFT_RULES[i] ?? ''
              }`,
              'level',
            ),
          ),
        );
      }
      return newlyUnlocked.length > 0 ? unlocked : prev;
    });
  }, [pushLogs]);

  // 엔딩 진입 시 배드엔딩 수칙 해금
  useEffect(() => {
    if (state.phase === 'ending' && state.ending) {
      grantRules(endingUnlocks(state.ending.kind));
    }
  }, [state.phase, state.ending, grantRules]);

  // 이벤트가 바뀌면 새 시드 RNG
  useEffect(() => {
    if (state.currentEventId) {
      rngRef.current = createSeededRng(state.seed + state.turn * 7919);
    }
  }, [state.currentEventId, state.seed, state.turn]);

  // ── 시작 ───────────────────────────────────────────────────────────────
  const handleSetupStart = (a: Record<StatKey, number>) => {
    setAlloc(a);
    setState((s) => applySetup(s, a));
  };

  const handleBeginShift = () => {
    setState((s) => beginEvent({ ...s, phase: 'event' }, rngRef.current));
    pushLogs([mkLog('00:00 — 야간 근무를 시작했다. 자동문이 잠겼다.', 'system')]);
  };

  // ── 선택지 ─────────────────────────────────────────────────────────────
  const event = getEvent(state.currentEventId);

  const handleGeneral = (choice: Choice) => {
    if (state.phase !== 'event' || rolling) return;
    setPendingChoice(choice);
    setRolling(true);
    setRollingKey((k) => k + 1);
    setState((s) => ({ ...s, phase: 'rolling', resultNarrative: null }));
  };

  const handleDiceSettle = (roll: number) => {
    if (!pendingChoice) return;
    const { state: next, result, logs: newLogs } = applyGeneralChoice({
      state,
      choice: pendingChoice,
      roll,
    });

    const withResult: GameState = {
      ...next,
      phase: 'result',
      lastRoll: result,
      resultNarrative: result.text,
    };

    setState(withResult);
    setHighlightStat(result.success ? result.stat : null);
    pushLogs([
      mkLog(
        `${STAT_LABEL[result.stat]} 판정 — ${
          result.success ? '성공' : '실패'
        } (${GAUGE_KO[costResourceOf(result.stat)]} 소모/피해)`,
        result.success ? 'good' : 'bad',
      ),
      ...newLogs,
    ]);
    setRolling(false);
  };

  const handleSpecial = (choice: Choice) => {
    if (state.phase !== 'event') return;
    const { state: next, result, logs: newLogs } = applySpecialChoice({ state, choice });
    const withResult: GameState = {
      ...next,
      phase: 'result',
      lastRoll: result,
      resultNarrative: result.text,
    };
    setState(withResult);
    setHighlightStat(result.stat);
    pushLogs([
      mkLog(`[특수] ${STAT_LABEL[result.stat]} — 주사위 없이 대성공. SAN +1 회복.`, 'level'),
      ...newLogs,
    ]);
  };

  const handleCalm = (choice: Choice) => {
    if (state.phase !== 'event') return;
    const { state: next, result, logs: newLogs } = applyCalmChoice({ state, choice });
    const withResult: GameState = {
      ...next,
      phase: 'result',
      lastRoll: result,
      resultNarrative: result.text,
    };
    setState(withResult);
    pushLogs([mkLog('평범한 손님을 응대했다.', 'good'), ...newLogs]);
  };

  const handleContinue = () => {
    const currentEvent = getEvent(state.currentEventId);
    // 이벤트를 무사히 넘겼다면 연결된 수칙 해금
    const wasSuccess = state.lastRoll?.success !== false;
    if (currentEvent && wasSuccess) {
      grantRules(ruleUnlocksForEvent(currentEvent));
    }

    setState((prev) => {
      const advanced = advanceAfterResult(prev, rngRef.current);
      if (advanced.phase === 'maintenance') {
        pushLogs([mkLog(`${formatClock(advanced.minutes)} — 정각 정비 시간.`, 'system')]);
      }
      if (advanced.phase === 'ending') {
        pushLogs([mkLog('근무가 끝났다.', 'system')]);
      }
      return advanced;
    });
    setPendingChoice(null);
  };

  const handleMaintenance = (choice: MaintenanceChoice) => {
    const { state: next, message } = applyMaintenance(state, choice);
    const after = afterMaintenance(next, rngRef.current);
    setState(after);
    setJustMaintenance(message);
    pushLogs([mkLog(message, 'level')]);
    if (choice in STAT_LABEL) {
      setHighlightStat(choice as StatKey);
    }
    window.setTimeout(() => setJustMaintenance(null), 4200);
  };

  const handleRestart = () => {
    setShowEnding(false);
    setPendingChoice(null);
    setRolling(false);
    setLogs([]);
    setJustMaintenance(null);
    setState(createInitialState());
    setAlloc({ observation: 0, response: 0, persuasion: 0 });
  };

  const handleResetRules = () => {
    setUnlockedRules(resetUnlockedRules());
    pushLogs([mkLog('수칙 기록을 초기화했다. (1번 수칙만 남음)', 'system')]);
  };

  // ── 수칙 도감 파생값 ───────────────────────────────────────────────────
  const ruleEntries = useMemo(() => buildRuleEntries(unlockedRules), [unlockedRules]);
  const unlockedCnt = useMemo(() => countUnlocked(unlockedRules), [unlockedRules]);

  const rulesModal = (
    <RulesModal
      open={rulesOpen}
      onClose={() => setRulesOpen(false)}
      entries={ruleEntries}
      unlockedCount={unlockedCnt}
      totalCount={TOTAL_RULES}
      onReset={handleResetRules}
    />
  );

  // ── 화면 분기 ───────────────────────────────────────────────────────────
  if (state.phase === 'setup') {
    return (
      <>
        <SetupScreen onStart={handleSetupStart} />
        {rulesModal}
      </>
    );
  }

  if (state.phase === 'briefing') {
    return (
      <>
        <BriefingScreen
          stats={state.stats}
          onStart={handleBeginShift}
          onOpenRules={() => setRulesOpen(true)}
          onBack={() => setState((s) => ({ ...s, phase: 'setup' }))}
          ruleEntries={ruleEntries}
          unlockedCount={unlockedCnt}
        />
        {rulesModal}
      </>
    );
  }

  if (state.phase === 'ending' && showEnding) {
    return <EndingScreen state={state} onRestart={handleRestart} />;
  }

  const showFigure = state.phase !== 'maintenance';

  return (
    <div className="relative min-h-screen">
      {/* 배경 연출 */}
      <div className="pointer-events-none fixed inset-0 grid-floor opacity-[0.18]" />
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_50%_-10%,rgba(95,242,208,0.1),transparent_60%)]" />
      <div className="noise pointer-events-none fixed inset-0" />

      <div className="relative mx-auto max-w-[1500px] px-3 pb-8 pt-3 sm:px-5">
        <TopBar state={state} />

        <div className="mt-3 grid gap-3 lg:grid-cols-[300px_minmax(0,1fr)]">
          {/* ── 좌측: 캐릭터 시트 ────────────────────────────────────── */}
          <aside className="order-2 space-y-3 lg:order-1">
            <div className="panel p-3.5">
              <div className="mb-2.5 flex items-center justify-between">
                <p className="panel-label">근무자 명찰</p>
                <span className="rounded border border-fluor-500/25 bg-fluor-500/10 px-1.5 py-0.5 font-mono text-[9px] text-fluor-300/80">
                  야간 전담
                </span>
              </div>

              <div className="mb-3 flex items-center gap-2.5">
                <div className="relative flex h-11 w-11 items-center justify-center rounded-lg border border-fluor-500/25 bg-midnight-800">
                  <svg viewBox="0 0 40 40" className="h-8 w-8 text-fluor-400/70" aria-hidden>
                    <circle cx="20" cy="14" r="7" fill="none" stroke="currentColor" strokeWidth="1.4" />
                    <path d="M8 36c0-7 5.4-12 12-12s12 5 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                  <span className="absolute -bottom-1 -right-1 h-2 w-2 rounded-full bg-fluor-400 shadow-fluor-sm" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-slate-100">
                    야간 알바생
                  </p>
                  <p className="font-mono text-[10px] text-slate-500">
                    교대까지 {remainingText(state)}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <Gauge
                  label="HP"
                  sublabel="체력"
                  value={state.hp}
                  max={state.maxHp}
                  tone="hp"
                  icon="♥"
                />
                <Gauge
                  label="SAN"
                  sublabel="정신력"
                  value={state.san}
                  max={state.maxSan}
                  tone="san"
                  icon="☾"
                />
              </div>
            </div>

            <div className="panel p-3.5">
              <div className="mb-2.5 flex items-center justify-between">
                <p className="panel-label">핵심 스탯</p>
                <span className="font-mono text-[9px] text-slate-500">성공 3회 = +1</span>
              </div>
              <div className="space-y-1.5">
                {(['observation', 'response', 'persuasion'] as const).map((s) => (
                  <StatRow
                    key={s}
                    stat={s}
                    value={state.stats[s]}
                    exp={state.exp[s]}
                    highlighted={highlightStat === s}
                  />
                ))}
              </div>
            </div>

            <button
              onClick={() => setRulesOpen(true)}
              className="group flex w-full items-center gap-3 rounded-xl border border-amber-200/20 bg-gradient-to-r from-amber-400/[0.07] to-transparent p-3 text-left transition hover:border-amber-200/45 hover:from-amber-400/[0.12]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-300/25 bg-amber-300/10 font-serif text-sm text-amber-200">
                ✎
              </span>
              <span className="flex-1">
                <span className="block font-serif text-[12.5px] font-bold text-amber-50">
                  심야 근무 수칙 메모
                </span>
                <span className="font-mono text-[9.5px] text-amber-200/40">
                  해금 {unlockedCnt} / {TOTAL_RULES} · 클릭하여 열람
                </span>
              </span>
              <span className="text-amber-200/30 transition group-hover:translate-x-0.5 group-hover:text-amber-200/60">
                ▸
              </span>
            </button>
          </aside>

          {/* ── 중앙: 메인 뷰 ────────────────────────────────────────── */}
          <main className="order-1 flex min-w-0 flex-col gap-3 lg:order-2">
            <StatusBar state={state} />

            <div className="panel overflow-hidden">
              <div className="relative h-[220px] sm:h-[280px] lg:h-[300px]">
                <StoreScene
                  scene={event?.scene ?? 'counter'}
                  progress={progressRatio(state)}
                  showFigure={showFigure}
                  dread={state.phase === 'result' && state.lastRoll ? !state.lastRoll.success : false}
                />

                <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                  {event && (
                    <>
                      <span
                        className={`rounded-md border px-2 py-1 font-mono text-[9.5px] uppercase tracking-widest backdrop-blur ${
                          event.calm
                            ? 'border-emerald-400/40 bg-black/60 text-emerald-300'
                            : 'border-fluor-400/30 bg-black/60 text-fluor-300'
                        }`}
                      >
                        {event.tag}
                      </span>
                      <span className="rounded-md border border-white/10 bg-black/50 px-2 py-1 font-mono text-[9.5px] tracking-widest text-slate-400 backdrop-blur">
                        TURN {state.turn}/{MAX_TURN}
                      </span>
                    </>
                  )}
                </div>
                <div className="absolute right-3 top-3 rounded-md border border-white/10 bg-black/60 px-2 py-1 font-mono text-[9.5px] tracking-widest text-slate-400 backdrop-blur">
                  CAM 0{sceneIndex(event?.scene)}
                </div>
              </div>

              {/* 서사 창 */}
              <div className="relative border-t border-white/5 bg-midnight-950/60 p-4" ref={narrativeRef}>
                <div className="mb-2 flex items-center justify-between">
                  <p className="panel-label">
                    {state.phase === 'result' ? 'judgment log' : 'event log'}
                  </p>
                  {event && (
                    <p className="font-serif text-[12px] font-bold text-fluor-100/80">
                      {event.title}
                    </p>
                  )}
                </div>

                <NarrativeView state={state} event={event} />
              </div>
            </div>

            {/* 판정 / 선택지 */}
            <div className="panel flex-1 p-4">
              <ActionArea
                state={state}
                event={event}
                rolling={rolling}
                rollingKey={rollingKey}
                pendingChoice={pendingChoice}
                onGeneral={handleGeneral}
                onSpecial={handleSpecial}
                onCalm={handleCalm}
                onDiceSettle={handleDiceSettle}
                onContinue={handleContinue}
              />
            </div>
          </main>
        </div>

        <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-3 font-mono text-[9.5px] text-slate-600">
          <span>심야 편의점 괴담 생존기 — d20 TRPG</span>
          <span>
            {state.totals.successes} 성공 / {state.totals.failures} 실패 / 특수{' '}
            {state.totals.specials}회
          </span>
        </footer>
      </div>

      {/* 토스트 */}
      <ToastStack logs={logs} maintenance={justMaintenance} />

      {rulesModal}
      {state.phase === 'maintenance' && (
        <MaintenanceModal state={state} onChoose={handleMaintenance} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 상단 시각 바
// ---------------------------------------------------------------------------
function TopBar({ state }: { state: GameState }) {
  return (
    <div className="panel flex flex-wrap items-center gap-3 px-4 py-2.5">
      <div className="flex items-center gap-2">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-rose-300/80">
          rec
        </span>
      </div>
      <div className="h-4 w-px bg-white/10" />
      <span className="font-mono text-[11px] tracking-widest text-slate-400">
        편의점 24시 · 매장 내부
      </span>
      <span className="ml-auto flex items-center gap-3">
        <span className="font-mono text-[10px] tracking-widest text-slate-500">
          {timeOfNightLabel(state.minutes)}
        </span>
        <span className="rounded-lg border border-fluor-500/20 bg-fluor-500/5 px-2.5 py-1 font-mono text-sm font-bold tabular-nums text-fluor-300 shadow-fluor-sm">
          {formatClock(state.minutes)}
        </span>
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 상단 상태바 (시각 / 턴 / 진행도)
// ---------------------------------------------------------------------------
function StatusBar({ state }: { state: GameState }) {
  const pct = progressRatio(state) * 100;
  const mt = turnsUntilMaintenance(state);
  return (
    <div className="panel flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
      <div className="flex items-baseline gap-2">
        <span className="panel-label">현재 시각</span>
        <span className="font-mono text-2xl font-bold leading-none tabular-nums text-fluor-200 screen-text">
          {formatClock(state.minutes)}
        </span>
      </div>
      <div className="h-6 w-px bg-white/10" />
      <div className="flex items-baseline gap-2">
        <span className="panel-label">턴</span>
        <span className="font-mono text-lg font-bold leading-none tabular-nums text-slate-200">
          {state.turn}
          <span className="text-[11px] text-slate-600"> / {MAX_TURN}</span>
        </span>
      </div>
      <div className="h-6 w-px bg-white/10" />
      <div className="flex items-baseline gap-2">
        <span className="panel-label">남은 시간</span>
        <span className="font-mono text-[11px] text-slate-400">{remainingText(state)}</span>
      </div>

      <div className="hidden items-baseline gap-2 sm:flex">
        <span className="panel-label">다음 정비</span>
        {mt === null ? (
          <span className="font-mono text-[11px] text-slate-500">— 교대까지 없음</span>
        ) : (
          <span className="rounded border border-amber-300/20 bg-amber-400/5 px-1.5 py-0.5 font-mono text-[10px] text-amber-200/70">
            {mt}턴 뒤
          </span>
        )}
      </div>

      <div className="ml-auto flex min-w-[140px] flex-1 items-center gap-2 sm:flex-none sm:basis-52">
        <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-black/60">
          <div
            className="h-full rounded-full bg-gradient-to-r from-fluor-600 via-fluor-400 to-amber-300 transition-all duration-700"
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="font-mono text-[9.5px] tabular-nums text-slate-500">
          {minutesToClock(state.minutes)} / 06:00
        </span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 서사 렌더링 — 단서는 본문 안에서 인라인으로 붉게 빛납니다
// ---------------------------------------------------------------------------
function NarrativeView({
  state,
  event,
}: {
  state: GameState;
  event: ReturnType<typeof getEvent>;
}) {
  if (state.phase === 'result' && state.lastRoll) {
    const r = state.lastRoll;
    const resource = costResourceOf(r.stat);
    return (
      <div className="animate-fade-up">
        <div
          className={`mb-2 flex flex-wrap items-center gap-2 rounded-lg border px-2.5 py-1.5 ${
            r.roll === 0
              ? 'border-emerald-400/30 bg-emerald-400/10'
              : r.success
                ? 'border-emerald-400/30 bg-emerald-400/10'
                : 'border-rose-400/30 bg-rose-400/10'
          }`}
        >
          <span
            className={`font-mono text-[10px] font-bold tracking-widest ${
              r.success ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            {r.roll === 0 ? '응대 완료' : r.success ? '판정 성공' : '판정 실패'}
          </span>
          <span className="font-mono text-[10px] text-slate-400">
            {r.roll === 0
              ? '평범한 손님'
              : `[${STAT_LABEL[r.stat]}] ${r.roll} · ${GAUGE_KO[resource]}`}
          </span>
          <span className="ml-auto flex gap-2 font-mono text-[10px]">
            {r.deltaHp !== 0 && (
              <span className={r.deltaHp > 0 ? 'text-emerald-300' : 'text-rose-300'}>
                HP {r.deltaHp > 0 ? '+' : ''}
                {r.deltaHp}
              </span>
            )}
            {r.deltaSan !== 0 && (
              <span className={r.deltaSan > 0 ? 'text-cyan-300' : 'text-rose-300'}>
                SAN {r.deltaSan > 0 ? '+' : ''}
                {r.deltaSan}
              </span>
            )}
          </span>
        </div>
        <Typewriter
          key={`result-${r.roll}-${r.stat}-${state.turn}`}
          text={r.text}
          speed={14}
          className="screen-text text-[13.5px] text-slate-300"
        />

        {/*
          요구사항 1: 판정 성공으로 단서가 드러나면, 본문 속 해당 문구가
          그 자리에서 붉게 빛나야 합니다. 그래서 결과 화면에서도
          이벤트 본문을 함께 보여 줍니다.
        */}
        {event && !event.calm && event.hasClue && (
          <div className="mt-3 border-t border-white/5 pt-3">
            <p className="mb-1.5 font-mono text-[9px] uppercase tracking-[0.22em] text-slate-600">
              {state.clueRevealed ? '◈ 단서가 드러난 본문' : 'event log'}
            </p>
            <Typewriter
              key={`body-${event.id}-${state.clueRevealed ? 'lit' : 'dim'}`}
              text={stripClueMarkers(event.description)}
              segments={parseClueSegments(event.description)}
              activeClues={activeClues(event, state.stats.observation, state.clueRevealed)}
              speed={8}
              className="screen-text text-[12.5px] text-slate-400"
            />
          </div>
        )}
      </div>
    );
  }

  if (!event) {
    return <p className="text-[13px] text-slate-500">잠시 후 근무가 시작됩니다…</p>;
  }

  const segments = parseClueSegments(event.description);
  const clues = activeClues(event, state.stats.observation, state.clueRevealed);

  return (
    <div>
      <Typewriter
        key={event.id}
        text={stripClueMarkers(event.description)}
        segments={segments}
        activeClues={clues}
        speed={13}
        className="screen-text text-[13.5px] text-slate-300"
      />

      {!event.calm && !isClueAutoRevealed(state.stats.observation) && event.hasClue && (
        <p className="mt-2.5 font-mono text-[9.5px] leading-relaxed text-slate-600">
          {state.clueRevealed
            ? '◈ 드러난 단서가 본문에서 붉게 빛나고 있다'
            : '◌ 단서가 흐릿하다 — [관찰] 판정으로 숨겨진 단서를 확인할 수 있다'}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 하단 액션 영역
// ---------------------------------------------------------------------------
function ActionArea({
  state,
  event,
  rolling,
  rollingKey,
  pendingChoice,
  onGeneral,
  onSpecial,
  onCalm,
  onDiceSettle,
  onContinue,
}: {
  state: GameState;
  event: ReturnType<typeof getEvent>;
  rolling: boolean;
  rollingKey: number;
  pendingChoice: Choice | null;
  onGeneral: (c: Choice) => void;
  onSpecial: (c: Choice) => void;
  onCalm: (c: Choice) => void;
  onDiceSettle: (roll: number) => void;
  onContinue: () => void;
}) {
  const responseChance = useMemo(
    () => specialChoiceChance(state.stats.response),
    [state.stats.response],
  );
  const persuasionChance = useMemo(
    () => specialChoiceChance(state.stats.persuasion),
    [state.stats.persuasion],
  );

  if (state.phase === 'rolling' && pendingChoice) {
    return (
      <DiceRoll
        key={rollingKey}
        stat={pendingChoice.stat ?? 'observation'}
        target={pendingChoice.difficulty?.target ?? 11}
        difficultyLabel={`${STAT_LABEL[pendingChoice.stat ?? 'observation']} 판정`}
        onSettle={onDiceSettle}
      />
    );
  }

  if (state.phase === 'result') {
    const resource = state.lastRoll ? costResourceOf(state.lastRoll.stat) : 'san';
    return (
      <div className="animate-fade-up">
        <div className="mb-3 flex items-center justify-between">
          <p className="panel-label">판정 기록</p>
          <span className="font-mono text-[10px] text-slate-500">
            {state.lastRoll?.roll === 0
              ? '판정 없음 · 응대 보상'
              : `이번 행동 · ${GAUGE_KO[resource]} 소모`}
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          <div className="rounded-lg border border-white/5 bg-black/30 p-2.5">
            <p className="font-mono text-[9.5px] text-slate-500">다음 시각</p>
            <p className="font-mono text-sm text-slate-200">
              {formatClock(Math.min(END_MINUTES, state.minutes + 20))}
            </p>
          </div>
          <div className="rounded-lg border border-white/5 bg-black/30 p-2.5">
            <p className="font-mono text-[9.5px] text-slate-500">체력 / 정신력</p>
            <p className="font-mono text-sm">
              <span className="text-rose-300">{state.hp}</span>
              <span className="text-slate-600"> / </span>
              <span className="text-cyan-300">{state.san}</span>
            </p>
          </div>
          <div className="rounded-lg border border-white/5 bg-black/30 p-2.5">
            <p className="font-mono text-[9.5px] text-slate-500">진행도</p>
            <p className="font-mono text-sm text-slate-200">
              {state.turn} / {MAX_TURN} 턴
            </p>
          </div>
        </div>
        <button
          onClick={onContinue}
          className="group relative mt-3 w-full overflow-hidden rounded-xl border border-fluor-400/50 bg-gradient-to-r from-fluor-600/30 via-fluor-500/15 to-transparent px-6 py-3.5 font-medium text-fluor-50 transition hover:border-fluor-300/80 hover:shadow-fluor"
        >
          <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-fluor-200/10 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
          <span className="relative flex items-center justify-center gap-2">
            계속 근무한다 <span className="transition group-hover:translate-x-0.5">→</span>
          </span>
        </button>
      </div>
    );
  }

  if (!event) {
    return <p className="font-mono text-[11px] text-slate-600">선택지를 준비하는 중…</p>;
  }

  // ── 정상 손님 이벤트 ───────────────────────────────────────────────────
  if (event.calm) {
    return (
      <div>
        <div className="mb-3 flex items-center justify-between">
          <p className="panel-label">손님 응대</p>
          <span className="font-mono text-[9.5px] text-emerald-300/60">
            판정 없음 · 회복 보상
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {event.generalChoices.map((c) => (
            <ChoiceButton key={c.id} choice={c} onClick={() => onCalm(c)} disabled={rolling} />
          ))}
        </div>
        <p className="mt-3 text-center font-mono text-[9.5px] leading-relaxed text-slate-500">
          평범한 손님이다. 주사위 없이 응대하고, 소소한 체력·정신력 회복을 얻는다.
        </p>
      </div>
    );
  }

  const clueAction = shouldShowClueAction(state, event)
    ? event.generalChoices.find((c) => c.stat === 'observation')
    : undefined;
  const otherGenerals = event.generalChoices.filter((c) => c !== clueAction);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="panel-label">행동 선택</p>
        <span className="font-mono text-[9.5px] text-slate-600">
          일반 {event.generalChoices.length} · 특수{' '}
          {Number(state.availableSpecial.response) + Number(state.availableSpecial.persuasion)}
        </span>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {clueAction && (
          <div className="sm:col-span-2">
            <ChoiceButton choice={clueAction} onClick={() => onGeneral(clueAction)} disabled={rolling} />
          </div>
        )}
        {otherGenerals.map((c) => (
          <ChoiceButton key={c.id} choice={c} onClick={() => onGeneral(c)} disabled={rolling} />
        ))}

        {state.availableSpecial.response && event.responseSpecial && (
          <ChoiceButton
            choice={event.responseSpecial}
            onClick={() => onSpecial(event.responseSpecial!)}
            chance={responseChance}
            disabled={rolling}
          />
        )}
        {state.availableSpecial.persuasion && event.persuasionSpecial && (
          <ChoiceButton
            choice={event.persuasionSpecial}
            onClick={() => onSpecial(event.persuasionSpecial!)}
            chance={persuasionChance}
            disabled={rolling}
          />
        )}

        {!state.availableSpecial.response && !state.availableSpecial.persuasion && (
          <div className="rounded-xl border border-dashed border-white/10 bg-black/20 p-2.5 sm:col-span-2">
            <p className="font-mono text-[10px] leading-relaxed text-slate-500">
              이번 상황에는 특수 선택지가 떠오르지 않았다. (대응 {responseChance}% / 화술{' '}
              {persuasionChance}%)
            </p>
          </div>
        )}
      </div>

      <p className="mt-3 text-center font-mono text-[9.5px] leading-relaxed text-slate-500">
        일반 판정은 d20 눈금만으로 결정됩니다(스탯 보정 없음). 육체 행동은 체력이, 정신·대화
        행동은 정신력이 소모됩니다.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 토스트 로그
// ---------------------------------------------------------------------------
function ToastStack({
  logs,
  maintenance,
}: {
  logs: LogEntry[];
  maintenance: string | null;
}) {
  const toneStyles: Record<LogEntry['tone'], string> = {
    info: 'border-fluor-400/25 bg-midnight-800/95 text-slate-200',
    good: 'border-emerald-400/40 bg-emerald-950/90 text-emerald-200',
    bad: 'border-rose-400/40 bg-rose-950/90 text-rose-200',
    level: 'border-amber-300/50 bg-amber-950/90 text-amber-100',
    system: 'border-white/10 bg-midnight-900/95 text-slate-300',
  };

  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-40 flex w-full max-w-md -translate-x-1/2 flex-col items-stretch gap-2 px-3">
      {maintenance && (
        <div className="animate-slide-in rounded-xl border border-amber-300/50 bg-amber-950/95 px-3.5 py-2.5 text-center text-[12px] font-medium text-amber-100 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.9)] backdrop-blur">
          {maintenance}
        </div>
      )}
      {logs.map((l) => (
        <div
          key={l.id}
          className={`animate-slide-in rounded-lg border px-3 py-2 font-mono text-[11px] leading-snug shadow-[0_10px_30px_-14px_rgba(0,0,0,0.95)] backdrop-blur ${toneStyles[l.tone]}`}
        >
          {l.message}
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
function sceneIndex(scene?: string): number {
  const list = ['counter', 'fridge', 'aisle', 'window', 'stockroom', 'register', 'door'];
  const i = scene ? list.indexOf(scene) : 0;
  return (i < 0 ? 0 : i) + 1;
}
