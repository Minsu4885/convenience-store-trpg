import { useEffect, useState } from 'react';
import type { SceneKey } from '../game/types';

interface StoreSceneProps {
  scene: SceneKey;
  /** 새벽 진행도 0~1 — 밝아지는 정도를 조정 */
  progress: number;
  /** 공포/긴장 상태에서 흔들림 연출 */
  dread?: boolean;
  /** 이벤트의 손님 실루엣을 보여줄지 */
  showFigure?: boolean;
}

/**
 * 외부 이미지 없이 SVG 벡터 + CSS 조명만으로 편의점 내부를 연출합니다.
 * scene 값에 따라 카메라 앵글(카운터 / 냉장고 / 통로 / 창가 / 창고 / 계산대 / 출입문)이 바뀝니다.
 */
export default function StoreScene({
  scene,
  progress,
  dread = false,
  showFigure = true,
}: StoreSceneProps) {
  const [flickerKey, setFlickerKey] = useState(0);

  // 간헐적 형광등 깜빡임 (연출용)
  useEffect(() => {
    let alive = true;
    const loop = () => {
      if (!alive) return;
      setFlickerKey((k) => k + 1);
      window.setTimeout(loop, 3800 + Math.random() * 5200);
    };
    const t = window.setTimeout(loop, 2200);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, []);

  // 새벽이 가까워질수록 창밖이 밝아짐
  const dawn = Math.min(1, Math.max(0, progress));
  const dawnOpacity = 0.06 + dawn * 0.34;

  return (
    <div
      className={`relative h-full w-full overflow-hidden rounded-xl bg-midnight-950 ${
        dread ? 'animate-[shake_0.45s_ease-in-out]' : ''
      }`}
    >
      <svg
        key={flickerKey}
        viewBox="0 0 800 420"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        role="img"
        aria-label="심야 편의점 매장 내부"
      >
        <defs>
          <linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0e2026" />
            <stop offset="55%" stopColor="#0a171c" />
            <stop offset="100%" stopColor="#061013" />
          </linearGradient>
          <linearGradient id="floorGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0b1c21" />
            <stop offset="100%" stopColor="#040a0c" />
          </linearGradient>
          <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#8dffe6" stopOpacity="0.55" />
            <stop offset="42%" stopColor="#4ff0cd" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#2ed9b4" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="coldGlow" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#6fe4ff" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#2ed9b4" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="duskGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#132a33" />
            <stop offset="60%" stopColor="#25313a" />
            <stop offset="100%" stopColor="#3a4a4e" />
          </linearGradient>
          <linearGradient id="figureGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#020607" stopOpacity="0.94" />
            <stop offset="100%" stopColor="#020607" stopOpacity="0.72" />
          </linearGradient>
          <filter id="softBlur" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
          <filter id="fogBlur" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="22" />
          </filter>
          <pattern id="shelfPattern" width="26" height="22" patternUnits="userSpaceOnUse">
            <rect width="26" height="22" fill="#0d2229" />
            <rect x="2" y="3" width="6" height="15" fill="#153641" />
            <rect x="10" y="5" width="5" height="13" fill="#1a4049" />
            <rect x="17" y="4" width="6" height="14" fill="#123039" />
          </pattern>
        </defs>

        {/* 벽 & 바닥 */}
        <rect width="800" height="420" fill="url(#wallGrad)" />
        <path d="M0 300 L800 300 L800 420 L0 420 Z" fill="url(#floorGrad)" />
        <g opacity="0.16">
          {Array.from({ length: 11 }).map((_, i) => (
            <line
              key={`pt-${i}`}
              x1={400 + (i - 5) * 34}
              y1={300}
              x2={400 + (i - 5) * 190}
              y2={420}
              stroke="#4ff0cd"
              strokeWidth="0.8"
            />
          ))}
          <line x1="0" y1="330" x2="800" y2="330" stroke="#4ff0cd" strokeWidth="0.6" />
          <line x1="0" y1="366" x2="800" y2="366" stroke="#4ff0cd" strokeWidth="0.6" />
        </g>

        {/* 천장 형광등 */}
        <g className="animate-flicker" style={{ transformOrigin: 'center' }}>
          <rect x="150" y="34" width="500" height="12" rx="4" fill="#0a171b" />
          <rect x="162" y="36" width="476" height="7" rx="3" fill="#a9ffe9" opacity="0.92" />
          <rect x="162" y="36" width="476" height="7" rx="3" fill="#5ff2d0" opacity="0.6" />
        </g>
        <ellipse cx="400" cy="60" rx="360" ry="150" fill="url(#lampGlow)" className="animate-pulse-slow" />
        <g opacity="0.55" className="animate-flicker">
          <rect x="250" y="92" width="300" height="6" rx="3" fill="#8dffe6" opacity="0.5" />
        </g>

        {/* ── 배경 씬 ─────────────────────────────────────────────── */}
        {scene === 'fridge' && <FridgeScene />}
        {scene === 'aisle' && <AisleScene />}
        {scene === 'window' && <WindowScene dawn={dawnOpacity} />}
        {scene === 'stockroom' && <StockroomScene />}
        {scene === 'register' && <RegisterScene />}
        {scene === 'door' && <DoorScene dawn={dawnOpacity} />}
        {scene === 'counter' && <CounterScene />}

        {/* 손님 실루엣 */}
        {showFigure && (scene === 'counter' || scene === 'register' || scene === 'door') && (
          <g className="animate-fade-in">
            <ellipse cx="560" cy="404" rx="74" ry="12" fill="#000" opacity="0.6" filter="url(#softBlur)" />
            <path
              d="M528 400 C524 336 536 300 552 286 C540 268 542 240 560 230 C580 218 604 232 604 256 C604 276 592 288 584 292 C604 302 618 344 620 400 Z"
              fill="url(#figureGrad)"
            />
            <ellipse cx="568" cy="252" rx="27" ry="31" fill="#030809" />
            <ellipse cx="574" cy="252" rx="5" ry="3.4" fill="#b9fff0" opacity="0.5" className="animate-flicker" />
            <ellipse cx="566" cy="252" rx="5" ry="3.4" fill="#b9fff0" opacity="0.5" className="animate-flicker" />
            <rect x="600" y="296" width="60" height="8" rx="3" fill="#04090a" />
          </g>
        )}

        {/* 냉기 안개 */}
        <g className="animate-fog-drift" opacity="0.5">
          <ellipse cx="250" cy="392" rx="330" ry="34" fill="#3ce0c8" opacity="0.1" filter="url(#fogBlur)" />
          <ellipse cx="620" cy="408" rx="280" ry="26" fill="#6fe4ff" opacity="0.07" filter="url(#fogBlur)" />
        </g>

        {/* 비네트 & 스캔라인 */}
        <rect width="800" height="420" fill="url(#coldGlow)" opacity="0.35" />
        <rect
          width="800"
          height="420"
          fill="none"
          stroke="#000"
          strokeWidth="60"
          opacity="0.34"
          filter="url(#softBlur)"
        />
      </svg>

      {/* CSS 조명 오버레이 */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_-10%,rgba(95,242,208,0.18),transparent_58%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(4,8,10,0)_55%,rgba(4,8,10,0.85))]" />
      <div className="scanlines pointer-events-none absolute inset-0" />
      <div className="noise pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 animate-scan bg-[linear-gradient(to_bottom,transparent,rgba(95,242,208,0.05),transparent)]" />
    </div>
  );
}

