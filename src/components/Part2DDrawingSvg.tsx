import React from 'react';

export type OrthoViewType = 'front' | 'top' | 'side';

interface Part2DDrawingSvgProps {
  componentId: string;
  view: OrthoViewType;
  showDimensions: boolean;
  showCenterlines: boolean;
}

const SOLID = '#0f172a';
const HIDDEN = '#64748b';
const CENTER = '#dc2626';
const DIM = '#0369a1';
const SECTION_HATCH = '#94a3b8';

const DimH: React.FC<{
  x1: number;
  x2: number;
  y: number;
  anchorY1?: number;
  anchorY2?: number;
  label: string;
  show: boolean;
}> = ({ x1, x2, y, anchorY1, anchorY2, label, show }) => {
  if (!show) return null;
  const dir = x2 >= x1 ? 1 : -1;
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const midX = (minX + maxX) / 2;
  return (
    <g stroke={DIM} fill={DIM} strokeWidth="0.9">
      {anchorY1 !== undefined && (
        <line x1={x1} y1={anchorY1} x2={x1} y2={y + (y > anchorY1 ? 4 : -4)} strokeOpacity="0.55" />
      )}
      {anchorY2 !== undefined && (
        <line x1={x2} y1={anchorY2} x2={x2} y2={y + (y > anchorY2 ? 4 : -4)} strokeOpacity="0.55" />
      )}
      <line x1={minX} y1={y} x2={maxX} y2={y} />
      <polygon points={`${minX},${y} ${minX + 5},${y - 2.2} ${minX + 5},${y + 2.2}`} />
      <polygon points={`${maxX},${y} ${maxX - 5},${y - 2.2} ${maxX - 5},${y + 2.2}`} />
      <rect
        x={midX - label.length * 3.1 - 3}
        y={y - 7}
        width={label.length * 6.2 + 6}
        height={13}
        fill="#ffffff"
        stroke="none"
      />
      <text
        x={midX}
        y={y + 3}
        fontSize="9"
        fontFamily='"IBM Plex Mono", monospace'
        fontWeight="600"
        textAnchor="middle"
        stroke="none"
        data-dir={dir}
      >
        {label}
      </text>
    </g>
  );
};

const DimV: React.FC<{
  x: number;
  y1: number;
  y2: number;
  anchorX1?: number;
  anchorX2?: number;
  label: string;
  show: boolean;
}> = ({ x, y1, y2, anchorX1, anchorX2, label, show }) => {
  if (!show) return null;
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  const midY = (minY + maxY) / 2;
  return (
    <g stroke={DIM} fill={DIM} strokeWidth="0.9">
      {anchorX1 !== undefined && (
        <line x1={anchorX1} y1={y1} x2={x + (x > anchorX1 ? 4 : -4)} y2={y1} strokeOpacity="0.55" />
      )}
      {anchorX2 !== undefined && (
        <line x1={anchorX2} y1={y2} x2={x + (x > anchorX2 ? 4 : -4)} y2={y2} strokeOpacity="0.55" />
      )}
      <line x1={x} y1={minY} x2={x} y2={maxY} />
      <polygon points={`${x},${minY} ${x - 2.2},${minY + 5} ${x + 2.2},${minY + 5}`} />
      <polygon points={`${x},${maxY} ${x - 2.2},${maxY - 5} ${x + 2.2},${maxY - 5}`} />
      <rect
        x={x - label.length * 3.1 - 3}
        y={midY - 6.5}
        width={label.length * 6.2 + 6}
        height={13}
        fill="#ffffff"
        stroke="none"
      />
      <text
        x={x}
        y={midY + 3}
        fontSize="9"
        fontFamily='"IBM Plex Mono", monospace'
        fontWeight="600"
        textAnchor="middle"
        stroke="none"
      >
        {label}
      </text>
    </g>
  );
};

const CenterAxis: React.FC<{
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  show: boolean;
}> = ({ x1, y1, x2, y2, show }) =>
  show ? (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke={CENTER}
      strokeWidth="0.8"
      strokeDasharray="10 3 2 3"
      strokeOpacity="0.8"
    />
  ) : null;

