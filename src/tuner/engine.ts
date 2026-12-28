export const CX = 400;
export const CY = 640;
export const NUT = 278;
export const SADDLE = 917;
export const WINDOW = 3000; // Mittelungsfenster in ms
export const OK = 3; // "stimmt" in Cent
export const DOTS = 36;
export const NY = CY + 34;
export const NR = 140;
export const NA = 62;

export const TUNINGS: Record<string, readonly number[]> = {
  Standard: [40, 45, 50, 55, 59, 64],
  'Drop D': [38, 45, 50, 55, 59, 64],
  'Halbton tiefer': [39, 44, 49, 54, 58, 63],
  'Ganzton tiefer': [38, 43, 48, 53, 57, 62],
  DADGAD: [38, 45, 50, 55, 57, 62],
  'Open G': [38, 43, 50, 55, 59, 62],
  'Open D': [38, 45, 50, 54, 57, 62],
};

export type TuningMode = 'auto' | 'chrom';
export type NameSystem = 'de' | 'en';
export type GuitarType = 'acoustic' | 'electric' | 'classical';
export type GuitarColor = 'natural' | 'sunburst' | 'cherry' | 'midnight' | 'emerald' | 'ocean';
export type ViewMode = 'full' | 'soundhole' | 'strings';
export type Orientation = 'vertical' | 'horizontal' | 'flipped';
export type Handedness = 'right' | 'left';

export const NAMES: Record<NameSystem, readonly string[]> = {
  de: ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B', 'H'],
  en: ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'],
};

export interface GuitarFinish {
  id: GuitarColor;
  label: string;
  swatch: string;
  stops: readonly [string, string, string, string];
  strokeBase: string;
  grainColor: string;
  grainOpacityScale: number;
  bindingColor: string;
  bindingOuter: string;
  shadowColor: string;
  tipColor: string;
  pickguardFill: string;
  pickguardStroke: string;
}

export const GUITAR_FINISHES: Record<GuitarColor, GuitarFinish> = {
  natural: {
    id: 'natural',
    label: 'Fichte',
    swatch: 'linear-gradient(135deg,#f3cf8c 0%,#d79348 65%,#7a3514 100%)',
    stops: ['#f3cf8c', '#e5ae5f', '#b8692b', '#64290f'],
    strokeBase: '#2b120a',
    grainColor: '#7a3d12',
    grainOpacityScale: 1,
    bindingColor: '#f4e6c4',
    bindingOuter: '#3a1a0c',
    shadowColor: '#4a1f08',
    tipColor: '#3a1706',
    pickguardFill: '#f4ecda',
    pickguardStroke: '#c9b994',
  },
  sunburst: {
    id: 'sunburst',
    label: 'Sunburst',
    swatch: 'radial-gradient(circle at 42% 38%,#f5cc74 0%,#cb7224 48%,#3b1206 86%,#160603 100%)',
    stops: ['#f6d17c', '#d47c2a', '#64220b', '#1b0704'],
    strokeBase: '#160704',
    grainColor: '#3c1808',
    grainOpacityScale: 0.9,
    bindingColor: '#efe1c2',
    bindingOuter: '#241008',
    shadowColor: '#1f0b05',
    tipColor: '#f6ecd6',
    pickguardFill: '#f0e5cc',
    pickguardStroke: '#b9a684',
  },
  cherry: {
    id: 'cherry',
    label: 'Kirschrot',
    swatch: 'linear-gradient(135deg,#c94c42 0%,#89201c 58%,#330808 100%)',
    stops: ['#c84c42', '#90231e', '#561110', '#270606'],
    strokeBase: '#220606',
    grainColor: '#2d0606',
    grainOpacityScale: 0.85,
    bindingColor: '#f4e6c4',
    bindingOuter: '#2e0b0a',
    shadowColor: '#240505',
    tipColor: '#f6ecd6',
    pickguardFill: '#f7f1e3',
    pickguardStroke: '#c6bba5',
  },
  midnight: {
    id: 'midnight',
    label: 'Schwarz',
    swatch: 'linear-gradient(135deg,#484a50 0%,#1f2024 55%,#09090b 100%)',
    stops: ['#414348', '#222428', '#111214', '#060708'],
    strokeBase: '#050506',
    grainColor: '#000000',
    grainOpacityScale: 0.4,
    bindingColor: '#e9dfc7',
    bindingOuter: '#141416',
    shadowColor: '#000000',
    tipColor: '#f6ecd6',
    pickguardFill: '#e8e4dc',
    pickguardStroke: '#9c968b',
  },
  emerald: {
    id: 'emerald',
    label: 'Smaragd',
    swatch: 'linear-gradient(135deg,#3a8772 0%,#1b5243 58%,#091f19 100%)',
    stops: ['#357e6a', '#1d5445', '#0f3027', '#061511'],
    strokeBase: '#071a14',
    grainColor: '#071c16',
    grainOpacityScale: 0.65,
    bindingColor: '#f1e3c0',
    bindingOuter: '#0e2820',
    shadowColor: '#061813',
    tipColor: '#f6ecd6',
    pickguardFill: '#f4ecda',
    pickguardStroke: '#c0b294',
  },
  ocean: {
    id: 'ocean',
    label: 'Nachtblau',
    swatch: 'linear-gradient(135deg,#4578a1 0%,#204463 58%,#0a1926 100%)',
    stops: ['#42739a', '#214563', '#102538', '#07121c'],
    strokeBase: '#081420',
    grainColor: '#071522',
    grainOpacityScale: 0.65,
    bindingColor: '#ece5d6',
    bindingOuter: '#0d2030',
    shadowColor: '#06121d',
    tipColor: '#f6ecd6',
    pickguardFill: '#f2f1ed',
    pickguardStroke: '#adb7bf',
  },
};

