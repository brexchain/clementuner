/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CX,
  CY,
  DOTS,
  NA,
  NAMES,
  NY,
  OK,
  TUNINGS,
  WINDOW,
  avgX,
  detectPitch,
  fmtCents,
  freqOf,
  loadConfig,
  noteNameOf,
  saveConfig,
  stringLabel,
  stringPath,
  type NameSystem,
  type TunerConfig,
  type TuningMode,
} from './tuner/engine';
import { LiveGuitarSvg, StillGuitarSvg } from './tuner/GuitarSvg';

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

  const svgRef = useRef<SVGSVGElement | null>(null);
  const wheelRef = useRef<SVGGElement | null>(null);
  const haloRef = useRef<SVGCircleElement | null>(null);
  const needleRef = useRef<SVGGElement | null>(null);
  const needlePathRef = useRef<SVGPathElement | null>(null);
  const noteRef = useRef<SVGTextElement | null>(null);
  const noteMainRef = useRef<SVGTSpanElement | null>(null);
  const noteOctRef = useRef<SVGTSpanElement | null>(null);
  const hzRef = useRef<SVGTextElement | null>(null);
  const dotsRef = useRef<SVGGElement | null>(null);
  const avgMRef = useRef<SVGGElement | null>(null);
  const avgPRef = useRef<SVGPathElement | null>(null);
  const tipRef = useRef<SVGTextElement | null>(null);
  const avgTRef = useRef<SVGTextElement | null>(null);
  const sayRef = useRef<HTMLDivElement | null>(null);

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
  }, [updateLabels]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const strEls = Array.from(svg.querySelectorAll<SVGGElement>('.s')).map((g) =>
      Array.from(g.children),
    );
    const wnEls = Array.from(svg.querySelectorAll<SVGTextElement>('.wn'));
    const dots = dotsRef.current ? Array.from(dotsRef.current.children) : [];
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
          if (sayRef.current) sayRef.current.textContent = `Saite ${stringLabel(rt.cfg, si)} stimmt`;
          updatePegState();
        }
      } else {
        rt.okSince = 0;
        if (si >= 0 && Math.abs(a) > 8 && rt.hist.length > 8 && rt.done.delete(si)) {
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

      wheelRef.current?.setAttribute('transform', `rotate(${(-rt.wheel).toFixed(2)} ${CX} ${CY})`);
      needleRef.current?.setAttribute(
        'transform',
        `rotate(${((rt.needle / 50) * NA).toFixed(2)} ${CX} ${NY})`,
      );
      needleRef.current?.setAttribute('opacity', (0.4 + 0.6 * rt.live).toFixed(2));

      const good = rt.last !== null && Math.abs(avg) <= OK && Math.abs(cents) <= OK + 2;
      haloRef.current?.setAttribute('opacity', (good ? rt.live : 0).toFixed(2));
      needlePathRef.current?.setAttribute('fill', fresh ? (good ? '#8df2c3' : '#ffb25e') : '#fff6dc');
      avgMRef.current?.setAttribute('transform', `translate(${avgX(rt.avgPos).toFixed(1)} 990)`);
      avgMRef.current?.setAttribute(
        'opacity',
        rt.hist.length ? (0.55 + 0.45 * rt.live).toFixed(2) : '.35',
      );
      avgPRef.current?.setAttribute('fill', rt.hist.length && good ? '#8df2c3' : '#fff6dc');

      for (let i = 0; i < DOTS; i++) {
        const h = rt.hist[rt.hist.length - 1 - i * 2];
        const dot = dots[i];
        if (!dot) continue;
        if (h) {
          dot.setAttribute('cx', avgX(h.c).toFixed(1));
          dot.setAttribute('opacity', ((1 - i / DOTS) * 0.75 * (0.3 + 0.7 * rt.live)).toFixed(2));
        } else {
          dot.setAttribute('opacity', '0');
        }
      }

      if (rt.target !== null && rt.noteName !== rt.target) {
        rt.noteName = rt.target;
        setText(noteMainRef.current, noteNameOf(rt.target, rt.cfg.names));
        setText(noteOctRef.current, String(Math.floor(rt.target / 12) - 1));
        const mod = ((rt.target % 12) + 12) % 12;
        wnEls.forEach((w, i) => w.classList.toggle('target', i === mod));
      }
      if (rt.target === null && rt.noteName !== null) {
        rt.noteName = null;
        setText(noteMainRef.current, rt.running ? '·' : '');
        setText(noteOctRef.current, '');
        wnEls.forEach((w) => w.classList.remove('target'));
      }
      noteRef.current?.setAttribute(
        'opacity',
        rt.last === null ? '1' : (0.55 + 0.45 * rt.live).toFixed(2),
      );

      rt.frameCount += 1;
      if (rt.frameCount % 8 === 0) {
        setText(
          hzRef.current,
          rt.last !== null ? freqOf(rt.last, rt.cfg.a4).toFixed(1).replace('.', ',') + ' Hz' : '',
        );
        if (rt.last === null) {
          setText(
            tipRef.current,
            rt.running
              ? rt.locked >= 0
                ? `Saite ${stringLabel(rt.cfg, rt.locked)} zupfen`
                : 'Eine Saite zupfen'
              : '',
          );
          setText(avgTRef.current, '');
        } else {
          const lim = rt.stable === 'ok' ? OK + 1.5 : OK;
          const st = Math.abs(avg) <= lim ? 'ok' : avg < 0 ? 'low' : 'high';
          rt.stable = st;
          const far =
            Math.abs(avg) >= 100
              ? ((n) => `${n === 1 ? '1 Halbton' : `${n} Halbtöne`} `)(Math.round(Math.abs(avg) / 100))
              : '';
          setText(
            tipRef.current,
            st === 'ok'
              ? '✓ Stimmt'
              : far
                ? `${far}zu ${avg < 0 ? 'tief' : 'hoch'}`
                : st === 'low'
                  ? '▲ Höher stimmen'
                  : '▼ Tiefer stimmen',
          );
          setText(avgTRef.current, `Durchschnitt ${fmtCents(avg)} Cent`);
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
    applyConfig(next);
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

  const handleTone = () => {
    const rt = rtRef.current;
    const s = TUNINGS[rt.cfg.tuning];
    pluckTone(rt.locked >= 0 ? s[rt.locked] : (rt.target ?? s[0]));
  };

  return (
    <main>
      <section className="about">
        <h1>Gitarren{'\u00ad'}-Stimmgerät</h1>
        <dl>
          <div>
            <dt>Rad</dt>
            <dd>Die Rosette dreht den gespielten Ton unter die Marke am Griffbrett.</dd>
          </div>
          <div>
            <dt>Nadel</dt>
            <dd>Links heißt zu tief, rechts zu hoch, in der Mitte stimmt die Saite.</dd>
          </div>
          <div>
            <dt>Durchschnitt</dt>
            <dd>Der Steg mittelt die letzten drei Sekunden. Die Punkte sind Einzelmessungen.</dd>
          </div>
          <div>
            <dt>Wirbel</dt>
            <dd>Antippen hält eine Saite fest, nochmal antippen löst sie.</dd>
          </div>
        </dl>
      </section>

      <div className="guitar">
        <StillGuitarSvg />
        <LiveGuitarSvg
          svgRef={svgRef}
          wheelRef={wheelRef}
          haloRef={haloRef}
          needleRef={needleRef}
          needlePathRef={needlePathRef}
          noteRef={noteRef}
          noteMainRef={noteMainRef}
          noteOctRef={noteOctRef}
          hzRef={hzRef}
          dotsRef={dotsRef}
          avgMRef={avgMRef}
          avgPRef={avgPRef}
          tipRef={tipRef}
          avgTRef={avgTRef}
          onPegSelect={handlePegSelect}
        />
        <button id="hole" type="button" hidden={running} onClick={() => void startMic()}>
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
      </div>

      <section className="panel" aria-label="Einstellungen">
        <div className="seg actions">
          <button
            id="mic"
            type="button"
            className={running ? 'on' : undefined}
            onClick={() => (running ? stopMic() : void startMic())}
          >
            {running ? 'Mikrofon aus' : 'Mikrofon starten'}
          </button>
          <button id="tone" type="button" onClick={handleTone}>
            Ton anhören
          </button>
        </div>
        <p id="msg" role="alert">
          {msg}
        </p>
        <div className="field">
          <label htmlFor="tuning">Stimmung</label>
          <select
            id="tuning"
            value={cfg.tuning}
            onChange={(e) => handleResetTuning({ ...rtRef.current.cfg, tuning: e.target.value })}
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
            <button type="button" id="aDown" aria-label="Kammerton tiefer" onClick={() => handleA4(-1)}>
              −
            </button>
            <output id="aOut">{cfg.a4} Hz</output>
            <button type="button" id="aUp" aria-label="Kammerton höher" onClick={() => handleA4(1)}>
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
      </section>
      <div ref={sayRef} className="sr" id="say" aria-live="polite" />
    </main>
  );
}
