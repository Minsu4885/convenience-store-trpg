// ============================================================================
// src/game/engine.ts
// 핵심 게임 로직 — 순수 함수 + 상태 전이 엔진
// ----------------------------------------------------------------------------
// UI(src/App.tsx)는 이 파일의 함수만 호출하고, 로직은 전부 여기에 둡니다.
// ============================================================================

import {
  DIFFICULTY,
  ENDINGS,
  EVENTS,
  MAINTENANCE_MINUTES,
  MAINTENANCE_OPTIONS,
} from './data';
import type {
  Choice,
  Difficulty,
  Effects,
  Ending,
  EndingKind,
  EventTier,
  GameEvent,
  GameState,
  LogEntry,
  MaintenanceChoice,
  RollResult,
  StatKey,
} from './types';

// ---------------------------------------------------------------------------
// 상수
// ---------------------------------------------------------------------------
export const MAX_TURN = 18;
export const MINUTES_PER_TURN = 20;
export const START_MINUTES = 0; // 00:00
export const END_MINUTES = 360; // 06:00
export const BASE_STAT = 1;
export const BONUS_POINTS = 3;
export const EXP_PER_LEVEL = 3;
export const DEFAULT_HP = 10;
export const DEFAULT_SAN = 10;
export const SPECIAL_HIT_RECOVERY_SAN = 1;
export const GENERAL_SUCCESS_SAN_COST = 1;
export const FAIL_HP_DAMAGE = 1; // 체력 피해는 스탯과 무관하게 1 고정

// ---------------------------------------------------------------------------
// 1. 시간 유틸
// ---------------------------------------------------------------------------
/** 0 -> "00:00", 360 -> "06:00" */
export function minutesToClock(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatClock(minutes: number): string {
  return minutesToClock(minutes);
}

/** 현재 시간대(0~5)에 따른 매장 분위기 라벨 */
export function timeOfNightLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const labels = [
    '자정 — 손님이 가장 적은 시간',
    '01시 — 냉장고 소리가 크게 들린다',
    '02시 — 안개가 짙어진다',
    '03시 — 사거리의 녹색 신호만 남는다',
    '04시 — 매장 어딘가가 가장 조용하다',
    '05시 — 창밖이 옅게 밝아진다',
    '06시 — 교대 시간',
  ];
  return labels[Math.max(0, Math.min(6, h))];
}

/** 주어진 시각(분)이 정각 정비 시점인지 */
export function isMaintenanceMinute(minutes: number): boolean {
  return MAINTENANCE_MINUTES.includes(minutes);
}

// ---------------------------------------------------------------------------
// 2. 보정 없는 d20 판정 (순수 주사위 눈금 vs 고정 목표치)
// ---------------------------------------------------------------------------
export function rollD20(rng: () => number = Math.random): number {
  return Math.floor(rng() * 20) + 1;
}

/**
 * 이중 확률 배제: 스탯 보정치를 더하지 않는다.
 * 성공 = roll >= target
 */
export function resolveCheck(
  roll: number,
  difficulty: Difficulty,
): { success: boolean; isCrit: boolean; isCritFail: boolean } {
  const success = roll >= difficulty.target;
  return {
    success,
    isCrit: roll === 20,
    isCritFail: roll === 1,
  };
}

/** 난이도별 성공 확률(%) — UI 참고 표시용 */
export function difficultyPercent(difficulty: Difficulty): number {
  return Math.round(((21 - difficulty.target) / 20) * 100);
}

// ---------------------------------------------------------------------------
// 3. 특수 선택지 등장 확률
//    공식: 10% + (스탯 수치 × 15%), 최대 100%
// ---------------------------------------------------------------------------
export function specialChoiceChance(statValue: number): number {
  return Math.min(100, 10 + statValue * 15);
}

export function rollSpecial(
  statValue: number,
  rng: () => number = Math.random,
): boolean {
  const chance = specialChoiceChance(statValue);
  return rng() * 100 < chance;
}