export const GUITAR_FINISH_LIST: readonly GuitarFinish[] = Object.values(GUITAR_FINISHES);

export const GUITAR_TYPE_OPTIONS: readonly { id: GuitarType; label: string; desc: string }[] = [
  { id: 'acoustic', label: 'Akustik', desc: 'Westerngitarre mit Fichtendecke' },
  { id: 'electric', label: 'E-Gitarre', desc: 'Cutaway, Tonabnehmer & Chrom' },
  { id: 'classical', label: 'Konzert', desc: 'Klassische Nylonsaiten-Form' },
];

export const VIEW_MODE_OPTIONS: readonly { id: ViewMode; label: string }[] = [
  { id: 'full', label: 'Ganze Gitarre' },
  { id: 'soundhole', label: 'Schallloch' },
  { id: 'strings', label: 'Saiten & Wirbel' },
];

export const ORIENTATION_OPTIONS: readonly { id: Orientation; label: string }[] = [
  { id: 'vertical', label: 'Hochkant' },
  { id: 'horizontal', label: 'Quer' },
  { id: 'flipped', label: 'Umgedreht' },
];

export interface TunerConfig {
  tuning: string;
  mode: TuningMode;
  a4: number;
  names: NameSystem;
  guitarType: GuitarType;
  guitarColor: GuitarColor;
  viewMode: ViewMode;
  orientation: Orientation;
  handedness: Handedness;
  strobeMode: boolean;
  chimeEnabled: boolean;
  hapticsEnabled: boolean;
  stageMode: boolean;
}

export const DEFAULT_CONFIG: TunerConfig = {
  tuning: 'Standard',
  mode: 'auto',
  a4: 440,
  names: 'de',
  guitarType: 'acoustic',
  guitarColor: 'natural',
  viewMode: 'full',
  orientation: 'vertical',
  handedness: 'right',
  strobeMode: true,
  chimeEnabled: true,
  hapticsEnabled: true,
  stageMode: false,
};

