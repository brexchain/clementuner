import { useCallback, useMemo, useRef, useState } from 'react';
import { type JamKey, type JamScale } from '../tuner/grooves';
import { NAMES, type NameSystem } from '../tuner/engine';

interface PentatonicFretboardProps {
  jamKey: JamKey;
  jamScale: JamScale;
  nameSystem?: NameSystem;
  onPlayNote?: (midi: number) => void;
}

type BoxSelection = 0 | 1 | 2 | 3 | 4 | 'all';
type LabelMode = 'notes' | 'intervals';

// Standardstimmung (von tiefer E-Saite bis hoher e-Saite)
const STRING_OPEN_MIDI = [40, 45, 50, 55, 59, 64] as const; // E2 A2 D3 G3 B3 E4
const STRING_LABELS = ['E', 'A', 'D', 'G', 'B', 'e'] as const;
const STRING_LABELS_DE = ['E', 'A', 'D', 'G', 'H', 'e'] as const;
const STRING_THICKNESS = [2.9, 2.4, 2.0, 1.6, 1.25, 1.0] as const;

const KEY_TO_PC: Record<JamKey, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
};

const MINOR_INTERVALS = [0, 3, 5, 7, 10] as const;
const MAJOR_INTERVALS = [0, 2, 4, 7, 9] as const;

const MINOR_DEGREE: Record<number, string> = {
  0: 'R',
  3: '♭3',
  5: '4',
  7: '5',
  10: '♭7',
};

const MAJOR_DEGREE: Record<number, string> = {
  0: 'R',
  2: '2',
  4: '3',
  7: '5',
  9: '6',
};

// Die 5 klassischen CAGED-Pentatonik-Formen relativ zum Moll-Grundton auf der tiefen E-Saite
// Index 0 = tiefe E-Saite, Index 5 = hohe e-Saite
const MINOR_BOX_SHAPES: readonly (readonly [number, number][])[] = [
  // Box 1 (Moll-Standard / E-Form)
  [[0, 3], [0, 2], [0, 2], [0, 2], [0, 3], [0, 3]],
  // Box 2 (Dur-Standard / D-Form)
  [[3, 5], [2, 5], [2, 5], [2, 4], [3, 5], [3, 5]],
  // Box 3 (C-Form)
  [[5, 7], [5, 7], [5, 7], [4, 7], [5, 8], [5, 7]],
  // Box 4 (A-Form)
  [[7, 10], [7, 10], [7, 9], [7, 9], [8, 10], [7, 10]],
  // Box 5 (G-Form)
  [[10, 12], [10, 12], [9, 12], [9, 12], [10, 12], [10, 12]],
];

const MAJOR_BOX_ORDER = [1, 2, 3, 4, 0] as const;
const MINOR_BOX_ORDER = [0, 1, 2, 3, 4] as const;

const INLAY_FRETS = new Set([3, 5, 7, 9, 12, 15]);

interface FretDot {
  stringIdx: number; // 0 = low E .. 5 = high e
  fret: number;
  midi: number;
  interval: number;
  isRoot: boolean;
  label: string;
}

function getBoxDots(
  jamKey: JamKey,
  jamScale: JamScale,
  boxIndex: number,
  nameSystem: NameSystem,
  labelMode: LabelMode,
): { dots: FretDot[]; minFret: number; maxFret: number } {
  const keyPc = KEY_TO_PC[jamKey];
  const minorRootPc = jamScale === 'minor' ? keyPc : (keyPc + 9) % 12;
  const minorRootLowE = (minorRootPc - 4 + 12) % 12; // Bund auf tiefer E-Saite (E=0)

  const shapeIdx = jamScale === 'major' ? MAJOR_BOX_ORDER[boxIndex] : MINOR_BOX_ORDER[boxIndex];
  const shape = MINOR_BOX_SHAPES[shapeIdx];
  const degreeMap = jamScale === 'minor' ? MINOR_DEGREE : MAJOR_DEGREE;
  const names = NAMES[nameSystem];

  let minFret = Infinity;
  let maxFret = -Infinity;
  for (const [f1, f2] of shape) {
    minFret = Math.min(minFret, minorRootLowE + f1, minorRootLowE + f2);
    maxFret = Math.max(maxFret, minorRootLowE + f1, minorRootLowE + f2);
  }

  let shift = 0;
  if (maxFret > 15 && minFret - 12 >= 0) shift = -12;
  else if (minFret < 0) shift = 12;

  const dots: FretDot[] = [];
  let boxMin = Infinity;
  let boxMax = -Infinity;

  shape.forEach(([f1, f2], stringIdx) => {
    for (const off of [f1, f2]) {
      const fret = minorRootLowE + off + shift;
      const midi = STRING_OPEN_MIDI[stringIdx] + fret;
      const pc = ((midi % 12) + 12) % 12;
      const interval = (pc - keyPc + 12) % 12;
      const isRoot = interval === 0;
      const label = labelMode === 'notes' ? names[pc] : (degreeMap[interval] ?? '');
      dots.push({ stringIdx, fret, midi, interval, isRoot, label });
      boxMin = Math.min(boxMin, fret);
      boxMax = Math.max(boxMax, fret);
    }
  });

  return { dots, minFret: boxMin, maxFret: boxMax };
}

