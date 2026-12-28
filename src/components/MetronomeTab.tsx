import { useCallback, useEffect, useRef, useState } from 'react';
import { Drum, Hand, Play, Square, Volume2 } from 'lucide-react';
import {
  GROOVE_PRESETS,
  JAM_KEYS,
  adjustOffsetForScale,
  getGroovePreset,
  playBassNote,
  playHat,
  playKick,
  playRim,
  playShaker,
  playSnare,
  type GrooveId,
  type JamKey,
  type JamScale,
} from '../tuner/grooves';
import { type NameSystem } from '../tuner/engine';
import { PentatonicFretboard } from './PentatonicFretboard';

type MetroMode = 'click' | 'groove';
type TimeSignature = '2/4' | '3/4' | '4/4' | '6/8';
type ClickSound = 'wood' | 'click' | 'beep';

interface MetronomeConfig {
  mode: MetroMode;
  bpm: number;
  timeSig: TimeSignature;
  sound: ClickSound;
  volume: number;
  accentFirst: boolean;
  grooveId: GrooveId;
  jamKey: JamKey;
  jamScale: JamScale;
  drumLevel: number;
  bassLevel: number;
}

const STORAGE_KEY = 'metronom';
const TIME_SIGS: readonly TimeSignature[] = ['2/4', '3/4', '4/4', '6/8'];
const SOUND_OPTIONS: readonly { id: ClickSound; label: string }[] = [
  { id: 'wood', label: 'Holz' },
  { id: 'click', label: 'Klick' },
  { id: 'beep', label: 'Piep' },
];

const DEFAULT_METRO: MetronomeConfig = {
  mode: 'click',
  bpm: 100,
  timeSig: '4/4',
  sound: 'wood',
  volume: 0.75,
  accentFirst: true,
  grooveId: 'pop',
  jamKey: 'E',
  jamScale: 'minor',
  drumLevel: 0.85,
  bassLevel: 0.7,
};

function loadMetroConfig(): MetronomeConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_METRO };
    const s = JSON.parse(raw) as Partial<MetronomeConfig>;
    const validGroove = GROOVE_PRESETS.some((g) => g.id === s.grooveId);
    const validKey = JAM_KEYS.some((k) => k.id === s.jamKey);
    return {
      mode: s.mode === 'groove' ? 'groove' : 'click',
      bpm: typeof s.bpm === 'number' && s.bpm >= 40 && s.bpm <= 240 ? Math.round(s.bpm) : 100,
      timeSig: s.timeSig && TIME_SIGS.includes(s.timeSig) ? s.timeSig : '4/4',
      sound: s.sound && ['wood', 'click', 'beep'].includes(s.sound) ? s.sound : 'wood',
      volume: typeof s.volume === 'number' ? Math.max(0.05, Math.min(1, s.volume)) : 0.75,
      accentFirst: typeof s.accentFirst === 'boolean' ? s.accentFirst : true,
      grooveId: validGroove ? (s.grooveId as GrooveId) : 'pop',
      jamKey: validKey ? (s.jamKey as JamKey) : 'E',
      jamScale: s.jamScale === 'major' ? 'major' : 'minor',
      drumLevel: typeof s.drumLevel === 'number' ? Math.max(0, Math.min(1, s.drumLevel)) : 0.85,
      bassLevel: typeof s.bassLevel === 'number' ? Math.max(0, Math.min(1, s.bassLevel)) : 0.7,
    };
  } catch {
    return { ...DEFAULT_METRO };
  }
}

function saveMetroConfig(cfg: MetronomeConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignorieren
  }
}

function beatsPerBar(ts: TimeSignature): number {
  return Number(ts.split('/')[0]);
}

function tempoName(bpm: number): string {
  if (bpm < 60) return 'Largo';
  if (bpm < 76) return 'Adagio';
  if (bpm < 108) return 'Andante';
  if (bpm < 120) return 'Moderato';
  if (bpm < 168) return 'Allegro';
  if (bpm < 200) return 'Vivace';
  return 'Presto';
}

function scheduleClickSound(
  ctx: AudioContext,
  time: number,
  isAccent: boolean,
  sound: ClickSound,
  volume: number,
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const vol = volume * (isAccent ? 0.95 : 0.6);

  if (sound === 'wood') {
    osc.type = 'triangle';
    const base = isAccent ? 980 : 690;
    osc.frequency.setValueAtTime(base, time);
    osc.frequency.exponentialRampToValueAtTime(base * 0.48, time + 0.045);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(vol * 0.85, time + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.06);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.07);
    return;
  }

  if (sound === 'click') {
    osc.type = 'square';
    osc.frequency.setValueAtTime(isAccent ? 1800 : 1200, time);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = isAccent ? 2200 : 1500;
    filter.Q.value = 3;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(vol * 0.9, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.028);
    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.035);
    return;
  }

  osc.type = 'sine';
  osc.frequency.setValueAtTime(isAccent ? 1046.5 : 783.99, time);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(vol * 0.6, time + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);
  osc.connect(gain).connect(ctx.destination);
  osc.start(time);
  osc.stop(time + 0.1);
}