const STORAGE_KEY = 'stimmgeraet';

const VALID_TYPES: readonly GuitarType[] = ['acoustic', 'electric', 'classical'];
const VALID_VIEWS: readonly ViewMode[] = ['full', 'soundhole', 'strings'];
const VALID_ORIENTATIONS: readonly Orientation[] = ['vertical', 'horizontal', 'flipped'];

export function loadConfig(): TunerConfig {
  const cfg: TunerConfig = { ...DEFAULT_CONFIG };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cfg;
    const s = JSON.parse(raw) as Partial<TunerConfig>;
    if (typeof s.tuning === 'string' && TUNINGS[s.tuning]) cfg.tuning = s.tuning;
    if (s.mode === 'chrom') cfg.mode = 'chrom';
    if (s.names === 'en') cfg.names = 'en';
    if (typeof s.a4 === 'number' && s.a4 >= 415 && s.a4 <= 466) cfg.a4 = Math.round(s.a4);
    if (s.guitarType && VALID_TYPES.includes(s.guitarType)) cfg.guitarType = s.guitarType;
    if (s.guitarColor && GUITAR_FINISHES[s.guitarColor]) cfg.guitarColor = s.guitarColor;
    if (s.viewMode && VALID_VIEWS.includes(s.viewMode)) cfg.viewMode = s.viewMode;
    if (s.orientation && VALID_ORIENTATIONS.includes(s.orientation)) {
      cfg.orientation = s.orientation;
    }
    if (s.handedness === 'left') cfg.handedness = 'left';
    if (typeof s.strobeMode === 'boolean') cfg.strobeMode = s.strobeMode;
    if (typeof s.chimeEnabled === 'boolean') cfg.chimeEnabled = s.chimeEnabled;
    if (typeof s.hapticsEnabled === 'boolean') cfg.hapticsEnabled = s.hapticsEnabled;
    if (typeof s.stageMode === 'boolean') cfg.stageMode = s.stageMode;
  } catch {
    // localStorage kann in eingeschränkten Browser-Kontexten deaktiviert sein
  }
  return cfg;
}

export function saveConfig(cfg: TunerConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignorieren, falls Speicher nicht verfügbar ist
  }
}

export const noteNameOf = (midi: number, system: NameSystem): string =>
  NAMES[system][((midi % 12) + 12) % 12];

export const freqOf = (midi: number, a4: number): number => a4 * 2 ** ((midi - 69) / 12);

export const fmtCents = (v: number, d = 1): string => {
  const r = v.toFixed(d);
  const z = Number(r) === 0;
  return (z ? '±' : v > 0 ? '+' : '−') + Math.abs(v).toFixed(d).replace('.', ',');
};

export const stringLabel = (cfg: TunerConfig, index: number): string => {
  const n = noteNameOf(TUNINGS[cfg.tuning][index], cfg.names);
  return index === 5 ? n.toLowerCase() : n;
};

/* ---------- Tonhöhenerkennung (McLeod / normierte Autokorrelation) ---------- */
export interface PitchResult {
  rms: number;
  clarity?: number;
  f?: number;
}

