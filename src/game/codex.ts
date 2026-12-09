// ============================================================================
// src/game/codex.ts
// 심야 근무 수칙 도감 — 점진적 해금 + localStorage 영구 저장
// ============================================================================

import {
  DEFAULT_UNLOCKED_RULES,
  ENDINGS,
  LOCKED_RULE_TEXT,
  NIGHT_SHIFT_RULES,
} from './data';
import type { EndingKind } from './types';

export const CODEX_STORAGE_KEY = 'midnight-store-trpg:unlocked-rules:v1';

function isValidIndex(i: number): boolean {
  return Number.isInteger(i) && i >= 0 && i < NIGHT_SHIFT_RULES.length;
}

/** 기본 해금 집합 (1번 수칙 = 인덱스 0) */
export function defaultUnlocked(): Set<number> {
  return new Set(DEFAULT_UNLOCKED_RULES.filter(isValidIndex));
}

/**
 * localStorage에서 해금 목록을 읽습니다.
 * 저장소를 쓸 수 없는 환경(SSR, 프라이빗 모드 등)에서는 기본값을 돌려줍니다.
 */
export function loadUnlockedRules(): Set<number> {
  const base = defaultUnlocked();
  try {
    if (typeof window === 'undefined' || !window.localStorage) return base;
    const raw = window.localStorage.getItem(CODEX_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return base;
    for (const v of parsed) {
      if (typeof v === 'number' && isValidIndex(v)) base.add(v);
    }
  } catch {
    // 저장소 접근 실패는 조용히 무시하고 기본값 사용
  }
  return base;
}

/** localStorage에 해금 목록을 저장합니다. */
export function saveUnlockedRules(unlocked: Set<number>): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const arr = [...unlocked].filter(isValidIndex).sort((a, b) => a - b);
    window.localStorage.setItem(CODEX_STORAGE_KEY, JSON.stringify(arr));
  } catch {
    // 저장 실패는 게임 진행을 막지 않습니다.
  }
}

/**
 * 수칙을 해금하고, 새로 해금된 항목만 돌려줍니다.
 * (변경이 없으면 빈 배열)
 */
export function unlockRules(
  unlocked: Set<number>,
  indices: number[],
): { unlocked: Set<number>; newlyUnlocked: number[] } {
  const next = new Set(unlocked);
  const newlyUnlocked: number[] = [];
  for (const i of indices) {
    if (isValidIndex(i) && !next.has(i)) {
      next.add(i);
      newlyUnlocked.push(i);
    }
  }
  if (newlyUnlocked.length > 0) saveUnlockedRules(next);
  return { unlocked: next, newlyUnlocked };
}

/** 배드엔딩을 맞이했을 때 해금되는 수칙 */
export function endingUnlocks(kind: EndingKind): number[] {
  return ENDINGS[kind]?.unlocks ?? [];
}

/** 수칙 기록 초기화 (테스트용) */
export function resetUnlockedRules(): Set<number> {
  const fresh = defaultUnlocked();
  saveUnlockedRules(fresh);
  return fresh;
}

export interface RuleEntry {
  index: number;
  unlocked: boolean;
  /** 표시할 본문 (미해금이면 잠금 문구) */
  text: string;
}

/** 모달 표시용 수칙 목록 */
export function buildRuleEntries(unlocked: Set<number>): RuleEntry[] {
  return NIGHT_SHIFT_RULES.map((rule, index) => ({
    index,
    unlocked: unlocked.has(index),
    text: unlocked.has(index) ? rule : LOCKED_RULE_TEXT,
  }));
}

export function unlockedCount(unlocked: Set<number>): number {
  return [...unlocked].filter(isValidIndex).length;
}

export const TOTAL_RULES = NIGHT_SHIFT_RULES.length;
