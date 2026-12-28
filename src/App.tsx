/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Mic,
  Moon,
  Music,
  RotateCcw,
  Sliders,
  Sun,
  Timer,
  Volume2,
} from 'lucide-react';
import {
  CX,
  CY,
  DEFAULT_CONFIG,
  DOTS,
  GUITAR_FINISHES,
  GUITAR_FINISH_LIST,
  GUITAR_TYPE_OPTIONS,
  NA,
  NAMES,
  NY,
  OK,
  ORIENTATION_OPTIONS,
  TUNINGS,
  VIEW_MODE_OPTIONS,
  WINDOW,
  detectPitch,
  fmtCents,
  freqOf,
  getViewGeometry,
  loadConfig,
  noteNameOf,
  playInTuneChime,
  saveConfig,
  stringLabel,
  stringPath,
  type GuitarColor,
  type GuitarType,
  type Handedness,
  type NameSystem,
  type Orientation,
  type TunerConfig,
  type TuningMode,
  type ViewMode,
} from './tuner/engine';
import { LiveGuitarSvg, StillGuitarSvg } from './tuner/GuitarSvg';
import { MetronomeTab } from './components/MetronomeTab';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { HorizontalWheelTuner, type HorizontalWheelRefs } from './components/HorizontalWheelTuner';

type AppTab = 'guitar' | 'metronome' | 'settings';

interface HistSample {
  t: number;
  c: number;
}

interface TunerRuntime {
  cfg: TunerConfig;
  locked: number;
  active: number;
  target: number | null;
  last: number | null;
  lastT: number;
  heardT: number;
  recent: number[];
  hist: HistSample[];
  done: Set<number>;
  okSince: number;
  ctx: AudioContext | null;
  stream: MediaStream | null;
  analyser: AnalyserNode | null;
  buf: Float32Array<ArrayBuffer> | null;
  running: boolean;
  starting: boolean;
  muteUntil: number;
  wake: WakeLockSentinel | null;
  playing: AudioBufferSourceNode | null;
  wheel: number;
  strobeAngle: number;
  needle: number;
  avgPos: number;
  level: number;
  live: number;
  stable: 'idle' | 'ok' | 'low' | 'high';
  noteName: number | null;
  pegKey: string;
  frameCount: number;
  movingStrings: boolean[];
}

const TUNING_KEYS = Object.keys(TUNINGS);