export function detectPitch(b: Float32Array, sr: number): PitchResult {
  const N = b.length;
  let e = 0;
  for (let i = 0; i < N; i++) e += b[i] * b[i];
  const rms = Math.sqrt(e / N);
  if (rms < 0.0025) return { rms };

  const maxLag = Math.min(N >> 1, Math.ceil(sr / 58));
  const minLag = Math.floor(sr / 1100);
  const n = new Float32Array(maxLag + 1);
  let m = 2 * e;
  for (let t = 0; t <= maxLag; t++) {
    let r = 0;
    const L = N - t;
    for (let i = 0; i < L; i++) r += b[i] * b[i + t];
    if (t > 0) m -= b[t - 1] * b[t - 1] + b[N - t] * b[N - t];
    n[t] = m > 0 ? (2 * r) / m : 0;
  }

  let t = 1;
  while (t < maxLag && n[t] > 0) t++;
  const peaks: number[] = [];
  let best = 0;
  while (t < maxLag) {
    while (t < maxLag && n[t] <= 0) t++;
    let p = t;
    while (t < maxLag && n[t] > 0) {
      if (n[t] > n[p]) p = t;
      t++;
    }
    if (p >= minLag && p < maxLag && n[p] >= n[p - 1] && n[p] >= n[p + 1]) {
      peaks.push(p);
      best = Math.max(best, n[p]);
    }
  }

  const p = peaks.find((q) => n[q] >= best * 0.9);
  if (!p || n[p] < 0.88) return { rms };

  const a = n[p - 1];
  const c = n[p + 1];
  const d = a - 2 * n[p] + c;
  return {
    rms,
    clarity: n[p],
    f: sr / (p + (d ? (a - c) / (2 * d) : 0)),
  };
}

/* ---------- Gitarren-Geometrie ---------- */
export const polar = (r: number, deg: number): [number, number] => [
  CX + r * Math.sin((deg * Math.PI) / 180),
  CY - r * Math.cos((deg * Math.PI) / 180),
];

export const P = (x: number, y: number): string => `${x.toFixed(1)} ${y.toFixed(1)}`;

export function sector(r1: number, r2: number, a: number, b: number): string {
  return `M${P(...polar(r1, a))}L${P(...polar(r2, a))}A${r2} ${r2} 0 0 1 ${P(...polar(r2, b))}L${P(...polar(r1, b))}A${r1} ${r1} 0 0 0 ${P(...polar(r1, a))}Z`;
}

function mirrorSymmetricBody(rightSide: number[][]): string {
  let d = `M${rightSide[0][0]} ${rightSide[0][1]}`;
  for (let i = 1; i < rightSide.length; i++) d += 'C' + rightSide[i].join(' ');
  const pts: [number, number][] = [[rightSide[0][0], rightSide[0][1]]];
  for (let i = 1; i < rightSide.length; i++) {
    const s = rightSide[i];
    pts.push([s[0], s[1]], [s[2], s[3]], [s[4], s[5]]);
  }
  pts.reverse();
  for (let i = 1; i < pts.length; i += 3) {
    d += 'C' + [0, 1, 2].map((k) => `${800 - pts[i + k][0]} ${pts[i + k][1]}`).join(' ');
  }
  return d + 'Z';
}

export const BODY_ACOUSTIC = mirrorSymmetricBody([
  [400, 405],
  [470, 405, 500, 398, 560, 412],
  [640, 430, 670, 492, 664, 562],
  [658, 625, 634, 650, 637, 705],
  [641, 770, 745, 815, 756, 945],
  [767, 1095, 660, 1252, 400, 1252],
]);

// Klassische Konzertgitarre: rundere Schultern, ausgeprägtere Taille
export const BODY_CLASSICAL = mirrorSymmetricBody([
  [400, 412],
  [468, 412, 512, 408, 578, 428],
  [648, 452, 676, 515, 656, 590],
  [638, 650, 588, 675, 596, 725],
  [605, 782, 722, 830, 744, 958],
  [764, 1096, 652, 1244, 400, 1244],
]);

// E-Gitarre: asymmetrischer Double-Cutaway mit schlanken Hörnern und konturierter Hüfte
export const BODY_ELECTRIC = [
  'M346 420',
  'C318 370 282 328 242 332',
  'C214 335 206 376 226 424',
  'C244 468 232 518 190 558',
  'C146 600 132 668 170 726',
  'C198 770 156 838 118 912',
  'C76 994 94 1146 218 1218',
  'C286 1256 346 1244 400 1236',
  'C464 1226 544 1262 630 1208',
  'C726 1148 730 982 674 888',
  'C638 828 602 770 622 716',
  'C646 654 624 584 582 536',
  'C554 504 550 456 566 422',
  'C582 388 574 358 548 358',
  'C516 358 486 392 454 420',
  'Z',
].join(' ');

