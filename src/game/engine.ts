// ============================================================================
// src/game/engine.ts
// 핵심 게임 로직 — 순수 함수 + 상태 전이 엔진
// ----------------------------------------------------------------------------
// UI(src/App.tsx)는 이 파일의 함수만 호출하고, 로직은 전부 여기에 둡니다.
// ============================================================================

import {
  DEFAULT_UNLOCKED_RULES,
  DIFFICULTY,
  ENDINGS,
  EVENTS,
  EVENT_BY_ID,
  MAINTENANCE_MINUTES,
  MAINTENANCE_OPTIONS,
} from './data';
import type {
  Choice,
  Difficulty,
  Effects,
  Ending,
  EndingKind,
  GameEvent,
  GameState,
  LogEntry,
  MaintenanceChoice,
  RollResult,
  StatKey,
  TextSegment,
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
/** 특수 선택지 등장 확률: 5% + (스탯 × 8%), 최대 85% */
export const SPECIAL_BASE_CHANCE = 5;
export const SPECIAL_PER_STAT = 8;
export const SPECIAL_MAX_CHANCE = 85;

/** 관찰 단서 자동 포착 기준 스탯 */
export const CLUE_AUTO_THRESHOLD = 3;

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

// ---------------------------------------------------------------------------
// 3. 특수 선택지 등장 확률
//    공식: 5% + (스탯 수치 × 8%), 최대 85%
// ---------------------------------------------------------------------------
export function specialChoiceChance(statValue: number): number {
  return Math.min(
    SPECIAL_MAX_CHANCE,
    SPECIAL_BASE_CHANCE + Math.max(0, statValue) * SPECIAL_PER_STAT,
  );
}

export function rollSpecial(
  statValue: number,
  rng: () => number = Math.random,
): boolean {
  const chance = specialChoiceChance(statValue);
  return rng() * 100 < chance;
}

// ---------------------------------------------------------------------------
// 4. 이벤트 선택 — 중복 없이 셔플된 18개를 순서대로 진행
// ---------------------------------------------------------------------------
/** Fisher-Yates 셔플 (원본 불변) */
export function shuffle<T>(items: T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * 이번 판에서 진행할 이벤트 큐를 만듭니다.
 * 전체 이벤트 풀에서 중복 없이 18개를 무작위 추출합니다.
 * 풀에 18개 미만이면 있는 만큼만, 18개를 넘으면 무작위 18개만 뽑습니다.
 */
export function buildRunQueue(rng: () => number = Math.random): string[] {
  const shuffled = shuffle(EVENTS, rng);
  return shuffled.slice(0, Math.min(MAX_TURN, shuffled.length)).map((e) => e.id);
}

export function getEvent(id: string | null): GameEvent | null {
  if (!id) return null;
  return EVENT_BY_ID[id] ?? null;
}

// ---------------------------------------------------------------------------
// 5. 본문 [[단서]] 파싱 — 관찰 스탯에 따른 인라인 강조
// ---------------------------------------------------------------------------
const CLUE_RE = /\[\[([^\]]+)\]\]/g;

/** 본문을 조각으로 나눕니다. clue=true 인 조각이 강조 대상입니다. */
export function parseClueSegments(text: string): TextSegment[] {
  const segments: TextSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  CLUE_RE.lastIndex = 0;
  while ((match = CLUE_RE.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: text.slice(lastIndex, match.index), clue: false });
    }
    segments.push({ text: match[1], clue: true });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), clue: false });
  }
  return segments;
}

/** 마커만 제거한 평문 (타자기 애니메이션 글자 수 계산용) */
export function stripClueMarkers(text: string): string {
  return text.replace(CLUE_RE, (_, inner: string) => inner);
}

/** 관찰 스탯으로 단서가 자동 공개되는지 */
export function isClueAutoRevealed(observation: number): boolean {
  return observation >= CLUE_AUTO_THRESHOLD;
}

/**
 * 이벤트 본문에서 특정 시점에 붉게 빛나야 하는 단서 문구 목록.
 * - 관찰 3 이상: 이벤트 등장 즉시 모두 공개
 * - 관찰 0~2: [관찰] 판정 성공(clueRevealed) 시 공개
 */
export function activeClues(
  event: GameEvent | null,
  observation: number,
  clueRevealed: boolean,
): Set<string> {
  if (!event || event.calm) return new Set();
  if (!isClueAutoRevealed(observation) && !clueRevealed) return new Set();
  const out = new Set<string>();
  for (const seg of parseClueSegments(event.description)) {
    if (seg.clue) out.add(seg.text);
  }
  return out;
}

// ---------------------------------------------------------------------------
// 6. 행동 성격에 따른 소모 자원
//    육체적(대응) → HP / 정신적(관찰·화술) → SAN
// ---------------------------------------------------------------------------
export type CostResource = 'hp' | 'san';

/** 이 스탯의 행동이 소모/피해 입는 자원 */
export function costResourceOf(stat: StatKey | undefined): CostResource {
  return stat === 'response' ? 'hp' : 'san';
}

export const GAUGE_KO: Record<CostResource, string> = { hp: '체력', san: '정신력' };

