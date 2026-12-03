"use client";

import { memo } from "react";
import { Bowlby_One, Permanent_Marker, Racing_Sans_One, VT323 } from "next/font/google";

// 90s faces. Not preloaded: the browser only fetches them when the vault actually renders.
const racing = Racing_Sans_One({ subsets: ["latin"], weight: "400", variable: "--f-chrome", display: "swap", preload: false });
const bowlby = Bowlby_One({ subsets: ["latin"], weight: "400", variable: "--f-fat", display: "swap", preload: false });
const marker = Permanent_Marker({ subsets: ["latin"], weight: "400", variable: "--f-marker", display: "swap", preload: false });
const vt = VT323({ subsets: ["latin"], weight: "400", variable: "--f-term", display: "swap", preload: false });

export const vaultFonts = `${racing.variable} ${bowlby.variable} ${marker.variable} ${vt.variable}`;
export const vaultFamilies = [racing, bowlby, marker, vt].map((f) => f.style.fontFamily.split(",")[0]);

const vars = (v: Record<string, string | number>) => v as React.CSSProperties;
const BOLTS = 12;
const LAYERS = 12;
const polar = (cx: number, r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  // fixed precision keeps server and client markup identical
  return [(cx + r * Math.sin(a)).toFixed(2), (cx - r * Math.cos(a)).toFixed(2)];
};
const spin = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Front of the door: engraved ring, combination dial, spoked wheel. */
function DoorFace() {
  return (
    <svg className="vt-face" viewBox="0 0 400 400" aria-hidden>
      <defs>
        <radialGradient id="vtRivet" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#f2f8ff" />
          <stop offset=".45" stopColor="#7d91b4" />
          <stop offset="1" stopColor="#141f36" />
        </radialGradient>
        <linearGradient id="vtBrass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff0b8" />
          <stop offset=".3" stopColor="#ffba08" />
          <stop offset=".52" stopColor="#8a5a00" />
          <stop offset=".6" stopColor="#f4c24a" />
          <stop offset="1" stopColor="#6b4300" />
        </linearGradient>
        <linearGradient id="vtSteel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#eef5ff" />
          <stop offset=".4" stopColor="#8699bb" />
          <stop offset=".55" stopColor="#33435f" />
          <stop offset="1" stopColor="#b5c5e0" />
        </linearGradient>
        <path id="vtRing" d="M200 50 a150 150 0 1 1 0 300 a150 150 0 1 1 0 -300" />
      </defs>

      {spin(24).map((i) => {
        const [x, y] = polar(200, 183, i * 15 + 7.5);
        return <circle key={i} cx={x} cy={y} r="5.2" fill="url(#vtRivet)" />;
      })}
      <circle cx="200" cy="200" r="168" fill="none" stroke="#050b18" strokeOpacity=".65" strokeWidth="2.5" />
      <circle cx="200" cy="200" r="166" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="1" />

      <text className="vt-engrave">
        <textPath href="#vtRing" startOffset="0" textLength="930" lengthAdjust="spacing">
          ★ NAHIYAN IBN ERSHAD ★ PORTFOLIO ’26
        </textPath>
      </text>

      <g className="vt-dial">
        <circle cx="200" cy="200" r="130" fill="#0a1426" stroke="url(#vtBrass)" strokeWidth="5" />
        {spin(60).map((i) => {
          const major = i % 5 === 0;
          const [x1, y1] = polar(200, 124, i * 6);
          const [x2, y2] = polar(200, major ? 110 : 117, i * 6);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={major ? "#ffba08" : "#9fb3d6"} strokeWidth={major ? 2.4 : 1.1} />;
        })}
        {spin(12).map((i) => {
          const [x, y] = polar(200, 97, i * 30);
          return (
            <text key={i} x={x} y={y} className="vt-num" transform={`rotate(${i * 30} ${x} ${y})`}>
              {i * 5}
            </text>
          );
        })}
      </g>
      {/* the game: stop the needle inside the gold zone (angles set by Preloader) */}
      <g className="vt-game">
        <circle cx="200" cy="200" r="141" className="vt-track" />
        <circle cx="200" cy="200" r="141" pathLength={360} className="vt-zone" />
        <circle cx="200" cy="200" r="141" pathLength={360} className="vt-zone vt-sweet" />
        <path d="M196 50 h8 v22 l-4 8 l-4 -8 z" className="vt-needle" />
      </g>

      <g className="vt-wheel">
        <circle cx="200" cy="200" r="78" fill="none" stroke="#050b18" strokeOpacity=".6" strokeWidth="15" />
        {spin(5).map((i) => (
          <g key={i} transform={`rotate(${i * 72} 200 200)`}>
            <rect x="193" y="102" width="14" height="98" rx="7" fill="url(#vtSteel)" stroke="#0a1426" strokeOpacity=".5" />
            <circle cx="200" cy="104" r="12" fill="url(#vtRivet)" />
          </g>
        ))}
        <circle cx="200" cy="200" r="78" fill="none" stroke="url(#vtSteel)" strokeWidth="11" />
        <circle cx="200" cy="200" r="33" fill="url(#vtBrass)" stroke="#3b2500" strokeWidth="2" />
        <circle cx="200" cy="200" r="22" fill="#0a1426" />
        <text x="200" y="200" className="vt-mono">N</text>
      </g>
    </svg>
  );
}