/* ── 씬 파트 ─────────────────────────────────────────────────────────── */

function CounterScene() {
  return (
    <g>
      {/* 뒷벽 담배 진열장 */}
      <rect x="72" y="110" width="250" height="180" rx="6" fill="#0a1b20" stroke="#16343b" />
      <rect x="84" y="124" width="226" height="150" fill="url(#shelfPattern)" opacity="0.85" />
      {Array.from({ length: 6 }).map((_, i) => (
        <line key={i} x1="84" y1={124 + i * 25} x2="310" y2={124 + i * 25} stroke="#1d4750" strokeWidth="1.4" />
      ))}
      <text x="197" y="106" textAnchor="middle" fontSize="9" fill="#3d8b80" fontFamily="monospace">
        CIGARETTE / 담배
      </text>

      {/* 계산대 */}
      <path d="M0 300 L390 288 L410 420 L0 420 Z" fill="#0a1a1f" />
      <path d="M0 300 L390 288 L392 302 L0 316 Z" fill="#15343b" />
      <rect x="30" y="256" width="150" height="46" rx="5" fill="#0d2429" stroke="#1d4a50" />
      <rect x="40" y="264" width="60" height="30" rx="2" fill="#123f38" />
      <circle cx="118" cy="278" r="5" fill="#5ff2d0" opacity="0.75" className="animate-flicker" />
      <rect x="130" y="270" width="40" height="18" rx="2" fill="#0a1a1f" stroke="#2c6b64" />
      <text x="150" y="283" textAnchor="middle" fontSize="7" fill="#5ff2d0" fontFamily="monospace">
        00:00
      </text>

      {/* POS 리더기 */}
      <path d="M250 268 L292 264 L296 300 L254 304 Z" fill="#0c2126" stroke="#1e4b52" />
      <rect x="262" y="274" width="22" height="8" rx="1.5" fill="#1f5a52" opacity="0.9" />

      {/* 커피 머신 */}
      <rect x="330" y="200" width="72" height="104" rx="5" fill="#0b1e23" stroke="#17383f" />
      <rect x="340" y="212" width="52" height="26" rx="3" fill="#123137" />
      <circle cx="366" cy="225" r="3.4" fill="#ff7b5c" opacity="0.55" className="animate-blink-slow" />
      <rect x="346" y="258" width="40" height="34" rx="2" fill="#08161a" />
      <rect x="356" y="270" width="20" height="14" rx="1.5" fill="#7a4a2a" opacity="0.5" />
    </g>
  );
}

