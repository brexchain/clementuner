import { useMemo, type RefObject } from 'react';
import {
  CX,
  CY,
  DOTS,
  ELECTRIC_PICKGUARD,
  GUITAR_FINISHES,
  NR,
  NUT,
  NY,
  OK,
  P,
  PEGS,
  SADDLE,
  SCALE_MARKS,
  STRING_HI_WIDTHS,
  STRING_STROKE_WIDTHS,
  avgX,
  bodyPathFor,
  bridgePathFor,
  createStillGeometry,
  diamondPath,
  getViewGeometry,
  headPathFor,
  needleArc,
  needlePoint,
  polar,
  sadX,
  stringPath,
  trapezoidPath,
  type GuitarColor,
  type GuitarType,
  type Handedness,
  type Orientation,
  type ViewMode,
} from './engine';

interface StillGuitarSvgProps {
  guitarType: GuitarType;
  guitarColor: GuitarColor;
  viewMode: ViewMode;
  orientation: Orientation;
  handedness: Handedness;
}

export function StillGuitarSvg({
  guitarType,
  guitarColor,
  viewMode,
  orientation,
  handedness,
}: StillGuitarSvgProps) {
  const geo = useMemo(() => createStillGeometry(), []);
  const finish = GUITAR_FINISHES[guitarColor];
  const viewGeo = getViewGeometry(viewMode, orientation);

  const bodyPath = bodyPathFor(guitarType);
  const headPath = headPathFor(guitarType);
  const bridgePath = bridgePathFor(guitarType);

  const isElectric = guitarType === 'electric';
  const isClassical = guitarType === 'classical';
  const bodyFlip = handedness === 'left' ? 'translate(800 0) scale(-1 1)' : undefined;

  return (
    <svg id="still" viewBox={viewGeo.viewBox} aria-hidden="true">
      <defs>
        <radialGradient id="spruce" gradientUnits="userSpaceOnUse" cx="400" cy="800" r="500">
          <stop offset="0" stopColor={finish.stops[0]} />
          <stop offset=".5" stopColor={finish.stops[1]} />
          <stop offset=".8" stopColor={finish.stops[2]} />
          <stop offset="1" stopColor={finish.stops[3]} />
        </radialGradient>
        <linearGradient id="gloss" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={isElectric ? '.4' : '.34'} />
          <stop offset=".34" stopColor="#fff" stopOpacity="0" />
          <stop offset=".8" stopColor="#2a0d00" stopOpacity="0" />
          <stop offset="1" stopColor="#2a0d00" stopOpacity=".3" />
        </linearGradient>
        <linearGradient id="rw" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5b3020" />
          <stop offset="1" stopColor="#2d150e" />
        </linearGradient>
        <linearGradient id="eb" x1="0" x2="1">
          <stop offset="0" stopColor="#191310" />
          <stop offset=".5" stopColor="#352a24" />
          <stop offset="1" stopColor="#191310" />
        </linearGradient>
        <linearGradient id="aba" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#58b7a4" />
          <stop offset=".4" stopColor="#d7e6d2" />
          <stop offset=".65" stopColor="#d59dbd" />
          <stop offset="1" stopColor="#4a86b8" />
        </linearGradient>
        <linearGradient id="chrome" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f5f7f8" />
          <stop offset=".38" stopColor="#c6ced4" />
          <stop offset=".7" stopColor="#7a848d" />
          <stop offset="1" stopColor="#dbe1e6" />
        </linearGradient>
        <linearGradient id="chromeH" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6c757d" />
          <stop offset=".3" stopColor="#eef2f5" />
          <stop offset=".6" stopColor="#b8c1c8" />
          <stop offset="1" stopColor="#5a6269" />
        </linearGradient>
        <linearGradient id="headElectric" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={finish.stops[0]} />
          <stop offset=".6" stopColor={finish.stops[2]} />
          <stop offset="1" stopColor={finish.stops[3]} />
        </linearGradient>
        <clipPath id="cb">
          <path d={bodyPath} />
        </clipPath>
        <clipPath id="ch">
          <path d={headPath} />
        </clipPath>
        <clipPath id="cr">
          <path d={bridgePath} />
        </clipPath>
      </defs>

      <g transform={viewGeo.svgTransform}>
        {/* Korpus (mit optionaler Linkshänder-Spiegelung für asymmetrische E-Gitarre) */}
        <g transform={bodyFlip}>
          <path d={bodyPath} fill={finish.strokeBase} stroke={finish.strokeBase} strokeWidth={16} />
          <path d={bodyPath} fill="url(#spruce)" />
          <g clipPath="url(#cb)">
            {!isElectric && (
              <g stroke={finish.grainColor} fill="none">
                {geo.grain.map((p, idx) => (
                  <path
                    key={idx}
                    d={p.d}
                    strokeWidth={p.strokeWidth}
                    opacity={(Number(p.opacity) * finish.grainOpacityScale).toFixed(2)}
                  />
                ))}
              </g>
            )}
            {isElectric && (
              <>
                {/* Dezentes Pickguard & Pickup-Anordnung für E-Gitarre */}
                <path
                  d={ELECTRIC_PICKGUARD}
                  fill={finish.pickguardFill}
                  stroke={finish.pickguardStroke}
                  strokeWidth={3}
                  opacity=".92"
                />
                {/* Hals-Tonabnehmer (oberhalb der Rosette) */}
                <rect x={312} y={405} width={176} height={36} rx={12} fill="url(#chrome)" stroke="#2c3238" strokeWidth={2.5} />
                {[344, 366, 388, 412, 434, 456].map((px) => (
                  <circle key={px} cx={px} cy={423} r={5} fill="#2a3036" stroke="#dce2e7" strokeWidth={1.2} />
                ))}
                {/* Steg-Tonabnehmer (zwischen Rosette und Steg) */}
                <rect x={306} y={850} width={188} height={40} rx={12} fill="url(#chrome)" stroke="#2c3238" strokeWidth={2.5} />
                {[340, 364, 388, 412, 436, 460].map((px) => (
                  <circle key={px} cx={px} cy={870} r={5.2} fill="#2a3036" stroke="#dce2e7" strokeWidth={1.2} />
                ))}
                {/* Chrom-Potiknöpfe & Pickup-Wahlschalter */}
                <g>
                  <circle cx={604} cy={978} r={26} fill="#141618" stroke="url(#chrome)" strokeWidth={3} />
                  <circle cx={604} cy={978} r={16} fill="url(#chromeH)" />
                  <line x1={604} y1={964} x2={604} y2={974} stroke="#1c2024" strokeWidth={3} strokeLinecap="round" />

                  <circle cx={562} cy={1048} r={24} fill="#141618" stroke="url(#chrome)" strokeWidth={3} />
                  <circle cx={562} cy={1048} r={14} fill="url(#chromeH)" />
                  <line x1={552} y1={1040} x2={559} y2={1046} stroke="#1c2024" strokeWidth={3} strokeLinecap="round" />

                  {/* Klinkenbuchse */}
                  <ellipse cx={644} cy={1126} rx={18} ry={28} transform="rotate(24 644 1126)" fill="url(#chrome)" stroke="#2a3036" strokeWidth={2} />
                  <circle cx={644} cy={1126} r={8} fill="#111" />
                </g>
              </>
            )}

            {/* Binding / Zierleiste */}
            {isElectric ? (
              <path d={bodyPath} fill="none" stroke={finish.bindingColor} strokeWidth={10} opacity=".82" />
            ) : (
              <>
                <path d={bodyPath} fill="none" stroke={finish.bindingOuter} strokeWidth={29} />
                <path
                  d={bodyPath}
                  fill="none"
                  stroke={isClassical ? '#c99a54' : 'url(#aba)'}
                  strokeWidth={25}
                />
                <path d={bodyPath} fill="none" stroke={finish.bindingOuter} strokeWidth={17} />
                <path d={bodyPath} fill="none" stroke={finish.bindingColor} strokeWidth={13} />
              </>
            )}
            <path d={bodyPath} fill="url(#gloss)" />
          </g>
        </g>

        {/* Schallloch / Zentrale Rosette */}
        <circle cx={CX} cy={CY + 4} r={223} fill={finish.shadowColor} opacity=".35" />
        <circle
          cx={CX}
          cy={CY}
          r={221}
          fill={isElectric ? 'url(#chrome)' : finish.bindingColor}
        />
        <circle cx={CX} cy={CY} r={219} fill={isElectric ? '#1c2024' : '#1b0f0a'} />
        {isClassical ? (
          geo.mosaic.map((seg, idx) => <path key={idx} d={seg.d} fill={seg.fill} />)
        ) : isElectric ? (
          <>
            <circle cx={CX} cy={CY} r={212} fill="none" stroke="#9aa4ad" strokeWidth={4} />
            <circle cx={CX} cy={CY} r={206} fill="none" stroke="#2c3238" strokeWidth={2} />
          </>
        ) : (
          geo.abalone.map((seg, idx) => <path key={idx} d={seg.d} fill={seg.fill} />)
        )}

        {/* Kopfplatte */}
        <g transform={bodyFlip}>
          <path d={headPath} fill={isElectric ? 'url(#headElectric)' : 'url(#rw)'} />
          {!isElectric && (
            <g clipPath="url(#ch)" stroke="#0f0502" fill="none">
              {geo.headstockGrain.map((p, idx) => (
                <path key={idx} d={p.d} strokeWidth={p.strokeWidth} opacity={p.opacity} />
              ))}
            </g>
          )}
          <path
            d={headPath}
            fill="none"
            stroke={isElectric ? 'url(#chrome)' : '#f1dfb8'}
            strokeWidth={3.5}
          />
          {/* Fenster-Kopfplatte für Konzertgitarre */}
          {isClassical && (
            <>
              <rect x={352} y={62} width={22} height={172} rx={10} fill="#0e0806" stroke="#3c2217" strokeWidth={2} />
              <rect x={426} y={62} width={22} height={172} rx={10} fill="#0e0806" stroke="#3c2217" strokeWidth={2} />
              {[74, 150, 226].map((ry) => (
                <g key={ry}>
                  <rect x={350} y={ry - 6} width={26} height={12} rx={4} fill="#efe4cc" />
                  <rect x={424} y={ry - 6} width={26} height={12} rx={4} fill="#efe4cc" />
                </g>
              ))}
            </>
          )}
          {!isClassical && (
            <path
              d={diamondPath(400, 44, isElectric ? 10 : 9, isElectric ? 19 : 17)}
              fill={isElectric ? 'url(#chrome)' : 'url(#aba)'}
            />
          )}
        </g>

        {/* Griffbrett */}
        <path d={`M348 ${NUT}H452L463 423Q400 408 337 423Z`} fill="url(#eb)" />
        {isElectric && (
          <>
            <path d={`M348 ${NUT}L337 423`} stroke="#efe7d6" strokeWidth={2.5} />
            <path d={`M452 ${NUT}L463 423`} stroke="#efe7d6" strokeWidth={2.5} />
          </>
        )}
        {geo.frets.map((fret, idx) => (
          <g key={idx}>
            <path d={fret.mainD} stroke={isElectric ? '#e2e6ea' : '#d8cfb8'} strokeWidth={3.4} />
            <path d={fret.shadowD} stroke="#000" opacity=".5" strokeWidth={1.4} />
          </g>
        ))}
        {!isClassical && (
          <g transform="translate(0,-1)">
            {isElectric ? (
              <>
                <path d={trapezoidPath(400, 357, 16, 20, 9)} fill="url(#chrome)" opacity=".88" />
                <path d={trapezoidPath(400, 411, 18, 22, 8)} fill="url(#chrome)" opacity=".88" />
              </>
            ) : (
              <>
                <path d={diamondPath(400, 357, 7, 9)} fill="url(#aba)" />
                <path d={diamondPath(400, 411, 6, 7)} fill="url(#aba)" />
              </>
            )}
          </g>
        )}
        <rect x={345} y={NUT - 5} width={110} height={10} rx={2} fill={isElectric ? '#e7e4dc' : '#f7eed9'} />

        {/* Steg */}
        <path d={bridgePath} transform="translate(0,8)" fill={finish.shadowColor} opacity=".45" />
        <path d={bridgePath} fill={isElectric ? 'url(#chrome)' : 'url(#rw)'} />
        {!isElectric && (
          <g clipPath="url(#cr)" stroke="#0d0402" fill="none">
            {geo.rose.map((p, idx) => (
              <path key={idx} d={p.d} strokeWidth={p.strokeWidth} opacity={p.opacity} />
            ))}
          </g>
        )}
        <path
          d={bridgePath}
          fill="none"
          stroke={isElectric ? '#444c54' : '#7d4a31'}
          strokeWidth={2}
        />
        {isClassical && (
          <rect x={238} y={944} width={324} height={28} rx={4} fill="#3d1e13" stroke="#8a5a41" strokeWidth={1.5} />
        )}
        <rect
          x={isElectric ? 286 : 318}
          y={SADDLE - 5}
          width={isElectric ? 228 : 164}
          height={9}
          rx={4}
          fill={isElectric ? '#262b30' : '#f7eed9'}
        />
        {isElectric && (
          /* Stopbar-Tailpiece unterhalb der Bridge */
          <g>
            <rect x={294} y={942} width={212} height={24} rx={12} fill="url(#chromeH)" stroke="#3a4148" strokeWidth={2} />
            <circle cx={312} cy={954} r={7} fill="#444b52" stroke="#eef2f5" strokeWidth={1.5} />
            <circle cx={488} cy={954} r={7} fill="#444b52" stroke="#eef2f5" strokeWidth={1.5} />
          </g>
        )}
      </g>
    </svg>
  );
}