export const Part2DDrawingSvg: React.FC<Part2DDrawingSvgProps> = ({
  componentId,
  view,
  showDimensions,
  showCenterlines,
}) => {
  const renderPartGeometry = () => {
    switch (componentId) {
      // 1A. SEC 11/12: FORWARD COCKPIT, FLOOR DECK & NOSE BAY
      case 'fuselage_fwd_cockpit': {
        if (view === 'front') {
          return (
            <g>
              <CenterAxis x1={180} y1={18} x2={180} y2={205} show={showCenterlines} />
              <CenterAxis x1={95} y1={112} x2={265} y2={112} show={showCenterlines} />
              <circle cx={180} cy={112} r={62} fill="none" stroke={SOLID} strokeWidth="1.8" />
              <circle cx={180} cy={112} r={46} fill="none" stroke={HIDDEN} strokeWidth="1.0" strokeDasharray="4 3" />
              <line x1={122} y1={122} x2={238} y2={122} stroke={SOLID} strokeWidth="1.5" />
              <path d="M 148 90 Q 180 76 212 90 L 204 102 Q 180 94 156 102 Z" fill="none" stroke={SOLID} strokeWidth="1.2" />
              <DimH x1={118} x2={242} y={194} anchorY1={112} anchorY2={112} label="Ø 110 mm (Sec 11/12)" show={showDimensions} />
            </g>
          );
        }
        if (view === 'top') {
          return (
            <g>
              <CenterAxis x1={30} y1={112} x2={330} y2={112} show={showCenterlines} />
              <path d="M 65 112 Q 95 68 215 62 L 295 62 L 295 162 L 215 162 Q 95 156 65 112 Z" fill="none" stroke={SOLID} strokeWidth="1.8" />
              <line x1={215} y1={62} x2={215} y2={162} stroke={HIDDEN} strokeWidth="0.9" strokeDasharray="3 2" />
              <line x1={255} y1={62} x2={255} y2={162} stroke={HIDDEN} strokeWidth="0.9" strokeDasharray="3 2" />
              <DimH x1={65} x2={295} y={188} anchorY1={112} anchorY2={162} label="150 mm (Sec 11/12)" show={showDimensions} />
              <DimV x={320} y1={62} y2={162} anchorX1={295} anchorX2={295} label="110" show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            <CenterAxis x1={30} y1={112} x2={330} y2={112} show={showCenterlines} />
            <path d="M 62 126 Q 92 66 205 62 L 295 62 L 295 162 L 195 162 Q 90 158 62 126 Z" fill="none" stroke={SOLID} strokeWidth="1.8" />
            <path d="M 105 94 L 146 74 L 164 94 Z" fill="none" stroke={SOLID} strokeWidth="1.3" />
            <rect x={235} y={84} width={28} height={58} rx={4} fill="none" stroke={SOLID} strokeWidth="1.2" />
            <line x1={115} y1={124} x2={295} y2={124} stroke={HIDDEN} strokeWidth="1.1" strokeDasharray="5 3" />
            <DimH x1={62} x2={295} y={188} anchorY1={126} anchorY2={162} label="150 mm Cockpit & FC Bay" show={showDimensions} />
            <DimV x={320} y1={62} y2={162} anchorX1={295} anchorX2={295} label="110" show={showDimensions} />
          </g>
        );
      }

      // 1B. SEC 13/14 & 15 & 16/17: FUSELAGE CABIN BARREL SECTIONS
      case 'fuselage_fwd_cabin':
      case 'fuselage_center_box':
      case 'fuselage_aft_cabin': {
        const isCenter = componentId === 'fuselage_center_box';
        const isAft = componentId === 'fuselage_aft_cabin';
        const lenLabel = isCenter
          ? '211 mm (Sec 15 Wing Box)'
          : isAft
          ? '256 mm (Sec 16/17 Aft)'
          : '189 mm (Sec 13/14 Fwd)';

        if (view === 'front') {
          return (
            <g>
              <CenterAxis x1={180} y1={18} x2={180} y2={205} show={showCenterlines} />
              <CenterAxis x1={95} y1={112} x2={265} y2={112} show={showCenterlines} />
              <circle cx={180} cy={112} r={62} fill="none" stroke={SOLID} strokeWidth="1.8" />
              <circle cx={180} cy={112} r={56} fill="none" stroke={HIDDEN} strokeWidth="0.9" strokeDasharray="4 3" />
              <line x1={122} y1={124} x2={238} y2={124} stroke={SOLID} strokeWidth="1.6" />
              {isCenter && (
                <rect x={136} y={144} width={88} height={14} fill="none" stroke={SOLID} strokeWidth="1.4" />
              )}
              <DimH x1={118} x2={242} y={194} anchorY1={112} anchorY2={112} label="Ø 110 mm Barrel" show={showDimensions} />
              <DimV x={268} y1={50} y2={174} anchorX1={180} anchorX2={180} label="110" show={showDimensions} />
            </g>
          );
        }
        if (view === 'top') {
          return (
            <g>
              <CenterAxis x1={25} y1={112} x2={335} y2={112} show={showCenterlines} />
              <polygon
                points={isAft ? '55,66 305,80 305,144 55,158' : '55,66 305,66 305,158 55,158'}
                fill="none"
                stroke={SOLID}
                strokeWidth="1.8"
              />
              {[105, 155, 205, 255].map((x) => (
                <line key={x} x1={x} y1={68} x2={x} y2={156} stroke={HIDDEN} strokeWidth="0.8" strokeDasharray="3 2" />
              ))}
              {isCenter && (
                <rect x={125} y={84} width={110} height={56} fill="none" stroke={HIDDEN} strokeWidth="1.2" strokeDasharray="4 3" />
              )}
              <DimH x1={55} x2={305} y={186} anchorY1={158} anchorY2={isAft ? 144 : 158} label={lenLabel} show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            <CenterAxis x1={25} y1={112} x2={335} y2={112} show={showCenterlines} />
            <polygon
              points={isAft ? '55,66 305,80 305,144 55,158' : '55,66 305,66 305,158 55,158'}
              fill="none"
              stroke={SOLID}
              strokeWidth="1.8"
            />
            <line x1={55} y1={122} x2={305} y2={122} stroke={HIDDEN} strokeWidth="1.1" strokeDasharray="5 3" />
            {Array.from({ length: 10 }).map((_, i) => (
              <rect key={i} x={72 + i * 22} y={92} width={8} height={11} rx={2} fill="none" stroke={SOLID} strokeWidth="0.9" />
            ))}
            <DimH x1={55} x2={305} y={186} anchorY1={158} anchorY2={isAft ? 144 : 158} label={lenLabel} show={showDimensions} />
            <DimV x={324} y1={66} y2={158} anchorX1={55} anchorX2={55} label="110" show={showDimensions} />
          </g>
        );
      }

      // 1C. SEC 15-BLY: BELLY FAIRINGS SKINS & BOTTOM ACCESS PANELS
      case 'belly_fairings': {
        if (view === 'front') {
          return (
            <g>
              <CenterAxis x1={180} y1={24} x2={180} y2={198} show={showCenterlines} />
              <path d="M 78 96 Q 110 158 180 162 Q 250 158 282 96 L 245 96 Q 225 135 180 138 Q 135 135 115 96 Z" fill="none" stroke={SOLID} strokeWidth="1.8" />
              <rect x={135} y={138} width={90} height={24} fill="none" stroke={HIDDEN} strokeWidth="1" strokeDasharray="3 2" />
              <DimH x1={78} x2={282} y={188} anchorY1={96} anchorY2={96} label="90 mm Width" show={showDimensions} />
              <DimV x={306} y1={96} y2={162} anchorX1={282} anchorX2={180} label="26" show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            <CenterAxis x1={25} y1={112} x2={335} y2={112} show={showCenterlines} />
            <path d="M 55 100 Q 95 76 180 76 Q 265 76 305 100 L 305 124 Q 265 148 180 148 Q 95 148 55 124 Z" fill="none" stroke={SOLID} strokeWidth="1.8" />
            <rect x={95} y={96} width={170} height={32} fill="none" stroke={HIDDEN} strokeWidth="1.1" strokeDasharray="4 3" />
            <DimH x1={55} x2={305} y={182} anchorY1={124} anchorY2={124} label="278 mm (EPO + Aramid Skid)" show={showDimensions} />
            <DimV x={326} y1={76} y2={148} anchorX1={180} anchorX2={180} label="90" show={showDimensions} />
          </g>
        );
      }

      // 1D. SEC 18/19: TAIL CONE & STABILIZER MOUNTING FRAME
      case 'fuselage_tail_cone': {
        if (view === 'front') {
          return (
            <g>
              <CenterAxis x1={180} y1={20} x2={180} y2={200} show={showCenterlines} />
              <CenterAxis x1={90} y1={112} x2={270} y2={112} show={showCenterlines} />
              <circle cx={180} cy={112} r={58} fill="none" stroke={SOLID} strokeWidth="1.8" />
              <circle cx={180} cy={112} r={44} fill="none" stroke={HIDDEN} strokeWidth="1.1" strokeDasharray="4 3" />
              <circle cx={180} cy={112} r={12} fill="none" stroke={SOLID} strokeWidth="1.5" />
              <DimH x1={122} x2={238} y={190} anchorY1={112} anchorY2={112} label="Ø 89→10 mm" show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            <CenterAxis x1={25} y1={112} x2={335} y2={112} show={showCenterlines} />
            <path d="M 65 62 L 280 100 L 315 104 L 315 120 L 280 124 L 65 162 Z" fill="none" stroke={SOLID} strokeWidth="1.8" />
            <path d="M 65 62 Q 86 112 65 162" fill="none" stroke={HIDDEN} strokeWidth="1.3" strokeDasharray="4 3" />
            <line x1={280} y1={100} x2={280} y2={124} stroke={SOLID} strokeWidth="1.5" />
            <DimH x1={65} x2={315} y={188} anchorY1={162} anchorY2={120} label="181 mm (Sec 18/19 Tail Cone)" show={showDimensions} />
            <DimV x={38} y1={62} y2={162} anchorX1={65} anchorX2={65} label="89" show={showDimensions} />
          </g>
        );
      }

      // 2. NOSE RADOME
      case 'nose_radome': {
        if (view === 'front') {
          return (
            <g>
              <CenterAxis x1={180} y1={22} x2={180} y2={200} show={showCenterlines} />
              <CenterAxis x1={90} y1={112} x2={270} y2={112} show={showCenterlines} />
              <circle cx={180} cy={112} r={58} fill="none" stroke={SOLID} strokeWidth="1.8" />
              <circle cx={180} cy={112} r={34} fill="none" stroke={HIDDEN} strokeWidth="1.1" strokeDasharray="4 3" />
              <circle cx={180} cy={112} r={6} fill="none" stroke={SOLID} strokeWidth="1.2" />
              <DimH x1={122} x2={238} y={190} anchorY1={112} anchorY2={112} label="Ø 51 mm" show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            <CenterAxis x1={35} y1={112} x2={325} y2={112} show={showCenterlines} />
            <path d="M 75 112 Q 115 58 265 54 L 265 170 Q 115 166 75 112 Z" fill="none" stroke={SOLID} strokeWidth="1.8" />
            <path d="M 225 76 Q 210 112 225 148" fill="none" stroke={HIDDEN} strokeWidth="1.3" strokeDasharray="4 3" />
            <line x1={265} y1={54} x2={265} y2={170} stroke={SOLID} strokeWidth="2.2" />
            <DimH x1={75} x2={265} y={192} anchorY1={112} anchorY2={170} label="68 mm" show={showDimensions} />
            <DimV x={295} y1={54} y2={170} anchorX1={265} anchorX2={265} label="Ø 51" show={showDimensions} />
          </g>
        );
      }

      // 3. 3S 1800 mAh LiPo FLIGHT BATTERY BAY
      case 'battery_bay': {
        if (view === 'front') {
          return (
            <g>
              <CenterAxis x1={180} y1={24} x2={180} y2={195} show={showCenterlines} />
              <rect x={88} y={128} width={184} height={14} fill="none" stroke={SOLID} strokeWidth="1.8" />
              <rect x={98} y={76} width={74} height={50} fill="none" stroke={SOLID} strokeWidth="1.6" />
              <rect x={188} y={76} width={74} height={50} fill="none" stroke={SOLID} strokeWidth="1.6" />
              <rect x={106} y={66} width={58} height={10} fill="none" stroke={HIDDEN} strokeWidth="1" strokeDasharray="3 2" />
              <rect x={196} y={66} width={58} height={10} fill="none" stroke={HIDDEN} strokeWidth="1" strokeDasharray="3 2" />
              <DimH x1={88} x2={272} y={172} anchorY1={142} anchorY2={142} label="34 mm" show={showDimensions} />
              <DimV x={298} y1={66} y2={142} anchorX1={254} anchorX2={272} label="23" show={showDimensions} />
            </g>
          );
        }
        if (view === 'top') {
          return (
            <g>
              <CenterAxis x1={25} y1={112} x2={335} y2={112} show={showCenterlines} />
              <rect x={44} y={60} width={272} height={104} fill="none" stroke={SOLID} strokeWidth="1.8" />
              {Array.from({ length: 12 }).map((_, i) => (
                <g key={i}>
                  <rect x={52 + i * 21.5} y={68} width={17} height={38} fill="none" stroke={SOLID} strokeWidth="1.0" />
                  <rect x={52 + i * 21.5} y={118} width={17} height={38} fill="none" stroke={SOLID} strokeWidth="1.0" />
                </g>
              ))}
              <DimH x1={44} x2={316} y={188} anchorY1={164} anchorY2={164} label="103 mm (3S 1800 mAh LiPo)" show={showDimensions} />
              <DimV x={334} y1={60} y2={164} anchorX1={316} anchorX2={316} label="34" show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            <CenterAxis x1={25} y1={112} x2={335} y2={112} show={showCenterlines} />
            <rect x={44} y={128} width={272} height={12} fill="none" stroke={SOLID} strokeWidth="1.8" />
            {Array.from({ length: 12 }).map((_, i) => (
              <rect key={i} x={52 + i * 21.5} y={84} width={17} height={44} fill="none" stroke={SOLID} strokeWidth="1.1" />
            ))}
            <DimH x1={44} x2={316} y={172} anchorY1={140} anchorY2={140} label="103 mm" show={showDimensions} />
            <DimV x={28} y1={84} y2={140} anchorX1={44} anchorX2={44} label="23" show={showDimensions} />
          </g>
        );
      }

      // 4. XT60 POWER HARNESS & DUAL ESC BUS
      case 'cryo_bus': {
        if (view === 'top') {
          return (
            <g>
              <CenterAxis x1={180} y1={24} x2={180} y2={195} show={showCenterlines} />
              <path d="M 170 60 L 155 95 L 60 112 L 60 132 L 158 112 L 172 75" fill="none" stroke={SOLID} strokeWidth="1.8" />
              <path d="M 190 60 L 205 95 L 300 112 L 300 132 L 202 112 L 188 75" fill="none" stroke={SOLID} strokeWidth="1.8" />
              <DimH x1={60} x2={300} y={174} anchorY1={132} anchorY2={132} label="328 mm Span" show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            <CenterAxis x1={180} y1={24} x2={180} y2={195} show={showCenterlines} />
            <path d="M 55 128 L 110 92 L 165 118 L 195 118 L 250 92 L 305 128" fill="none" stroke={SOLID} strokeWidth="4.5" />
            <path d="M 55 128 L 110 92 L 165 118 L 195 118 L 250 92 L 305 128" fill="none" stroke="#ffffff" strokeWidth="1.6" />
            <DimH x1={55} x2={305} y={174} anchorY1={128} anchorY2={128} label="328 mm · 16 AWG XT60 Bus" show={showDimensions} />
          </g>
        );
      }

      // 5. MAIN WINGS (LEFT / RIGHT)
      case 'wing_left':
      case 'wing_right': {
        const isRight = componentId === 'wing_right';
        if (view === 'front') {
          return (
            <g transform={isRight ? 'translate(360,0) scale(-1,1)' : ''}>
              <CenterAxis x1={25} y1={132} x2={335} y2={132} show={showCenterlines} />
              <path d="M 295 130 L 58 92 L 58 102 L 295 144 Z" fill="none" stroke={SOLID} strokeWidth="1.8" />
              <line x1={198} y1={115} x2={198} y2={140} stroke={HIDDEN} strokeWidth="1.2" strokeDasharray="3 2" />
              <DimH x1={58} x2={295} y={176} anchorY1={102} anchorY2={144} label="497 mm Half-Span" show={showDimensions} />
              <DimV x={320} y1={92} y2={144} anchorX1={58} anchorX2={295} label="5.0° Dihedral" show={showDimensions} />
            </g>
          );
        }
        if (view === 'top') {
          return (
            <g transform={isRight ? 'translate(360,0) scale(-1,1)' : ''}>
              <CenterAxis x1={30} y1={112} x2={330} y2={112} show={showCenterlines} />
              <path d="M 295 58 L 58 118 L 58 144 L 295 162 Z" fill="none" stroke={SOLID} strokeWidth="1.8" />
              <line x1={295} y1={78} x2={58} y2={125} stroke={HIDDEN} strokeWidth="1" strokeDasharray="5 3" />
              <line x1={295} y1={136} x2={58} y2={138} stroke={HIDDEN} strokeWidth="1" strokeDasharray="5 3" />
              {[0.2, 0.4, 0.6, 0.8].map((t) => {
                const x = 295 - t * 237;
                const y1 = 58 + t * 60;
                const y2 = 162 - t * 18;
                return <line key={t} x1={x} y1={y1} x2={x} y2={y2} stroke={HIDDEN} strokeWidth="0.7" strokeDasharray="3 2" />;
              })}
              <DimH x1={58} x2={295} y={188} anchorY1={144} anchorY2={162} label="497 mm · 25° Sweep" show={showDimensions} />
              <DimV x={326} y1={58} y2={162} anchorX1={295} anchorX2={295} label="150" show={showDimensions} />
            </g>
          );
        }
        // Side / Supercritical Airfoil Section
        return (
          <g>
            <CenterAxis x1={25} y1={112} x2={335} y2={112} show={showCenterlines} />
            <path
              d="M 52 114 C 52 84 125 76 215 92 C 265 101 302 108 318 114 C 270 124 195 130 125 128 C 78 127 52 124 52 114 Z"
              fill="none"
              stroke={SOLID}
              strokeWidth="1.9"
            />
            <line x1={112} y1={84} x2={112} y2={128} stroke={SECTION_HATCH} strokeWidth="1.4" />
            <line x1={212} y1={92} x2={212} y2={126} stroke={SECTION_HATCH} strokeWidth="1.4" />
            <DimH x1={52} x2={318} y={172} anchorY1={114} anchorY2={114} label="116 mm MAC (1:36 RC)" show={showDimensions} />
            <DimV x={28} y1={82} y2={130} anchorX1={125} anchorX2={125} label="13.5% t/c" show={showDimensions} />
          </g>
        );
      }

      // 6. FOWLER FLAPS
      case 'flap_left':
      case 'flap_right': {
        const isRight = componentId === 'flap_right';
        if (view === 'top') {
          return (
            <g transform={isRight ? 'translate(360,0) scale(-1,1)' : ''}>
              <path d="M 295 82 L 65 108 L 65 132 L 295 122 Z" fill="none" stroke={SOLID} strokeWidth="1.8" />
              {[105, 175, 245].map((x) => (
                <rect key={x} x={x} y={102} width={8} height={32} fill="none" stroke={HIDDEN} strokeWidth="1" strokeDasharray="3 2" />
              ))}
              <DimH x1={65} x2={295} y={172} anchorY1={132} anchorY2={122} label="267 mm Span" show={showDimensions} />
            </g>
          );
        }
        if (view === 'front') {
          return (
            <g transform={isRight ? 'translate(360,0) scale(-1,1)' : ''}>
              <CenterAxis x1={35} y1={118} x2={325} y2={118} show={showCenterlines} />
              <path d="M 295 118 L 65 92 L 65 102 L 295 128 Z" fill="none" stroke={SOLID} strokeWidth="1.8" />
              <DimH x1={65} x2={295} y={168} anchorY1={102} anchorY2={128} label="267 mm" show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            <CenterAxis x1={35} y1={112} x2={325} y2={112} show={showCenterlines} />
            <path d="M 65 112 C 95 90 195 95 295 116 C 210 124 125 124 65 112 Z" fill="none" stroke={SOLID} strokeWidth="1.8" />
            <path d="M 85 132 C 135 122 225 135 288 164 C 215 156 135 145 85 132 Z" fill="none" stroke={HIDDEN} strokeWidth="1.1" strokeDasharray="4 3" />
            <DimH x1={65} x2={295} y={188} anchorY1={112} anchorY2={116} label="24 mm Chord · 0°–40° Travel" show={showDimensions} />
          </g>
        );
      }

      // 7. LEADING EDGE SLATS
      case 'slats': {
        if (view === 'top') {
          return (
            <g>
              <CenterAxis x1={180} y1={24} x2={180} y2={195} show={showCenterlines} />
              <path d="M 162 84 L 42 126 L 48 138 L 166 98 Z" fill="none" stroke={SOLID} strokeWidth="1.8" />
              <path d="M 198 84 L 318 126 L 312 138 L 194 98 Z" fill="none" stroke={SOLID} strokeWidth="1.8" />
              <DimH x1={42} x2={318} y={178} anchorY1={138} anchorY2={138} label="394 mm Span/Wing" show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            <CenterAxis x1={40} y1={112} x2={320} y2={112} show={showCenterlines} />
            <path d="M 75 128 C 85 88 155 76 238 82 L 220 102 C 155 100 112 114 95 136 Z" fill="none" stroke={SOLID} strokeWidth="1.8" />
            <DimH x1={75} x2={238} y={176} anchorY1={128} anchorY2={82} label="12 mm Chord · 0°–27° Droop" show={showDimensions} />
          </g>
        );
      }

      // 8. AILERONS / SPOILERS / ELEVATORS / RUDDER
      case 'aileron_left':
      case 'aileron_right':
      case 'spoilers':
      case 'elevators':
      case 'rudder': {
        const isVertical = componentId === 'rudder';
        const labelLen =
          componentId === 'rudder'
            ? '142 mm Height'
            : componentId === 'elevators'
            ? '150 mm (Each)'
            : componentId === 'spoilers'
            ? '5 Panels/Wing × 18 mm'
            : '89 mm × 16 mm';

        if (view === 'front' && isVertical) {
          return (
            <g>
              <CenterAxis x1={180} y1={22} x2={180} y2={198} show={showCenterlines} />
              <polygon points="172,175 174,42 186,42 188,175" fill="none" stroke={SOLID} strokeWidth="1.8" />
              <DimV x={235} y1={42} y2={175} anchorX1={186} anchorX2={188} label="142" show={showDimensions} />
            </g>
          );
        }
        if (view === 'top') {
          return (
            <g>
              <CenterAxis x1={30} y1={112} x2={330} y2={112} show={showCenterlines} />
              <rect x={58} y={88} width={244} height={48} fill="none" stroke={SOLID} strokeWidth="1.8" />
              {[95, 152, 208, 265].map((x) => (
                <line key={x} x1={x} y1={88} x2={x} y2={136} stroke={HIDDEN} strokeWidth="0.9" strokeDasharray="3 2" />
              ))}
              <DimH x1={58} x2={302} y={176} anchorY1={136} anchorY2={136} label={labelLen} show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            <CenterAxis x1={35} y1={112} x2={325} y2={112} show={showCenterlines} />
            <polygon points="82,98 282,110 282,114 82,126" fill="none" stroke={SOLID} strokeWidth="1.8" />
            <polygon points="82,112 272,72 274,76" fill="none" stroke={HIDDEN} strokeWidth="1" strokeDasharray="4 3" />
            <polygon points="82,112 272,152 274,148" fill="none" stroke={HIDDEN} strokeWidth="1" strokeDasharray="4 3" />
            <DimH x1={82} x2={282} y={182} anchorY1={126} anchorY2={114} label={isVertical ? '32 mm · ±25°' : '±20° / ±25° Travel'} show={showDimensions} />
          </g>
        );
      }

      // 9. SHARKLETS / VERTICAL STABILIZER / HORIZONTAL STABILIZER
      case 'sharklets':
      case 'v_stabilizer': {
        const isFin = componentId === 'v_stabilizer';
        if (view === 'front') {
          return (
            <g>
              <CenterAxis x1={180} y1={24} x2={180} y2={198} show={showCenterlines} />
              <polygon
                points={isFin ? '170,180 175,40 185,40 190,180' : '165,175 186,44 196,44 176,175'}
                fill="none"
                stroke={SOLID}
                strokeWidth="1.8"
              />
              <DimV x={238} y1={40} y2={180} anchorX1={185} anchorX2={190} label={isFin ? '163' : '67'} show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            <CenterAxis x1={180} y1={24} x2={180} y2={198} show={showCenterlines} />
            <polygon points="90,175 235,175 270,46 198,46" fill="none" stroke={SOLID} strokeWidth="1.8" />
            <line x1={130} y1={175} x2={215} y2={46} stroke={HIDDEN} strokeWidth="1" strokeDasharray="4 3" />
            <line x1={198} y1={175} x2={250} y2={46} stroke={HIDDEN} strokeWidth="1" strokeDasharray="4 3" />
            <DimH x1={90} x2={235} y={194} anchorY1={175} anchorY2={175} label={isFin ? '106 mm Root' : '31 mm Chord'} show={showDimensions} />
            <DimV x={295} y1={46} y2={175} anchorX1={270} anchorX2={235} label={isFin ? '163' : '67'} show={showDimensions} />
          </g>
        );
      }

      case 'h_stabilizer': {
        if (view === 'top') {
          return (
            <g>
              <CenterAxis x1={180} y1={24} x2={180} y2={198} show={showCenterlines} />
              <polygon points="180,74 52,118 52,140 180,126 308,140 308,118" fill="none" stroke={SOLID} strokeWidth="1.8" />
              <DimH x1={52} x2={308} y={176} anchorY1={140} anchorY2={140} label="346 mm Span" show={showDimensions} />
              <DimV x={332} y1={74} y2={126} anchorX1={180} anchorX2={180} label="64" show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            <CenterAxis x1={30} y1={115} x2={330} y2={115} show={showCenterlines} />
            <polygon points="55,115 180,122 305,115 305,108 180,112 55,108" fill="none" stroke={SOLID} strokeWidth="1.8" />
            <DimH x1={55} x2={305} y={172} anchorY1={115} anchorY2={115} label="346 mm · Inverted Camber" show={showDimensions} />
          </g>
        );
      }

      // 10. 40 mm EDF NACELLE & PYLON
      case 'nacelle_left':
      case 'nacelle_right': {
        if (view === 'front') {
          return (
            <g>
              <CenterAxis x1={180} y1={22} x2={180} y2={202} show={showCenterlines} />
              <CenterAxis x1={90} y1={122} x2={270} y2={122} show={showCenterlines} />
              <rect x={166} y={42} width={28} height={34} fill="none" stroke={SOLID} strokeWidth="1.6" />
              <circle cx={180} cy={122} r={54} fill="none" stroke={SOLID} strokeWidth="1.8" />
              <circle cx={180} cy={122} r={46} fill="none" stroke={SOLID} strokeWidth="1.3" />
              <circle cx={180} cy={122} r={32} fill="none" stroke={HIDDEN} strokeWidth="0.9" strokeDasharray="4 3" />
              <DimH x1={126} x2={234} y={194} anchorY1={122} anchorY2={122} label="Ø 60 mm" show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            <CenterAxis x1={25} y1={128} x2={335} y2={128} show={showCenterlines} />
            <polygon points="150,56 275,56 250,90 138,90" fill="none" stroke={SOLID} strokeWidth="1.6" />
            <path d="M 78 90 Q 64 128 78 166 L 260 156 L 260 100 Z" fill="none" stroke={SOLID} strokeWidth="1.8" />
            <line x1={108} y1={90} x2={108} y2={166} stroke={HIDDEN} strokeWidth="1" strokeDasharray="4 3" />
            <DimH x1={70} x2={260} y={190} anchorY1={128} anchorY2={156} label="124 mm Length" show={showDimensions} />
            <DimV x={302} y1={90} y2={166} anchorX1={78} anchorX2={78} label="Ø 60" show={showDimensions} />
          </g>
        );
      }

      // 11. 40 mm BRUSHLESS INRUNNER MOTOR & 25 A ESC CORE
      case 'engine_core_left':
      case 'engine_core_right': {
        if (view === 'front') {
          return (
            <g>
              <CenterAxis x1={180} y1={24} x2={180} y2={198} show={showCenterlines} />
              <CenterAxis x1={90} y1={112} x2={270} y2={112} show={showCenterlines} />
              <circle cx={180} cy={112} r={52} fill="none" stroke={SOLID} strokeWidth="1.8" />
              <circle cx={180} cy={112} r={34} fill="none" stroke={SOLID} strokeWidth="1.2" />
              <circle cx={180} cy={112} r={14} fill="none" stroke={SOLID} strokeWidth="1.4" />
              <DimH x1={128} x2={232} y={188} anchorY1={112} anchorY2={112} label="Ø 31 mm Motor Core" show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            <CenterAxis x1={25} y1={112} x2={335} y2={112} show={showCenterlines} />
            {/* Main shaft */}
            <rect x={60} y={104} width={215} height={16} fill="none" stroke={SOLID} strokeWidth="1.4" />
            {/* Impeller / stator stages */}
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <rect
                key={i}
                x={70 + i * 16}
                y={72 + i * 2}
                width={10}
                height={80 - i * 4}
                fill="none"
                stroke={SOLID}
                strokeWidth="1.3"
              />
            ))}
            {/* Brushless Inrunner Can */}
            <rect x={168} y={78} width={44} height={68} rx={4} fill="none" stroke={SOLID} strokeWidth="1.8" />
            {/* Stator vanes / cooling fins */}
            {[0, 1, 2].map((i) => (
              <rect
                key={i}
                x={218 + i * 16}
                y={78 - i * 3}
                width={10}
                height={68 + i * 6}
                fill="none"
                stroke={SOLID}
                strokeWidth="1.3"
              />
            ))}
            {/* Convergent Exhaust Duct & Cone */}
            <polygon points="266,72 302,86 302,138 266,152" fill="none" stroke={SOLID} strokeWidth="1.8" />
            <polygon points="282,98 318,112 282,126" fill="none" stroke={SOLID} strokeWidth="1.4" />
            <DimH x1={60} x2={318} y={182} anchorY1={120} anchorY2={112} label="88 mm Brushless EDF & 25 A ESC" show={showDimensions} />
            <DimV x={32} y1={72} y2={152} anchorX1={70} anchorX2={70} label="Ø 31" show={showDimensions} />
          </g>
        );
      }

      // 12. 40 mm 11-BLADE BALANCED EDF ROTOR
      case 'fan_left':
      case 'fan_right': {
        if (view === 'front') {
          return (
            <g>
              <CenterAxis x1={180} y1={18} x2={180} y2={205} show={showCenterlines} />
              <CenterAxis x1={85} y1={112} x2={275} y2={112} show={showCenterlines} />
              <circle cx={180} cy={112} r={66} fill="none" stroke={HIDDEN} strokeWidth="1" strokeDasharray="4 3" />
              <circle cx={180} cy={112} r={20} fill="none" stroke={SOLID} strokeWidth="1.8" />
              <circle cx={180} cy={112} r={8} fill="none" stroke={SOLID} strokeWidth="1.2" />
              {Array.from({ length: 11 }).map((_, i) => {
                const deg = (i * 360) / 11;
                return (
                  <g key={i} transform={`rotate(${deg} 180 112)`}>
                    <path d="M 176 92 Q 170 68 175 46 L 185 46 Q 188 70 184 92 Z" fill="none" stroke={SOLID} strokeWidth="1.15" />
                  </g>
                );
              })}
              <DimH x1={114} x2={246} y={196} anchorY1={112} anchorY2={112} label="Ø 40 mm · 11 Blades" show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            <CenterAxis x1={35} y1={112} x2={325} y2={112} show={showCenterlines} />
            <path d="M 110 112 L 155 86 L 175 86 L 175 138 L 155 138 Z" fill="none" stroke={SOLID} strokeWidth="1.8" />
            <rect x={165} y={44} width={22} height={42} fill="none" stroke={SOLID} strokeWidth="1.6" />
            <rect x={165} y={138} width={22} height={42} fill="none" stroke={SOLID} strokeWidth="1.6" />
            <DimH x1={110} x2={187} y={194} anchorY1={112} anchorY2={180} label="32° Blade Pitch" show={showDimensions} />
            <DimV x={235} y1={44} y2={180} anchorX1={187} anchorX2={187} label="Ø 40" show={showDimensions} />
          </g>
        );
      }

      // 13. MICRO ELECTRIC RETRACT LANDING GEAR
      default: {
        if (view === 'front') {
          return (
            <g>
              <CenterAxis x1={180} y1={22} x2={180} y2={198} show={showCenterlines} />
              <line x1={110} y1={65} x2={110} y2={145} stroke={SOLID} strokeWidth="2.4" />
              <line x1={250} y1={65} x2={250} y2={145} stroke={SOLID} strokeWidth="2.4" />
              <rect x={92} y={135} width={14} height={36} rx={3} fill="none" stroke={SOLID} strokeWidth="1.7" />
              <rect x={114} y={135} width={14} height={36} rx={3} fill="none" stroke={SOLID} strokeWidth="1.7" />
              <rect x={232} y={135} width={14} height={36} rx={3} fill="none" stroke={SOLID} strokeWidth="1.7" />
              <rect x={254} y={135} width={14} height={36} rx={3} fill="none" stroke={SOLID} strokeWidth="1.7" />
              <DimH x1={110} x2={250} y={190} anchorY1={171} anchorY2={171} label="211 mm Main Track" show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            <CenterAxis x1={25} y1={172} x2={335} y2={172} show={showCenterlines} />
            {/* Nose gear */}
            <line x1={88} y1={72} x2={88} y2={155} stroke={SOLID} strokeWidth="2" />
            <circle cx={88} cy={155} r={16} fill="none" stroke={SOLID} strokeWidth="1.8" />
            {/* Main gear */}
            <line x1={262} y1={56} x2={262} y2={148} stroke={SOLID} strokeWidth="2.6" />
            <circle cx={262} cy={148} r={24} fill="none" stroke={SOLID} strokeWidth="1.8" />
            <circle cx={262} cy={148} r={11} fill="none" stroke={SOLID} strokeWidth="1.1" />
            <DimH x1={88} x2={262} y={192} anchorY1={171} anchorY2={172} label="351 mm Wheelbase" show={showDimensions} />
            <DimV x={306} y1={56} y2={172} anchorX1={262} anchorX2={262} label="57" show={showDimensions} />
          </g>
        );
      }
    }
  };

  return (
    <svg
      viewBox="0 0 360 220"
      className="w-full h-full select-none bg-white"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern id={`draftGrid-${view}`} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f1f5f9" strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect width="360" height="220" fill={`url(#draftGrid-${view})`} />
      {renderPartGeometry()}
    </svg>
  );
};
