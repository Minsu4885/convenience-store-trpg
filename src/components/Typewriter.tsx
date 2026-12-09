import { useEffect, useMemo, useRef, useState } from 'react';
import type { TextSegment } from '../game/types';

interface TypewriterProps {
  text: string;
  /** 글자당 지연(ms) */
  speed?: number;
  /** 즉시 전체 표시 */
  instant?: boolean;
  className?: string;
  /** 완료 시 콜백 */
  onDone?: () => void;
  /**
   * [[단서]] 마커를 파싱한 조각 목록 (text 에서 마커를 뺀 평문 기준).
   * 주어지면 타자기 효과와 함께 단서만 붉게 강조해서 렌더링합니다.
   */
  segments?: TextSegment[];
  /** 붉게 빛날 단서 문구 집합 */
  activeClues?: Set<string>;
}

const CLUE_STYLE = {
  textShadow: '0 0 6px rgba(239,68,68,0.55), 0 0 18px rgba(220,38,38,0.35)',
} as const;

/**
 * 타자기 텍스트 출력. 줄바꿈(\n\n)은 문단으로 유지됩니다.
 * segments/activeClues 가 주어지면 [[단서]] 부분만 붉은 광채로 출력합니다.
 * 클릭하면 즉시 전체 출력을 건너뜁니다.
 */
export default function Typewriter({
  text,
  speed = 18,
  instant = false,
  className = '',
  onDone,
  segments,
  activeClues,
}: TypewriterProps) {
  const [shown, setShown] = useState(instant ? text.length : 0);
  const doneRef = useRef(false);

  useEffect(() => {
    doneRef.current = false;
    const total = Array.from(text).length;

    if (instant) {
      setShown(total);
      if (!doneRef.current) {
        doneRef.current = true;
        onDone?.();
      }
      return;
    }
    setShown(0);

    let index = 0;
    let timer: number | undefined;

    const tick = () => {
      index += 1;
      setShown(index);
      if (index >= total) {
        if (!doneRef.current) {
          doneRef.current = true;
          onDone?.();
        }
        return;
      }
      const ch = Array.from(text)[index - 1];
      const pause = ch === '.' || ch === '—' ? speed * 6 : ch === ',' ? speed * 3 : speed;
      timer = window.setTimeout(tick, pause);
    };

    timer = window.setTimeout(tick, speed);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, instant, speed]);

  const total = useMemo(() => Array.from(text).length, [text]);
  const finished = shown >= total;

  /** 조각들을 문단 단위로 묶고, 현재 출력된 글자 수까지만 잘라 렌더링 */
  const paragraphs = useMemo(() => {
    if (!segments) return null;
    const groups: TextSegment[][] = [[]];
    for (const seg of segments) {
      const parts = seg.text.split('\n\n');
      parts.forEach((part, idx) => {
        if (idx > 0) groups.push([]);
        if (part.length > 0) {
          groups[groups.length - 1].push({ text: part, clue: seg.clue });
        }
      });
    }
    return groups;
  }, [segments]);

  const content = (() => {
    if (!paragraphs) {
      return text
        .slice(0, shown)
        .split('\n\n')
        .map((para, i) => (
          <p key={i} className="mb-3 last:mb-0">
            {para}
          </p>
        ));
    }

    let budget = shown;
    return paragraphs.map((para, pi) => {
      if (budget <= 0) return null;
      const nodes = para.map((seg, si) => {
        if (budget <= 0) return null;
        const chars = Array.from(seg.text);
        const take = Math.min(chars.length, budget);
        budget -= take;
        const slice = chars.slice(0, take).join('');
        if (!seg.clue) return <span key={si}>{slice}</span>;
        const lit = !!activeClues?.has(seg.text);
        return (
          <span
            key={si}
            className={lit ? 'clue-glow font-bold text-red-500' : undefined}
            style={lit ? CLUE_STYLE : undefined}
          >
            {slice}
          </span>
        );
      });
      return (
        <p key={pi} className="mb-3 last:mb-0">
          {nodes}
        </p>
      );
    });
  })();

  return (
    <div
      className={`whitespace-pre-wrap leading-[1.85] ${className}`}
      onClick={() => {
        if (!finished) setShown(total);
      }}
      role="text"
    >
      {content}
      {!finished && (
        <span className="ml-0.5 inline-block h-[1em] w-[7px] translate-y-[2px] animate-blink-slow bg-fluor-400/80" />
      )}
    </div>
  );
}