// ---------------------------------------------------------------------------
// 4. 이벤트 선택 (중복 없이, 난이도 톤에 맞춰)
// ---------------------------------------------------------------------------
/** 턴이 진행될수록 어두운 이벤트가 섞이도록 가중치를 준다 */
export function tierForTurn(turn: number): EventTier {
  if (turn >= 15) return 'nightmare';
  if (turn >= 11) return 'dark';
  if (turn >= 6) return 'normal';
  return 'mild';
}

export function pickEventId(
  state: GameState,
  rng: () => number = Math.random,
): string {
  const remaining = EVENTS.filter((e) => !state.seenEventIds.includes(e.id));
  const pool = remaining.length > 0 ? remaining : EVENTS;
  const index = Math.floor(rng() * pool.length);
  return pool[Math.min(index, pool.length - 1)].id;
}

export function getEvent(id: string | null): GameEvent | null {
  if (!id) return null;
  return EVENTS.find((e) => e.id === id) ?? null;
}

// ---------------------------------------------------------------------------
// 5. 관찰 단서 노출 규칙
// ---------------------------------------------------------------------------
export function isClueAutoRevealed(observation: number): boolean {
  return observation >= 3;
}

// ---------------------------------------------------------------------------
// 6. 초기 상태 / 캐릭터 설정
// ---------------------------------------------------------------------------
export function createInitialState(): GameState {
  return {
    phase: 'setup',
    turn: 1,
    minutes: START_MINUTES,
    hp: DEFAULT_HP,
    san: DEFAULT_SAN,
    maxHp: DEFAULT_HP,
    maxSan: DEFAULT_SAN,
    stats: { observation: BASE_STAT, response: BASE_STAT, persuasion: BASE_STAT },
    exp: { observation: 0, response: 0, persuasion: 0 },
    currentEventId: null,
    clueRevealed: false,
    availableSpecial: { response: false, persuasion: false },
    usedChoiceIds: [],
    maintenancePending: false,
    lastRoll: null,
    resultNarrative: null,
    resolvedEvents: [],
    ending: null,
    seenEventIds: [],
    totals: {
      successes: 0,
      failures: 0,
      specials: 0,
      crits: 0,
      critFails: 0,
      hpLost: 0,
      sanLost: 0,
    },
    seed: Date.now() % 1_000_000,
  };
}

export function createSeededRng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    // Mulberry32
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 보너스 포인트를 분배한 상태 만들기 */
export function applySetup(
  base: GameState,
  alloc: Record<StatKey, number>,
): GameState {
  return {
    ...base,
    phase: 'briefing',
    stats: {
      observation: BASE_STAT + alloc.observation,
      response: BASE_STAT + alloc.response,
      persuasion: BASE_STAT + alloc.persuasion,
    },
  };
}

export function remainingBonusPoints(alloc: Record<StatKey, number>): number {
  return BONUS_POINTS - (alloc.observation + alloc.response + alloc.persuasion);
}

// ---------------------------------------------------------------------------
// 7. 상태 게이지 / 스탯 적용
// ---------------------------------------------------------------------------
export function clampGauges(state: GameState): GameState {
  return {
    ...state,
    hp: Math.max(0, Math.min(state.maxHp, state.hp)),
    san: Math.max(0, Math.min(state.maxSan, state.san)),
  };
}

/**
 * 스탯 실전 경험치를 누적하고, 3회 도달 시 +1 성장.
 * 성장한 스탯 목록을 반환합니다.
 */
export function gainStatExp(
  state: GameState,
  stat: StatKey,
  amount = 1,
): { state: GameState; leveled: StatKey[] } {
  let exp = state.exp[stat] + amount;
  let stats = state.stats;
  const leveled: StatKey[] = [];

  while (exp >= EXP_PER_LEVEL) {
    exp -= EXP_PER_LEVEL;
    stats = { ...stats, [stat]: stats[stat] + 1 };
    leveled.push(stat);
  }

  return {
    state: {
      ...state,
      stats,
      exp: { ...state.exp, [stat]: exp },
    },
    leveled,
  };
}