export const HEAD_ACOUSTIC =
  'M346 278C342 262 322 250 318 226L312 44C311 26 330 20 350 26C372 32 384 14 400 14C416 14 428 32 450 26C470 20 489 26 488 44L482 226C478 250 458 262 454 278Z';

export const HEAD_CLASSICAL =
  'M346 278C342 260 322 250 318 226L314 46C314 28 334 22 362 22H438C466 22 486 28 486 46L482 226C478 250 458 260 454 278Z';

export const HEAD_ELECTRIC =
  'M348 278C340 256 312 246 308 218L304 58C304 34 328 24 356 30C374 34 388 18 400 10C412 18 426 34 444 30C472 24 496 34 496 58L492 218C488 246 460 256 452 278Z';

export const BRIDGE_ACOUSTIC =
  'M208 925C208 908 222 900 240 900H560C578 900 592 908 592 925V996C592 1016 574 1020 552 1022C500 1026 460 1044 400 1044C340 1044 300 1026 248 1022C226 1020 208 1016 208 996Z';

export const BRIDGE_CLASSICAL =
  'M228 912H572C584 912 590 920 590 932V986C590 998 584 1006 572 1006H228C216 1006 210 998 210 986V932C210 920 216 912 228 912Z';

export const BRIDGE_ELECTRIC =
  'M270 904H530C544 904 554 914 554 928V960C554 974 544 984 530 984H270C256 984 246 974 246 960V928C246 914 256 904 270 904Z';

export const ELECTRIC_PICKGUARD =
  'M332 426H468L508 504C538 564 560 662 562 764C564 812 598 854 624 914C642 958 634 1030 584 1068C554 1090 520 1084 504 1052C488 1020 492 982 466 958H334C294 958 268 920 264 868C258 784 244 656 276 550C294 490 314 452 332 426Z';

export const BODY = BODY_ACOUSTIC;
export const HEAD = HEAD_ACOUSTIC;
export const BRIDGE = BRIDGE_ACOUSTIC;

export const bodyPathFor = (type: GuitarType): string =>
  type === 'electric' ? BODY_ELECTRIC : type === 'classical' ? BODY_CLASSICAL : BODY_ACOUSTIC;

export const headPathFor = (type: GuitarType): string =>
  type === 'electric' ? HEAD_ELECTRIC : type === 'classical' ? HEAD_CLASSICAL : HEAD_ACOUSTIC;

export const bridgePathFor = (type: GuitarType): string =>
  type === 'electric' ? BRIDGE_ELECTRIC : type === 'classical' ? BRIDGE_CLASSICAL : BRIDGE_ACOUSTIC;

export const PEGS: readonly (readonly [number, number])[] = [
  [332, 226],
  [332, 150],
  [332, 74],
  [468, 74],
  [468, 150],
  [468, 226],
];

export const nutX = (i: number): number => CX + (i - 2.5) * 16;
export const sadX = (i: number): number => CX + (i - 2.5) * 23;

export const stringPath = (i: number, off: number): string => {
  const [px, py] = PEGS[i];
  return `M${px} ${py}L${nutX(i)} ${NUT}Q${((nutX(i) + sadX(i)) / 2 + off).toFixed(2)} ${(NUT + SADDLE) / 2} ${sadX(i)} ${SADDLE}V946`;
};

export const avgX = (c: number): number =>
  CX + Math.sign(c) * Math.min(1, Math.abs(c) / 50) ** 0.6 * 156;

export const needlePoint = (r: number, c: number): [number, number] => {
  const a = (((c / 50) * NA) * Math.PI) / 180;
  return [CX + r * Math.sin(a), NY - r * Math.cos(a)];
};