/** 성공 시 소모량 (긴장 비용) */
export const SUCCESS_COST = 1;
/** 실패 시 기본 피해량 */
export const FAIL_COST = 1;
/** 크리티컬 실패 시 추가 피해량 */
export const CRIT_FAIL_EXTRA = 1;
/** 크리티컬 성공 시 회복량 */
export const CRIT_HEAL = 1;

// ---------------------------------------------------------------------------
// 7. 초기 상태 / 캐릭터 설정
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
    runQueue: [],
    queueIndex: 0,
    currentEventId: null,
    clueRevealed: false,
    availableSpecial: { response: false, persuasion: false },
    usedChoiceIds: [],
    maintenancePending: false,
    lastRoll: null,
    resultNarrative: null,
    resolvedEvents: [],
    ending: null,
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
// 8. 상태 게이지 / 스탯 적용
// ---------------------------------------------------------------------------
export function clampGauges(state: GameState): GameState {
  return {
    ...state,
    hp: Math.max(0, Math.min(state.maxHp, state.hp)),
    san: Math.max(0, Math.min(state.maxSan, state.san)),
  };
}

const STAT_KO: Record<StatKey, string> = {
  observation: '관찰',
  response: '대응',
  persuasion: '화술',
};

/**
 * 스탯 실전 경험치를 누적하고, 3회 도달 시 +1 성장.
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

function levelLogs(leveled: StatKey[]): LogEntry[] {
  return leveled.map((s) => ({
    id: -1,
    at: Date.now(),
    tone: 'level' as const,
    message: `실전을 겪으며 ${STAT_KO[s]} 능력이 상승했다! (${STAT_KO[s]} +1)`,
  }));
}

// ---------------------------------------------------------------------------
// 9. 이벤트 시작
// ---------------------------------------------------------------------------
export function beginEvent(
  state: GameState,
  rng: () => number = Math.random,
): GameState {
  // 큐가 없으면 새로 뽑는다 (게임 시작 시점)
  const runQueue = state.runQueue.length > 0 ? state.runQueue : buildRunQueue(rng);
  const queueIndex = state.runQueue.length > 0 ? state.queueIndex : 0;

  let eventId = runQueue[queueIndex];
  // 풀 고갈 안전장치
  if (!eventId) {
    const fallback = shuffle(EVENTS, rng)[0];
    eventId = fallback.id;
  }

  const event = getEvent(eventId);
  const isCalm = !!event?.calm;

  const specials = isCalm
    ? { response: false, persuasion: false }
    : {
        response: rollSpecial(state.stats.response, rng),
        persuasion: rollSpecial(state.stats.persuasion, rng),
      };

  return {
    ...state,
    phase: 'event',
    runQueue,
    queueIndex,
    currentEventId: eventId,
    clueRevealed: isClueAutoRevealed(state.stats.observation),
    availableSpecial: specials,
    usedChoiceIds: [],
    lastRoll: null,
    resultNarrative: null,
  };
}

// ---------------------------------------------------------------------------
// 10. 판정 적용
// ---------------------------------------------------------------------------
interface ApplyCheckArgs {
  state: GameState;
  choice: Choice;
  roll: number;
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

  const resource = costResourceOf(stat);
  const label = GAUGE_KO[resource];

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

    if (isCrit) {
      // 대성공: 해당 자원 회복, 소모 없음
      if (resource === 'hp') hp = Math.min(state.maxHp, hp + CRIT_HEAL);
      else san = Math.min(state.maxSan, san + CRIT_HEAL);
      logs.push({
        id: -1,
        at: Date.now(),
        tone: 'good',
        message: `★ 대성공! 긴장이 풀리며 ${label}이 1 회복된다.`,
      });
    } else {
      // 성공해도 행동 성격에 따라 자원 1 소모
      if (resource === 'hp') hp -= SUCCESS_COST;
      else san -= SUCCESS_COST;
    }

    hp += hpDelta;
    san += sanDelta;

    const gained = gainStatExp(next, stat, 1);
    next = gained.state;
    logs.push(...levelLogs(gained.leveled));

    // [관찰] 판정 성공 시 숨겨진 단서 공개
    if (stat === 'observation' && event && !isClueAutoRevealed(state.stats.observation)) {
      revealedClue = true;
      if (event.hasClue) {
        logs.push({
          id: -1,
          at: Date.now(),
          tone: 'good',
          message: '이상 현상의 단서가 드러났다.',
        });
      }
    }

    next.totals = {
      ...next.totals,
      successes: next.totals.successes + 1,
      crits: next.totals.crits + (isCrit ? 1 : 0),
    };
  } else {
    narrative = choice.failText;

    // 실패: 행동 성격에 맞는 자원 1 피해
    if (resource === 'hp') hp -= FAIL_COST;
    else san -= FAIL_COST;

    if (isCritFail) {
      if (resource === 'hp') hp -= CRIT_FAIL_EXTRA;
      else san -= CRIT_FAIL_EXTRA;
      logs.push({
        id: -1,
        at: Date.now(),
        tone: 'bad',
        message: `✕ 대실패 — ${label}이 1 더 소모되었다.`,
      });
    }

    hp += hpDelta;
    san += sanDelta;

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
  const event = getEvent(state.currentEventId);

  let next: GameState = {
    ...state,
    hp: Math.min(state.maxHp, state.hp),
    san: Math.min(state.maxSan, state.san + SPECIAL_HIT_RECOVERY_SAN),
    usedChoiceIds: [...state.usedChoiceIds, choice.id],
  };

  const gained = gainStatExp(next, stat, 1);
  next = gained.state;
  logs.push(...levelLogs(gained.leveled));

  next.totals = {
    ...next.totals,
    specials: next.totals.specials + 1,
    successes: next.totals.successes + 1,
  };

  // 특수 선택지로 상황을 완벽히 넘겼으므로 단서도 함께 파악된 것으로 처리
  const revealedClue =
    next.clueRevealed || (!!event?.hasClue && !event.calm ? true : next.clueRevealed);
  next = { ...next, clueRevealed: revealedClue };

  const narrative =
    choice.specialText ?? choice.successText ?? '주사위 없이, 완벽하게 위기를 넘겼다.';

  const result: RollResult = {
    stat,
    roll: 20,
    target: 0,
    success: true,
    text: narrative,
    deltaHp: next.hp - state.hp,
    deltaSan: next.san - state.san,
    leveledUp: gained.leveled[0] ?? null,
    revealedClue,
  };

  return { state: next, result, logs };
}

/** 정상 손님 응대 적용 (주사위 없음, 보상 지급) */
export function applyCalmChoice({
  state,
  choice,
}: {
  state: GameState;
  choice: Choice;
}): { state: GameState; result: RollResult; logs: LogEntry[] } {
  const event = getEvent(state.currentEventId);
  const reward = event?.reward ?? { hp: 1, san: 1 };
  const hp = Math.min(state.maxHp, state.hp + (reward.hp ?? 0));
  const san = Math.min(state.maxSan, state.san + (reward.san ?? 0));

  const next: GameState = {
    ...state,
    hp,
    san,
    usedChoiceIds: [...state.usedChoiceIds, choice.id],
    totals: {
      ...state.totals,
      successes: state.totals.successes + 1,
    },
  };

  const parts: string[] = [];
  if (hp - state.hp > 0) parts.push(`체력 +${hp - state.hp}`);
  if (san - state.san > 0) parts.push(`정신력 +${san - state.san}`);

  const result: RollResult = {
    stat: choice.stat ?? 'persuasion',
    roll: 0,
    target: 0,
    success: true,
    text: choice.successText,
    deltaHp: hp - state.hp,
    deltaSan: san - state.san,
    leveledUp: null,
    revealedClue: false,
  };

  const logs: LogEntry[] = [];
  if (parts.length > 0) {
    logs.push({
      id: -1,
      at: Date.now(),
      tone: 'good',
      message: `평범한 손님을 잘 응대했다. ${parts.join(', ')} 회복.`,
    });
  }

  return { state: next, result, logs };
}

