export type GrooveId =
  | 'pop'
  | 'folk'
  | 'blues'
  | 'bossa'
  | 'rock'
  | 'ballad'
  | 'reggae'
  | 'dnb';

export type JamKey = 'E' | 'G' | 'A' | 'C' | 'D' | 'F';
export type JamScale = 'major' | 'minor';

export const JAM_KEYS: readonly { id: JamKey; midi: number }[] = [
  { id: 'E', midi: 40 },
  { id: 'F', midi: 41 },
  { id: 'G', midi: 43 },
  { id: 'A', midi: 45 },
  { id: 'C', midi: 36 },
  { id: 'D', midi: 38 },
];

export interface GroovePreset {
  id: GrooveId;
  label: string;
  desc: string;
  timeSig: '4/4' | '6/8';
  steps: number; // 16 für 4/4, 12 für 6/8
  defaultBpm: number;
  swing: number; // 0 = gerade, 0.22–0.34 = Shuffle-Feel
  // Intensitäten 0..1 pro Step
  kick: readonly number[];
  snare: readonly number[];
  rim: readonly number[];
  hat: readonly number[];
  ohat: readonly number[];
  shaker: readonly number[];
  // Bass-Halbton-Offset zum Grundton (null = Pause). '3' wird bei Moll automatisch zu '3'-1 (b3)!
  bass: readonly (number | null)[];
  bassVel: readonly number[];
}