function FridgeScene() {
  return (
    <g>
      <rect x="430" y="92" width="330" height="230" rx="8" fill="#08171c" stroke="#1b4c54" />
      {/* 유리 도어 3개 */}
      {[0, 1, 2].map((i) => {
        const open = i === 1;
        return (
          <g key={i} transform={open ? `translate(${i * 104 + 8} 0) skewY(-3)` : ''}>
            <rect
              x={444 + i * 104}
              y={104}
              width="96"
              height="206"
              rx="3"
              fill="#0d2b31"
              stroke="#2a6b72"
              strokeOpacity={open ? 0.25 : 0.85}
            />
            <rect x={450 + i * 104} y={110} width="84" height="194" fill="#0a2025" />
            {Array.from({ length: 4 }).map((_, r) => (
              <g key={r}>
                <rect x={452 + i * 104} y={116 + r * 48} width="80" height="40" fill="#0d2227" />
                {Array.from({ length: 4 }).map((__, c) => (
                  <rect
                    key={c}
                    x={456 + i * 104 + c * 20}
                    y={120 + r * 48}
                    width="14"
                    height="30"
                    rx="2"
                    fill={['#17424a', '#1c5157', '#123740', '#1f4d4b'][(r + c) % 4]}
                  />
                ))}
              </g>
            ))}
            <rect x={450 + i * 104} y={110} width="84" height="194" fill="#8dffe6" opacity="0.05" />
            <rect x={531 + i * 104} y={160} width="4" height="70" rx="2" fill="#5c9a9a" opacity="0.7" />
          </g>
        );
      })}
      {/* 열린 문 틈의 냉기 */}
      <rect x="548" y="104" width="96" height="206" fill="url(#coldGlow)" />
      <g className="animate-fog-drift" opacity="0.7">
        <ellipse cx="596" cy="310" rx="70" ry="16" fill="#9ef5ff" opacity="0.16" filter="url(#softBlur)" />
      </g>
      {/* 문 틈 손가락 */}
      <g fill="#061012" opacity="0.95">
        <rect x="548" y="196" width="9" height="26" rx="4" />
        <rect x="548" y="208" width="13" height="24" rx="4" />
        <rect x="548" y="222" width="10" height="22" rx="4" />
      </g>
      <text x="595" y="84" textAnchor="middle" fontSize="10" fill="#3d8b80" fontFamily="monospace">
        BEVERAGE / 음료
      </text>
      {/* 바닥 진열대 */}
      <rect x="20" y="322" width="250" height="70" rx="4" fill="#091a1e" stroke="#153840" />
      <rect x="30" y="332" width="230" height="16" rx="2" fill="#123038" />
      <rect x="30" y="356" width="230" height="16" rx="2" fill="#123038" />
    </g>
  );
}