/** Inside of the door, seen once it swings past square. */
function DoorBack() {
  return (
    <svg className="vt-face" viewBox="0 0 400 400" aria-hidden>
      <circle cx="200" cy="200" r="176" fill="none" stroke="#00d5e0" strokeOpacity=".35" strokeWidth="2" />
      {spin(BOLTS).map((i) => (
        <g key={i} transform={`rotate(${i * 30} 200 200)`}>
          <rect x="192" y="30" width="16" height="104" rx="4" fill="url(#vtSteel)" />
          <rect x="187" y="66" width="26" height="22" rx="3" fill="#1a2945" stroke="#7d91b4" />
        </g>
      ))}
      <circle cx="200" cy="200" r="78" fill="#101d35" stroke="url(#vtBrass)" strokeWidth="8" />
      {spin(16).map((i) => (
        <rect key={i} x="193" y="112" width="14" height="16" rx="2" fill="url(#vtBrass)" transform={`rotate(${i * 22.5} 200 200)`} />
      ))}
      <circle cx="200" cy="200" r="40" fill="url(#vtSteel)" />
    </svg>
  );
}

/**
 * One 90s title. Every letter is its own span so a title can come apart in zero gravity.
 * `data-t` feeds the extruded copy drawn behind each letter.
 */
const Word = ({ cls, children }: { cls: string; children: string }) => (
  <span className={`vt-w ${cls}`}>
    {Array.from(children).map((ch, i) => (
      <span key={i} className="vt-l" style={vars(drift(i, children.length))}>
        <span className="vt-ink" data-t={ch}>
          {ch === " " ? "\u00a0" : ch}
        </span>
      </span>
    ))}
  </span>
);

/** A word that stays in one piece: one layer instead of one per letter. */
const Scrap = ({ cls, style, children }: { cls: string; style?: React.CSSProperties; children: string }) => (
  <span className={`vt-w ${cls}`} style={style}>
    <span className="vt-s">
      <span className="vt-ink" data-t={children}>
        {children}
      </span>
    </span>
  </span>
);

/** Where letter i floats off to: outward from the middle, with a fixed pseudo-random tumble. */
const drift = (i: number, n: number) => {
  const side = n > 1 ? i / (n - 1) - 0.5 : 0;
  const j = Math.sin((i + 1) * 12.9898 + n) * 43758.5453;
  const rnd = j - Math.floor(j);
  return {
    "--lx": `${(side * 2.4 + (rnd - 0.5) * 0.5).toFixed(2)}em`,
    "--ly": `${((i % 2 ? 1 : -1) * (0.35 + rnd * 1.1)).toFixed(2)}em`,
    "--lr": `${((rnd - 0.5) * 150).toFixed(0)}deg`,
    "--lt": `${((rnd - 0.5) * 5).toFixed(1)}deg`,
    "--li": i,
  };
};

// Loose things drifting by: [text, face, x%, y%, delay s, tilt deg]
const DEBRIS: [string, string, number, number, number, number][] = [
  ["WEBSITES", "rave", -30, -30, 0.0, -24],
  ["UGC", "fat2", 33, -26, 0.25, 32],
  ["SEO", "fat2", -34, 24, 0.6, 28],
  ["www.", "term", 30, 27, 0.4, -18],
  ["Content", "marker2", 36, 2, 1.0, 22],
  ["GROWTH", "rave", -37, 0, 1.3, -20],
  ["Code", "marker2", 20, -36, 1.6, -30],
  ["BRANDS", "fat2", -20, 36, 1.8, -16],
];

// Orbital wreckage: [kind, x%, y%, delay s]
const SHAPES: [string, number, number, number][] = [
  ["panel", 27, 22, 0.1],
  ["bolt", -26, -16, 0.4],
  ["dish", 38, -14, 0.8],
  ["shard", -18, 32, 1.1],
  ["bolt", 16, -32, 1.4],
  ["panel", -40, 12, 1.7],
  ["shard", 33, 36, 1.9],
];
const SHAPE_ART: Record<string, React.ReactNode> = {
  // solar array
  panel: (
    <>
      <rect x="4" y="26" width="92" height="48" fill="#0d2a4a" stroke="#cbd8f0" strokeWidth="3" />
      {spin(5).map((i) => (
        <line key={i} x1={19 + i * 15.5} x2={19 + i * 15.5} y1="26" y2="74" stroke="#00b2bc" strokeWidth="1.6" />
      ))}
      <path d="M4 50 H96" stroke="#00b2bc" strokeWidth="1.6" />
      <path d="M4 26 L60 26 L20 74 L4 74 Z" fill="#fff" opacity=".13" />
    </>
  ),
  bolt: (
    <>
      <path d="M50 14 L81 32 V68 L50 86 L19 68 V32 Z" fill="#7a90b8" stroke="#f0f4ff" strokeWidth="3" />
      <circle cx="50" cy="50" r="17" fill="#0a1628" />
    </>
  ),
  dish: (
    <>
      <path d="M14 30 A44 44 0 0 0 78 82 Z" fill="#cbd8f0" />
      <path d="M14 30 L78 82" stroke="#7a90b8" strokeWidth="5" />
      <path d="M46 56 L74 24" stroke="#f0f4ff" strokeWidth="4" />
      <circle cx="75" cy="23" r="6" fill="#ffba08" />
    </>
  ),
  shard: <path d="M20 70 L44 16 L84 40 L66 82 Z" fill="#1c3050" stroke="#cbd8f0" strokeWidth="2.5" strokeLinejoin="round" />,
};