export const GROOVE_PRESETS: readonly GroovePreset[] = [
  {
    id: 'pop',
    label: 'Pop Strum',
    desc: 'Cajón & warmer Bass',
    timeSig: '4/4',
    steps: 16,
    defaultBpm: 108,
    swing: 0,
    kick:    [1, 0, 0, 0, 0, 0, 0, 0, 0.9, 0, 0.55, 0, 0, 0, 0, 0],
    snare:   [0, 0, 0, 0, 0.85, 0, 0, 0, 0, 0, 0, 0, 0.9, 0, 0, 0],
    rim:     [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    hat:     [0.55, 0, 0.4, 0, 0.55, 0, 0.4, 0, 0.55, 0, 0.4, 0, 0.55, 0, 0.35, 0],
    ohat:    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.35],
    shaker:  [0.25, 0.15, 0.3, 0.15, 0.25, 0.15, 0.3, 0.15, 0.25, 0.15, 0.3, 0.15, 0.25, 0.15, 0.3, 0.15],
    bass:    [0, null, null, null, null, null, 0, null, 7, null, 0, null, null, null, 5, null],
    bassVel: [0.9, 0, 0, 0, 0, 0, 0.6, 0, 0.75, 0, 0.65, 0, 0, 0, 0.55, 0],
  },
  {
    id: 'folk',
    label: 'Folk Picking',
    desc: 'Wechselbass & Shaker',
    timeSig: '4/4',
    steps: 16,
    defaultBpm: 96,
    swing: 0.05,
    kick:    [0.9, 0, 0, 0, 0, 0, 0, 0, 0.85, 0, 0, 0, 0, 0, 0.4, 0],
    snare:   [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    rim:     [0, 0, 0, 0, 0.75, 0, 0, 0, 0, 0, 0, 0, 0.75, 0, 0, 0],
    hat:     [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    ohat:    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    shaker:  [0.5, 0.2, 0.38, 0.22, 0.52, 0.2, 0.38, 0.22, 0.5, 0.2, 0.38, 0.22, 0.52, 0.2, 0.38, 0.22],
    bass:    [0, null, null, null, 7, null, null, null, 0, null, null, null, 7, null, 5, null],
    bassVel: [0.95, 0, 0, 0, 0.8, 0, 0, 0, 0.88, 0, 0, 0, 0.78, 0, 0.55, 0],
  },
  {
    id: 'blues',
    label: 'Blues Shuffle',
    desc: 'Swing & Walking-Bass',
    timeSig: '4/4',
    steps: 16,
    defaultBpm: 94,
    swing: 0.3,
    kick:    [0.95, 0, 0, 0, 0, 0, 0.45, 0, 0.85, 0, 0, 0, 0, 0, 0, 0],
    snare:   [0, 0, 0, 0, 0.85, 0, 0, 0, 0, 0, 0, 0, 0.9, 0, 0, 0.3],
    rim:     [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    hat:     [0.65, 0, 0.42, 0, 0.6, 0, 0.42, 0, 0.65, 0, 0.42, 0, 0.6, 0, 0.42, 0],
    ohat:    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.3],
    shaker:  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    bass:    [0, null, null, null, 4, null, null, null, 7, null, null, null, 9, null, 10, null],
    bassVel: [0.95, 0, 0, 0, 0.82, 0, 0, 0, 0.9, 0, 0, 0, 0.82, 0, 0.75, 0],
  },
  {
    id: 'bossa',
    label: 'Bossa Nova',
    desc: 'Clave & warmer Bass',
    timeSig: '4/4',
    steps: 16,
    defaultBpm: 126,
    swing: 0,
    kick:    [0.85, 0, 0, 0.55, 0.3, 0, 0, 0, 0.85, 0, 0, 0.55, 0, 0, 0, 0],
    snare:   [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    rim:     [0.75, 0, 0, 0.7, 0, 0, 0.72, 0, 0, 0, 0.68, 0, 0, 0.7, 0, 0],
    hat:     [0.32, 0.18, 0.32, 0.18, 0.32, 0.18, 0.32, 0.18, 0.32, 0.18, 0.32, 0.18, 0.32, 0.18, 0.32, 0.18],
    ohat:    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    shaker:  [0.38, 0.2, 0.42, 0.2, 0.38, 0.2, 0.42, 0.2, 0.38, 0.2, 0.42, 0.2, 0.38, 0.2, 0.42, 0.2],
    bass:    [0, null, null, 0, null, null, 7, null, 0, null, null, 0, null, null, -5, null],
    bassVel: [0.9, 0, 0, 0.65, 0, 0, 0.8, 0, 0.9, 0, 0, 0.6, 0, 0, 0.72, 0],
  },
  {
    id: 'rock',
    label: 'Unplugged Rock',
    desc: 'Kraftvoll & erdig',
    timeSig: '4/4',
    steps: 16,
    defaultBpm: 118,
    swing: 0,
    kick:    [1, 0, 0, 0, 0, 0, 0.6, 0, 0.95, 0, 0.75, 0, 0, 0, 0, 0],
    snare:   [0, 0, 0, 0, 0.95, 0, 0, 0, 0, 0, 0, 0, 0.95, 0, 0, 0.32],
    rim:     [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    hat:     [0.65, 0, 0.5, 0, 0.6, 0, 0.5, 0, 0.65, 0, 0.5, 0, 0.6, 0, 0, 0],
    ohat:    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.55, 0],
    shaker:  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    bass:    [0, null, 0, null, 0, null, 5, null, 7, null, 0, null, 0, null, 10, null],
    bassVel: [0.95, 0, 0.7, 0, 0.78, 0, 0.75, 0, 0.85, 0, 0.78, 0, 0.72, 0, 0.72, 0],
  },
  {
    id: 'ballad',
    label: 'Ballade (6/8)',
    desc: 'Weich & getragen',
    timeSig: '6/8',
    steps: 12,
    defaultBpm: 66,
    swing: 0,
    kick:    [0.9, 0, 0, 0, 0, 0, 0, 0, 0.5, 0, 0, 0],
    snare:   [0, 0, 0, 0, 0, 0, 0.45, 0, 0, 0, 0, 0],
    rim:     [0, 0, 0, 0, 0, 0, 0.7, 0, 0, 0, 0, 0],
    hat:     [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    ohat:    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    shaker:  [0.48, 0, 0.25, 0, 0.28, 0, 0.45, 0, 0.25, 0, 0.28, 0.18],
    bass:    [0, null, null, null, 7, null, 0, null, null, null, 5, null],
    bassVel: [0.95, 0, 0, 0, 0.65, 0, 0.82, 0, 0, 0, 0.6, 0],
  },
  {
    id: 'reggae',
    label: 'Reggae Vibe',
    desc: 'One-Drop & Offbeat',
    timeSig: '4/4',
    steps: 16,
    defaultBpm: 82,
    swing: 0.14,
    kick:    [0, 0, 0, 0, 0, 0, 0, 0, 0.95, 0, 0, 0, 0, 0, 0, 0],
    snare:   [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    rim:     [0, 0, 0.42, 0, 0, 0, 0.45, 0, 0.85, 0, 0.4, 0, 0, 0, 0.45, 0],
    hat:     [0.55, 0, 0.35, 0.25, 0.55, 0, 0.35, 0, 0.55, 0, 0.35, 0.25, 0.55, 0, 0.35, 0],
    ohat:    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    shaker:  [0, 0, 0.35, 0, 0, 0, 0.35, 0, 0, 0, 0.35, 0, 0, 0, 0.35, 0],
    bass:    [0, null, 0, null, null, null, 7, null, null, null, 0, null, 5, null, 3, null],
    bassVel: [0.95, 0, 0.65, 0, 0, 0, 0.85, 0, 0, 0, 0.8, 0, 0.72, 0, 0.7, 0],
  },
  {
    id: 'dnb',
    label: 'Drum & Bass',
    desc: 'Breakbeat & Sub-Bass',
    timeSig: '4/4',
    steps: 16,
    defaultBpm: 168,
    swing: 0,
    kick:    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.92, 0, 0, 0, 0, 0],
    snare:   [0, 0, 0, 0, 0.95, 0, 0, 0.35, 0, 0.3, 0, 0, 0.95, 0, 0, 0.4],
    rim:     [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    hat:     [0.5, 0.25, 0.52, 0.2, 0.5, 0.25, 0.52, 0.2, 0.5, 0.25, 0.52, 0.2, 0.5, 0.25, 0.52, 0.22],
    ohat:    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.42, 0],
    shaker:  [0.2, 0.28, 0.2, 0.28, 0.2, 0.28, 0.2, 0.28, 0.2, 0.28, 0.2, 0.28, 0.2, 0.28, 0.2, 0.28],
    bass:    [0, null, null, null, null, null, 0, null, null, null, 7, null, 3, null, 0, null],
    bassVel: [1, 0, 0, 0, 0, 0, 0.72, 0, 0, 0, 0.92, 0, 0.7, 0, 0.6, 0],
  },
];

export const getGroovePreset = (id: GrooveId): GroovePreset =>
  GROOVE_PRESETS.find((g) => g.id === id) ?? GROOVE_PRESETS[0];

const midiToHz = (m: number): number => 440 * 2 ** ((m - 69) / 12);

// Wiederverwendbarer Rauschpuffer für Cajón/Snare/Hi-Hat/Shaker
let cachedNoiseBuffer: AudioBuffer | null = null;
function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const len = Math.floor(ctx.sampleRate * 0.5);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  cachedNoiseBuffer = buffer;
  return buffer;
}

export function playKick(ctx: AudioContext, time: number, vel: number, isDnb = false): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  const startHz = isDnb ? 170 : 128;
  const endHz = isDnb ? 46 : 42;
  osc.frequency.setValueAtTime(startHz, time);
  osc.frequency.exponentialRampToValueAtTime(endHz, time + (isDnb ? 0.085 : 0.12));

  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(0.85 * vel, time + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + (isDnb ? 0.16 : 0.24));

  osc.connect(gain).connect(ctx.destination);
  osc.start(time);
  osc.stop(time + 0.26);
}

export function playSnare(ctx: AudioContext, time: number, vel: number, isDnb = false): void {
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const hp = ctx.createBiquadFilter();
  hp.type = 'bandpass';
  hp.frequency.setValueAtTime(isDnb ? 2600 : 1850, time);
  hp.Q.value = isDnb ? 0.9 : 1.1;

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.0001, time);
  nGain.gain.exponentialRampToValueAtTime(0.45 * vel, time + 0.003);
  nGain.gain.exponentialRampToValueAtTime(0.0001, time + (isDnb ? 0.12 : 0.15));

  noise.connect(hp).connect(nGain).connect(ctx.destination);
  noise.start(time);
  noise.stop(time + 0.17);

  // Warmer Cajón-Korpusanteil
  const body = ctx.createOscillator();
  const bGain = ctx.createGain();
  body.type = 'triangle';
  body.frequency.setValueAtTime(isDnb ? 210 : 178, time);
  body.frequency.exponentialRampToValueAtTime(92, time + 0.06);
  bGain.gain.setValueAtTime(0.0001, time);
  bGain.gain.exponentialRampToValueAtTime(0.28 * vel, time + 0.003);
  bGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.08);
  body.connect(bGain).connect(ctx.destination);
  body.start(time);
  body.stop(time + 0.09);
}