function AisleScene() {
  return (
    <g>
      {/* 원근 통로 */}
      <path d="M120 300 L680 300 L760 420 L40 420 Z" fill="#08161a" />
      {[0, 1, 2].map((i) => (
        <g key={i} opacity={1 - i * 0.22}>
          <path
            d={`M${120 + i * 18} ${300 - i * 0} L${140 + i * 18} 300`}
            stroke="#123039"
          />
          <rect
            x={80 + i * 30}
            y={230 + i * 26}
            width="180"
            height={70 - i * 8}
            rx="3"
            fill="#0a1d22"
            stroke="#16404a"
          />
          {Array.from({ length: 5 }).map((_, c) => (
            <rect
              key={c}
              x={90 + i * 30 + c * 33}
              y={238 + i * 26}
              width="24"
              height={54 - i * 8}
              fill="url(#shelfPattern)"
              opacity="0.9"
            />
          ))}
          <rect
            x={540 - i * 30}
            y={230 + i * 26}
            width="180"
            height={70 - i * 8}
            rx="3"
            fill="#0a1d22"
            stroke="#16404a"
          />
          {Array.from({ length: 5 }).map((_, c) => (
            <rect
              key={`r${c}`}
              x={550 - i * 30 + c * 33}
              y={238 + i * 26}
              width="24"
              height={54 - i * 8}
              fill="url(#shelfPattern)"
              opacity="0.9"
            />
          ))}
        </g>
      ))}
      {/* 통로 끝 어둠 */}
      <rect x="300" y="196" width="200" height="106" fill="#02070a" />
      <rect x="300" y="196" width="200" height="106" fill="url(#coldGlow)" opacity="0.5" />
      {/* 4번 통로 거울 */}
      <g>
        <rect x="352" y="180" width="96" height="128" rx="4" fill="#0e2a30" stroke="#2f7370" strokeWidth="1.6" />
        <rect x="358" y="186" width="84" height="116" fill="#071318" />
        <rect x="358" y="186" width="84" height="116" fill="url(#coldGlow)" opacity="0.4" />
        <path d="M400 214 C392 204 378 210 378 224 C378 238 400 252 400 252 C400 252 422 238 422 224 C422 210 408 204 400 214 Z" fill="#0a1b1f" opacity="0.8" />
      </g>
      <text x="400" y="172" textAnchor="middle" fontSize="10" fill="#3d8b80" fontFamily="monospace">
        AISLE 04
      </text>
    </g>
  );
}

