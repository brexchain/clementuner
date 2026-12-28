import { useMemo, type RefObject } from 'react';

export interface HorizontalWheelRefs {
  boxRef: RefObject<HTMLDivElement | null>;
  noteTrackRef: RefObject<HTMLDivElement | null>;
  prevNoteRef: RefObject<HTMLSpanElement | null>;
  currNoteMainRef: RefObject<HTMLSpanElement | null>;
  nextNoteRef: RefObject<HTMLSpanElement | null>;
  currNoteWrapRef: RefObject<HTMLDivElement | null>;
  rulerTrackRef: RefObject<HTMLDivElement | null>;
  cursorRef: RefObject<HTMLDivElement | null>;
  avgDiamondRef: RefObject<HTMLDivElement | null>;
  dotsLayerRef: RefObject<HTMLDivElement | null>;
  tipRef: RefObject<HTMLSpanElement | null>;
  centsRef: RefObject<HTMLSpanElement | null>;
}

interface HorizontalWheelTunerProps {
  refs: HorizontalWheelRefs;
  dotCount: number;
}

const RULER_TICKS = Array.from({ length: 41 }, (_, i) => -100 + i * 5);

export function HorizontalWheelTuner({ refs, dotCount }: HorizontalWheelTunerProps) {
  const ticks = useMemo(
    () =>
      RULER_TICKS.map((c) => ({
        c,
        leftPct: 50 + c * 0.5,
        isZero: c === 0,
        isMajor: c % 20 === 0,
        isMid: c % 10 === 0,
      })),
    [],
  );

  return (
    <div
      ref={refs.boxRef}
      className="wheel-tuner"
      role="region"
      aria-label="Kompaktes horizontales Stimmrad mit 3 Tonnamen und Cent-Skala"
    >
      {/* Dünnes 3-Ton-Rollenrad (C, C♯, D, D♯, E ...) */}
      <div className="wheel-notes-viewport" aria-hidden="true">
        <div ref={refs.noteTrackRef} className="wheel-notes-track">
          <div className="wheel-note-slot wheel-note-side">
            <span ref={refs.prevNoteRef}>D♯</span>
          </div>
          <div ref={refs.currNoteWrapRef} className="wheel-note-slot wheel-note-center">
            <span ref={refs.currNoteMainRef}>E</span>
          </div>
          <div className="wheel-note-slot wheel-note-side">
            <span ref={refs.nextNoteRef}>F</span>
          </div>
        </div>
        <div className="wheel-fade wheel-fade-left" />
        <div className="wheel-fade wheel-fade-right" />
      </div>

      {/* Sehr schmale horizontale Cent-Bandskala mit seitlich integrierter Anzeige */}
      <div className="wheel-ruler-viewport" aria-hidden="true">
        <div ref={refs.rulerTrackRef} className="wheel-ruler-track">
          <div className="wheel-zero-zone" />

          {ticks.map((t) => (
            <div
              key={t.c}
              className={`wheel-tick-wrap ${
                t.isZero ? 'is-zero' : t.c < 0 ? 'is-low' : 'is-high'
              }`}
              style={{ left: `${t.leftPct}%` }}
            >
              <div
                className={`wheel-tick ${
                  t.isZero ? 'tick-zero' : t.isMajor ? 'tick-major' : t.isMid ? 'tick-mid' : 'tick-minor'
                }`}
              />
            </div>
          ))}

          <div ref={refs.dotsLayerRef} className="wheel-dots-layer">
            {Array.from({ length: dotCount }, (_, i) => (
              <span key={i} className="wheel-dot" style={{ opacity: 0 }} />
            ))}
          </div>

          <div
            ref={refs.avgDiamondRef}
            className="wheel-avg-diamond"
            style={{ left: '50%', opacity: 0 }}
          />
        </div>

        {/* Fester Mittelzeiger */}
        <div ref={refs.cursorRef} className="wheel-cursor">
          <span className="wheel-cursor-tri top" />
          <span className="wheel-cursor-line" />
          <span className="wheel-cursor-tri bottom" />
        </div>

        {/* Integrierte linke/rechte Vignetten + kompakte Status- & Cent-Werte */}
        <div className="wheel-fade wheel-fade-left wheel-fade-strong" />
        <div className="wheel-fade wheel-fade-right wheel-fade-strong" />
        <span ref={refs.tipRef} className="wheel-badge wheel-badge-left">
          Bereit
        </span>
        <span ref={refs.centsRef} className="wheel-badge wheel-badge-right">
          0,0 ct
        </span>
      </div>
    </div>
  );
}