/** A lone astronaut on a cut tether, turning slowly. */
function Astronaut() {
  return (
    <svg className="vt-astro" viewBox="0 0 220 220" aria-hidden>
      <path d="M96 118 C40 150 60 190 14 196 S-40 170 -70 214" fill="none" stroke="#f0f4ff" strokeOpacity=".75" strokeWidth="2.4" />
      <g className="vt-astro-body" strokeLinecap="round" strokeLinejoin="round">
        <rect x="82" y="78" width="60" height="62" rx="12" fill="#9fb0ce" />
        <path d="M96 112 L66 96 L52 70" stroke="#e8eefb" strokeWidth="19" fill="none" />
        <path d="M132 112 L162 118 L182 100" stroke="#cbd8f0" strokeWidth="19" fill="none" />
        <path d="M102 146 L92 178 L70 192" stroke="#e8eefb" strokeWidth="22" fill="none" />
        <path d="M126 146 L140 172 L134 200" stroke="#cbd8f0" strokeWidth="22" fill="none" />
        <rect x="88" y="88" width="50" height="66" rx="18" fill="#f0f4ff" />
        <rect x="98" y="112" width="30" height="20" rx="4" fill="#0a1628" />
        <circle cx="105" cy="122" r="3.4" fill="#ffba08" />
        <circle cx="116" cy="122" r="3.4" fill="#00b2bc" />
        <path d="M150 112 l10 3" stroke="#00b2bc" strokeWidth="7" />
        <path d="M98 162 l-3 8" stroke="#ffba08" strokeWidth="7" />
        <circle cx="113" cy="64" r="32" fill="#f0f4ff" />
        <ellipse cx="117" cy="66" rx="23" ry="20" fill="#0a1628" />
        <path d="M100 60 A20 17 0 0 1 120 49" stroke="#ffba08" strokeWidth="4.5" fill="none" />
        <path d="M98 74 A22 18 0 0 0 134 76" stroke="#00b2bc" strokeWidth="3" fill="none" />
      </g>
    </svg>
  );
}

/** Pure markup; every moving part is driven by CSS from `.pl[data-phase]`, `--p` and `--dial`. */
function VaultIntro({ canvasRef }: { canvasRef: React.RefObject<HTMLCanvasElement> }) {
  return (
    <div className="vt" aria-hidden>
      <canvas ref={canvasRef} className="vt-space" />

      <div className="vt-stage">
        <div className="vt-tilt">
          <div className="vt-cam">
            <div className="vt-wall" />
            {spin(LAYERS).map((i) => (
              <div key={i} className="vt-jamb" style={vars({ "--i": i })} />
            ))}
            <div className="vt-collar" />
            <div className="vt-seam" />

            <div className="vt-door">
              <div className="vt-core" />
              {spin(LAYERS).map((i) => (
                <div key={i} className="vt-layer" style={vars({ "--i": LAYERS - i })} />
              ))}
              <div className="vt-inner">
                <DoorBack />
              </div>
              <div className="vt-front">
                <DoorFace />
                <div className="vt-sheen" />
              </div>
            </div>

            {spin(BOLTS).map((i) => (
              <div key={i} className="vt-bolt" style={vars({ "--i": i })}>
                <i />
              </div>
            ))}
            <div className="vt-hinge vt-hinge-a" />
            <div className="vt-hinge vt-hinge-b" />
          </div>
        </div>
        <div className="vt-spill" />
      </div>

      <div className="vt-words">
        {SHAPES.map(([kind, x, y, d], i) => (
          <svg key={i} className="vt-shape" viewBox="0 0 100 100" style={vars({ "--x": x, "--y": y, "--d": `${d}s`, "--r": `${i * 47}deg` })}>
            {SHAPE_ART[kind]}
          </svg>
        ))}
        {DEBRIS.map(([t, cls, x, y, d, r]) => (
          <Scrap key={t} cls={`vt-debris vt-${cls}`} style={vars({ "--x": x, "--y": y, "--d": `${d}s`, "--r": `${r}deg` })}>
            {t}
          </Scrap>
        ))}
        <Astronaut />
        <div className="vt-title">
          <Word cls="vt-chrome">WELCOME</Word>
          <Word cls="vt-marker">to the</Word>
          <Word cls="vt-fat">OTHER SIDE</Word>
          <Scrap cls="vt-term vt-foot">C:\&gt; run nahiyan.exe_</Scrap>
        </div>
      </div>
    </div>
  );
}

export default memo(VaultIntro);
