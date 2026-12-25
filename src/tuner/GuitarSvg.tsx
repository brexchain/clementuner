import { useMemo, type RefObject } from 'react';
import {
  BODY,
  BRIDGE,
  CX,
  CY,
  DOTS,
  HEAD,
  NA,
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
  createStillGeometry,
  diamondPath,
  needleArc,
  needlePoint,
  polar,
  sadX,
  stringPath,
} from './engine';

export function StillGuitarSvg() {
  const geo = useMemo(() => createStillGeometry(), []);

  return (
    <svg id="still" viewBox="30 0 740 1270" aria-hidden="true">
      <defs>
        <radialGradient id="spruce" gradientUnits="userSpaceOnUse" cx="400" cy="800" r="500">
          <stop offset="0" stopColor="#f3cf8c" />
          <stop offset=".5" stopColor="#e5ae5f" />
          <stop offset=".8" stopColor="#b8692b" />
          <stop offset="1" stopColor="#64290f" />
        </radialGradient>
        <linearGradient id="gloss" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".34" />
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
        <clipPath id="cb">
          <path d={BODY} />
        </clipPath>
        <clipPath id="ch">
          <path d={HEAD} />
        </clipPath>
        <clipPath id="cr">
          <path d={BRIDGE} />
        </clipPath>
      </defs>

      <path d={BODY} fill="#2b120a" stroke="#2b120a" strokeWidth={16} />
      <path d={BODY} fill="url(#spruce)" />
      <g clipPath="url(#cb)">
        <g stroke="#7a3d12" fill="none">
          {geo.grain.map((p, idx) => (
            <path key={idx} d={p.d} strokeWidth={p.strokeWidth} opacity={p.opacity} />
          ))}
        </g>
        <path d={BODY} fill="none" stroke="#3a1a0c" strokeWidth={29} />
        <path d={BODY} fill="none" stroke="url(#aba)" strokeWidth={25} />
        <path d={BODY} fill="none" stroke="#3a1a0c" strokeWidth={17} />
        <path d={BODY} fill="none" stroke="#f4e6c4" strokeWidth={13} />
        <path d={BODY} fill="url(#gloss)" />
      </g>

      <circle cx={CX} cy={CY + 4} r={223} fill="#4a1f08" opacity=".35" />
      <circle cx={CX} cy={CY} r={221} fill="#f4e6c4" />
      <circle cx={CX} cy={CY} r={219} fill="#1b0f0a" />
      {geo.abalone.map((seg, idx) => (
        <path key={idx} d={seg.d} fill={seg.fill} />
      ))}

      <path d={HEAD} fill="url(#rw)" />
      <g clipPath="url(#ch)" stroke="#0f0502" fill="none">
        {geo.headstockGrain.map((p, idx) => (
          <path key={idx} d={p.d} strokeWidth={p.strokeWidth} opacity={p.opacity} />
        ))}
      </g>
      <path d={HEAD} fill="none" stroke="#f1dfb8" strokeWidth={3.5} />
      <path d={diamondPath(400, 44, 9, 17)} fill="url(#aba)" />

      <path d={`M348 ${NUT}H452L463 423Q400 408 337 423Z`} fill="url(#eb)" />
      {geo.frets.map((fret, idx) => (
        <g key={idx}>
          <path d={fret.mainD} stroke="#d8cfb8" strokeWidth={3.4} />
          <path d={fret.shadowD} stroke="#000" opacity=".5" strokeWidth={1.4} />
        </g>
      ))}
      <g transform="translate(0,-1)">
        <path d={diamondPath(400, 357, 7, 9)} fill="url(#aba)" />
        <path d={diamondPath(400, 411, 6, 7)} fill="url(#aba)" />
      </g>
      <rect x={345} y={NUT - 5} width={110} height={10} rx={2} fill="#f7eed9" />

      <path d={BRIDGE} transform="translate(0,8)" fill="#3a1704" opacity=".45" />
      <path d={BRIDGE} fill="url(#rw)" />
      <g clipPath="url(#cr)" stroke="#0d0402" fill="none">
        {geo.rose.map((p, idx) => (
          <path key={idx} d={p.d} strokeWidth={p.strokeWidth} opacity={p.opacity} />
        ))}
      </g>
      <path d={BRIDGE} fill="none" stroke="#7d4a31" strokeWidth={2} />
      <rect x={318} y={SADDLE - 5} width={164} height={9} rx={4} fill="#f7eed9" />
    </svg>
  );
}

interface LiveGuitarSvgProps {
  svgRef: RefObject<SVGSVGElement | null>;
  wheelRef: RefObject<SVGGElement | null>;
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
  svgRef,
  wheelRef,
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

    return {
      ticks,
      gauge,
      baseStrings,
      arcMain: needleArc(NR, -50, 50),
      arcOk: needleArc(NR - 4, -OK, OK),
    };
  }, []);

  // Avoid unused import warning for NA in case of future tweaks
  void NA;

  return (
    <svg ref={svgRef} id="live" viewBox="30 0 740 1270" role="group" aria-label="Stimmanzeige">
      <defs>
        <linearGradient id="pearl" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset=".55" stopColor="#eadfc8" />
          <stop offset="1" stopColor="#c9b994" />
        </linearGradient>
        <radialGradient id="dark" cx=".5" cy=".42" r=".62">
          <stop offset="0" stopColor="#2d1b11" />
          <stop offset="1" stopColor="#0b0604" />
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
          <rect width="800" height="1270" fill="url(#fade)" />
        </mask>
      </defs>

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
              stroke={i < 4 ? '#c99a5b' : '#e9e6df'}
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
              fill="#cfc8b8"
            />
            <rect
              x={Math.min(x + s * 46, x + s * 56)}
              y={y - 13}
              width={10}
              height={26}
              rx={4}
              fill="#a39a86"
            />
            <path
              className="btn"
              d={`M${bx - s * 36} ${y - 14}C${bx - s * 20} ${y - 34} ${bx + s * 44} ${y - 38} ${bx + s * 44} ${y}C${bx + s * 44} ${y + 38} ${bx - s * 20} ${y + 34} ${bx - s * 36} ${y + 14}Z`}
            />
            <text x={bx + s * 5} y={y + 12} />
            <circle className="post" cx={x} cy={y} r={13} />
            <path className="tick" d={`M${x - 6} ${y}l4.5 5l8 -9.5`} />
          </g>
        );
      })}

      {PEGS.map((_, i) => (
        <g key={i}>
          <circle cx={sadX(i)} cy={946} r={7.5} fill="#f7eed9" stroke="#1d0d07" strokeWidth={2} />
          <circle cx={sadX(i)} cy={946} r={2.4} fill="#2f8f93" />
        </g>
      ))}

      <circle cx={CX} cy={CY} r={203} fill="#241510" />
      <circle cx={CX} cy={CY} r={158} fill="url(#dark)" stroke="#e0b96f" strokeWidth={3} />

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

      <text ref={noteRef} id="note" x={CX} y={CY + 111} fontSize={76} fontWeight={600} fill="#fff6dc">
        <tspan ref={noteMainRef} />
        <tspan ref={noteOctRef} fontSize={30} dy={6} />
      </text>
      <text ref={hzRef} id="hz" x={CX} y={CY + 139} fontSize={23} fill="#d9cbb0" />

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
              <text x={x} y={1018} fontSize={19} fill="#ecdfc4">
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
      <text ref={tipRef} id="tip" x={CX} y={1107} fontSize={42} fontWeight={600} fill="#3a1706" />
      <text ref={avgTRef} id="avgT" x={CX} y={1150} fontSize={29} fill="#3a1706" />
    </svg>
  );
}