// ---------------------------------------------------------------------------
// 8. 이벤트 시작
// ---------------------------------------------------------------------------
export function beginEvent(
  state: GameState,
  rng: () => number = Math.random,
): GameState {
  const eventId = pickEventId(state, rng);
  const specials = {
    response: rollSpecial(state.stats.response, rng),
    persuasion: rollSpecial(state.stats.persuasion, rng),
  };
  return {
    ...state,
    phase: 'event',
    currentEventId: eventId,
    clueRevealed: isClueAutoRevealed(state.stats.observation),
    availableSpecial: specials,
    usedChoiceIds: [],
    lastRoll: null,
    resultNarrative: null,
    seenEventIds: state.seenEventIds.includes(eventId)
      ? state.seenEventIds
      : [...state.seenEventIds, eventId],
  };
}

// ---------------------------------------------------------------------------
// 9. 판정 적용
// ---------------------------------------------------------------------------
interface ApplyCheckArgs {
  state: GameState;
  choice: Choice;
  roll: number;
  lastLogId: () => number;
}

/** 일반 판정 선택지 적용 (d20 결과 기반) */
export function applyGeneralChoice({
  state,
  choice,
  roll,
}: ApplyCheckArgs): { state: GameState; result: RollResult; logs: LogEntry[] } {
  const difficulty = choice.difficulty ?? DIFFICULTY.normal;
  const { success, isCrit, isCritFail } = resolveCheck(roll, difficulty);
  const stat = choice.stat ?? 'observation';
  const event = getEvent(state.currentEventId);
  const logs: LogEntry[] = [];

  let hp = state.hp;
  let san = state.san;
  let next: GameState = { ...state };
  let narrative: string;
  let revealedClue = state.clueRevealed;

  const bonus: Effects | undefined = success ? choice.successEffects : choice.failEffects;
  const hpDelta = bonus?.hp ?? 0;
  const sanDelta = bonus?.san ?? 0;

  if (success) {
    narrative = choice.successText;
    // 판정에 성공해도 극심한 긴장으로 SAN 1 소모
    san -= GENERAL_SUCCESS_SAN_COST;
    hp += hpDelta;
    san += sanDelta;

    if (isCrit) {
      hp = Math.min(state.maxHp, hp + 1);
      logs.push({
        id: -1,
        at: Date.now(),
        tone: 'good',
        message: '★ 대성공! 주사위가 20을 향해 멈췄다. 긴장이 풀리며 체력이 1 회복된다.',
      });
    }

    // 실전 경험치
    const gained = gainStatExp(next, stat, 1);
    next = gained.state;
    for (const s of gained.leveled) {
      const label = s === 'observation' ? '관찰' : s === 'response' ? '대응' : '화술';
      logs.push({
        id: -1,
        at: Date.now(),
        tone: 'level',
        message: `실전을 겪으며 ${label} 능력이 상승했다! (${label} +1)`,
      });
    }

    // 관찰 판정 성공 시 숨겨진 단서 공개
    if (stat === 'observation' && event && !isClueAutoRevealed(state.stats.observation)) {
      revealedClue = true;
    }

    next.totals = {
      ...next.totals,
      successes: next.totals.successes + 1,
      crits: next.totals.crits + (isCrit ? 1 : 0),
    };

    if (isClueAutoRevealed(state.stats.observation) && stat === 'observation' && event) {
      narrative += `\n\n${event.clue}`;
    }
  } else {
    narrative = choice.failText;
    // 실패: HP 1 고정 피해 + 선택지 추가 피해
    hp -= FAIL_HP_DAMAGE;
    hp += hpDelta;
    san += sanDelta;
    if (isCritFail) {
      san -= 1;
    }
    revealedClue = state.clueRevealed;

    next.totals = {
      ...next.totals,
      failures: next.totals.failures + 1,
      critFails: next.totals.critFails + (isCritFail ? 1 : 0),
    };

    if (event?.dreadText) {
      narrative += `\n\n${event.dreadText}`;
    }
  }

  const beforeHp = state.hp;
  const beforeSan = state.san;
  next = {
    ...next,
    hp: Math.max(0, Math.min(state.maxHp, hp)),
    san: Math.max(0, Math.min(state.maxSan, san)),
    clueRevealed: revealedClue,
    usedChoiceIds: [...state.usedChoiceIds, choice.id],
  };
  next.totals = {
    ...next.totals,
    hpLost: next.totals.hpLost + Math.max(0, beforeHp - next.hp),
    sanLost: next.totals.sanLost + Math.max(0, beforeSan - next.san),
  };

  const result: RollResult = {
    stat,
    roll,
    target: difficulty.target,
    success,
    text: narrative,
    deltaHp: next.hp - beforeHp,
    deltaSan: next.san - beforeSan,
    leveledUp: null,
    revealedClue,
  };

  return { state: next, result, logs };
}

