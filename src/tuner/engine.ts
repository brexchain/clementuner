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

export const NAMES: Record<NameSystem, readonly string[]> = {
  de: ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B', 'H'],
  en: ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'],
};

export interface TunerConfig {
  tuning: string;
  mode: TuningMode;
  a4: number;
  names: NameSystem;
}

const STORAGE_KEY = 'stimmgeraet';

export function loadConfig(): TunerConfig {
  const cfg: TunerConfig = { tuning: 'Standard', mode: 'auto', a4: 440, names: 'de' };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cfg;
    const s = JSON.parse(raw) as Partial<TunerConfig>;
    if (typeof s.tuning === 'string' && TUNINGS[s.tuning]) cfg.tuning = s.tuning;
    if (s.mode === 'chrom') cfg.mode = 'chrom';
    if (s.names === 'en') cfg.names = 'en';
    if (typeof s.a4 === 'number' && s.a4 >= 415 && s.a4 <= 466) cfg.a4 = Math.round(s.a4);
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

export const BODY = (() => {
  const R: number[][] = [
    [400, 405],
    [470, 405, 500, 398, 560, 412],
    [640, 430, 670, 492, 664, 562],
    [658, 625, 634, 650, 637, 705],
    [641, 770, 745, 815, 756, 945],
    [767, 1095, 660, 1252, 400, 1252],
  ];
  let d = 'M400 405';
  for (let i = 1; i < R.length; i++) d += 'C' + R[i].join(' ');
  const pts: [number, number][] = [[R[0][0], R[0][1]]];
  for (let i = 1; i < R.length; i++) {
    const s = R[i];
    pts.push([s[0], s[1]], [s[2], s[3]], [s[4], s[5]]);
  }
  pts.reverse();
  for (let i = 1; i < pts.length; i += 3) {
    d += 'C' + [0, 1, 2].map((k) => `${800 - pts[i + k][0]} ${pts[i + k][1]}`).join(' ');
  }
  return d + 'Z';
})();

export const HEAD =
  'M346 278C342 262 322 250 318 226L312 44C311 26 330 20 350 26C372 32 384 14 400 14C416 14 428 32 450 26C470 20 489 26 488 44L482 226C478 250 458 262 454 278Z';

export const BRIDGE =
  'M208 925C208 908 222 900 240 900H560C578 900 592 908 592 925V996C592 1016 574 1020 552 1022C500 1026 460 1044 400 1044C340 1044 300 1026 248 1022C226 1020 208 1016 208 996Z';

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

  const frets = [312, 343, 371.5, 398, 422].map((y) => {
    const w = 52 + (y - NUT) * 0.075;
    return {
      mainD: `M${400 - w} ${y}H${400 + w}`,
      shadowD: `M${400 - w} ${y + 2.4}H${400 + w}`,
    };
  });

  return { grain, rose, headstockGrain, abalone, frets };
}

export const diamondPath = (x: number, y: number, w: number, h: number): string =>
  `M${x} ${y - h}L${x + w} ${y}L${x} ${y + h}L${x - w} ${y}Z`;

export const STRING_STROKE_WIDTHS = [5, 4.3, 3.6, 2.9, 2.3, 1.9] as const;
export const STRING_HI_WIDTHS = [1.4, 1.2, 1, 0.9, 0.8, 0.7] as const;
export const SCALE_MARKS = [-50, -25, -5, 0, 5, 25, 50] as const;
