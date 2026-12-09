// ============================================================================
// src/game/types.ts
// 게임 전역에서 사용하는 모든 데이터 타입 정의
// ============================================================================

/** 핵심 스탯 키 3종 */
export type StatKey = 'observation' | 'response' | 'persuasion';

/** 상태 게이지 키 2종 */
export type GaugeKey = 'hp' | 'san';

/** 스탯 한글 표기 */
export const STAT_LABEL: Record<StatKey, string> = {
  observation: '관찰',
  response: '대응',
  persuasion: '화술',
};

/** 게이지 한글 표기 */
export const GAUGE_LABEL: Record<GaugeKey, string> = {
  hp: '체력',
  san: '정신력',
};

/** 주사위 판정에 사용되는 스탯 (관찰/대응/화술) */
export type CheckStat = StatKey;

/** 선택지 종류 */
export type ChoiceKind =
  | 'observation' // [관찰] 일반 판정
  | 'response' // [대응] 일반 판정
  | 'persuasion' // [화술] 일반 판정
  | 'special-response' // [대응 - 특수] 즉시 대성공
  | 'special-persuasion' // [화술 - 특수] 즉시 대성공
  | 'calm'; // 정상 손님 응대 (주사위 없음, 즉시 해결)

/** 선택지 타입 */
export type ChoiceType = 'general' | 'special' | 'calm';

/** 판정 난이도 (d20 목표치, "이상 성공") */
export interface Difficulty {
  /** 목표 눈금. d20 >= target 이면 성공 */
  target: number;
  /** 난이도 등급 키 */
  tier: DifficultyTier;
}

/** 난이도 등급 */
export type DifficultyTier = 'easy' | 'normal' | 'hard' | 'brutal';

/** 스탯 성장/판정 결과에 따른 효과 */
export interface Effects {
  hp?: number; // 음수 = 피해, 양수 = 회복
  san?: number;
  /** 실전 경험치(해당 스탯 성공 카운트) 증가 */
  exp?: Partial<Record<StatKey, number>>;
}

/** 이벤트 일반 선택지 */
export interface Choice {
  id: string;
  type: ChoiceType;
  kind: ChoiceKind;
  /** 버튼에 표시될 문구 */
  label: string;
  /** 이 선택지가 사용하는 스탯 (특수 선택지는 대응/화술) */
  stat?: StatKey;
  /** 판정 난이도 (일반 판정 선택지만) */
  difficulty?: Difficulty;
  /** 판정 성공 시 서사 */
  successText: string;
  /** 판정 실패 시 서사 */
  failText: string;
  /** 성공 시 추가 효과 */
  successEffects?: Effects;
  /** 실패 시 추가 피해 */
  failEffects?: Effects;
  /** 특수 선택지 즉시 성공 시 서사 (successText 재사용 가능) */
  specialText?: string;
}

/** 괴담 이벤트 시나리오 */
export interface GameEvent {
  id: string;
  /** 이벤트 제목 */
  title: string;
  /** 손님/현상 유형 태그 */
  tag: string;
  /**
   * 이벤트 본문.
   * `[[강조할 단서]]` 문법으로 관찰 단서를 표시합니다.
   * 관찰 0~2: 마커만 숨기고 일반 텍스트로 출력 (판정 성공 시 붉게 빛남)
   * 관찰 3+: 이벤트 등장 즉시 붉게 빛남
   */
  description: string;
  /** 이 이벤트를 무사히 넘겼을 때 해금되는 수칙 인덱스 (0-based) */
  unlocks: number[];
  /** 일반 선택지 목록 (관찰/대응/화술) */
  generalChoices: Choice[];
  /** [대응 - 특수] 긴급 회피 (없으면 null) */
  responseSpecial: Choice | null;
  /** [화술 - 특수] 기만/설득 (없으면 null) */
  persuasionSpecial: Choice | null;
  /** SVG 비주얼 장면 키 */
  scene: SceneKey;
  /** 실패했을 때의 심리 묘사 (판정 실패 시 뒤에 붙음) */
  dreadText?: string;
  /** 평범한 정상 손님 이벤트 여부 */
  calm: boolean;
  /** 정상 손님 응대 보상 */
  reward?: Effects;
  /** 본문에 관찰 단서([[ ]])가 존재하는지 */
  hasClue: boolean;
}

/** 중앙 패널 SVG 장면 종류 */
export type SceneKey =
  | 'counter'
  | 'fridge'
  | 'aisle'
  | 'window'
  | 'stockroom'
  | 'register'
  | 'door';

/** ─────────────────────────────────────────────────────────────────────────── */
/** 게임 페이즈 */
export type GamePhase =
  | 'setup' // 캐릭터 설정
  | 'briefing' // 수칙 확인 / 시작
  | 'event' // 이벤트 진행 (선택 대기)
  | 'rolling' // 주사위 판정 연출
  | 'result' // 판정 결과 표시 / 다음 진행
  | 'maintenance' // 정각 정비
  | 'ending'; // 엔딩