function getAllDots(
  jamKey: JamKey,
  jamScale: JamScale,
  nameSystem: NameSystem,
  labelMode: LabelMode,
): { dots: FretDot[]; minFret: number; maxFret: number } {
  const keyPc = KEY_TO_PC[jamKey];
  const allowed = new Set<number>(jamScale === 'minor' ? MINOR_INTERVALS : MAJOR_INTERVALS);
  const degreeMap = jamScale === 'minor' ? MINOR_DEGREE : MAJOR_DEGREE;
  const names = NAMES[nameSystem];
  const dots: FretDot[] = [];

  for (let stringIdx = 0; stringIdx < 6; stringIdx++) {
    for (let fret = 0; fret <= 15; fret++) {
      const midi = STRING_OPEN_MIDI[stringIdx] + fret;
      const pc = ((midi % 12) + 12) % 12;
      const interval = (pc - keyPc + 12) % 12;
      if (!allowed.has(interval)) continue;
      const isRoot = interval === 0;
      const label = labelMode === 'notes' ? names[pc] : (degreeMap[interval] ?? '');
      dots.push({ stringIdx, fret, midi, interval, isRoot, label });
    }
  }

  return { dots, minFret: 0, maxFret: 15 };
}

export function PentatonicFretboard({
  jamKey,
  jamScale,
  nameSystem = 'de',
  onPlayNote,
}: PentatonicFretboardProps) {
  const [box, setBox] = useState<BoxSelection>(0);
  const [labelMode, setLabelMode] = useState<LabelMode>('notes');
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const pulseTimerRef = useRef<number | null>(null);

  const data = useMemo(
    () =>
      box === 'all'
        ? getAllDots(jamKey, jamScale, nameSystem, labelMode)
        : getBoxDots(jamKey, jamScale, box, nameSystem, labelMode),
    [box, jamKey, jamScale, nameSystem, labelMode],
  );

  // Sichtbarer Bundbereich für optimal große, gut lesbare Punkte
  const viewStartFret = box === 'all' ? 0 : Math.max(0, data.minFret === 0 ? 0 : data.minFret - 1);
  const viewEndFret =
    box === 'all'
      ? 15
      : Math.min(15, Math.max(data.maxFret + (data.minFret === 0 ? 1 : 1), viewStartFret + 4));

  const handleDotTap = useCallback(
    (dot: FretDot) => {
      const key = `${dot.stringIdx}-${dot.fret}`;
      setActiveKey(key);
      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = window.setTimeout(() => setActiveKey(null), 260);
      onPlayNote?.(dot.midi);
    },
    [onPlayNote],
  );

  const fretCount = viewEndFret - viewStartFret + (viewStartFret === 0 ? 0 : 1);
  const hasOpenColumn = viewStartFret === 0;
  const fretCols = hasOpenColumn ? viewEndFret : fretCount;
  const fretWidth = box === 'all' ? 42 : 66;
  const openColWidth = hasOpenColumn ? (box === 'all' ? 32 : 42) : 0;
  const leftPad = 24;
  const rightPad = 14;
  const topPad = 18;
  const bottomPad = 28;
  const stringSpacing = 28;
  const boardHeight = stringSpacing * 5;
  const boardWidth = openColWidth + fretCols * fretWidth;
  const svgWidth = leftPad + boardWidth + rightPad;
  const svgHeight = topPad + boardHeight + bottomPad;

  const firstFretNumber = hasOpenColumn ? 1 : viewStartFret;
  const stringLabels = nameSystem === 'de' ? STRING_LABELS_DE : STRING_LABELS;

  const fretX = (fretNumber: number): number => {
    if (fretNumber === 0) return leftPad + openColWidth * 0.5;
    const idx = fretNumber - firstFretNumber;
    return leftPad + openColWidth + idx * fretWidth;
  };

  const dotX = (fretNumber: number): number => {
    if (fretNumber === 0) return leftPad + openColWidth * 0.45;
    return fretX(fretNumber) + fretWidth * 0.5;
  };

  const stringY = (stringIdx: number): number => {
    // Hohe e-Saite (stringIdx 5) oben, tiefe E-Saite (stringIdx 0) unten (TAB-Standard)
    return topPad + (5 - stringIdx) * stringSpacing;
  };

  const scaleNames = useMemo(() => {
    const keyPc = KEY_TO_PC[jamKey];
    const intervals = jamScale === 'minor' ? MINOR_INTERVALS : MAJOR_INTERVALS;
    const names = NAMES[nameSystem];
    return intervals.map((iv) => names[(keyPc + iv) % 12]).join(' · ');
  }, [jamKey, jamScale, nameSystem]);

  return (
    <div className="penta-wrap">
      <div className="penta-head">
        <div className="penta-title">
          <strong>
            {jamKey}-{jamScale === 'minor' ? 'Moll' : 'Dur'} Pentatonik
          </strong>
          <span className="penta-notes">{scaleNames}</span>
        </div>
        <div className="penta-label-toggle" role="group" aria-label="Beschriftung">
          <button
            type="button"
            className="penta-mini-btn"
            aria-pressed={labelMode === 'notes'}
            onClick={() => setLabelMode('notes')}
          >
            Noten
          </button>
          <button
            type="button"
            className="penta-mini-btn"
            aria-pressed={labelMode === 'intervals'}
            onClick={() => setLabelMode('intervals')}
          >
            Stufen
          </button>
        </div>
      </div>

      {/* Box-Wahl: Formen 1–5 + Alle */}
      <div className="penta-boxes" role="group" aria-label="Pentatonik-Form">
        {([0, 1, 2, 3, 4] as const).map((idx) => (
          <button
            key={idx}
            type="button"
            className="penta-box-btn"
            aria-pressed={box === idx}
            onClick={() => setBox(idx)}
          >
            Box {idx + 1}
          </button>
        ))}
        <button
          type="button"
          className="penta-box-btn"
          aria-pressed={box === 'all'}
          onClick={() => setBox('all')}
        >
          Alle
        </button>
      </div>

      {/* Griffbrett-Grafik (antippbar zum Vorhören der Töne) */}
      <div className={`penta-board-scroll ${box === 'all' ? 'is-full' : ''}`}>
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="penta-svg"
          style={box === 'all' ? { minWidth: `${Math.max(540, svgWidth)}px` } : undefined}
          role="img"
          aria-label={`${jamKey}-${jamScale === 'minor' ? 'Moll' : 'Dur'} Pentatonik ${
            box === 'all' ? 'komplettes Griffbrett' : `Box ${box + 1}`
          }`}
        >
          <defs>
            <linearGradient id="pentaWood" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2c1a12" />
              <stop offset=".5" stopColor="#3c2419" />
              <stop offset="1" stopColor="#22130d" />
            </linearGradient>
          </defs>

          {/* Griffbrett-Holz */}
          <rect
            x={leftPad + openColWidth}
            y={topPad - 10}
            width={fretCols * fretWidth}
            height={boardHeight + 20}
            rx={hasOpenColumn ? 3 : 6}
            fill="url(#pentaWood)"
            stroke="rgba(246,236,214,0.16)"
            strokeWidth={1.2}
          />

          {/* Griffbrett-Inlays (Bundmarkierungen) */}
          {Array.from({ length: fretCols }, (_, idx) => {
            const f = firstFretNumber + idx;
            if (!INLAY_FRETS.has(f)) return null;
            const cx = fretX(f) + fretWidth * 0.5;
            if (f === 12) {
              return (
                <g key={`inlay-${f}`}>
                  <circle cx={cx} cy={topPad + stringSpacing * 1.5} r={5} fill="rgba(246,236,214,0.22)" />
                  <circle cx={cx} cy={topPad + stringSpacing * 3.5} r={5} fill="rgba(246,236,214,0.22)" />
                </g>
              );
            }
            return (
              <circle
                key={`inlay-${f}`}
                cx={cx}
                cy={topPad + stringSpacing * 2.5}
                r={5.5}
                fill="rgba(246,236,214,0.22)"
              />
            );
          })}

          {/* Bundstäbchen */}
          {Array.from({ length: fretCols + 1 }, (_, idx) => {
            const x = leftPad + openColWidth + idx * fretWidth;
            const isNut = hasOpenColumn && idx === 0;
            return (
              <line
                key={`fret-${idx}`}
                x1={x}
                y1={topPad - 10}
                x2={x}
                y2={topPad + boardHeight + 10}
                stroke={isNut ? '#f4e6c4' : '#b7ad9a'}
                strokeWidth={isNut ? 5.5 : 1.6}
                opacity={isNut ? 0.96 : 0.65}
              />
            );
          })}

          {/* Saiten */}
          {STRING_OPEN_MIDI.map((_, sIdx) => {
            const y = stringY(sIdx);
            return (
              <g key={`str-${sIdx}`}>
                <text
                  x={10}
                  y={y + 4}
                  className="penta-string-label"
                  fill="rgba(217,203,176,0.72)"
                >
                  {stringLabels[sIdx]}
                </text>
                <line
                  x1={leftPad + (hasOpenColumn ? openColWidth - 4 : 0)}
                  y1={y}
                  x2={leftPad + boardWidth}
                  y2={y}
                  stroke={sIdx < 3 ? '#d4b079' : '#e6e8ea'}
                  strokeWidth={STRING_THICKNESS[sIdx]}
                  opacity={0.78}
                />
              </g>
            );
          })}

          {/* Bundnummern unten */}
          {hasOpenColumn && (
            <text
              x={leftPad + openColWidth * 0.45}
              y={topPad + boardHeight + 22}
              className="penta-fret-num"
            >
              0
            </text>
          )}
          {Array.from({ length: fretCols }, (_, idx) => {
            const f = firstFretNumber + idx;
            return (
              <text
                key={`fnum-${f}`}
                x={fretX(f) + fretWidth * 0.5}
                y={topPad + boardHeight + 22}
                className={`penta-fret-num ${INLAY_FRETS.has(f) ? 'is-inlay' : ''}`}
              >
                {f}
              </text>
            );
          })}

          {/* Pentatonik-Punkte */}
          {data.dots.map((dot) => {
            const cx = dotX(dot.fret);
            const cy = stringY(dot.stringIdx);
            const key = `${dot.stringIdx}-${dot.fret}`;
            const isActive = activeKey === key;
            const r = box === 'all' ? 10.5 : 11.5;
            const isOpen = dot.fret === 0;
            return (
              <g
                key={key}
                className={`penta-dot ${dot.isRoot ? 'is-root' : ''} ${isActive ? 'is-active' : ''}`}
                role="button"
                tabIndex={0}
                aria-label={`${NAMES[nameSystem][((dot.midi % 12) + 12) % 12]}, Bund ${dot.fret}, Saite ${6 - dot.stringIdx}${dot.isRoot ? ', Grundton' : ''}`}
                onClick={() => handleDotTap(dot)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleDotTap(dot);
                  }
                }}
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={isActive ? r + 2.5 : r}
                  fill={
                    dot.isRoot
                      ? '#e0b96f'
                      : isOpen
                        ? '#0d2a24'
                        : '#8df2c3'
                  }
                  stroke={
                    dot.isRoot
                      ? '#fff6dc'
                      : '#0a1f1c'
                  }
                  strokeWidth={dot.isRoot ? 2 : isOpen ? 2 : 1.5}
                  style={
                    isOpen && !dot.isRoot
                      ? { stroke: '#8df2c3', strokeWidth: 2 }
                      : undefined
                  }
                />
                <text
                  x={cx}
                  y={cy + 3.8}
                  className="penta-dot-text"
                  fill={dot.isRoot || !isOpen ? '#10221d' : '#8df2c3'}
                  fontSize={dot.label.length > 1 ? 9.5 : 10.8}
                >
                  {dot.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Legende */}
      <div className="penta-legend">
        <span className="penta-legend-item">
          <i className="penta-swatch is-root" /> Grundton ({jamKey})
        </span>
        <span className="penta-legend-item">
          <i className="penta-swatch" /> Pentatonik-Ton
        </span>
        <span className="penta-hint">Tippen zum Anhören</span>
      </div>
    </div>
  );
}