interface MetronomeTabProps {
  nameSystem?: NameSystem;
}

export function MetronomeTab({ nameSystem = 'de' }: MetronomeTabProps) {
  const [cfg, setCfg] = useState<MetronomeConfig>(() => loadMetroConfig());
  const [playing, setPlaying] = useState(false);
  const [activeBeat, setActiveBeat] = useState(-1);
  const [activeStep, setActiveStep] = useState(-1);
  const [pulseTick, setPulseTick] = useState(0);

  const cfgRef = useRef<MetronomeConfig>(cfg);
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const nextNoteTimeRef = useRef(0);
  const currentStepRef = useRef(0);
  const tapTimesRef = useRef<number[]>([]);
  const visualTimeoutsRef = useRef<number[]>([]);

  cfgRef.current = cfg;

  const updateCfg = useCallback((patch: Partial<MetronomeConfig>) => {
    setCfg((prev) => {
      const next = { ...prev, ...patch };
      cfgRef.current = next;
      saveMetroConfig(next);
      return next;
    });
  }, []);

  const stopScheduler = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    visualTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
    visualTimeoutsRef.current = [];
    setPlaying(false);
    setActiveBeat(-1);
    setActiveStep(-1);
  }, []);

  const ensureAudio = useCallback((): AudioContext => {
    if (!ctxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctxRef.current = new AudioCtx();
    }
    if (ctxRef.current.state !== 'running') {
      void ctxRef.current.resume();
    }
    return ctxRef.current;
  }, []);

  const startScheduler = useCallback(() => {
    const ctx = ensureAudio();
    currentStepRef.current = 0;
    nextNoteTimeRef.current = ctx.currentTime + 0.05;
    setPlaying(true);

    const scheduleAhead = 0.1;
    const lookaheadMs = 22;

    const tick = () => {
      const c = ctxRef.current;
      if (!c) return;
      const cur = cfgRef.current;

      while (nextNoteTimeRef.current < c.currentTime + scheduleAhead) {
        const baseTime = nextNoteTimeRef.current;

        if (cur.mode === 'click') {
          const beats = beatsPerBar(cur.timeSig);
          const beat = currentStepRef.current % beats;
          const isAccent = cur.accentFirst && beat === 0;
          const secPerBeat = cur.timeSig === '6/8' ? 60 / cur.bpm / 1.5 : 60 / cur.bpm;

          scheduleClickSound(c, baseTime, isAccent, cur.sound, cur.volume);

          const delayMs = Math.max(0, (baseTime - c.currentTime) * 1000);
          const tid = window.setTimeout(() => {
            setActiveBeat(beat);
            setPulseTick((n) => n + 1);
          }, delayMs);
          visualTimeoutsRef.current.push(tid);
          if (visualTimeoutsRef.current.length > 20) visualTimeoutsRef.current.shift();

          currentStepRef.current = (beat + 1) % beats;
          nextNoteTimeRef.current += secPerBeat;
        } else {
          const preset = getGroovePreset(cur.grooveId);
          const step = currentStepRef.current % preset.steps;
          const isDnb = preset.id === 'dnb';
          const isSixEight = preset.timeSig === '6/8';

          // Step-Dauer: 16tel bei 4/4, 8tel bei 6/8 (mit sanftem Swing bei Blues/Folk/Reggae)
          const baseStepSec = isSixEight ? 60 / cur.bpm / 2 : 60 / cur.bpm / 4;
          const isOffEighth = preset.swing > 0 && step % 4 === 2;
          const playTime = isOffEighth ? baseTime + baseStepSec * preset.swing : baseTime;

          const master = cur.volume;
          const dVol = cur.drumLevel * master;
          const bVol = cur.bassLevel * master;

          if (dVol > 0.01) {
            if (preset.kick[step] > 0) playKick(c, playTime, preset.kick[step] * dVol, isDnb);
            if (preset.snare[step] > 0) playSnare(c, playTime, preset.snare[step] * dVol, isDnb);
            if (preset.rim[step] > 0) playRim(c, playTime, preset.rim[step] * dVol);
            if (preset.hat[step] > 0) playHat(c, playTime, preset.hat[step] * dVol, false);
            if (preset.ohat[step] > 0) playHat(c, playTime, preset.ohat[step] * dVol, true);
            if (preset.shaker[step] > 0) playShaker(c, playTime, preset.shaker[step] * dVol);
          }

          const bassOffset = preset.bass[step];
          if (bVol > 0.01 && bassOffset !== null && bassOffset !== undefined) {
            const rootMidi = JAM_KEYS.find((k) => k.id === cur.jamKey)?.midi ?? 40;
            const adjusted = adjustOffsetForScale(bassOffset, cur.jamScale);
            playBassNote(c, playTime, rootMidi + adjusted, preset.bassVel[step] * bVol, isDnb);
          }

          const delayMs = Math.max(0, (playTime - c.currentTime) * 1000);
          const beatGroup = isSixEight ? Math.floor(step / 2) : Math.floor(step / 4);
          const isBeatHit = isSixEight ? step % 2 === 0 : step % 4 === 0;
          const tid = window.setTimeout(() => {
            setActiveStep(step);
            if (isBeatHit) {
              setActiveBeat(beatGroup);
              setPulseTick((n) => n + 1);
            }
          }, delayMs);
          visualTimeoutsRef.current.push(tid);
          if (visualTimeoutsRef.current.length > 24) visualTimeoutsRef.current.shift();

          currentStepRef.current = (step + 1) % preset.steps;
          nextNoteTimeRef.current += baseStepSec;
        }
      }
    };

    tick();
    timerRef.current = window.setInterval(tick, lookaheadMs);
  }, [ensureAudio]);

  const togglePlay = () => {
    if (playing) stopScheduler();
    else startScheduler();
  };

  const handleModeSwitch = (mode: MetroMode) => {
    const preset = getGroovePreset(cfgRef.current.grooveId);
    currentStepRef.current = 0;
    setActiveStep(-1);
    setActiveBeat(-1);
    updateCfg(
      mode === 'groove'
        ? { mode, bpm: preset.defaultBpm, timeSig: preset.timeSig }
        : { mode },
    );
  };

  const handleSelectGroove = (grooveId: GrooveId) => {
    const preset = getGroovePreset(grooveId);
    currentStepRef.current = 0;
    setActiveStep(-1);
    setActiveBeat(-1);
    updateCfg({
      mode: 'groove',
      grooveId,
      bpm: preset.defaultBpm,
      timeSig: preset.timeSig,
    });
  };

  const adjustBpm = (delta: number) => {
    const next = Math.max(40, Math.min(240, cfgRef.current.bpm + delta));
    updateCfg({ bpm: next });
  };

  const handleTap = () => {
    const now = performance.now();
    const taps = tapTimesRef.current;
    if (taps.length > 0 && now - taps[taps.length - 1] > 2200) {
      taps.length = 0;
    }
    taps.push(now);
    if (taps.length > 5) taps.shift();
    if (taps.length >= 2) {
      let sum = 0;
      for (let i = 1; i < taps.length; i++) sum += taps[i] - taps[i - 1];
      const avgMs = sum / (taps.length - 1);
      const bpm = Math.max(40, Math.min(240, Math.round(60000 / avgMs)));
      updateCfg({ bpm });
    }
  };

  useEffect(() => {
    return () => {
      stopScheduler();
      if (ctxRef.current) {
        void ctxRef.current.close().catch(() => {});
        ctxRef.current = null;
      }
    };
  }, [stopScheduler]);

  const playFretNote = useCallback(
    (midi: number) => {
      const ctx = ensureAudio();
      const now = ctx.currentTime;
      const freq = 440 * 2 ** ((midi - 69) / 12);
      const vol = Math.max(0.18, cfgRef.current.volume * 0.42);

      // Warmer gezupfter Akustik-Ton (Dreieck + sanfter Oberton durch Tiefpass)
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.type = 'sawtooth';
      osc2.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(4200, freq * 6.5), now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(480, freq * 1.9), now + 0.55);

      const g2 = ctx.createGain();
      g2.gain.value = 0.22;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);

      osc1.connect(filter);
      osc2.connect(g2).connect(filter);
      filter.connect(gain).connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 1.1);
      osc2.stop(now + 1.1);
    },
    [ensureAudio],
  );

  const activeGroove = getGroovePreset(cfg.grooveId);
  const beatCount = cfg.mode === 'groove' ? beatsPerBar(activeGroove.timeSig) : beatsPerBar(cfg.timeSig);
  const isAccentNow = playing && activeBeat === 0 && (cfg.mode === 'groove' || cfg.accentFirst);

  return (
    <div className="w-full max-w-lg mx-auto py-2 flex flex-col gap-4 items-center">
      <h1 className="text-center mb-0">Metronom & Jamming</h1>

      {/* Modus-Umschalter: Klick vs. Jam-Loop */}
      <div className="seg w-full" role="group" aria-label="Metronom-Modus">
        <button
          type="button"
          aria-pressed={cfg.mode === 'click'}
          onClick={() => handleModeSwitch('click')}
        >
          Klick
        </button>
        <button
          type="button"
          aria-pressed={cfg.mode === 'groove'}
          onClick={() => handleModeSwitch('groove')}
          className="flex items-center justify-center gap-1.5"
        >
          <Drum className="w-4 h-4 shrink-0" />
          Jam-Loop
        </button>
      </div>

      {/* Pulsierendes Rosetten-Zifferblatt */}
      <div className="metro-dial" data-playing={playing ? 'true' : 'false'}>
        <div
          key={pulseTick}
          className={`metro-ring ${playing ? (isAccentNow ? 'accent-pulse' : 'beat-pulse') : ''}`}
        />
        <div className="metro-core">
          <span className="metro-bpm">{cfg.bpm}</span>
          <span className="metro-unit">
            {cfg.mode === 'groove'
              ? `${activeGroove.label} · ${activeGroove.timeSig}`
              : `BPM · ${tempoName(cfg.bpm)}`}
          </span>
          <div className="metro-beats" aria-label={`Takt ${cfg.timeSig}`}>
            {Array.from({ length: beatCount }, (_, i) => {
              const isActive = playing && activeBeat === i;
              const isAccentDot = (cfg.mode === 'groove' || cfg.accentFirst) && i === 0;
              return (
                <span
                  key={i}
                  className={`metro-dot ${isActive ? 'active' : ''} ${isAccentDot ? 'accent' : ''}`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Step-Sequencer-Leiste im Jam-Loop-Modus */}
      {cfg.mode === 'groove' && (
        <div
          className="groove-steps"
          style={{ gridTemplateColumns: `repeat(${activeGroove.steps}, minmax(0, 1fr))` }}
          aria-hidden="true"
        >
          {Array.from({ length: activeGroove.steps }, (_, i) => {
            const hasHit =
              activeGroove.kick[i] > 0 ||
              activeGroove.snare[i] > 0 ||
              activeGroove.rim[i] > 0;
            const hasBass = activeGroove.bass[i] !== null;
            const isBeatStart = activeGroove.timeSig === '6/8' ? i % 2 === 0 : i % 4 === 0;
            const isCurrent = playing && activeStep === i;
            return (
              <span
                key={i}
                className={`groove-step ${isCurrent ? 'current' : ''} ${
                  isBeatStart ? 'beat-start' : ''
                } ${hasHit ? 'hit' : ''} ${hasBass ? 'has-bass' : ''}`}
              />
            );
          })}
        </div>
      )}

      {/* Start / Stop & Tap Tempo */}
      <div className="seg w-full">
        <button
          type="button"
          onClick={togglePlay}
          className="flex items-center justify-center gap-2 font-semibold"
          style={
            playing
              ? { background: 'rgba(4,18,15,.48)', color: 'var(--ivory)', borderColor: 'var(--line)' }
              : { background: 'var(--brass)', color: '#22190a', borderColor: 'var(--brass)' }
          }
        >
          {playing ? (
            <Square className="w-4 h-4 fill-current" />
          ) : (
            <Play className="w-4 h-4 fill-current" />
          )}
          {playing ? 'Stopp' : cfg.mode === 'groove' ? 'Loop starten' : 'Starten'}
        </button>
        <button type="button" onClick={handleTap} className="flex items-center justify-center gap-2">
          <Hand className="w-4 h-4" />
          Tap Tempo
        </button>
      </div>

      {/* Jam-Loop Presets & Tonart */}
      {cfg.mode === 'groove' && (
        <>
          <section className="settings-group w-full" aria-label="Styles und Grooves">
            <h2 className="settings-group-title">Styles zum Mitspielen</h2>
            <div className="groove-grid" role="group" aria-label="Groove-Auswahl">
              {GROOVE_PRESETS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className="groove-card"
                  aria-pressed={cfg.grooveId === g.id}
                  onClick={() => handleSelectGroove(g.id)}
                >
                  <span className="groove-card-title">
                    {g.label}
                    <small>{g.defaultBpm}</small>
                  </span>
                  <span className="groove-card-desc">{g.desc}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="settings-group w-full" aria-label="Bass und Mix">
            <h2 className="settings-group-title">Tonart & Mix</h2>
            <div className="field">
              <span>Grundton (Basslinie)</span>
              <div className="seg" role="group" aria-label="Grundton">
                {JAM_KEYS.map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    aria-pressed={cfg.jamKey === k.id}
                    onClick={() => updateCfg({ jamKey: k.id })}
                  >
                    {k.id}
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <span>Tongeschlecht</span>
              <div className="seg" role="group" aria-label="Tongeschlecht">
                <button
                  type="button"
                  aria-pressed={cfg.jamScale === 'minor'}
                  onClick={() => updateCfg({ jamScale: 'minor' })}
                >
                  {cfg.jamKey}-Moll
                </button>
                <button
                  type="button"
                  aria-pressed={cfg.jamScale === 'major'}
                  onClick={() => updateCfg({ jamScale: 'major' })}
                >
                  {cfg.jamKey}-Dur
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="field">
                <span>Drums ({Math.round(cfg.drumLevel * 100)}%)</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={cfg.drumLevel}
                  aria-label="Drums Lautstärke"
                  onChange={(e) => updateCfg({ drumLevel: Number(e.target.value) })}
                  className="metro-slider"
                />
              </div>
              <div className="field">
                <span>Bass ({Math.round(cfg.bassLevel * 100)}%)</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={cfg.bassLevel}
                  aria-label="Bass Lautstärke"
                  onChange={(e) => updateCfg({ bassLevel: Number(e.target.value) })}
                  className="metro-slider"
                />
              </div>
            </div>
          </section>

          <section className="settings-group w-full" aria-label="Pentatonik-Formen">
            <h2 className="settings-group-title">Pentatonik auf dem Griffbrett</h2>
            <PentatonicFretboard
              jamKey={cfg.jamKey}
              jamScale={cfg.jamScale}
              nameSystem={nameSystem}
              onPlayNote={playFretNote}
            />
          </section>
        </>
      )}

      {/* Tempo & Basis-Einstellungen */}
      <section className="settings-group w-full" aria-label="Tempo">
        <div className="field">
          <span>Tempo anpassen</span>
          <div className="metro-step">
            <button type="button" aria-label="5 BPM langsamer" onClick={() => adjustBpm(-5)}>
              −5
            </button>
            <button type="button" aria-label="1 BPM langsamer" onClick={() => adjustBpm(-1)}>
              −
            </button>
            <output>{cfg.bpm}</output>
            <button type="button" aria-label="1 BPM schneller" onClick={() => adjustBpm(1)}>
              +
            </button>
            <button type="button" aria-label="5 BPM schneller" onClick={() => adjustBpm(5)}>
              +5
            </button>
          </div>
          <input
            type="range"
            min={40}
            max={240}
            step={1}
            value={cfg.bpm}
            aria-label="BPM Regler"
            onChange={(e) => updateCfg({ bpm: Number(e.target.value) })}
            className="metro-slider mt-1"
          />
        </div>

        {cfg.mode === 'click' && (
          <>
            <div className="field">
              <span>Taktart</span>
              <div className="seg" role="group" aria-label="Taktart">
                {TIME_SIGS.map((ts) => (
                  <button
                    key={ts}
                    type="button"
                    aria-pressed={cfg.timeSig === ts}
                    onClick={() => updateCfg({ timeSig: ts })}
                  >
                    {ts}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span>Klick-Klang</span>
              <div className="seg" role="group" aria-label="Klick-Klang">
                {SOUND_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={cfg.sound === opt.id}
                    onClick={() => updateCfg({ sound: opt.id })}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span>Betonung</span>
              <div className="seg" role="group" aria-label="Betonung auf Schlag 1">
                <button
                  type="button"
                  aria-pressed={cfg.accentFirst}
                  onClick={() => updateCfg({ accentFirst: true })}
                >
                  Schlag 1 betonen
                </button>
                <button
                  type="button"
                  aria-pressed={!cfg.accentFirst}
                  onClick={() => updateCfg({ accentFirst: false })}
                >
                  Gleichmäßig
                </button>
              </div>
            </div>
          </>
        )}

        <div className="field">
          <span className="flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5" /> Gesamtlautstärke ({Math.round(cfg.volume * 100)}%)
          </span>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={cfg.volume}
            aria-label="Gesamtlautstärke"
            onChange={(e) => updateCfg({ volume: Number(e.target.value) })}
            className="metro-slider"
          />
        </div>
      </section>
    </div>
  );
}