/** 특수 선택지 적용 (주사위 없이 100% 즉시 대성공) */
export function applySpecialChoice({
  state,
  choice,
}: {
  state: GameState;
  choice: Choice;
}): { state: GameState; result: RollResult; logs: LogEntry[] } {
  const stat = choice.stat ?? 'response';
  const logs: LogEntry[] = [];

  let next: GameState = { ...state };
  next = {
    ...next,
    hp: Math.min(state.maxHp, state.hp),
    san: Math.min(state.maxSan, state.san + SPECIAL_HIT_RECOVERY_SAN),
    usedChoiceIds: [...state.usedChoiceIds, choice.id],
  };

  const gained = gainStatExp(next, stat, 1);
  next = gained.state;
  for (const s of gained.leveled) {
    const label = s === 'observation' ? '관찰' : s === 'response' ? '대응' : '화술';
    logs.push({
      id: -1,
      at: Date.now(),
      tone: 'level',
      message: `실전을 겪으며 ${label} 능력이 상승했다! (${label} +1)`,
    });
  }

  next.totals = {
    ...next.totals,
    specials: next.totals.specials + 1,
    successes: next.totals.successes + 1,
  };

  const narrative =
    choice.specialText ??
    choice.successText ??
    '주사위 없이, 완벽하게 위기를 넘겼다.';

  const result: RollResult = {
    stat,
    roll: 20,
    target: 0,
    success: true,
    text: narrative,
    deltaHp: next.hp - state.hp,
    deltaSan: next.san - state.san,
    leveledUp: gained.leveled[0] ?? null,
    revealedClue: next.clueRevealed,
  };

  return { state: next, result, logs };
}

// ---------------------------------------------------------------------------
// 10. 턴 진행 / 엔딩 판정
// ---------------------------------------------------------------------------
/** 상태 게이지가 0이면 엔딩으로 전환 */
export function checkGaugeEnding(state: GameState): Ending | null {
  if (state.san <= 0) return ENDINGS.assimilation;
  if (state.hp <= 0) return ENDINGS.collapse;
  return null;
}

export function makeEnding(kind: EndingKind): Ending {
  return ENDINGS[kind];
}

/**
 * 판정 결과를 반영한 뒤 다음 단계로 넘깁니다.
 * - HP/SAN 0 → 엔딩
 * - 시간 경과(20분) → 06:00 도달 시 해피엔딩
 * - 정각 도달 → 정비 이벤트
 * - 그 외 → 다음 이벤트
 */
export function advanceAfterResult(
  state: GameState,
  rng: () => number = Math.random,
): GameState {
  const gaugeEnding = checkGaugeEnding(state);
  if (gaugeEnding) {
    return {
      ...state,
      phase: 'ending',
      ending: gaugeEnding,
    };
  }

  // 현재 이벤트를 해결한 것으로 기록
  const event = getEvent(state.currentEventId);
  const resolved = event
    ? [
        ...state.resolvedEvents,
        {
          id: event.id,
          title: event.title,
          success: state.lastRoll?.success ?? false,
        },
      ]
    : state.resolvedEvents;

  // 시간 경과
  const minutes = state.minutes + MINUTES_PER_TURN;
  const turn = state.turn;

  if (minutes >= END_MINUTES) {
    return {
      ...state,
      phase: 'ending',
      ending: ENDINGS.happy,
      minutes: END_MINUTES,
      turn: MAX_TURN,
      resolvedEvents: resolved,
      maintenancePending: false,
    };
  }

  // 정각 정비 (01:00 ~ 05:00)
  if (isMaintenanceMinute(minutes)) {
    return {
      ...state,
      phase: 'maintenance',
      minutes,
      turn: turn + 1,
      resolvedEvents: resolved,
      maintenancePending: true,
    };
  }

  // 다음 이벤트
  const next = beginEvent(
    {
      ...state,
      minutes,
      turn,
      resolvedEvents: resolved,
      resultNarrative: null,
      lastRoll: null,
    },
    rng,
  );
  return next;
}