export default function App() {
  const [cfg, setCfg] = useState<TunerConfig>(() => loadConfig());
  const [running, setRunning] = useState(false);
  const [msg, setMsg] = useState('');
  const [activeTab, setActiveTab] = useState<AppTab>('guitar');
  const [doneCount, setDoneCount] = useState(0);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const wheelRef = useRef<SVGGElement | null>(null);
  const strobeRef = useRef<SVGGElement | null>(null);
  const haloRef = useRef<SVGCircleElement | null>(null);
  const needleRef = useRef<SVGGElement | null>(null);
  const needlePathRef = useRef<SVGPathElement | null>(null);
  const noteRef = useRef<SVGTextElement | null>(null);
  const noteMainRef = useRef<SVGTSpanElement | null>(null);
  const noteOctRef = useRef<SVGTSpanElement | null>(null);
  const hzRef = useRef<SVGTextElement | null>(null);
  const sayRef = useRef<HTMLDivElement | null>(null);

  // Refs für das horizontale 3-Ton-Stimmrad & die Bandskala direkt unter der Gitarre
  const wheelBoxRef = useRef<HTMLDivElement | null>(null);
  const wheelNoteTrackRef = useRef<HTMLDivElement | null>(null);
  const wheelPrevNoteRef = useRef<HTMLSpanElement | null>(null);
  const wheelCurrNoteMainRef = useRef<HTMLSpanElement | null>(null);
  const wheelNextNoteRef = useRef<HTMLSpanElement | null>(null);
  const wheelCurrNoteWrapRef = useRef<HTMLDivElement | null>(null);
  const wheelRulerTrackRef = useRef<HTMLDivElement | null>(null);
  const wheelCursorRef = useRef<HTMLDivElement | null>(null);
  const wheelAvgDiamondRef = useRef<HTMLDivElement | null>(null);
  const wheelDotsLayerRef = useRef<HTMLDivElement | null>(null);
  const wheelTipRef = useRef<HTMLSpanElement | null>(null);
  const wheelCentsRef = useRef<HTMLSpanElement | null>(null);

  const wheelRefs: HorizontalWheelRefs = {
    boxRef: wheelBoxRef,
    noteTrackRef: wheelNoteTrackRef,
    prevNoteRef: wheelPrevNoteRef,
    currNoteMainRef: wheelCurrNoteMainRef,
    nextNoteRef: wheelNextNoteRef,
    currNoteWrapRef: wheelCurrNoteWrapRef,
    rulerTrackRef: wheelRulerTrackRef,
    cursorRef: wheelCursorRef,
    avgDiamondRef: wheelAvgDiamondRef,
    dotsLayerRef: wheelDotsLayerRef,
    tipRef: wheelTipRef,
    centsRef: wheelCentsRef,
  };

  const rtRef = useRef<TunerRuntime>({
    cfg,
    locked: -1,
    active: -1,
    target: null,
    last: null,
    lastT: -1e9,
    heardT: -1e9,
    recent: [],
    hist: [],
    done: new Set<number>(),
    okSince: 0,
    ctx: null,
    stream: null,
    analyser: null,
    buf: null,
    running: false,
    starting: false,
    muteUntil: 0,
    wake: null,
    playing: null,
    wheel: 0,
    strobeAngle: 0,
    needle: 0,
    avgPos: 0,
    level: 0,
    live: 0,
    stable: 'idle',
    noteName: -1,
    pegKey: '',
    frameCount: 0,
    movingStrings: [false, false, false, false, false, false],
  });

  // Synchronize Stage Mode body class and browser theme-color meta tag
  useEffect(() => {
    document.body.classList.toggle('stage-mode', cfg.stageMode);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', cfg.stageMode ? '#000000' : '#10302b');
    }
    return () => {
      document.body.classList.remove('stage-mode');
    };
  }, [cfg.stageMode]);

  const setText = (el: Element | null, v: string) => {
    if (el && el.textContent !== v) el.textContent = v;
  };

  const clearReading = useCallback(() => {
    const rt = rtRef.current;
    rt.last = null;
    rt.lastT = -1e9;
    rt.recent = [];
    rt.hist = [];
    rt.okSince = 0;
    rt.target = null;
    rt.active = -1;
  }, []);

  const updatePegState = useCallback(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const rt = rtRef.current;
    const pegEls = svg.querySelectorAll<SVGGElement>('.peg');
    pegEls.forEach((p, i) => {
      p.classList.toggle('active', i === rt.active || i === rt.locked);
      p.classList.toggle('locked', i === rt.locked);
      p.classList.toggle('done', rt.done.has(i));
      p.setAttribute('aria-pressed', String(i === rt.locked));
      p.setAttribute(
        'aria-label',
        `Saite ${6 - i}, ${stringLabel(rt.cfg, i)}${rt.done.has(i) ? ', gestimmt' : ''}`,
      );
    });
  }, []);

  const updateLabels = useCallback(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const rt = rtRef.current;
    const pegEls = svg.querySelectorAll<SVGGElement>('.peg');
    pegEls.forEach((p, i) => {
      const txt = p.querySelector('text');
      if (txt) txt.textContent = stringLabel(rt.cfg, i);
    });
    const wnEls = svg.querySelectorAll<SVGTextElement>('.wn');
    wnEls.forEach((w, i) => {
      w.textContent = NAMES[rt.cfg.names][i];
    });
    rt.noteName = -1;
    updatePegState();
  }, [updatePegState]);

  const applyConfig = useCallback(
    (next: TunerConfig) => {
      rtRef.current.cfg = next;
      setCfg(next);
      saveConfig(next);
      updateLabels();
    },
    [updateLabels],
  );

  const ensureAudio = useCallback((): AudioContext => {
    const rt = rtRef.current;
    if (!rt.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      rt.ctx = new AudioCtx();
    }
    if (rt.ctx.state !== 'running') {
      void rt.ctx.resume();
    }
    return rt.ctx;
  }, []);

  const stopMic = useCallback(() => {
    const rt = rtRef.current;
    rt.running = false;
    rt.stream?.getTracks().forEach((t) => t.stop());
    rt.stream = null;
    rt.wake?.release?.().catch(() => {});
    rt.wake = null;
    clearReading();
    rt.noteName = -1;
    setRunning(false);
  }, [clearReading]);

  const startMic = useCallback(async () => {
    const rt = rtRef.current;
    if (rt.running || rt.starting) return;
    setMsg('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setMsg(
        'Der Browser gibt das Mikrofon hier nicht frei. Öffne die Datei am Computer in Chrome, Edge oder Firefox oder lade sie auf eine https-Adresse.',
      );
      return;
    }
    rt.starting = true;
    try {
      const c = ensureAudio();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      const src = c.createMediaStreamSource(stream);
      const hp = c.createBiquadFilter();
      const lp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 55;
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      const analyser = c.createAnalyser();
      analyser.fftSize = c.sampleRate > 50000 ? 8192 : 4096;
      const buf = new Float32Array(analyser.fftSize);
      src.connect(hp).connect(lp).connect(analyser);
      stream.getAudioTracks()[0].onended = () => {
        stopMic();
        setMsg('Das Mikrofon wurde getrennt. Bitte neu starten.');
      };
      rt.stream = stream;
      rt.analyser = analyser;
      rt.buf = buf;
      clearReading();
      rt.running = true;
      rt.noteName = -1;
      setRunning(true);
      try {
        rt.wake = (await navigator.wakeLock?.request('screen')) ?? null;
      } catch {
        // Wake Lock ist optional
      }
    } catch (e) {
      const errName = e instanceof DOMException ? e.name : '';
      setMsg(
        errName === 'NotAllowedError'
          ? 'Das Mikrofon ist blockiert. Erlaube es in der Adressleiste des Browsers und starte erneut.'
          : errName === 'NotFoundError'
            ? 'Kein Mikrofon gefunden. Schließe eines an und starte erneut.'
            : 'Das Mikrofon lässt sich nicht öffnen. Vielleicht benutzt es gerade ein anderes Programm.',
      );
    } finally {
      rt.starting = false;
    }
  }, [clearReading, ensureAudio, stopMic]);

  const pluckTone = useCallback(
    (midi: number) => {
      const rt = rtRef.current;
      const c = ensureAudio();
      const sr = c.sampleRate;
      const targetFreq = freqOf(midi, rt.cfg.a4);
      const per = Math.round(sr / targetFreq);
      const len = Math.floor(sr * 2.6);
      const buffer = c.createBuffer(1, len, sr);
      const data = buffer.getChannelData(0);
      const ring = new Float32Array(per);
      let p = 0;
      for (let i = 0; i < per; i++) {
        p = 0.5 * p + 0.5 * (Math.random() * 2 - 1);
        ring[i] = p;
      }
      const avg = ring.reduce((acc, x) => acc + x, 0) / per;
      for (let i = 0; i < per; i++) ring[i] -= avg;
      for (let i = 0, k = 0; i < len; i++) {
        const n = (k + 1) % per;
        data[i] = ring[k] * 1.1;
        ring[k] = 0.997 * 0.5 * (ring[k] + ring[n]);
        k = n;
      }
      const s = c.createBufferSource();
      const g = c.createGain();
      s.buffer = buffer;
      s.playbackRate.value = (targetFreq * (per - 0.5)) / sr;
      g.gain.setValueAtTime(0.8, c.currentTime);
      g.gain.setTargetAtTime(0, c.currentTime + 1.7, 0.22);
      try {
        rt.playing?.stop();
      } catch {
        // Ignorieren, falls Quelle bereits gestoppt
      }
      rt.playing = s;
      s.connect(g).connect(c.destination);
      s.start();
      rt.muteUntil = performance.now() + 2700;
    },
    [ensureAudio],
  );

  const handlePegSelect = useCallback(
    (i: number) => {
      const rt = rtRef.current;
      rt.locked = rt.locked === i ? -1 : i;
      const next: TunerConfig =
        rt.locked >= 0 && rt.cfg.mode !== 'auto' ? { ...rt.cfg, mode: 'auto' } : rt.cfg;
      clearReading();
      applyConfig(next);
    },
    [applyConfig, clearReading],
  );

  useEffect(() => {
    updateLabels();
  }, [cfg.guitarType, cfg.names, cfg.tuning, cfg.viewMode, cfg.orientation, updateLabels]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const strEls = Array.from(svg.querySelectorAll<SVGGElement>('.s')).map((g) =>
      Array.from(g.children),
    );
    const wnEls = Array.from(svg.querySelectorAll<SVGTextElement>('.wn'));
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

    const drawString = (i: number, off: number) => {
      const d = stringPath(i, off);
      strEls[i]?.forEach((p) => p.setAttribute('d', d));
    };

    const mean = () => {
      const h = rtRef.current.hist;
      return h.length ? h.reduce((s, item) => s + item.c, 0) / h.length : 0;
    };

    const recordReading = (f: number, now: number) => {
      const rt = rtRef.current;
      const midi = 69 + 12 * Math.log2(f / rt.cfg.a4);
      if (now - rt.heardT > 400) rt.recent = [];
      rt.heardT = now;
      rt.recent.push(midi);
      if (rt.recent.length > 5) rt.recent.shift();
      const med = [...rt.recent].sort((a, b) => a - b)[rt.recent.length >> 1];
      if (rt.recent.length < 3 || Math.abs(midi - med) > 1.5) return;

      const s = TUNINGS[rt.cfg.tuning];
      let tm: number;
      let si = -1;
      if (rt.locked >= 0) {
        si = rt.locked;
        tm = s[si];
      } else if (rt.cfg.mode === 'auto') {
        si = s.reduce(
          (b, m, i) =>
            Math.abs(m - med) < Math.abs(s[b] - med) - (b === rt.active ? 0.4 : 0) ? i : b,
          rt.active >= 0 ? rt.active : 0,
        );
        tm = s[si];
      } else {
        tm = rt.target !== null && Math.abs(med - rt.target) < 0.6 ? rt.target : Math.round(med);
      }

      if (tm !== rt.target || si !== rt.active || now - rt.lastT > 1500) {
        rt.hist = [];
        rt.okSince = 0;
      }
      rt.target = tm;
      rt.active = si;
      rt.last = med;
      rt.lastT = now;
      rt.hist.push({ t: now, c: (med - tm) * 100 });
      rt.hist = rt.hist.filter((h) => now - h.t < WINDOW);

      const a = mean();
      if (Math.abs(a) <= OK && Math.abs((med - tm) * 100) <= OK + 2) {
        rt.okSince = rt.okSince || now;
        if (si >= 0 && now - rt.okSince > 700 && !rt.done.has(si)) {
          rt.done.add(si);
          const allDone = rt.done.size === s.length;
          setDoneCount(rt.done.size);
          if (sayRef.current) {
            sayRef.current.textContent = allDone
              ? 'Alle Saiten sind gestimmt'
              : `Saite ${stringLabel(rt.cfg, si)} stimmt`;
          }
          // Sanfter Bestätigungs-Ton (Chime) & optionales haptisches Feedback
          if (rt.cfg.chimeEnabled && rt.ctx) {
            playInTuneChime(rt.ctx, allDone);
            rt.muteUntil = Math.max(rt.muteUntil, now + (allDone ? 1050 : 680));
          }
          if (rt.cfg.hapticsEnabled && typeof navigator.vibrate === 'function') {
            navigator.vibrate(allDone ? [28, 40, 28, 40, 45] : [20, 35, 16]);
          }
          updatePegState();
        }
      } else {
        rt.okSince = 0;
        if (si >= 0 && Math.abs(a) > 8 && rt.hist.length > 8 && rt.done.delete(si)) {
          setDoneCount(rt.done.size);
          updatePegState();
        }
      }
    };

    let prev = performance.now();
    let nextDetect = 0;
    let rafId = 0;

    const frame = (now: number) => {
      const rt = rtRef.current;
      const dt = Math.min(0.1, (now - prev) / 1000);
      prev = now;

      if (rt.running && rt.analyser && rt.buf && rt.ctx && now >= nextDetect) {
        nextDetect = now + 38;
        rt.analyser.getFloatTimeDomainData(rt.buf);
        if (now > rt.muteUntil) {
          const r = detectPitch(rt.buf, rt.ctx.sampleRate);
          rt.level = Math.max(r.rms || 0, rt.level * 0.9);
          if (r.f) recordReading(r.f, now);
        }
      }

      const fresh = rt.last !== null && now - rt.lastT < 900;
      const ease = (k: number) => 1 - Math.exp(-dt * k);
      rt.live += ((fresh ? 1 : 0) - rt.live) * ease(fresh ? 14 : 4);
      const cents = rt.last !== null && rt.target !== null ? (rt.last - rt.target) * 100 : 0;
      const avg = mean();

      if (rt.last !== null) {
        let d = (rt.last * 30 - rt.wheel) % 360;
        if (d > 180) d -= 360;
        if (d < -180) d += 360;
        rt.wheel += d * ease(11);
      }
      rt.needle += ((fresh ? Math.max(-54, Math.min(54, cents)) : 0) - rt.needle) * ease(fresh ? 13 : 4);
      if (rt.hist.length) rt.avgPos += (avg - rt.avgPos) * ease(9);

      const good = rt.last !== null && Math.abs(avg) <= OK && Math.abs(cents) <= OK + 2;
      const inTuneColor = rt.cfg.stageMode ? '#5efcb8' : '#8df2c3';
      const lowColor = rt.cfg.stageMode ? '#52c4ff' : '#6cc8ff';
      const highColor = rt.cfg.stageMode ? '#ff7e5c' : '#ff8b6b';
      const statusColor = fresh
        ? good
          ? inTuneColor
          : cents < 0
            ? lowColor
            : highColor
        : '#fff6dc';

      const avgColor =
        rt.hist.length > 0
          ? Math.abs(avg) <= OK
            ? inTuneColor
            : avg < 0
              ? lowColor
              : highColor
          : '#fff6dc';

      wheelRef.current?.setAttribute('transform', `rotate(${(-rt.wheel).toFixed(2)} ${CX} ${CY})`);

      // Präzisions-Strobe-Ring: dreht sich bei zu tief links, bei zu hoch rechts, steht im Sweetspot still
      if (rt.cfg.strobeMode && strobeRef.current) {
        if (fresh && !calm.matches && Math.abs(cents) > 0.6) {
          const speedDegPerSec = Math.tanh(cents / 18) * 190;
          rt.strobeAngle = (rt.strobeAngle + speedDegPerSec * dt) % 360;
        }
        strobeRef.current.setAttribute(
          'transform',
          `rotate(${rt.strobeAngle.toFixed(2)} ${CX} ${CY})`,
        );
        strobeRef.current.setAttribute('opacity', fresh ? (good ? '.98' : '.82') : '.22');
        strobeRef.current.style.color = statusColor;
      }

      needleRef.current?.setAttribute(
        'transform',
        `rotate(${((rt.needle / 50) * NA).toFixed(2)} ${CX} ${NY})`,
      );
      needleRef.current?.setAttribute('opacity', (0.4 + 0.6 * rt.live).toFixed(2));

      haloRef.current?.setAttribute('opacity', (good ? rt.live : 0).toFixed(2));
      needlePathRef.current?.setAttribute('fill', statusColor);
      noteRef.current?.setAttribute('fill', fresh && good ? inTuneColor : '#fff6dc');

      // Horizontales 3-Ton-Stimmrad & Bandskala direkt unter der Gitarre (60fps via Refs)
      const displayShift = fresh ? Math.max(-55, Math.min(55, rt.needle)) : 0;
      if (wheelRulerTrackRef.current) {
        // Track deckt -100..+100 ct (200% Breite); -0.5% pro Cent zentriert den aktuellen Wert unter dem Zeiger
        wheelRulerTrackRef.current.style.transform = `translate3d(${(-displayShift * 0.5).toFixed(2)}%, 0, 0)`;
      }
      if (wheelNoteTrackRef.current) {
        wheelNoteTrackRef.current.style.transform = `translate3d(${(-displayShift * 0.42).toFixed(2)}%, 0, 0)`;
      }
      if (wheelCursorRef.current) {
        wheelCursorRef.current.style.color = statusColor;
      }
      if (wheelBoxRef.current) {
        wheelBoxRef.current.style.borderColor = fresh
          ? good
            ? inTuneColor
            : avgColor
          : 'rgba(224,185,111,0.36)';
        wheelBoxRef.current.style.boxShadow =
          fresh && good
            ? `0 12px 30px rgba(0,0,0,.45), 0 0 22px rgba(94,252,184,.28), inset 0 1px 0 rgba(255,246,220,.1)`
            : '0 12px 28px rgba(0,0,0,.42), inset 0 1px 0 rgba(255,246,220,.08)';
      }
      if (wheelCurrNoteWrapRef.current) {
        wheelCurrNoteWrapRef.current.style.color = fresh && good ? inTuneColor : fresh ? statusColor : 'var(--ivory)';
        wheelCurrNoteWrapRef.current.style.textShadow =
          fresh && good ? `0 0 14px ${inTuneColor}` : 'none';
      }
      if (wheelAvgDiamondRef.current) {
        const clampedAvg = Math.max(-60, Math.min(60, rt.avgPos));
        wheelAvgDiamondRef.current.style.left = `${(50 + clampedAvg * 0.5).toFixed(2)}%`;
        wheelAvgDiamondRef.current.style.backgroundColor = avgColor;
        wheelAvgDiamondRef.current.style.opacity = rt.hist.length
          ? (0.55 + 0.45 * rt.live).toFixed(2)
          : '0';
      }

      const wheelDots = wheelDotsLayerRef.current?.children;
      if (wheelDots) {
        for (let i = 0; i < DOTS; i++) {
          const h = rt.hist[rt.hist.length - 1 - i * 2];
          const dot = wheelDots[i] as HTMLElement | undefined;
          if (!dot) continue;
          if (h) {
            const ch = Math.max(-60, Math.min(60, h.c));
            dot.style.left = `${(50 + ch * 0.5).toFixed(2)}%`;
            dot.style.backgroundColor =
              Math.abs(h.c) <= OK ? inTuneColor : h.c < 0 ? lowColor : highColor;
            dot.style.opacity = ((1 - i / DOTS) * 0.72 * (0.35 + 0.65 * rt.live)).toFixed(2);
          } else {
            dot.style.opacity = '0';
          }
        }
      }

      const wheelTargetMidi =
        rt.target !== null
          ? rt.target
          : rt.locked >= 0
            ? TUNINGS[rt.cfg.tuning][rt.locked]
            : TUNINGS[rt.cfg.tuning][0];
      const cacheKey = rt.target !== null ? wheelTargetMidi : -2 - wheelTargetMidi;
      if (rt.noteName !== cacheKey) {
        rt.noteName = cacheKey;
        const prevStr = noteNameOf(wheelTargetMidi - 1, rt.cfg.names);
        const noteStr = noteNameOf(wheelTargetMidi, rt.cfg.names);
        const nextStr = noteNameOf(wheelTargetMidi + 1, rt.cfg.names);
        const octStr = String(Math.floor(wheelTargetMidi / 12) - 1);
        setText(noteMainRef.current, rt.target !== null ? noteStr : rt.running ? '·' : '');
        setText(noteOctRef.current, rt.target !== null ? octStr : '');
        setText(wheelPrevNoteRef.current, prevStr);
        setText(wheelCurrNoteMainRef.current, noteStr);
        setText(wheelNextNoteRef.current, nextStr);
        const mod = ((wheelTargetMidi % 12) + 12) % 12;
        wnEls.forEach((w, i) => w.classList.toggle('target', rt.target !== null && i === mod));
      }
      noteRef.current?.setAttribute(
        'opacity',
        rt.last === null ? '1' : (0.55 + 0.45 * rt.live).toFixed(2),
      );

      rt.frameCount += 1;
      if (rt.frameCount % 8 === 0) {
        const hzStr =
          rt.last !== null ? freqOf(rt.last, rt.cfg.a4).toFixed(1).replace('.', ',') + ' Hz' : '';
        setText(hzRef.current, hzStr);
        if (rt.last === null) {
          const tipStr = rt.running
            ? rt.locked >= 0
              ? `Saite ${stringLabel(rt.cfg, rt.locked)}`
              : 'Zupfen'
            : 'Bereit';
          setText(wheelTipRef.current, tipStr);
          if (wheelTipRef.current) wheelTipRef.current.style.color = 'var(--ivory)';
          setText(wheelCentsRef.current, '0,0 ct');
          if (wheelCentsRef.current) wheelCentsRef.current.style.color = 'var(--muted)';
        } else {
          const lim = rt.stable === 'ok' ? OK + 1.5 : OK;
          const st = Math.abs(avg) <= lim ? 'ok' : avg < 0 ? 'low' : 'high';
          rt.stable = st;
          const far = Math.abs(avg) >= 100;
          const tipStr =
            st === 'ok'
              ? '✓ Stimmt'
              : far
                ? avg < 0
                  ? '▲ Tief'
                  : '▼ Hoch'
                : st === 'low'
                  ? '▲ Höher'
                  : '▼ Tiefer';
          const tipColor =
            st === 'ok' ? inTuneColor : st === 'low' ? lowColor : highColor;
          setText(wheelTipRef.current, tipStr);
          if (wheelTipRef.current) wheelTipRef.current.style.color = tipColor;
          setText(wheelCentsRef.current, `${fmtCents(avg)} ct`);
          if (wheelCentsRef.current) wheelCentsRef.current.style.color = tipColor;
        }
      }

      const key = `${rt.active}/${rt.locked}`;
      if (key !== rt.pegKey) {
        rt.pegKey = key;
        updatePegState();
      }

      for (let i = 0; i < 6; i++) {
        const amp = i === rt.active && fresh && !calm.matches ? Math.min(9, rt.level * 70 + 1) : 0;
        if (amp || rt.movingStrings[i]) {
          rt.movingStrings[i] = amp > 0;
          drawString(i, amp * Math.sin(now * 0.09));
          strEls[i]?.[0]?.setAttribute('stroke-width', (amp * 1.6 + 4).toFixed(1));
          strEls[i]?.[0]?.setAttribute('opacity', amp ? '.3' : '0');
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    const onVisibility = async () => {
      const rt = rtRef.current;
      if (!document.hidden && rt.running) {
        void rt.ctx?.resume();
        try {
          rt.wake = (await navigator.wakeLock?.request('screen')) ?? null;
        } catch {
          // Wake Lock ist optional
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
      const rt = rtRef.current;
      rt.running = false;
      rt.stream?.getTracks().forEach((t) => t.stop());
      rt.stream = null;
      rt.wake?.release?.().catch(() => {});
      rt.wake = null;
      try {
        rt.playing?.stop();
      } catch {
        // Ignorieren
      }
      if (rt.ctx) {
        void rt.ctx.close().catch(() => {});
        rt.ctx = null;
      }
    };
  }, [updatePegState]);

  const handleResetTuning = (next: TunerConfig) => {
    clearReading();
    rtRef.current.done.clear();
    setDoneCount(0);
    applyConfig(next);
  };

  const handleResetDone = () => {
    rtRef.current.done.clear();
    rtRef.current.okSince = 0;
    setDoneCount(0);
    updatePegState();
  };

  const handleMode = (mode: TuningMode) => {
    rtRef.current.locked = -1;
    clearReading();
    applyConfig({ ...rtRef.current.cfg, mode });
  };

  const handleNames = (names: NameSystem) => {
    applyConfig({ ...rtRef.current.cfg, names });
  };

  const handleA4 = (delta: number) => {
    const a4 = Math.max(415, Math.min(466, rtRef.current.cfg.a4 + delta));
    handleResetTuning({ ...rtRef.current.cfg, a4 });
  };

  const handleResetAll = () => {
    rtRef.current.locked = -1;
    handleResetTuning({ ...DEFAULT_CONFIG });
  };

  const handleTone = () => {
    const rt = rtRef.current;
    const s = TUNINGS[rt.cfg.tuning];
    pluckTone(rt.locked >= 0 ? s[rt.locked] : (rt.target ?? s[0]));
  };

  const handleToggleChime = (enabled: boolean) => {
    applyConfig({ ...rtRef.current.cfg, chimeEnabled: enabled });
    if (enabled) {
      const ctx = ensureAudio();
      playInTuneChime(ctx, false);
    }
  };

  const handleToggleHaptics = (enabled: boolean) => {
    applyConfig({ ...rtRef.current.cfg, hapticsEnabled: enabled });
    if (enabled && typeof navigator.vibrate === 'function') {
      navigator.vibrate(20);
    }
  };

  const viewGeo = getViewGeometry(cfg.viewMode, cfg.orientation);
  const finish = GUITAR_FINISHES[cfg.guitarColor];
  const typeLabel = GUITAR_TYPE_OPTIONS.find((t) => t.id === cfg.guitarType)?.label ?? 'Akustik';
  const allStringsTuned = doneCount === TUNINGS[cfg.tuning].length;

  return (
    <div className="min-h-dvh pb-24 flex flex-col justify-between selection:bg-amber-500/30">
      <OfflineIndicator />

      <main className="w-full max-w-6xl mx-auto px-4 pt-3 pb-6 flex-1 flex flex-col justify-center">
        {/* Tab 1: Gitarre — bleibt immer gemountet, damit Refs, Audio & Nadel beim Tab-Wechsel erhalten bleiben */}
        <div
          hidden={activeTab !== 'guitar'}
          className={
            activeTab === 'guitar'
              ? cfg.orientation === 'horizontal'
                ? 'flex flex-col items-center justify-center gap-4 w-full'
                : 'flex flex-col lg:flex-row items-center justify-center gap-4 lg:gap-12 w-full'
              : 'hidden'
          }
        >
          {cfg.orientation !== 'horizontal' && (
            <div className="hidden lg:block w-64 shrink-0">
              <h1>Gitarren{'\u00ad'}-Stimmgerät</h1>
              <dl>
                <div>
                  <dt>Rad & Strobe</dt>
                  <dd>Die Rosette dreht zum Ton; der Strobe-Ring steht bei exakt 0 Cent still.</dd>
                </div>
                <div>
                  <dt>Nadel</dt>
                  <dd>Links heißt zu tief, rechts zu hoch, in der Mitte stimmt die Saite.</dd>
                </div>
                <div>
                  <dt>Stimmrad</dt>
                  <dd>Das horizontale Band unter der Gitarre zeigt 3 Töne, den Cent-Verlauf und die 3-Sekunden-Mitte.</dd>
                </div>
                <div>
                  <dt>Wirbel</dt>
                  <dd>Antippen hält eine Saite fest, nochmal antippen löst sie.</dd>
                </div>
              </dl>
            </div>
          )}

          {/* Gitarre + horizontales 3-Ton-Stimmrad immer direkt untereinander */}
          <div className="flex flex-col items-center gap-3 w-full">
            <div
              className={`guitar view-${cfg.viewMode} orient-${cfg.orientation}`}
              style={{ aspectRatio: viewGeo.aspectRatio }}
            >
              <StillGuitarSvg
                guitarType={cfg.guitarType}
                guitarColor={cfg.guitarColor}
                viewMode={cfg.viewMode}
                orientation={cfg.orientation}
                handedness={cfg.handedness}
              />
              <LiveGuitarSvg
                guitarType={cfg.guitarType}
                viewMode={cfg.viewMode}
                orientation={cfg.orientation}
                strobeMode={cfg.strobeMode}
                svgRef={svgRef}
                wheelRef={wheelRef}
                strobeRef={strobeRef}
                haloRef={haloRef}
                needleRef={needleRef}
                needlePathRef={needlePathRef}
                noteRef={noteRef}
                noteMainRef={noteMainRef}
                noteOctRef={noteOctRef}
                hzRef={hzRef}
                onPegSelect={handlePegSelect}
              />
              {viewGeo.holeStyle && (
                <button
                  id="hole"
                  type="button"
                  hidden={running}
                  style={viewGeo.holeStyle}
                  onClick={() => void startMic()}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.7}
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <rect x={9} y={2.5} width={6} height={11.5} rx={3} />
                    <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7" />
                  </svg>
                  <span>
                    Stimmen
                    <br />
                    starten
                  </span>
                </button>
              )}
            </div>

            <HorizontalWheelTuner refs={wheelRefs} dotCount={DOTS} />
          </div>

          <div className="w-full max-w-[440px] lg:w-68 flex flex-col gap-3 items-center shrink-0">
            {/* Abschluss-Hinweis wenn alle 6 Saiten gestimmt sind */}
            {allStringsTuned && (
              <div
                role="status"
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-emerald-300/45 bg-emerald-400/15 px-3 py-2 text-sm font-medium text-emerald-200"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Alle Saiten gestimmt!</span>
              </div>
            )}

            <div className="seg actions w-full">
              <button
                id="mic"
                type="button"
                className={
                  running
                    ? 'on flex items-center justify-center gap-2'
                    : 'flex items-center justify-center gap-2'
                }
                onClick={() => (running ? stopMic() : void startMic())}
              >
                <Mic className="w-4 h-4 shrink-0" />
                {running ? 'Mikro aus' : 'Mikrofon starten'}
              </button>
              <button
                id="tone"
                type="button"
                className="flex items-center justify-center gap-2"
                onClick={handleTone}
              >
                <Volume2 className="w-4 h-4 shrink-0" />
                Ton hören
              </button>
            </div>
            {msg && (
              <p
                id="msg"
                role="alert"
                className="w-full bg-black/30 p-2.5 rounded-lg border border-amber-500/30"
              >
                {msg}
              </p>
            )}
            <div className="w-full flex items-center justify-center gap-2 flex-wrap">
              <button
                type="button"
                className="chip-btn"
                aria-pressed={cfg.stageMode}
                onClick={() => applyConfig({ ...rtRef.current.cfg, stageMode: !cfg.stageMode })}
              >
                {cfg.stageMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                {cfg.stageMode ? 'Stage an' : 'Stage'}
              </button>
              <button
                type="button"
                className="chip-btn"
                aria-pressed={cfg.strobeMode}
                onClick={() => applyConfig({ ...rtRef.current.cfg, strobeMode: !cfg.strobeMode })}
              >
                Strobe
              </button>
              {doneCount > 0 && (
                <button type="button" className="chip-btn" onClick={handleResetDone}>
                  <RotateCcw className="w-3.5 h-3.5" />
                  Haken ({doneCount}/6)
                </button>
              )}
            </div>
            <div className="text-center text-xs text-emerald-100/70">
              {typeLabel} · {finish.label} · <strong className="text-amber-200">{cfg.tuning}</strong>{' '}
              ({cfg.a4} Hz)
            </div>
          </div>
        </div>

        {/* Tab 2: Metronom & Jamming — bleibt ebenfalls gemountet, damit der Takt beim Tab-Wechsel weiterläuft */}
        <div hidden={activeTab !== 'metronome'} className={activeTab === 'metronome' ? 'w-full' : 'hidden'}>
          <MetronomeTab nameSystem={cfg.names} />
        </div>

        {/* Tab 3: Einstellungen */}
        {activeTab === 'settings' && (
          <div className="w-full max-w-lg mx-auto py-2 flex flex-col gap-4">
            <h1 className="text-center mb-1">Einstellungen</h1>

            <section className="settings-group" aria-label="Stimmung und Tonhöhe">
              <h2 className="settings-group-title">Stimmung & Erkennung</h2>
              <div className="panel">
                <div className="field">
                  <label htmlFor="tuning">Stimmung</label>
                  <select
                    id="tuning"
                    value={cfg.tuning}
                    onChange={(e) =>
                      handleResetTuning({ ...rtRef.current.cfg, tuning: e.target.value })
                    }
                  >
                    {TUNING_KEYS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <span>Erkennung</span>
                  <div className="seg" id="mode">
                    <button
                      type="button"
                      data-v="auto"
                      aria-pressed={cfg.mode === 'auto'}
                      onClick={() => handleMode('auto')}
                    >
                      Saiten
                    </button>
                    <button
                      type="button"
                      data-v="chrom"
                      aria-pressed={cfg.mode === 'chrom'}
                      onClick={() => handleMode('chrom')}
                    >
                      Alle Töne
                    </button>
                  </div>
                </div>
                <div className="field">
                  <span>Kammerton a¹</span>
                  <div className="step">
                    <button
                      type="button"
                      id="aDown"
                      aria-label="Kammerton tiefer"
                      onClick={() => handleA4(-1)}
                    >
                      −
                    </button>
                    <output id="aOut">{cfg.a4} Hz</output>
                    <button
                      type="button"
                      id="aUp"
                      aria-label="Kammerton höher"
                      onClick={() => handleA4(1)}
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="field">
                  <span>Notennamen</span>
                  <div className="seg" id="names">
                    <button
                      type="button"
                      data-v="de"
                      aria-pressed={cfg.names === 'de'}
                      onClick={() => handleNames('de')}
                    >
                      B, H
                    </button>
                    <button
                      type="button"
                      data-v="en"
                      aria-pressed={cfg.names === 'en'}
                      onClick={() => handleNames('en')}
                    >
                      A♯, B
                    </button>
                  </div>
                </div>
              </div>
            </section>

            <section className="settings-group" aria-label="Profi-Funktionen">
              <h2 className="settings-group-title">Profi-Funktionen</h2>
              <div className="field">
                <span>Präzisions-Strobe-Ring</span>
                <div className="seg" role="group" aria-label="Strobe-Ring">
                  <button
                    type="button"
                    aria-pressed={cfg.strobeMode}
                    onClick={() => applyConfig({ ...rtRef.current.cfg, strobeMode: true })}
                  >
                    An
                  </button>
                  <button
                    type="button"
                    aria-pressed={!cfg.strobeMode}
                    onClick={() => applyConfig({ ...rtRef.current.cfg, strobeMode: false })}
                  >
                    Aus
                  </button>
                </div>
              </div>
              <div className="field">
                <span>Bestätigungs-Ton (Chime)</span>
                <div className="seg" role="group" aria-label="Bestätigungs-Ton">
                  <button
                    type="button"
                    aria-pressed={cfg.chimeEnabled}
                    onClick={() => handleToggleChime(true)}
                  >
                    An
                  </button>
                  <button
                    type="button"
                    aria-pressed={!cfg.chimeEnabled}
                    onClick={() => handleToggleChime(false)}
                  >
                    Aus
                  </button>
                </div>
              </div>
              <div className="field">
                <span>Vibration (Haptik)</span>
                <div className="seg" role="group" aria-label="Vibration">
                  <button
                    type="button"
                    aria-pressed={cfg.hapticsEnabled}
                    onClick={() => handleToggleHaptics(true)}
                  >
                    An
                  </button>
                  <button
                    type="button"
                    aria-pressed={!cfg.hapticsEnabled}
                    onClick={() => handleToggleHaptics(false)}
                  >
                    Aus
                  </button>
                </div>
              </div>
              <div className="field">
                <span>Stage-Modus (Bühnenkontrast)</span>
                <div className="seg" role="group" aria-label="Stage-Modus">
                  <button
                    type="button"
                    aria-pressed={cfg.stageMode}
                    onClick={() => applyConfig({ ...rtRef.current.cfg, stageMode: true })}
                  >
                    An
                  </button>
                  <button
                    type="button"
                    aria-pressed={!cfg.stageMode}
                    onClick={() => applyConfig({ ...rtRef.current.cfg, stageMode: false })}
                  >
                    Aus
                  </button>
                </div>
              </div>
            </section>

            <section className="settings-group" aria-label="Gitarre und Farbe">
              <h2 className="settings-group-title">Gitarrentyp & Farbe</h2>
              <div className="field">
                <span>Modell</span>
                <div className="type-grid" role="group" aria-label="Gitarrentyp">
                  {GUITAR_TYPE_OPTIONS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className="type-btn"
                      aria-pressed={cfg.guitarType === t.id}
                      onClick={() => applyConfig({ ...rtRef.current.cfg, guitarType: t.id })}
                    >
                      <span>{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span>Lackierung</span>
                <div className="swatch-grid" role="group" aria-label="Farbe der Gitarre">
                  {GUITAR_FINISH_LIST.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className="swatch-btn"
                      aria-pressed={cfg.guitarColor === f.id}
                      onClick={() => applyConfig({ ...rtRef.current.cfg, guitarColor: f.id })}
                    >
                      <span className="swatch-dot" style={{ background: f.swatch }} />
                      <span>{f.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section className="settings-group" aria-label="Ansicht und Ausrichtung">
              <h2 className="settings-group-title">Ansicht & Ausrichtung</h2>
              <div className="field">
                <span>Ausschnitt</span>
                <div className="seg" role="group" aria-label="Ausschnitt">
                  {VIEW_MODE_OPTIONS.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      aria-pressed={cfg.viewMode === v.id}
                      onClick={() => applyConfig({ ...rtRef.current.cfg, viewMode: v.id })}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span>Ausrichtung</span>
                <div className="seg" role="group" aria-label="Ausrichtung">
                  {ORIENTATION_OPTIONS.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      aria-pressed={cfg.orientation === o.id}
                      onClick={() => applyConfig({ ...rtRef.current.cfg, orientation: o.id })}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span>Spielhand</span>
                <div className="seg" role="group" aria-label="Spielhand">
                  <button
                    type="button"
                    aria-pressed={cfg.handedness === 'right'}
                    onClick={() => applyConfig({ ...rtRef.current.cfg, handedness: 'right' })}
                  >
                    Rechtshänder
                  </button>
                  <button
                    type="button"
                    aria-pressed={cfg.handedness === 'left'}
                    onClick={() => applyConfig({ ...rtRef.current.cfg, handedness: 'left' })}
                  >
                    Linkshänder
                  </button>
                </div>
              </div>
            </section>

            <section className="settings-group" aria-label="App und Offline-Modus">
              <h2 className="settings-group-title">App & Offline (PWA)</h2>
              <PWAInstallButton />
            </section>

            <section className="settings-group" aria-label="Anleitung">
              <h2 className="settings-group-title">Anleitung</h2>
              <dl>
                <div>
                  <dt>Rad & Strobe</dt>
                  <dd>Die Rosette dreht zum Ton; der Strobe-Ring friert exakt bei 0 Cent ein.</dd>
                </div>
                <div>
                  <dt>Nadel</dt>
                  <dd>Links heißt zu tief, rechts zu hoch, in der Mitte stimmt die Saite.</dd>
                </div>
                <div>
                  <dt>Stimmrad</dt>
                  <dd>Das horizontale Band unter der Gitarre zeigt 3 Töne, den Cent-Verlauf und die 3-Sekunden-Mitte.</dd>
                </div>
                <div>
                  <dt>Wirbel</dt>
                  <dd>Antippen hält eine Saite fest, nochmal antippen löst sie.</dd>
                </div>
              </dl>
            </section>

            <button
              type="button"
              onClick={handleResetAll}
              className="flex items-center justify-center gap-2 text-sm text-emerald-100/80"
            >
              <RotateCcw className="w-4 h-4" />
              Auf Standard zurücksetzen
            </button>
          </div>
        )}
      </main>

      {/* iOS-Style Bottom Tab Bar (3 Tabs) */}
      <nav
        aria-label="Navigation"
        className="tabbar fixed bottom-0 left-0 right-0 z-50 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="max-w-md mx-auto grid grid-cols-3 h-16 items-center px-2">
          <button
            type="button"
            aria-current={activeTab === 'guitar' ? 'page' : undefined}
            onClick={() => setActiveTab('guitar')}
            className={`tabbar-btn flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'guitar'
                ? 'text-amber-300 font-semibold'
                : 'text-emerald-200/60 hover:text-emerald-100'
            }`}
          >
            <Music className="w-5 h-5" />
            <span className="text-xs">Stimmgerät</span>
          </button>
          <button
            type="button"
            aria-current={activeTab === 'metronome' ? 'page' : undefined}
            onClick={() => setActiveTab('metronome')}
            className={`tabbar-btn flex flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'metronome'
                ? 'text-amber-300 font-semibold'
                : 'text-emerald-200/60 hover:text-emerald-100'
            }`}
          >
            <Timer className="w-5 h-5 shrink-0" />
            <span className="text-[10.5px] leading-tight text-center">Metronom &amp; Jamming</span>
          </button>
          <button
            type="button"
            aria-current={activeTab === 'settings' ? 'page' : undefined}
            onClick={() => setActiveTab('settings')}
            className={`tabbar-btn flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'settings'
                ? 'text-amber-300 font-semibold'
                : 'text-emerald-200/60 hover:text-emerald-100'
            }`}
          >
            <Sliders className="w-5 h-5" />
            <span className="text-xs">Einstellungen</span>
          </button>
        </div>
      </nav>

      <div ref={sayRef} className="sr" id="say" aria-live="polite" />
    </div>
  );
}