interface LiveGuitarSvgProps {
  guitarType: GuitarType;
  guitarColor: GuitarColor;
  viewMode: ViewMode;
  orientation: Orientation;
  strobeMode: boolean;
  svgRef: RefObject<SVGSVGElement | null>;
  wheelRef: RefObject<SVGGElement | null>;
  strobeRef: RefObject<SVGGElement | null>;
  haloRef: RefObject<SVGCircleElement | null>;
  needleRef: RefObject<SVGGElement | null>;
  needlePathRef: RefObject<SVGPathElement | null>;
  noteRef: RefObject<SVGTextElement | null>;
  noteMainRef: RefObject<SVGTSpanElement | null>;
  noteOctRef: RefObject<SVGTSpanElement | null>;
  hzRef: RefObject<SVGTextElement | null>;
  dotsRef: RefObject<SVGGElement | null>;
  avgMRef: RefObject<SVGGElement | null>;
  avgPRef: RefObject<SVGPathElement | null>;
  tipRef: RefObject<SVGTextElement | null>;
  avgTRef: RefObject<SVGTextElement | null>;
  onPegSelect: (index: number) => void;
}

export function LiveGuitarSvg({
  guitarType,
  guitarColor,
  viewMode,
  orientation,
  strobeMode,
  svgRef,
  wheelRef,
  strobeRef,
  haloRef,
  needleRef,
  needlePathRef,
  noteRef,
  noteMainRef,
  noteOctRef,
  hzRef,
  dotsRef,
  avgMRef,
  avgPRef,
  tipRef,
  avgTRef,
  onPegSelect,
}: LiveGuitarSvgProps) {
  const finish = GUITAR_FINISHES[guitarColor];
  const viewGeo = getViewGeometry(viewMode, orientation);
  const isElectric = guitarType === 'electric';
  const isClassical = guitarType === 'classical';
  const showBodyText = viewMode === 'full' && orientation === 'vertical';

  const staticParts = useMemo(() => {
    const ticks = Array.from({ length: 120 }, (_, i) => {
      const a = i * 3;
      const big = i % 10 === 0;
      return {
        d: `M${P(...polar(201, a))}L${P(...polar(big ? 194 : 197, a))}`,
        stroke: big ? '#e0b96f' : '#8c7a62',
        strokeWidth: big ? 3 : 1.4,
      };
    });

    const gauge = [];
    for (let c = -50; c <= 50; c += 5) {
      const big = c % 25 === 0;
      gauge.push({
        d: `M${P(...needlePoint(NR, c))}L${P(...needlePoint(big ? NR - 17 : NR - 9, c))}`,
        stroke: c ? '#d9cbb0' : '#8df2c3',
        strokeWidth: big ? 3.4 : 1.8,
      });
    }

    const baseStrings = PEGS.map((_, i) => stringPath(i, 0));

    const strobeSegments = Array.from({ length: 24 }, (_, i) => {
      const a0 = i * 15;
      const a1 = a0 + 7.2;
      const [x1, y1] = polar(151.5, a0);
      const [x2, y2] = polar(151.5, a1);
      return `M${P(x1, y1)}A151.5 151.5 0 0 1 ${P(x2, y2)}`;
    });

    return {
      ticks,
      gauge,
      baseStrings,
      strobeSegments,
      arcMain: needleArc(NR, -50, 50),
      arcOk: needleArc(NR - 4, -OK, OK),
    };
  }, []);

  const stringColor = (i: number): string => {
    if (isElectric) return i < 4 ? '#c2cbd2' : '#eef2f5';
    if (isClassical) return i < 3 ? '#d8c7a4' : '#f4f0e6';
    return i < 4 ? '#c99a5b' : '#e9e6df';
  };

  return (
    <svg ref={svgRef} id="live" viewBox={viewGeo.viewBox} role="group" aria-label="Stimmanzeige">
      <defs>
        <linearGradient id="pearl" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={isElectric ? '#f5f8fa' : '#fffaf0'} />
          <stop offset=".55" stopColor={isElectric ? '#cfd6dc' : '#eadfc8'} />
          <stop offset="1" stopColor={isElectric ? '#8c969f' : '#c9b994'} />
        </linearGradient>
        <radialGradient id="dark" cx=".5" cy=".42" r=".62">
          <stop offset="0" stopColor={isElectric ? '#1c242b' : '#2d1b11'} />
          <stop offset="1" stopColor={isElectric ? '#080a0d' : '#0b0604'} />
        </radialGradient>
        <radialGradient id="halo">
          <stop offset=".35" stopColor="#8df2c3" stopOpacity=".42" />
          <stop offset="1" stopColor="#8df2c3" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="fade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1270">
          <stop offset=".322" stopColor="#fff" />
          <stop offset=".338" stopColor="#000" />
          <stop offset=".678" stopColor="#000" />
          <stop offset=".694" stopColor="#fff" />
        </linearGradient>
        <mask id="ms" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="1270">
          <rect width="800" height="1270" fill={viewMode === 'strings' ? '#fff' : 'url(#fade)'} />
        </mask>
      </defs>

      <g transform={viewGeo.svgTransform}>
        <g mask="url(#ms)">
          {PEGS.map((_, i) => (
            <g className="s" key={i}>
              <path
                className="glow"
                d={staticParts.baseStrings[i]}
                stroke="#fff3cf"
                fill="none"
                opacity={0}
              />
              <path
                className="w"
                d={staticParts.baseStrings[i]}
                stroke={stringColor(i)}
                fill="none"
                strokeWidth={STRING_STROKE_WIDTHS[i]}
              />
              <path
                className="hi"
                d={staticParts.baseStrings[i]}
                stroke="#fff6dc"
                opacity=".55"
                fill="none"
                strokeWidth={STRING_HI_WIDTHS[i]}
              />
            </g>
          ))}
        </g>

        {PEGS.map(([x, y], i) => {
          const s = i < 3 ? -1 : 1;
          const bx = x + s * 92;
          const tx = bx + s * 5;
          const ty = y + 12;
          const textRot =
            viewGeo.textCounterRotate !== 0
              ? `rotate(${viewGeo.textCounterRotate} ${tx} ${y})`
              : undefined;
          return (
            <g
              key={i}
              className="peg"
              data-i={i}
              role="button"
              tabIndex={0}
              aria-pressed={false}
              onClick={() => onPegSelect(i)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onPegSelect(i);
                }
              }}
            >
              <rect
                x={Math.min(x, x + s * 142)}
                y={y - 37}
                width={142}
                height={74}
                fill="transparent"
              />
              <rect
                x={Math.min(x + s * 18, x + s * 56)}
                y={y - 5}
                width={38}
                height={10}
                fill={isElectric ? '#c8d0d6' : '#cfc8b8'}
              />
              <rect
                x={Math.min(x + s * 46, x + s * 56)}
                y={y - 13}
                width={10}
                height={26}
                rx={4}
                fill={isElectric ? '#8c969f' : '#a39a86'}
              />
              <path
                className="btn"
                d={`M${bx - s * 36} ${y - 14}C${bx - s * 20} ${y - 34} ${bx + s * 44} ${y - 38} ${bx + s * 44} ${y}C${bx + s * 44} ${y + 38} ${bx - s * 20} ${y + 34} ${bx - s * 36} ${y + 14}Z`}
              />
              <text x={tx} y={ty} transform={textRot} />
              <circle className="post" cx={x} cy={y} r={13} />
              <path className="tick" d={`M${x - 6} ${y}l4.5 5l8 -9.5`} />
            </g>
          );
        })}

        {!isElectric &&
          PEGS.map((_, i) => (
            <g key={i}>
              <circle
                cx={sadX(i)}
                cy={isClassical ? 958 : 946}
                r={isClassical ? 5.5 : 7.5}
                fill="#f7eed9"
                stroke="#1d0d07"
                strokeWidth={2}
              />
              <circle
                cx={sadX(i)}
                cy={isClassical ? 958 : 946}
                r={2.4}
                fill={isClassical ? '#c89a4c' : '#2f8f93'}
              />
            </g>
          ))}

        {/* Zentrale Stimmanzeige (Rosette, Rad, Nadel, Note & Hz) – im Modus „Saiten & Wirbel“ ausgeblendet */}
        <g style={{ display: viewMode === 'strings' ? 'none' : undefined }}>
          <circle cx={CX} cy={CY} r={203} fill={isElectric ? '#13171b' : '#241510'} />
          <circle cx={CX} cy={CY} r={158} fill="url(#dark)" stroke="#e0b96f" strokeWidth={3} />

          {/* Das Mess-Zifferblatt bleibt in jeder Ausrichtung aufrecht und ablesbar */}
          <g
            transform={
              viewGeo.textCounterRotate !== 0
                ? `rotate(${viewGeo.textCounterRotate} ${CX} ${CY})`
                : undefined
            }
          >
            <g ref={wheelRef} id="wheel">
              {staticParts.ticks.map((t, idx) => (
                <path key={idx} d={t.d} stroke={t.stroke} strokeWidth={t.strokeWidth} />
              ))}
              {Array.from({ length: 12 }, (_, i) => (
                <g key={i} transform={`rotate(${i * 30} ${CX} ${CY})`}>
                  <text className="wn" x={CX} y={CY - 168} />
                </g>
              ))}
            </g>

            <circle ref={haloRef} id="haloC" cx={CX} cy={CY} r={156} fill="url(#halo)" opacity={0} />
            {/* Präzisions-Strobe-Ring (rotiert proportional zur Cent-Abweichung, steht bei exakt 0 ct still) */}
            <g
              ref={strobeRef}
              id="strobe"
              opacity={strobeMode ? '.22' : '0'}
              style={{ display: strobeMode ? undefined : 'none', color: '#fff6dc' }}
            >
              {staticParts.strobeSegments.map((d, idx) => (
                <path
                  key={idx}
                  d={d}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={6.5}
                  strokeLinecap="butt"
                />
              ))}
            </g>
            <path
              id="mark"
              d={`M${CX - 13} ${CY - 223}H${CX + 13}L${CX} ${CY - 195}Z`}
              fill="#fff6dc"
              stroke="#241510"
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
            <path
              d={`M${CX - 20} ${CY - 196}V${CY - 160}M${CX + 20} ${CY - 196}V${CY - 160}`}
              stroke="#fff6dc"
              strokeWidth={2.5}
              strokeLinecap="round"
              opacity=".85"
            />

            <g id="gauge">
              <path d={staticParts.arcMain} fill="none" stroke="#d9cbb0" strokeWidth={1.6} />
              <path d={staticParts.arcOk} fill="none" stroke="#8df2c3" strokeWidth={9} />
              {staticParts.gauge.map((g, idx) => (
                <path key={idx} d={g.d} stroke={g.stroke} strokeWidth={g.strokeWidth} />
              ))}
              <text x={CX - 88} y={NY - 22} fontSize={30} fill="#d9cbb0">
                ♭
              </text>
              <text x={CX + 88} y={NY - 22} fontSize={30} fill="#d9cbb0">
                ♯
              </text>
            </g>

            <g ref={needleRef} id="needle">
              <path
                ref={needlePathRef}
                id="needleP"
                d={`M${CX - 3.6} ${NY + 6}L${CX - 0.9} ${NY - NR + 8}H${CX + 0.9}L${CX + 3.6} ${NY + 6}Z`}
                fill="#fff6dc"
              />
            </g>
            <circle cx={CX} cy={NY} r={9} fill="#e0b96f" stroke="#3b2413" strokeWidth={2} />

            <text
              ref={noteRef}
              id="note"
              x={CX}
              y={CY + 111}
              fontSize={76}
              fontWeight={600}
              fill="#fff6dc"
            >
              <tspan ref={noteMainRef} />
              <tspan ref={noteOctRef} fontSize={30} dy={6} />
            </text>
            <text ref={hzRef} id="hz" x={CX} y={CY + 139} fontSize={23} fill="#d9cbb0" />
          </g>
        </g>

        {/* Durchschnittsskala am Steg (in der Vollansicht & Stegansicht) */}
        <g style={{ display: viewMode === 'full' ? undefined : 'none' }}>
          <path d={`M${CX - 156} 990H${CX + 156}`} stroke="#d9cbb0" strokeWidth={1.6} />
          {SCALE_MARKS.map((c) => {
            const x = avgX(c);
            return (
              <g key={c}>
                <path
                  d={`M${x} ${c ? 983 : 976}V${c ? 997 : 1003}`}
                  stroke={c ? '#d9cbb0' : '#8df2c3'}
                  strokeWidth={c ? 2.4 : 4}
                />
                {c !== 0 && (
                  <text
                    x={x}
                    y={1018}
                    fontSize={19}
                    fill="#ecdfc4"
                    transform={
                      viewGeo.textCounterRotate !== 0
                        ? `rotate(${viewGeo.textCounterRotate} ${x} 1012)`
                        : undefined
                    }
                  >
                    {`${c > 0 ? '+' : '−'}${Math.abs(c)}`}
                  </text>
                )}
              </g>
            );
          })}
          <g ref={dotsRef} id="dots">
            {Array.from({ length: DOTS }, (_, idx) => (
              <circle key={idx} r={4} cy={990} fill="#ffb25e" opacity={0} />
            ))}
          </g>
          <g ref={avgMRef} id="avgM" opacity=".35">
            <path
              ref={avgPRef}
              id="avgP"
              d="M0 -19L9 0L0 19L-9 0Z"
              fill="#fff6dc"
              stroke="#1d0d07"
              strokeWidth={2.5}
            />
          </g>
        </g>

        {/* Tipp- & Durchschnittstext direkt auf dem Gitarrenkorpus (Standardansicht) */}
        <g style={{ display: showBodyText ? undefined : 'none' }}>
          <text
            ref={tipRef}
            id="tip"
            x={CX}
            y={1107}
            fontSize={42}
            fontWeight={600}
            fill={finish.tipColor}
          />
          <text ref={avgTRef} id="avgT" x={CX} y={1150} fontSize={29} fill={finish.tipColor} />
        </g>
      </g>
    </svg>
  );
}