export const needleArc = (r: number, a: number, b: number): string =>
  `M${P(...needlePoint(r, a))}A${r} ${r} 0 0 1 ${P(...needlePoint(r, b))}`;

export const ABALONE = [
  '#2f8f93',
  '#58b7a4',
  '#8fd3b5',
  '#c7b6d6',
  '#d98fb0',
  '#6f8fc9',
  '#3c6fa6',
  '#4fae8d',
] as const;

export const MOSAIC = [
  '#c89a4c',
  '#5a2d1b',
  '#e7d6b0',
  '#8c3c28',
  '#d8b674',
  '#3e2418',
  '#f0e2c2',
  '#a66335',
] as const;

export interface StrokePath {
  d: string;
  strokeWidth: string;
  opacity: string;
}

export interface StillGeometry {
  grain: StrokePath[];
  rose: StrokePath[];
  headstockGrain: StrokePath[];
  abalone: { d: string; fill: string }[];
  mosaic: { d: string; fill: string }[];
  frets: { mainD: string; shadowD: string }[];
}

export function createStillGeometry(): StillGeometry {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const grain: StrokePath[] = [];
  for (let x = 0; x < 370; x += 2.2 + rnd() * 2.4 + x / 130) {
    const opacity = (0.08 + rnd() * 0.17).toFixed(2);
    const strokeWidth = (0.6 + rnd() * 1.1).toFixed(1);
    const k = Number((rnd() * 5 - 2.5).toFixed(1));
    for (const s of [1, -1]) {
      grain.push({
        d: `M${400 + s * x} 395Q${400 + s * (x + k)} 800 ${400 + s * x} 1260`,
        strokeWidth,
        opacity,
      });
    }
  }

  const rose: StrokePath[] = [];
  for (let i = 0; i < 46; i++) {
    const y = 896 + i * 3.4;
    rose.push({
      d: `M200 ${y}Q300 ${y + rnd() * 12 - 6} 400 ${y + rnd() * 8 - 4}T600 ${y}`,
      strokeWidth: (0.6 + rnd() * 1.6).toFixed(1),
      opacity: (0.12 + rnd() * 0.3).toFixed(2),
    });
  }

  const headstockGrain: StrokePath[] = [];
  for (let i = 0; i < 30; i++) {
    const x = 308 + i * 6.4;
    headstockGrain.push({
      d: `M${x} 10Q${x + rnd() * 14 - 7} 150 ${x + rnd() * 6 - 3} 282`,
      strokeWidth: (0.6 + rnd() * 1.8).toFixed(1),
      opacity: (0.12 + rnd() * 0.3).toFixed(2),
    });
  }

  const abalone: { d: string; fill: string }[] = [];
  let hue = 0;
  for (let a = 0; a < 360; a += 3) {
    hue = (hue + 1 + Math.floor(rnd() * 3)) % 8;
    abalone.push({ d: sector(206, 217, a, a + 3.2), fill: ABALONE[hue] });
  }

  const mosaic: { d: string; fill: string }[] = [];
  for (let a = 0; a < 360; a += 4) {
    mosaic.push({ d: sector(205, 218, a, a + 4.2), fill: MOSAIC[(a / 4) % MOSAIC.length] });
  }

  const frets = [312, 343, 371.5, 398, 422].map((y) => {
    const w = 52 + (y - NUT) * 0.075;
    return {
      mainD: `M${400 - w} ${y}H${400 + w}`,
      shadowD: `M${400 - w} ${y + 2.4}H${400 + w}`,
    };
  });

  return { grain, rose, headstockGrain, abalone, mosaic, frets };
}

export const diamondPath = (x: number, y: number, w: number, h: number): string =>
  `M${x} ${y - h}L${x + w} ${y}L${x} ${y + h}L${x - w} ${y}Z`;

export const trapezoidPath = (cx: number, y: number, topW: number, botW: number, h: number): string =>
  `M${cx - topW} ${y - h}H${cx + topW}L${cx + botW} ${y + h}H${cx - botW}Z`;

