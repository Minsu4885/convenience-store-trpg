import type { TextSegment } from '../game/types';

interface ClueTextProps {
  segments: TextSegment[];
  /** 붉게 빛나야 하는 단서 문구 */
  active: Set<string>;
  className?: string;
}

/**
 * 본문 조각을 렌더링합니다.
 * clue=true 이면서 active 에 포함된 문구만 붉은 굵은 글씨 + 붉은 광채로 표시합니다.
 * (마커 [[ ]] 는 이미 제거된 상태)
 */
export default function ClueText({ segments, active, className = '' }: ClueTextProps) {
  return (
    <span className={className}>
      {segments.map((seg, i) => {
        if (!seg.clue) return <span key={i}>{seg.text}</span>;
        const lit = active.has(seg.text);
        if (!lit) return <span key={i}>{seg.text}</span>;
        return (
          <span
            key={i}
            className="clue-glow font-bold text-red-500"
            style={{
              textShadow:
                '0 0 6px rgba(239,68,68,0.55), 0 0 18px rgba(220,38,38,0.35)',
            }}
          >
            {seg.text}
          </span>
        );
      })}
    </span>
  );
}