function WindowScene({ dawn }: { dawn: number }) {
  return (
    <g>
      <rect x="60" y="70" width="680" height="230" rx="6" fill="#050f12" stroke="#17383f" />
      <rect x="76" y="86" width="648" height="198" fill="url(#duskGrad)" opacity={dawn} />
      <rect x="76" y="86" width="648" height="198" fill="#050d10" opacity={0.55} />
      {/* 창밖 골목 */}
      <g opacity="0.85">
        <rect x="100" y="150" width="120" height="134" fill="#0a1418" />
        <rect x="240" y="120" width="150" height="164" fill="#0c181c" />
        <rect x="410" y="166" width="180" height="118" fill="#091317" />
        <rect x="610" y="138" width="98" height="146" fill="#0b1619" />
        {[0, 1, 2].map((i) => (
          <rect key={i} x={112 + i * 30} y={168} width="14" height="18" fill="#f7c97a" opacity="0.22" />
        ))}
        <rect x="300" y="150" width="16" height="22" fill="#ff9a62" opacity="0.28" />
        <rect x="470" y="200" width="14" height="18" fill="#8dffe6" opacity="0.16" />
      </g>
      {/* 창틀 */}
      <line x1="400" y1="86" x2="400" y2="284" stroke="#123138" strokeWidth="7" />
      <line x1="76" y1="190" x2="724" y2="190" stroke="#123138" strokeWidth="6" />
      {/* 유리에 김이 서린 자국 */}
      <g opacity="0.5" className="animate-flicker-slow">
        <ellipse cx="500" cy="156" rx="21" ry="12" fill="#d8fff8" opacity="0.1" filter="url(#softBlur)" />
        <ellipse cx="500" cy="180" rx="17" ry="9" fill="#d8fff8" opacity="0.08" filter="url(#softBlur)" />
        <ellipse cx="500" cy="200" rx="14" ry="8" fill="#d8fff8" opacity="0.07" filter="url(#softBlur)" />
      </g>
      {/* 유리 너머 손바닥 자국 */}
      <g fill="#cffff6" opacity="0.09">
        <ellipse cx="498" cy="150" rx="17" ry="20" />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={484 + i * 9} y={106} width="6" height="28" rx="3" />
        ))}
      </g>
      {/* 비 */}
      <g stroke="#8fd8e0" strokeWidth="1" opacity="0.28">
        {Array.from({ length: 30 }).map((_, i) => (
          <line
            key={i}
            x1={80 + ((i * 47) % 640)}
            y1={90 + ((i * 23) % 120)}
            x2={72 + ((i * 47) % 640)}
            y2={140 + ((i * 23) % 120)}
          />
        ))}
      </g>
      {/* 매장 쪽 선반 */}
      <rect x="0" y="300" width="800" height="120" fill="#071216" opacity="0.9" />
      <rect x="640" y="270" width="160" height="34" rx="3" fill="#0a1d22" stroke="#16404a" />
      <text x="400" y="62" textAnchor="middle" fontSize="10" fill="#3d8b80" fontFamily="monospace">
        NIGHT SHIFT — 24H
      </text>
    </g>
  );
}

function StockroomScene() {
  return (
    <g>
      <rect x="0" y="240" width="800" height="180" fill="#050e11" />
      {/* 선반 */}
      <rect x="40" y="120" width="330" height="170" rx="3" fill="#0a1a1e" stroke="#153740" />
      {[0, 1, 2].map((r) => (
        <g key={r}>
          <line x1="40" y1={168 + r * 44} x2="370" y2={168 + r * 44} stroke="#1a424a" strokeWidth="2" />
          {Array.from({ length: 6 }).map((_, c) => (
            <rect
              key={c}
              x={54 + c * 52}
              y={126 + r * 44}
              width="42"
              height="38"
              rx="2"
              fill={['#0f2a2e', '#123138', '#0d2328'][(r + c) % 3]}
              stroke="#1a424a"
            />
          ))}
        </g>
      ))}
      {/* 반쯤 열린 문 */}
      <g>
        <rect x="520" y="88" width="230" height="220" fill="#061115" stroke="#1b4c54" />
        <rect x="536" y="104" width="198" height="204" fill="#030809" />
        <path d="M520 88 L470 108 L470 312 L520 308 Z" fill="#0b1f24" stroke="#1e4f57" />
        <circle cx="500" cy="200" r="3" fill="#5ff2d0" opacity="0.6" />
        <rect x="536" y="104" width="198" height="204" fill="url(#coldGlow)" opacity="0.25" />
      </g>
      {/* 떨어진 발주서 */}
      <g transform="translate(430 372) rotate(-7)">
        <rect width="86" height="34" rx="2" fill="#b9c7c0" opacity="0.32" />
        {[0, 1, 2].map((i) => (
          <rect key={i} x="7" y={7 + i * 8} width={60 - i * 10} height="2.4" fill="#0a171b" opacity="0.6" />
        ))}
      </g>
      <text x="205" y="112" textAnchor="middle" fontSize="10" fill="#3d8b80" fontFamily="monospace">
        STAFF ONLY / 창고
      </text>
    </g>
  );
}