/** 정비 선택 적용 */
export function applyMaintenance(
  state: GameState,
  choice: MaintenanceChoice,
): { state: GameState; message: string } {
  let next: GameState = { ...state, maintenancePending: false };
  let message = '';

  switch (choice) {
    case 'observation':
      next = { ...next, stats: { ...next.stats, observation: next.stats.observation + 1 } };
      message = '매장 CCTV와 사각지대를 점검했다. 관찰 능력이 상승했다! (관찰 +1)';
      break;
    case 'response':
      next = { ...next, stats: { ...next.stats, response: next.stats.response + 1 } };
      message = '비상구를 확인하고 몸을 풀었다. 대응 능력이 상승했다! (대응 +1)';
      break;
    case 'persuasion':
      next = { ...next, stats: { ...next.stats, persuasion: next.stats.persuasion + 1 } };
      message = '포스기 멘트를 연습했다. 화술 능력이 상승했다! (화술 +1)';
      break;
    case 'hp-rest':
      next = {
        ...next,
        hp: Math.min(next.maxHp, next.hp + 2),
      };
      message = '따뜻한 캔커피를 마시며 휴식했다. 체력이 2 회복되었다. (HP +2)';
      break;
    case 'san-rest':
      next = {
        ...next,
        san: Math.min(next.maxSan, next.san + 2),
      };
      message = '캔커피의 온기를 느끼며 숨을 골랐다. 정신력이 2 회복되었다. (SAN +2)';
      break;
  }

  return { state: next, message };
}

/** 정비 선택 후 다음 이벤트 시작 */
export function afterMaintenance(
  state: GameState,
  rng: () => number = Math.random,
): GameState {
  return beginEvent(
    {
      ...state,
      phase: 'event',
      resultNarrative: null,
      lastRoll: null,
    },
    rng,
  );
}

export const MAINTENANCE_CARDS = MAINTENANCE_OPTIONS;

// ---------------------------------------------------------------------------
// 11. UI 헬퍼
// ---------------------------------------------------------------------------
export function generalChoicesOf(event: GameEvent): Choice[] {
  return event.generalChoices;
}

export function observationChoiceOf(event: GameEvent): Choice | null {
  return event.generalChoices.find((c) => c.stat === 'observation') ?? null;
}

/** 관찰 저스탯(0~2)에서 숨겨진 단서가 아직 공개되지 않았는지 */
export function shouldShowClueAction(state: GameState, event: GameEvent): boolean {
  if (isClueAutoRevealed(state.stats.observation)) return false;
  if (state.clueRevealed) return false;
  return !!observationChoiceOf(event);
}

/** 진행도 (0~1) */
export function progressRatio(state: GameState): number {
  return Math.min(1, (state.minutes - START_MINUTES) / (END_MINUTES - START_MINUTES));
}

/** 정비 이벤트까지 남은 턴 수 (없으면 null) */
export function turnsUntilMaintenance(state: GameState): number | null {
  for (let i = 1; i <= 18; i++) {
    const target = state.minutes + i * MINUTES_PER_TURN;
    if (target >= END_MINUTES) return null;
    if (isMaintenanceMinute(target)) return i;
  }
  return null;
}

/** 남은 시간 텍스트 */
export function remainingText(state: GameState): string {
  const remain = Math.max(0, END_MINUTES - state.minutes);
  const h = Math.floor(remain / 60);
  const m = remain % 60;
  if (h === 0) return `${m}분 남음`;
  return `${h}시간 ${m}분 남음`;
}

/** 엔딩 요약 통계 */
export function endingSummary(state: GameState) {
  return {
    turn: state.turn,
    clock: formatClock(state.minutes),
    hp: state.hp,
    san: state.san,
    stats: state.stats,
    totals: state.totals,
    resolved: state.resolvedEvents.length,
  };
}

export const DIFFICULTIES = DIFFICULTY;