// ---------------------------------------------------------------------------
// 11. 턴 진행 / 엔딩 판정
// ---------------------------------------------------------------------------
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

  if (isMaintenanceMinute(minutes)) {
    return {
      ...state,
      phase: 'maintenance',
      minutes,
      turn: turn + 1,
      resolvedEvents: resolved,
      maintenancePending: true,
      lastRoll: null,
      resultNarrative: null,
    };
  }

  // 다음 이벤트: 큐에서 하나 진행
  return beginEvent(
    {
      ...state,
      minutes,
      turn: turn + 1,
      queueIndex: state.queueIndex + 1,
      resolvedEvents: resolved,
      resultNarrative: null,
      lastRoll: null,
    },
    rng,
  );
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
      next = { ...next, hp: Math.min(next.maxHp, next.hp + 2) };
      message = '따뜻한 캔커피를 마시며 휴식했다. 체력이 2 회복되었다. (HP +2)';
      break;
    case 'san-rest':
      next = { ...next, san: Math.min(next.maxSan, next.san + 2) };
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
// 12. 수칙 해금
// ---------------------------------------------------------------------------
/** 이번 판에서 해금할 수칙 인덱스 모으기 (이벤트 무사 통과 기준) */
export function ruleUnlocksForEvent(event: GameEvent | null): number[] {
  if (!event) return [];
  return event.unlocks ?? [];
}

export const INITIAL_UNLOCKED_RULES = DEFAULT_UNLOCKED_RULES;

// ---------------------------------------------------------------------------
// 13. UI 헬퍼
// ---------------------------------------------------------------------------
export function observationChoiceOf(event: GameEvent): Choice | null {
  return event.generalChoices.find((c) => c.stat === 'observation') ?? null;
}

/** 관찰 저스탯(0~2)에서 숨겨진 단서를 찾는 [관찰] 행동이 필요한지 */
export function shouldShowClueAction(state: GameState, event: GameEvent): boolean {
  if (isClueAutoRevealed(state.stats.observation)) return false;
  if (state.clueRevealed) return false;
  if (!event.hasClue) return false;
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