function RegisterScene() {
  return (
    <g>
      {/* POS 모니터 */}
      <rect x="120" y="112" width="230" height="150" rx="6" fill="#0a1a1f" stroke="#1e5058" />
      <rect x="132" y="124" width="206" height="126" fill="#061a1a" />
      {Array.from({ length: 7 }).map((_, i) => (
        <rect
          key={i}
          x={140}
          y={132 + i * 16}
          width={60 + ((i * 37) % 120)}
          height="5"
          rx="2"
          fill="#5ff2d0"
          opacity={0.18 + (i % 3) * 0.08}
          className={i % 2 === 0 ? 'animate-flicker' : ''}
        />
      ))}
      <text x="235" y="278" textAnchor="middle" fontSize="9" fill="#3d8b80" fontFamily="monospace">
        POS-02 / 결제 대기
      </text>
      <rect x="212" y="262" width="46" height="16" fill="#0a1a1f" />
      <rect x="170" y="276" width="130" height="9" rx="4" fill="#0a1a1f" />

      {/* 영수증 프린터 + 봉투 */}
      <rect x="430" y="252" width="130" height="54" rx="5" fill="#0c2126" stroke="#1e4b52" />
      <rect x="452" y="240" width="70" height="14" rx="2" fill="#c3cfc8" opacity="0.2" />
      <g transform="rotate(4 500 330)">
        <rect x="470" y="300" width="86" height="60" rx="3" fill="#b6c4bd" opacity="0.24" />
        <path d="M470 300 L556 300 L556 360 Z" fill="#0a171b" opacity="0.18" />
      </g>
      {/* 카운터 유리 칸막이 */}
      <rect x="384" y="180" width="8" height="140" fill="#8dffe6" opacity="0.12" />
      <rect x="380" y="176" width="16" height="8" rx="2" fill="#2a6b72" opacity="0.5" />
      <rect x="0" y="316" width="800" height="104" fill="#081418" />
      <rect x="0" y="316" width="800" height="5" fill="#15343b" />
    </g>
  );
}

function DoorScene({ dawn }: { dawn: number }) {
  return (
    <g>
      <rect x="230" y="56" width="340" height="260" rx="6" fill="#050e11" stroke="#17383f" />
      <rect x="244" y="70" width="312" height="232" fill="url(#duskGrad)" opacity={dawn * 0.9} />
      <rect x="244" y="70" width="312" height="232" fill="#040c0f" opacity="0.6" />
      {/* 밖의 도로 */}
      <rect x="244" y="230" width="312" height="72" fill="#0a1418" />
      <line x1="244" y1="268" x2="556" y2="268" stroke="#c7c29a" strokeWidth="2" strokeDasharray="16 12" opacity="0.2" />
      <rect x="380" y="150" width="20" height="40" fill="#8dffe6" opacity="0.1" />
      {/* 자동문 유리 */}
      <rect x="256" y="82" width="136" height="208" fill="#8dffe6" opacity="0.05" />
      <rect x="408" y="82" width="136" height="208" fill="#8dffe6" opacity="0.05" />
      <line x1="400" y1="70" x2="400" y2="302" stroke="#123138" strokeWidth="6" />
      {/* 전단지 */}
      <g transform="rotate(-3 470 170)">
        <rect x="440" y="130" width="72" height="94" fill="#c7d3cb" opacity="0.3" />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x="448" y={140 + i * 14} width={56 - (i % 3) * 12} height="4" fill="#061014" opacity="0.7" />
        ))}
      </g>
      <text x="400" y="334" textAnchor="middle" fontSize="10" fill="#3d8b80" fontFamily="monospace">
        AUTOMATIC DOOR / 자동문
      </text>
      {/* 카운터 앞 바닥 */}
      <rect x="0" y="330" width="800" height="90" fill="#071216" />
    </g>
  );
}