/** 주사위 판정 결과 */
export interface RollResult {
  stat: StatKey;
  roll: number;
  target: number;
  success: boolean;
  text: string;
  /** 실제 적용된 효과 */
  deltaHp: number;
  deltaSan: number;
  /** 스탯 성장 여부 */
  leveledUp: StatKey | null;
  /** 이벤트 단서 공개 여부 */
  revealedClue: boolean;
}

/** 토스트 로그 */
export interface LogEntry {
  id: number;
  message: string;
  tone: 'info' | 'good' | 'bad' | 'level' | 'system';
  /** 표시 시간(ms). 엔진에서 생성 */
  at: number;
}

/** 정비 이벤트 종류 */
export type MaintenanceChoice =
  | 'observation'
  | 'response'
  | 'persuasion'
  | 'hp-rest'
  | 'san-rest';

/** 정비 선택지 카드 */
export interface MaintenanceOption {
  id: MaintenanceChoice;
  title: string;
  desc: string;
  stat?: StatKey;
}

/** 엔딩 종류 */
export type EndingKind = 'happy' | 'assimilation' | 'collapse';

export interface Ending {
  kind: EndingKind;
  title: string;
  subtitle: string;
  paragraphs: string[];
  /** 배드엔딩 여부 */
  bad: boolean;
  /** 엔딩을 맞이하면 해금되는 수칙 인덱스 (0-based) */
  unlocks: number[];
}

/** 주사위 굴림 애니메이션 상태 */
export interface DiceAnimationState {
  active: boolean;
  /** 애니메이션 중 표시되는 눈금 */
  face: number;
  stat: StatKey;
  target: number;
}

/** 캐릭터 설정 값 */
export interface CharacterSetup {
  observation: number;
  response: number;
  persuasion: number;
}

/** 전체 게임 상태 */
export interface GameState {
  phase: GamePhase;
  /** 누적 턴 (1 ~ 18) */
  turn: number;
  /** 현재 시각을 00:00 기준 분 단위로 저장 (0 ~ 360) */
  minutes: number;
  hp: number;
  san: number;
  maxHp: number;
  maxSan: number;
  stats: Record<StatKey, number>;
  /** 실전 경험치: 각 스탯 성공 누적 (0 ~ 3) */
  exp: Record<StatKey, number>;
  /** 이번 판 근무에서 진행할 이벤트 큐 (중복 없이 셔플된 18개) */
  runQueue: string[];
  /** 큐에서 현재 진행 위치 */
  queueIndex: number;
  /** 현재 진행중인 이벤트 */
  currentEventId: string | null;
  /** 관찰 저스탯일 때 단서 공개 여부 */
  clueRevealed: boolean;
  /** 이번 이벤트에서 등장한 특수 선택지 여부 (확률 판정 결과) */
  availableSpecial: { response: boolean; persuasion: boolean };
  /** 이번 이벤트에서 이미 사용한 선택지 (중복 방지) */
  usedChoiceIds: string[];
  /** 다음 정비에서 선택할 수 있는 옵션 */
  maintenancePending: boolean;
  /** 마지막 판정 결과 */
  lastRoll: RollResult | null;
  /** 결과 화면 서사 */
  resultNarrative: string | null;
  /** 전체 이벤트 이력 (해피엔딩 요약용) */
  resolvedEvents: { id: string; title: string; success: boolean }[];
  /** 엔딩 */
  ending: Ending | null;
  /** 누적 통계 */
  totals: {
    successes: number;
    failures: number;
    specials: number;
    crits: number;
    critFails: number;
    hpLost: number;
    sanLost: number;
  };
  /** RNG 시드 (테스트 재현용) */
  seed: number;
}

/** 이벤트 난이도 등급 */
export type EventTier = 'mild' | 'normal' | 'dark' | 'nightmare';

// ============================================================================
// 이벤트 작성용 스펙 타입 (data.ts에서 직접 사용)
// ============================================================================

/** 작성용 선택지 스펙 */
export interface ChoiceSpec {
  stat: StatKey;
  label: string;
  /** 판정 성공 시 서사 */
  success: string;
  /** 판정 실패 시 서사 (정상 손님 이벤트에서는 생략 가능) */
  fail?: string;
  /** 난이도 등급 (생략 시 normal) */
  difficulty?: DifficultyTier;
  successEffects?: Effects;
  failEffects?: Effects;
}

/** 작성용 특수 선택지 스펙 */
export interface SpecialSpec {
  label: string;
  text: string;
}

/** 작성용 이벤트 스펙 — data.ts의 EVENT_SPECS에 추가하는 객체 */
export interface EventSpec {
  id: string;
  title: string;
  tag: string;
  scene: SceneKey;
  /** 본문. 단서는 [[ ]] 로 감쌉니다. */
  text: string;
  /** 무사히 넘겼을 때 해금할 수칙 인덱스 (0-based) */
  unlocks?: number[];
  /** 평범한 정상 손님 이벤트 여부 */
  calm?: boolean;
  /** 정상 손님 응대 보상 */
  reward?: Effects;
  choices: ChoiceSpec[];
  responseSpecial?: SpecialSpec;
  persuasionSpecial?: SpecialSpec;
  dreadText?: string;
}

/** 본문 파싱 결과 조각 ([[단서]] 강조 여부 포함) */
export interface TextSegment {
  text: string;
  clue: boolean;
}
