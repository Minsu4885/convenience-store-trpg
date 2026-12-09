import { useEffect, useMemo, useRef, useState } from 'react';

interface TypewriterProps {
  text: string;
  /** 글자당 지연(ms) */
  speed?: number;
  /** 즉시 전체 표시 */
  instant?: boolean;
  className?: string;
  /** 완료 시 콜백 */
  onDone?: () => void;
}

/**
 * 타자기 텍스트 출력. 줄바꿈(\n\n)은 문단으로 유지됩니다.
 * 클릭하면 즉시 전체 출력을 건너뜁니다.
 */
export default function Typewriter({
  text,
  speed = 18,
  instant = false,
  className = '',
  onDone,
}: TypewriterProps) {
  const [shown, setShown] = useState(instant ? text.length : 0);
  const doneRef = useRef(false);

  const characters = useMemo(() => Array.from(text), [text]);

  useEffect(() => {
    doneRef.current = false;
    if (instant) {
      setShown(characters.length);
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
      if (index >= characters.length) {
        if (!doneRef.current) {
          doneRef.current = true;
          onDone?.();
        }
        return;
      }
      const ch = characters[index - 1];
      const pause = ch === '.' || ch === '—' ? speed * 6 : ch === ',' ? speed * 3 : speed;
      timer = window.setTimeout(tick, pause);
    };

    timer = window.setTimeout(tick, speed);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, instant, speed]);

  const visible = characters.slice(0, shown).join('');
  const finished = shown >= characters.length;

  return (
    <div
      className={`whitespace-pre-wrap leading-[1.85] ${className}`}
      onClick={() => {
        if (!finished) setShown(characters.length);
      }}
      role="text"
    >
      {visible.split('\n\n').map((para, i) => (
        <p key={i} className="mb-3 last:mb-0">
          {para}
        </p>
      ))}
      {!finished && (
        <span className="ml-0.5 inline-block h-[1em] w-[7px] translate-y-[2px] animate-blink-slow bg-fluor-400/80" />
      )}
    </div>
  );
}