export const STRING_STROKE_WIDTHS = [5, 4.3, 3.6, 2.9, 2.3, 1.9] as const;
export const STRING_HI_WIDTHS = [1.4, 1.2, 1, 0.9, 0.8, 0.7] as const;
export const SCALE_MARKS = [-50, -25, -5, 0, 5, 25, 50] as const;

/* ---------- Ansicht & Ausrichtung ---------- */
export interface ViewGeometry {
  viewBox: string;
  aspectRatio: string;
  svgTransform: string | undefined;
  holeStyle: {
    left: string;
    top: string;
    width: string;
    height?: string;
  } | null;
  textCounterRotate: number;
}

export function getViewGeometry(viewMode: ViewMode, orientation: Orientation): ViewGeometry {
  if (viewMode === 'soundhole') {
    const vb = '155 395 490 490';
    const svgTransform =
      orientation === 'horizontal'
        ? `rotate(-90 ${CX} ${CY})`
        : orientation === 'flipped'
          ? `rotate(180 ${CX} ${CY})`
          : undefined;
    return {
      viewBox: vb,
      aspectRatio: '1 / 1',
      svgTransform,
      holeStyle: {
        left: '50%',
        top: '50%',
        width: '64.5%',
      },
      textCounterRotate: orientation === 'horizontal' ? 90 : orientation === 'flipped' ? 180 : 0,
    };
  }

  if (viewMode === 'strings') {
    if (orientation === 'horizontal') {
      // Ursprung (x=115..685, y=0..560) gedreht mit rotate(-90) + translate(0, 800) => (x'=0..560, y'=115..685)
      return {
        viewBox: '0 115 560 570',
        aspectRatio: '560 / 570',
        svgTransform: 'translate(0 800) rotate(-90)',
        holeStyle: null,
        textCounterRotate: 90,
      };
    }
    if (orientation === 'flipped') {
      return {
        viewBox: '115 0 570 560',
        aspectRatio: '570 / 560',
        svgTransform: 'rotate(180 400 280)',
        holeStyle: null,
        textCounterRotate: 180,
      };
    }
    return {
      viewBox: '115 0 570 560',
      aspectRatio: '570 / 560',
      svgTransform: undefined,
      holeStyle: null,
      textCounterRotate: 0,
    };
  }

  // viewMode === 'full'
  if (orientation === 'horizontal') {
    return {
      viewBox: '0 30 1270 740',
      aspectRatio: '1270 / 740',
      svgTransform: 'translate(0 800) rotate(-90)',
      holeStyle: {
        left: '50.4%',
        top: '50%',
        width: '25.04%',
      },
      textCounterRotate: 90,
    };
  }
  if (orientation === 'flipped') {
    return {
      viewBox: '30 0 740 1270',
      aspectRatio: '740 / 1270',
      svgTransform: 'rotate(180 400 635)',
      holeStyle: {
        left: '50%',
        top: '49.6%',
        width: '43%',
      },
      textCounterRotate: 180,
    };
  }
  return {
    viewBox: '30 0 740 1270',
    aspectRatio: '740 / 1270',
    svgTransform: undefined,
    holeStyle: {
      left: '50%',
      top: '50.4%',
      width: '43%',
    },
    textCounterRotate: 0,
  };
}

export function playInTuneChime(ctx: AudioContext, allComplete = false): void {
  const now = ctx.currentTime;
  const notes = allComplete ? [659.25, 830.61, 987.77] : [880, 1318.51];
  notes.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now + idx * (allComplete ? 0.085 : 0));
    const start = now + idx * (allComplete ? 0.085 : 0);
    const peak = allComplete ? 0.12 : idx === 0 ? 0.13 : 0.045;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + (allComplete ? 0.85 : 0.52));
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + (allComplete ? 0.9 : 0.56));
  });
}