export function playRim(ctx: AudioContext, time: number, vel: number): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(940, time);
  osc.frequency.exponentialRampToValueAtTime(420, time + 0.032);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(0.36 * vel, time + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.042);
  osc.connect(gain).connect(ctx.destination);
  osc.start(time);
  osc.stop(time + 0.05);
}

export function playHat(ctx: AudioContext, time: number, vel: number, open = false): void {
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(open ? 6500 : 7800, time);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime((open ? 0.22 : 0.18) * vel, time + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + (open ? 0.22 : 0.048));

  noise.connect(hp).connect(gain).connect(ctx.destination);
  noise.start(time);
  noise.stop(time + (open ? 0.25 : 0.06));
}

export function playShaker(ctx: AudioContext, time: number, vel: number): void {
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(5200, time);
  bp.Q.value = 1.6;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(0.16 * vel, time + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.062);

  noise.connect(bp).connect(gain).connect(ctx.destination);
  noise.start(time);
  noise.stop(time + 0.075);
}

export function playBassNote(
  ctx: AudioContext,
  time: number,
  midi: number,
  vel: number,
  isSub = false,
): void {
  const f = midiToHz(midi);
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = isSub ? 'sine' : 'sawtooth';
  osc.frequency.setValueAtTime(f, time);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(isSub ? 190 : 520, time);
  filter.frequency.exponentialRampToValueAtTime(isSub ? 110 : 180, time + 0.28);
  filter.Q.value = 1.2;

  const dur = isSub ? 0.34 : 0.32;
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime((isSub ? 0.5 : 0.34) * vel, time + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  osc.connect(filter).connect(gain).connect(ctx.destination);
  osc.start(time);
  osc.stop(time + dur + 0.03);
}

export function adjustOffsetForScale(offset: number, scale: JamScale): number {
  if (scale === 'minor') {
    if (offset === 4) return 3; // Große Terz -> kleine Terz
    if (offset === 9) return 8; // Große Sexte -> kleine Sexte
  }
  return offset;
}
