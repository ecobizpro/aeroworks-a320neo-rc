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
            {/* 2.4 GHz RX + dual antennas */}
            <rect x={176} y={96} width={30} height={18} rx={2} fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.2" />
            <line x1={184} y1={96} x2={176} y2={76} stroke="#0f172a" strokeWidth="1.1" />
            <line x1={194} y1={96} x2={208} y2={78} stroke="#0f172a" strokeWidth="1.1" />
            <text x={191} y={108} fontSize="6.5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#0369a1">RX</text>
            {/* 3-Axis Gyro / FC PCB */}
            <rect x={212} y={98} width={22} height={14} rx={1.5} fill="#dcfce7" stroke="#15803d" strokeWidth="1.2" />
            <text x={223} y={108} fontSize="6" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#15803d">GYRO</text>
            {/* 5V UBEC */}
            <rect x={242} y={96} width={24} height={16} rx={2} fill="#fee2e2" stroke="#b91c1c" strokeWidth="1.2" />
            <text x={254} y={107} fontSize="5.8" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#b91c1c">UBEC</text>
            {/* Nose retract & NWS servo bay */}
            <rect x={148} y={132} width={38} height={24} rx={2} fill="#f1f5f9" stroke="#334155" strokeWidth="1.1" strokeDasharray="3 2" />
            <text x={167} y={147} fontSize="5.8" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#334155">NWS+RET</text>
            <line x1={115} y1={124} x2={295} y2={124} stroke={HIDDEN} strokeWidth="1.1" strokeDasharray="5 3" />
            <DimH x1={62} x2={295} y={188} anchorY1={126} anchorY2={162} label="150 mm · RX / Gyro / UBEC / Retract Bay" show={showDimensions} />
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
              <rect x={105} y={136} width={150} height={12} fill="#e2e8f0" stroke={SOLID} strokeWidth="1.6" />
              {/* 3 stacked LiPo pouch cells */}
              <rect x={115} y={114} width={130} height={20} rx={2} fill="#e0f2fe" stroke={SOLID} strokeWidth="1.4" />
              <rect x={115} y={92} width={130} height={20} rx={2} fill="#bae6fd" stroke={SOLID} strokeWidth="1.4" />
              <rect x={115} y={70} width={130} height={20} rx={2} fill="#7dd3fc" stroke={SOLID} strokeWidth="1.4" />
              <text x={180} y={105} fontSize="8" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#0c4a6e">3S1P LiPo (11.1V)</text>
              <DimH x1={115} x2={245} y={172} anchorY1={148} anchorY2={148} label="34 mm" show={showDimensions} />
              <DimV x={278} y1={70} y2={136} anchorX1={245} anchorX2={245} label="23" show={showDimensions} />
            </g>
          );
        }
        if (view === 'top') {
          return (
            <g>
              <CenterAxis x1={25} y1={112} x2={335} y2={112} show={showCenterlines} />
              {/* 3S LiPo Softpack */}
              <rect x={76} y={72} width={196} height={80} rx={4} fill="#e0f2fe" stroke={SOLID} strokeWidth="1.8" />
              {/* Dual Velcro straps */}
              <rect x={112} y={66} width={22} height={92} fill="#334155" fillOpacity="0.22" stroke="#334155" strokeWidth="1.1" />
              <rect x={210} y={66} width={22} height={92} fill="#334155" fillOpacity="0.22" stroke="#334155" strokeWidth="1.1" />
              {/* Kapton tape end */}
              <rect x={260} y={74} width={12} height={76} fill="#fde68a" stroke="#b45309" strokeWidth="1" />
              {/* 16 AWG Red/Black + XT60 */}
              <line x1={272} y1={96} x2={300} y2={96} stroke="#dc2626" strokeWidth="2.5" />
              <line x1={272} y1={108} x2={300} y2={108} stroke="#0f172a" strokeWidth="2.5" />
              <rect x={300} y={90} width={20} height={24} rx={2} fill="#facc15" stroke="#854d0e" strokeWidth="1.2" />
              <text x={310} y={105} fontSize="5.5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#422006">XT60</text>
              {/* JST-XH 4-pin balance lead */}
              <line x1={272} y1={134} x2={296} y2={134} stroke="#0369a1" strokeWidth="1.4" strokeDasharray="3 1" />
              <rect x={296} y={127} width={18} height={14} rx={1} fill="#ffffff" stroke="#0f172a" strokeWidth="1" />
              <text x={305} y={136} fontSize="5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#0f172a">JST</text>
              <text x={172} y={115} fontSize="8.5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#0c4a6e">3S 1800 mAh 45C</text>
              <DimH x1={76} x2={272} y={188} anchorY1={152} anchorY2={152} label="103 mm · XT60 + JST-XH 4-pin" show={showDimensions} />
              <DimV x={54} y1={72} y2={152} anchorX1={76} anchorX2={76} label="34" show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            <CenterAxis x1={25} y1={112} x2={335} y2={112} show={showCenterlines} />
            <rect x={76} y={130} width={196} height={10} fill="#e2e8f0" stroke={SOLID} strokeWidth="1.6" />
            <rect x={76} y={112} width={196} height={16} rx={1} fill="#e0f2fe" stroke={SOLID} strokeWidth="1.2" />
            <rect x={76} y={94} width={196} height={16} rx={1} fill="#bae6fd" stroke={SOLID} strokeWidth="1.2" />
            <rect x={76} y={76} width={196} height={16} rx={1} fill="#7dd3fc" stroke={SOLID} strokeWidth="1.2" />
            <rect x={112} y={72} width={22} height={68} fill="#334155" fillOpacity="0.2" stroke="#334155" strokeWidth="1" />
            <rect x={210} y={72} width={22} height={68} fill="#334155" fillOpacity="0.2" stroke="#334155" strokeWidth="1" />
            <line x1={272} y1={98} x2={298} y2={98} stroke="#dc2626" strokeWidth="2.5" />
            <rect x={298} y={88} width={22} height={20} rx={2} fill="#facc15" stroke="#854d0e" strokeWidth="1.2" />
            <text x={309} y={101} fontSize="5.5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#422006">XT60</text>
            <DimH x1={76} x2={272} y={172} anchorY1={140} anchorY2={140} label="103 mm (3S1P Softpack + Straps)" show={showDimensions} />
            <DimV x={54} y1={76} y2={140} anchorX1={76} anchorX2={76} label="23" show={showDimensions} />
          </g>
        );
      }

      // 4. XT60 POWER HARNESS, 5V UBEC & PWM SERVO LOOM
      case 'cryo_bus': {
        if (view === 'top') {
          return (
            <g>
              <CenterAxis x1={180} y1={24} x2={180} y2={195} show={showCenterlines} />
              {/* Main 16 AWG Y-Harness to L/R ESC */}
              <path d="M 180 155 L 180 112 L 58 96" fill="none" stroke="#dc2626" strokeWidth="2.8" />
              <path d="M 180 112 L 302 96" fill="none" stroke="#dc2626" strokeWidth="2.8" />
              {/* PWM Orange Servo Loom */}
              <path d="M 180 112 L 58 128 M 180 112 L 302 128 M 180 112 L 180 56" fill="none" stroke="#ea580c" strokeWidth="1.6" strokeDasharray="4 2" />
              {/* Center XT60 + UBEC */}
              <rect x={156} y={142} width={48} height={24} rx={3} fill="#facc15" stroke="#854d0e" strokeWidth="1.3" />
              <text x={180} y={157} fontSize="7" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#422006">XT60</text>
              <rect x={154} y={92} width={52} height={24} rx={3} fill="#fee2e2" stroke="#b91c1c" strokeWidth="1.2" />
              <text x={180} y={107} fontSize="6.5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#b91c1c">5V UBEC</text>
              {/* L/R ESC nodes */}
              <rect x={30} y={82} width={42} height={26} rx={3} fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.2" />
              <text x={51} y={98} fontSize="6.5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#0369a1">ESC L</text>
              <rect x={288} y={82} width={42} height={26} rx={3} fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.2" />
              <text x={309} y={98} fontSize="6.5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#0369a1">ESC R</text>
              {/* RX / Tail PWM node */}
              <rect x={148} y={36} width={64} height={22} rx={3} fill="#dcfce7" stroke="#15803d" strokeWidth="1.2" />
              <text x={180} y={50} fontSize="6.5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#15803d">RX + GYRO</text>
              <DimH x1={58} x2={302} y={188} anchorY1={128} anchorY2={128} label="328 mm · 16 AWG + 26 AWG PWM" show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            <CenterAxis x1={180} y1={24} x2={180} y2={195} show={showCenterlines} />
            <path d="M 55 128 L 110 92 L 165 118 L 195 118 L 250 92 L 305 128" fill="none" stroke="#dc2626" strokeWidth="3.5" />
            <path d="M 55 138 L 110 102 L 165 126 L 195 126 L 250 102 L 305 138" fill="none" stroke="#ea580c" strokeWidth="1.8" strokeDasharray="4 2" />
            <rect x={156} y={110} width={48} height={22} rx={3} fill="#facc15" stroke="#854d0e" strokeWidth="1.2" />
            <text x={180} y={124} fontSize="6.8" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#422006">XT60</text>
            <DimH x1={55} x2={305} y={174} anchorY1={138} anchorY2={138} label="328 mm · 16 AWG XT60 + UBEC/PWM Bus" show={showDimensions} />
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

      // 6. FOWLER FLAP DRIVE SYSTEM (DEDICATED 3-VIEW + DETAIL F TRACK, ROLLER & SERVO)
      case 'flap_left':
      case 'flap_right': {
        const isRight = componentId === 'flap_right';
        if (view === 'top') {
          return (
            <g transform={isRight ? 'translate(360,0) scale(-1,1)' : ''}>
              <CenterAxis x1={22} y1={112} x2={338} y2={112} show={showCenterlines} />
              {/* Wing TE shroud + CFRP spar strip */}
              <path d="M 304 42 L 46 68 L 46 98 L 304 72 Z" fill="#f1f5f9" stroke="#64748b" strokeWidth="1.2" />
              <path d="M 304 72 L 46 98 L 46 106 L 304 80 Z" fill="#1f2937" />
              {/* Swept Fowler flap */}
              <path d="M 304 86 L 46 112 L 46 142 L 304 128 Z" fill="#e0f2fe" stroke={SOLID} strokeWidth="1.7" />
              {/* 3 Chordwise Fowler Track Rails + Roller Carriages */}
              {[96, 178, 252].map((tx, idx) => {
                const topY = 82 - idx * 8;
                return (
                  <g key={tx}>
                    <rect x={tx - 4} y={topY} width={8} height={60} rx={1} fill="#94a3b8" stroke="#334155" strokeWidth="0.9" />
                    <rect x={tx - 6} y={topY + 32} width={12} height={14} rx={1} fill="#334155" />
                    <circle cx={tx} cy={topY + 36} r={2} fill="#d97706" />
                    <circle cx={tx} cy={topY + 42} r={2} fill="#d97706" />
                  </g>
                );
              })}
              {/* Flat-mounted CH5 5g Servo aligned to middle Track #2 */}
              <rect x={144} y={48} width={30} height={24} rx={2} fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.3" />
              <line x1={174} y1={58} x2={292} y2={58} stroke="#f97316" strokeWidth="1.5" />
              <line x1={174} y1={61} x2={292} y2={61} stroke="#ef4444" strokeWidth="1.5" />
              <line x1={174} y1={64} x2={292} y2={64} stroke="#111827" strokeWidth="1.3" />
              {/* Pushrod + TE Grommet + Backing Plate */}
              <line x1={164} y1={72} x2={164} y2={122} stroke="#334155" strokeWidth="2.4" />
              <rect x={158} y={88} width={12} height={8} fill="#94a3b8" stroke="#334155" strokeWidth="0.8" />
              <rect x={154} y={114} width={20} height={12} rx={1} fill="#334155" />
              <circle cx={164} cy={120} r={2.3} fill="#d97706" />
              <text
                x={175}
                y={34}
                fontSize="5"
                fontFamily="monospace"
                fontWeight="700"
                textAnchor="middle"
                fill="#0369a1"
                transform={isRight ? 'translate(350,0) scale(-1,1)' : ''}
              >
                3× Fowler Track · 5g CH5 Servo
              </text>
              <DimH x1={46} x2={304} y={178} anchorY1={142} anchorY2={128} label="267 mm Span · Fowler Track" show={showDimensions} />
            </g>
          );
        }
        if (view === 'front') {
          return (
            <g>
              {/* Left: Spanwise Fowler Flap + 3 Track Fairings + Mid-Span Servo */}
              <path d="M 138 110 L 18 86 L 18 94 L 138 118 Z" fill="#1f2937" stroke="#0f172a" strokeWidth="0.9" />
              <path d="M 138 122 L 18 98 L 18 110 L 138 134 Z" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.3" />
              {/* 3 Track Rails + Roller Fairings */}
              {[36, 78, 118].map((tx, idx) => {
                const ry = 104 + idx * 9;
                return (
                  <g key={tx}>
                    <rect x={tx - 4} y={ry} width={8} height={24} rx={2} fill="#94a3b8" stroke="#334155" strokeWidth="0.9" />
                    <circle cx={tx} cy={ry + 16} r={2.5} fill="#d97706" />
                  </g>
                );
              })}
              {/* CH5 5g Servo above mid-track */}
              <rect x={60} y={66} width={28} height={20} rx={2} fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.2" />
              <text x={74} y={78} fontSize="4.6" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#1e3a8a">CH5</text>
              <line x1={74} y1={86} x2={74} y2={132} stroke="#334155" strokeWidth="2" />
              <polygon points="69,124 79,124 74,136" fill="#ffffff" stroke="#0f172a" strokeWidth="0.9" />
              <text x={78} y={54} fontSize="4.9" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#0369a1">267 mm · 3× Rail Track</text>
              <text x={78} y={156} fontSize="4.6" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#334155">Fowler Carriage + Roller</text>
              <text x={78} y={166} fontSize="4.3" fontFamily="monospace" textAnchor="middle" fill="#475569">AFRP Fairing · 0°–40°</text>

              {/* Right: Magnified Cross-Section DETAIL F — Fowler Track, Roller & CH5 Servo */}
              <rect x={152} y={14} width={196} height={184} rx={3} fill="#f8fafc" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 2" />
              <text x={250} y={28} fontSize="5.4" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#0f172a">DETAIL F · FOWLER TRACK &amp; LINK</text>

              {/* Wing TE Shroud Pocket */}
              <polygon points="162,72 246,72 246,90 162,90" fill="#e2e8f0" stroke={SOLID} strokeWidth="1.2" />
              <rect x={240} y={72} width={6} height={18} fill="#1f2937" />
              {/* Flat-mounted 5g CH5 Servo */}
              <rect x={170} y={50} width={44} height={22} rx={2} fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.2" />
              <text x={192} y={63} fontSize="4.6" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#1e3a8a">5g CH5</text>
              <circle cx={204} cy={68} r={3.6} fill="#ffffff" stroke="#1d4ed8" strokeWidth="1" />
              <line x1={204} y1={68} x2={204} y2={116} stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
              <circle cx={204} cy={114} r={2.3} fill="#d97706" />
              {/* Sloped CNC Fowler Track Rail */}
              <path d="M 218 96 L 314 134 L 309 144 L 213 106 Z" fill="#94a3b8" stroke="#334155" strokeWidth="1.1" />
              {/* Brass Rollers inside track */}
              <circle cx={244} cy={112} r={4} fill="#fef3c7" stroke="#b45309" strokeWidth="1.1" />
              <circle cx={260} cy={118} r={4} fill="#fef3c7" stroke="#b45309" strokeWidth="1.1" />
              {/* Retracted 0° Flap + Horn + Pushrod */}
              <path d="M 232 94 C 260 80 304 86 338 100 C 296 104 260 104 232 94 Z" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.3" />
              <polygon points="244,102 258,102 251,120" fill="#ffffff" stroke={SOLID} strokeWidth="1" />
              <line x1={204} y1={114} x2={251} y2={114} stroke="#334155" strokeWidth="2.2" />
              <rect x={208} y={111} width={8} height={6} rx={1} fill="#d97706" />
              <rect x={239} y={111} width={8} height={6} rx={1} fill="#d97706" />
              {/* Deployed +40° Slotted Flap */}
              <path d="M 256 122 C 282 114 316 128 336 154 C 306 144 278 134 256 122 Z" fill="none" stroke="#0369a1" strokeWidth="1.1" strokeDasharray="3 2" />
              <text x={324} y={162} fontSize="4.4" fontFamily="monospace" fontWeight="700" textAnchor="end" fill="#0369a1">+40° Full Flap</text>
              <text x={250} y={175} fontSize="4.3" fontFamily="monospace" textAnchor="middle" fill="#475569">Dual Brass Roller · Slot Gap Aft-Down</text>
              <text x={250} y={185} fontSize="4.3" fontFamily="monospace" textAnchor="middle" fill="#1e3a8a">Pushrod Ø1.2 mm · 1500 µs Mid / 2000 µs Down</text>
            </g>
          );
        }
        return (
          <g>
            <CenterAxis x1={25} y1={108} x2={335} y2={108} show={showCenterlines} />
            {/* Airfoil Wing Shroud TE */}
            <path d="M 28 108 C 44 68 118 64 166 84 L 166 116 C 118 124 44 126 28 108 Z" fill="#e2e8f0" stroke={SOLID} strokeWidth="1.5" />
            <rect x={160} y={84} width={7} height={32} fill="#1f2937" />
            {/* Flat-mounted 5g CH5 Servo inside Wing Bay */}
            <rect x={76} y={76} width={44} height={24} rx={2} fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.4" />
            <text x={98} y={91} fontSize="5.2" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#1e3a8a">5g CH5</text>
            <circle cx={110} cy={94} r={4.2} fill="#ffffff" stroke="#1d4ed8" strokeWidth="1.2" />
            <line x1={110} y1={94} x2={110} y2={138} stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx={110} cy={136} r={2.5} fill="#d97706" />
            {/* Slotted CNC Fowler Track Rail sloping aft-down */}
            <path d="M 140 120 L 246 154 L 241 164 L 135 130 Z" fill="#94a3b8" stroke="#334155" strokeWidth="1.2" />
            <circle cx={174} cy={137} r={4.4} fill="#fef3c7" stroke="#b45309" strokeWidth="1.2" />
            <circle cx={194} cy={143} r={4.4} fill="#fef3c7" stroke="#b45309" strokeWidth="1.2" />
            {/* Pushrod + Clevises + Grommet */}
            <rect x={156} y={130} width={11} height={12} fill="#94a3b8" stroke="#334155" strokeWidth="0.9" />
            <line x1={110} y1={136} x2={204} y2={136} stroke="#334155" strokeWidth="2.5" />
            <rect x={116} y={133} width={10} height={6} rx={1} fill="#d97706" />
            <rect x={190} y={133} width={10} height={6} rx={1} fill="#d97706" />
            {/* Retracted 0° Flap + Backing Plate + Horn */}
            <path d="M 164 110 C 194 90 258 94 312 114 C 248 122 198 122 164 110 Z" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.6" />
            <rect x={194} y={92} width={20} height={4} fill="#334155" />
            <polygon points="196,118 212,118 204,140" fill="#ffffff" stroke={SOLID} strokeWidth="1.2" />
            {/* Deployed +40° Slotted Fowler Flap */}
            <path d="M 192 134 C 228 124 278 138 318 172 C 268 160 226 148 192 134 Z" fill="none" stroke="#0369a1" strokeWidth="1.2" strokeDasharray="4 3" />
            <text x={294} y={178} fontSize="4.9" fontFamily="monospace" fontWeight="700" fill="#0369a1">+40° Slotted</text>
            <text x={156} y={156} fontSize="4.9" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#334155">Fowler Track + 2× Roller</text>
            <DimH x1={164} x2={312} y={188} anchorY1={110} anchorY2={114} label="24 mm Chord · Slide Aft-Down (0°–40°)" show={showDimensions} />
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

      // 8. AILERON DRIVE SYSTEM (DEDICATED 3-VIEW + DETAIL A SERVO, LINKAGE & HINGE)
      case 'aileron_left':
      case 'aileron_right': {
        if (view === 'front') {
          return (
            <g>
              {/* Left: Spanwise Aileron + 3 Pinned Hinges + Flat-Mounted CH1 Servo */}
              <rect x={16} y={92} width={128} height={8} fill="#1f2937" stroke="#0f172a" strokeWidth="1" />
              <rect x={16} y={102} width={128} height={14} rx={1} fill="#fef3c7" stroke="#b45309" strokeWidth="1.3" />
              {/* 3 Pinned Hinges along hinge line */}
              {[32, 80, 128].map((hx) => (
                <g key={hx}>
                  <rect x={hx - 5} y={96} width={10} height={10} rx={1} fill="#f8fafc" stroke="#475569" strokeWidth="0.9" />
                  <line x1={hx - 7} y1={101} x2={hx + 7} y2={101} stroke="#d97706" strokeWidth="2" />
                </g>
              ))}
              {/* Flat-mounted 5g CH1 servo behind panel */}
              <rect x={54} y={62} width={28} height={22} rx={2} fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.3" />
              <text x={68} y={75} fontSize="4.6" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#1e3a8a">CH1</text>
              {/* Vertical pushrod alignment line */}
              <line x1={76} y1={84} x2={76} y2={126} stroke="#334155" strokeWidth="2" />
              <polygon points="71,116 81,116 76,128" fill="#ffffff" stroke="#0f172a" strokeWidth="1" />
              <circle cx={76} cy={126} r={2.2} fill="#d97706" />
              <text x={80} y={50} fontSize="5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#b45309">89 mm · 3× Engsel Pin</text>
              <text x={80} y={146} fontSize="4.7" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#334155">5g Flat Servo + Horn</text>
              <text x={80} y={156} fontSize="4.4" fontFamily="monospace" textAnchor="middle" fill="#475569">CFRP Spar · TE Grommet</text>

              {/* Right: Magnified Cross-Section DETAIL A — Hinge, Flat Servo & Pushrod */}
              <rect x={154} y={14} width={194} height={184} rx={3} fill="#f8fafc" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 2" />
              <text x={251} y={28} fontSize="5.6" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#0f172a">DETAIL A · ENGSEL &amp; LINKAGE</text>

              {/* Wing TE Pocket + Spar Strip */}
              <polygon points="164,86 244,86 244,104 164,104" fill="#e2e8f0" stroke={SOLID} strokeWidth="1.2" />
              <rect x={238} y={86} width={7} height={18} fill="#1f2937" />
              <text x={202} y={58} fontSize="4.5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#1e3a8a">5g CH1 (Flat)</text>
              {/* Flat Servo + Arm hanging down */}
              <rect x={172} y={64} width={44} height={22} rx={2} fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.3" />
              <rect x={166} y={71} width={6} height={8} fill="#1e3a8a" />
              <rect x={216} y={71} width={6} height={8} fill="#1e3a8a" />
              <circle cx={206} cy={80} r={4} fill="#ffffff" stroke="#1d4ed8" strokeWidth="1.1" />
              <line x1={206} y1={80} x2={206} y2={132} stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
              <circle cx={206} cy={130} r={2.5} fill="#d97706" />

              {/* TE Pushrod Grommet Slot */}
              <rect x={234} y={124} width={10} height={12} fill="#94a3b8" stroke="#334155" strokeWidth="0.9" />

              {/* Hinge Gap + Pin + 35° V-Bevel Aileron LE */}
              <polygon points="250,95 262,86 336,92 336,98 262,104" fill="#fef3c7" stroke="#b45309" strokeWidth="1.3" />
              <circle cx={249} cy={95} r={4.2} fill="#f8fafc" stroke="#475569" strokeWidth="1" />
              <circle cx={249} cy={95} r={1.8} fill="#d97706" />
              {/* Fixed & Moving Leaves */}
              <line x1={232} y1={95} x2={249} y2={95} stroke="#64748b" strokeWidth="2.2" />
              <line x1={249} y1={95} x2={266} y2={95} stroke="#64748b" strokeWidth="2.2" />

              {/* GFRP Backing Plate + Inverted Control Horn */}
              <rect x={274} y={84} width={18} height={4} fill="#334155" />
              <polygon points="275,103 291,103 283,134" fill="#ffffff" stroke={SOLID} strokeWidth="1.2" />
              <circle cx={283} cy={130} r={2.4} fill="#d97706" />

              {/* Straight Steel Pushrod + Dual Brass Clevis */}
              <line x1={206} y1={130} x2={283} y2={130} stroke="#334155" strokeWidth="2.4" />
              <rect x={210} y={127} width={9} height={6} rx={1} fill="#d97706" />
              <rect x={270} y={127} width={9} height={6} rx={1} fill="#d97706" />

              {/* ±25° Travel Arc */}
              <line x1={249} y1={95} x2={326} y2={62} stroke="#b45309" strokeWidth="0.9" strokeDasharray="3 2" />
              <line x1={249} y1={95} x2={326} y2={128} stroke="#b45309" strokeWidth="0.9" strokeDasharray="3 2" />
              <text x={324} y={56} fontSize="4.5" fontFamily="monospace" fontWeight="700" textAnchor="end" fill="#b45309">+25° Up</text>
              <text x={324} y={138} fontSize="4.5" fontFamily="monospace" fontWeight="700" textAnchor="end" fill="#b45309">−25° Down</text>

              {/* Callouts */}
              <text x={249} y={76} fontSize="4.3" fontFamily="monospace" textAnchor="middle" fill="#475569">Gap 0.5–1 mm</text>
              <text x={244} y={152} fontSize="4.5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#0f172a">Pushrod Ø1.2 mm + Brass Clevis</text>
              <text x={244} y={163} fontSize="4.3" fontFamily="monospace" textAnchor="middle" fill="#475569">Backing Plate GFRP · Pin Ø1.0 mm</text>
              <text x={244} y={174} fontSize="4.3" fontFamily="monospace" textAnchor="middle" fill="#1e3a8a">0.8–1.0 kg·cm · 1500 µs Neutral</text>
            </g>
          );
        }
        if (view === 'top') {
          return (
            <g>
              <CenterAxis x1={24} y1={112} x2={336} y2={112} show={showCenterlines} />
              {/* Wing trailing edge + spar strip */}
              <rect x={42} y={42} width={276} height={60} fill="#f1f5f9" stroke="#64748b" strokeWidth="1.2" />
              <rect x={42} y={96} width={276} height={8} fill="#1f2937" />
              {/* Aileron panel */}
              <rect x={42} y={108} width={276} height={42} fill="#fef3c7" stroke={SOLID} strokeWidth="1.7" />
              {/* 3 Two-Leaf Pinned Hinges */}
              {[76, 180, 284].map((hx) => (
                <g key={hx}>
                  <rect x={hx - 6} y={95} width={12} height={22} rx={1} fill="#ffffff" stroke="#475569" strokeWidth="1" />
                  <line x1={hx - 9} y1={106} x2={hx + 9} y2={106} stroke="#d97706" strokeWidth="2.4" />
                </g>
              ))}
              {/* Flat-mounted 5g Servo Bay + Lead routed inboard */}
              <rect x={144} y={54} width={34} height={28} rx={2} fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.3" />
              <text x={161} y={71} fontSize="5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#1e3a8a">CH1</text>
              <line x1={144} y1={66} x2={48} y2={66} stroke="#f97316" strokeWidth="1.6" />
              <line x1={144} y1={69} x2={48} y2={69} stroke="#ef4444" strokeWidth="1.6" />
              <line x1={144} y1={72} x2={48} y2={72} stroke="#111827" strokeWidth="1.4" />
              <text x={96} y={60} fontSize="4.6" fontFamily="monospace" fill="#475569" textAnchor="middle">3-Wire PWM Lead</text>
              {/* Aligned Pushrod + TE Grommet + Backing Plate + Horn */}
              <line x1={174} y1={78} x2={174} y2={126} stroke="#334155" strokeWidth="2.6" />
              <rect x={168} y={96} width={12} height={8} fill="#94a3b8" stroke="#334155" strokeWidth="0.9" />
              <rect x={162} y={118} width={24} height={14} rx={1} fill="#334155" />
              <circle cx={174} cy={125} r={2.5} fill="#d97706" />
              <text x={242} y={70} fontSize="5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#334155">Wing TE Spar Bay</text>
              <text x={242} y={132} fontSize="5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#92400e">Horn + Backing Plate</text>
              <DimH x1={42} x2={318} y={178} anchorY1={150} anchorY2={150} label="89 mm × 16 mm · 3× Engsel Pin Ø1 mm" show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            <CenterAxis x1={25} y1={110} x2={335} y2={110} show={showCenterlines} />
            {/* Airfoil Wing Trailing-Edge Cross-Section */}
            <path d="M 28 110 C 40 74 115 70 170 86 L 170 128 C 115 136 42 132 28 110 Z" fill="#e2e8f0" stroke={SOLID} strokeWidth="1.5" />
            <rect x={164} y={86} width={7} height={42} fill="#1f2937" />
            {/* Flat-mounted 5g Servo inside Wing Pocket */}
            <rect x={82} y={80} width={44} height={24} rx={2} fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.4" />
            <text x={104} y={95} fontSize="5.4" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#1e3a8a">5g CH1</text>
            {/* Servo Horn pointing straight down at 0° neutral */}
            <circle cx={116} cy={98} r={4.2} fill="#ffffff" stroke="#1d4ed8" strokeWidth="1.2" />
            <line x1={116} y1={98} x2={116} y2={144} stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx={116} cy={142} r={2.6} fill="#d97706" />
            {/* TE Pushrod Slot Grommet */}
            <rect x={160} y={136} width={11} height={12} fill="#94a3b8" stroke="#334155" strokeWidth="0.9" />
            {/* Pushrod + Clevises */}
            <line x1={116} y1={142} x2={212} y2={142} stroke="#334155" strokeWidth="2.5" />
            <rect x={122} y={139} width={10} height={6} rx={1} fill="#d97706" />
            <rect x={198} y={139} width={10} height={6} rx={1} fill="#d97706" />
            <text x={164} y={158} fontSize="5.2" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#334155">Pushrod Ø1.2 mm + Dual Brass Clevis</text>
            {/* Neutral Aileron + Horn + Backing Plate */}
            <polygon points="178,108 190,99 306,107 306,113 190,121" fill="#fef3c7" stroke="#b45309" strokeWidth="1.6" />
            <circle cx={176} cy={110} r={4.5} fill="#f8fafc" stroke="#475569" strokeWidth="1.1" />
            <circle cx={176} cy={110} r={1.8} fill="#d97706" />
            <rect x={202} y={96} width={20} height={4} fill="#334155" />
            <polygon points="203,119 221,119 212,145" fill="#ffffff" stroke={SOLID} strokeWidth="1.2" />
            <circle cx={212} cy={142} r={2.5} fill="#d97706" />
            {/* ±25° Deflection Envelopes */}
            <polygon points="176,110 296,60 298,65" fill="none" stroke={HIDDEN} strokeWidth="1.1" strokeDasharray="4 3" />
            <polygon points="176,110 296,160 298,155" fill="none" stroke={HIDDEN} strokeWidth="1.1" strokeDasharray="4 3" />
            <text x={302} y={62} fontSize="5" fontFamily="monospace" fontWeight="700" fill="#b45309">+25°</text>
            <text x={302} y={162} fontSize="5" fontFamily="monospace" fontWeight="700" fill="#b45309">−25°</text>
            <DimH x1={176} x2={306} y={182} anchorY1={121} anchorY2={113} label="5g Flat Servo + Clevis Horn (±25°)" show={showDimensions} />
          </g>
        );
      }

      // 8-SP. SPOILER / AIRBRAKE DRIVE SYSTEM (DEDICATED 3-VIEW + DETAIL S TORQUE ROD)
      case 'spoilers': {
        if (view === 'front') {
          return (
            <g>
              {/* Left: Spanwise 5-Panel Array + Single Torque Rod + 4 Pillow Blocks */}
              <line x1={14} y1={116} x2={146} y2={92} stroke="#334155" strokeWidth="2.8" />
              {[0, 1, 2, 3, 4].map((i) => {
                const px = 22 + i * 24;
                const py = 104 - i * 4.5;
                return (
                  <g key={i}>
                    <rect x={px} y={py - 10} width={20} height={8} rx={1} fill="#fee2e2" stroke="#b91c1c" strokeWidth="1.2" />
                    {/* Crank arm & lift link */}
                    <line x1={px + 10} y1={py + 12} x2={px + 10} y2={py - 2} stroke="#d97706" strokeWidth="2" />
                    <circle cx={px + 4} cy={py - 6} r={1.8} fill="#b45309" />
                    <circle cx={px + 16} cy={py - 6} r={1.8} fill="#b45309" />
                  </g>
                );
              })}
              {/* 4 Pillow-block bearings */}
              {[22, 54, 92, 128].map((bx, idx) => (
                <rect key={idx} x={bx} y={110 - idx * 6} width={7} height={10} fill="#1f2937" />
              ))}
              {/* CH6 5g Servo beneath Panel #3 */}
              <rect x={64} y={120} width={28} height={18} rx={2} fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.2" />
              <text x={78} y={131} fontSize="4.8" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#1e3a8a">CH6</text>
              <text x={80} y={66} fontSize="5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#b91c1c">5 Panel / Sayap</text>
              <text x={80} y={158} fontSize="4.8" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#334155">Torque Shaft Ø1.5 mm</text>
              <text x={80} y={168} fontSize="4.5" fontFamily="monospace" textAnchor="middle" fill="#475569">4× Bearing · 10× Hinge</text>

              {/* Right: Magnified Cross-Section DETAIL S — Torque Shaft, Crank & Lift Link */}
              <rect x={156} y={14} width={192} height={184} rx={3} fill="#f8fafc" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 2" />
              <text x={252} y={28} fontSize="5.8" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#0f172a">DETAIL S · TORQUE ROD &amp; CRANK</text>

              {/* Wing skin pocket */}
              <polygon points="168,128 336,128 336,142 168,142" fill="#e2e8f0" stroke={SOLID} strokeWidth="1.3" />
              <text x={296} y={154} fontSize="4.7" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#475569">Wing Upper Pocket</text>

              {/* Spoiler Panel Flush (0°) + Deployed (+45°) */}
              <rect x={210} y={120} width={116} height={8} rx={1} fill="#fecaca" stroke="#991b1b" strokeWidth="1.1" strokeDasharray="3 2" />
              <g transform="rotate(-38 214 124)">
                <rect x={210} y={120} width={114} height={9} rx={1} fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.4" />
                {/* Under-panel horn */}
                <polygon points="246,129 258,129 252,143" fill="#ffffff" stroke={SOLID} strokeWidth="1" />
              </g>
              {/* Leading-edge Hinge Pin */}
              <circle cx={214} cy={124} r={5.5} fill="#fde68a" stroke="#78350f" strokeWidth="1.2" />
              <circle cx={214} cy={124} r={2.3} fill="#b45309" />
              <text x={198} y={114} fontSize="4.7" fontFamily="monospace" fontWeight="700" textAnchor="end" fill="#b45309">Hinge</text>

              {/* Torque Shaft + Pillow Block Bearing + Crank Arm + Lifting Link */}
              <rect x={228} y={136} width={22} height={18} rx={2} fill="#1f2937" />
              <circle cx={239} cy={145} r={6} fill="#fde68a" stroke="#78350f" strokeWidth="1.1" />
              <line x1={239} y1={145} x2={260} y2={122} stroke="#d97706" strokeWidth="3.2" strokeLinecap="round" />
              <line x1={260} y1={122} x2={253} y2={106} stroke="#334155" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx={260} cy={122} r={2.8} fill="#f59e0b" />
              <circle cx={253} cy={106} r={2.8} fill="#f59e0b" />

              <text x={294} y={62} fontSize="5.2" fontFamily="monospace" fontWeight="700" fill="#dc2626">+45° Deploy</text>
              <text x={242} y={170} fontSize="4.7" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#b45309">Torque Shaft Ø1.5 + Crank</text>
              <text x={252} y={182} fontSize="4.5" fontFamily="monospace" textAnchor="middle" fill="#475569">1 servo CH6 angkat 5 panel serentak</text>
            </g>
          );
        }
        if (view === 'top') {
          return (
            <g>
              <CenterAxis x1={26} y1={112} x2={334} y2={112} show={showCenterlines} />
              {/* Single Torque Shaft spanning beneath all 5 swept panels */}
              <line x1={48} y1={96} x2={312} y2={96} stroke="#334155" strokeWidth="3" />
              {/* 4 Pillow-block bearings */}
              {[58, 126, 206, 294].map((bx, i) => (
                <rect key={i} x={bx} y={89} width={9} height={14} fill="#1f2937" />
              ))}
              {/* 5 Spoiler Panels + 2 Hinges each */}
              {[0, 1, 2, 3, 4].map((i) => {
                const px = 54 + i * 52;
                return (
                  <g key={i}>
                    <rect x={px} y={96} width={44} height={38} rx={2} fill="#fee2e2" stroke="#b91c1c" strokeWidth="1.4" />
                    <circle cx={px + 9} cy={96} r={3} fill="#fde68a" stroke="#b45309" strokeWidth="1" />
                    <circle cx={px + 35} cy={96} r={3} fill="#fde68a" stroke="#b45309" strokeWidth="1" />
                    <text x={px + 22} y={118} fontSize="5.4" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#991b1b">SP{i + 1}</text>
                  </g>
                );
              })}
              {/* Central 5g CH6 Servo driving the torque shaft */}
              <rect x={158} y={42} width={44} height={24} rx={2} fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.4" />
              <text x={180} y={56} fontSize="5.5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#1e3a8a">5g CH6</text>
              <line x1={180} y1={66} x2={180} y2={96} stroke="#0f172a" strokeWidth="2.8" />
              <circle cx={180} cy={96} r={4} fill="#f59e0b" stroke="#78350f" strokeWidth="1" />
              <text x={180} y={154} fontSize="5.4" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#334155">Torque Shaft Ø1.5 mm + 4× Pillow-Block Bearing + 10× Pin Hinge</text>
              <DimH x1={54} x2={306} y={182} anchorY1={134} anchorY2={134} label="5 Panels/Wing × 18 mm · Unified Drive" show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            {/* Side Airfoil Section: CH6 Servo -> Drive Link -> Torque Shaft -> Lift Link -> +45° Airbrake */}
            <path d="M 32 128 Q 110 86 298 118 Q 180 144 32 128 Z" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1.2" />
            {/* 5g CH6 Servo in wing bay */}
            <rect x={78} y={114} width={42} height={24} rx={2} fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.4" />
            <text x={99} y={129} fontSize="5.4" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#1e3a8a">5g CH6</text>
            {/* Drive rod to torque shaft crank */}
            <line x1={116} y1={118} x2={166} y2={114} stroke="#334155" strokeWidth="2.2" />
            {/* Torque Shaft + Brass Collar + Crank */}
            <circle cx={166} cy={114} r={6} fill="#fde68a" stroke="#78350f" strokeWidth="1.2" />
            <line x1={166} y1={114} x2={188} y2={92} stroke="#d97706" strokeWidth="3" strokeLinecap="round" />
            <line x1={188} y1={92} x2={186} y2={76} stroke="#334155" strokeWidth="2.2" strokeLinecap="round" />
            {/* Spoiler Panel Flush (0°) + Deployed (+45°) */}
            <rect x={144} y={96} width={118} height={8} rx={1} fill="#fecaca" stroke="#991b1b" strokeWidth="1" strokeDasharray="3 2" />
            <g transform="rotate(-42 146 100)">
              <rect x={144} y={96} width={118} height={9} rx={1} fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.4" />
            </g>
            <circle cx={146} cy={100} r={4.5} fill="#fde68a" stroke="#b45309" strokeWidth="1.1" />
            <text x={242} y={48} fontSize="5.8" fontFamily="monospace" fontWeight="700" fill="#dc2626">0°–45° Airbrake</text>
            <text x={166} y={148} fontSize="5.2" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#b45309">Torque Rod + Crank</text>
            <text x={140} y={88} fontSize="5" fontFamily="monospace" fontWeight="700" textAnchor="end" fill="#b45309">Hinge</text>
            <DimH x1={146} x2={262} y={182} anchorY1={104} anchorY2={104} label="Horn 6 mm · 0° Flush → +45° Deployed" show={showDimensions} />
          </g>
        );
      }

      // 8A. ELEVATOR DRIVE SYSTEM (DEDICATED 3-VIEW + DETAIL E HINGE & U-JOINER)
      case 'elevators': {
        if (view === 'front') {
          return (
            <g>
              {/* Left: Rear Full-Span View (L & R Elevators + U-Wire Joiner + 6 Hinges) */}
              <CenterAxis x1={78} y1={24} x2={78} y2={192} show={showCenterlines} />
              <rect x={16} y={96} width={48} height={10} rx={2} fill="#e0f2fe" stroke={SOLID} strokeWidth="1.4" />
              <rect x={92} y={96} width={48} height={10} rx={2} fill="#e0f2fe" stroke={SOLID} strokeWidth="1.4" />
              {/* U-Wire Joiner crossing tail cone */}
              <path d="M 52 101 L 104 101" stroke="#334155" strokeWidth="2.8" />
              <rect x={63} y={97} width={7} height={8} fill="#f59e0b" stroke="#78350f" strokeWidth="0.7" />
              <rect x={86} y={97} width={7} height={8} fill="#f59e0b" stroke="#78350f" strokeWidth="0.7" />
              {/* 6× Hinge markers (3/side) */}
              {[24, 40, 56, 100, 116, 132].map((hx) => (
                <circle key={hx} cx={hx} cy={95} r={2.5} fill="#fde68a" stroke="#b45309" strokeWidth="0.9" />
              ))}
              {/* L/R Under-horns */}
              <polygon points="48,106 54,106 51,118" fill="#ffffff" stroke={SOLID} strokeWidth="1" />
              <polygon points="102,106 108,106 105,118" fill="#ffffff" stroke={SOLID} strokeWidth="1" />
              <text x={78} y={76} fontSize="5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#334155">U-Joiner Ø1.5mm</text>
              <text x={78} y={138} fontSize="4.9" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#b45309">6× Pin Hinge (3/sisi)</text>
              <DimH x1={16} x2={140} y={176} anchorY1={106} anchorY2={106} label="346 mm Span" show={showDimensions} />

              {/* Right: Magnified Cross-Section DETAIL E — Elevator Hinge & U-Wire Joint */}
              <rect x={152} y={14} width={196} height={184} rx={3} fill="#f8fafc" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 2" />
              <text x={250} y={28} fontSize="5.9" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#0f172a">DETAIL E · ENGSEL &amp; U-WIRE (SIDE CUT)</text>

              {/* H-Stab EPO + 1.5 mm Spar */}
              <polygon points="164,82 224,82 224,116 164,116" fill="#e2e8f0" stroke={SOLID} strokeWidth="1.4" />
              <rect x={216} y={82} width={8} height={34} fill="#334155" />
              <text x={190} y={74} fontSize="5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#334155">H-Stab EPO</text>

              {/* Elevator V-Bevel 30° + ±20° Clear */}
              <polygon points="236,99 256,82 336,92 336,106 256,116" fill="#e0f2fe" stroke={SOLID} strokeWidth="1.4" />
              <line x1={236} y1={99} x2={328} y2={62} stroke="#0284c7" strokeWidth="0.9" strokeDasharray="3 2" />
              <line x1={236} y1={99} x2={328} y2={136} stroke="#0284c7" strokeWidth="0.9" strokeDasharray="3 2" />
              <text x={306} y={66} fontSize="4.9" fontFamily="monospace" fontWeight="700" fill="#0284c7">±20° Clear</text>
              <text x={296} y={134} fontSize="5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#0369a1">Elevator (Bevel 30°)</text>

              {/* Forward & Aft Slotted Nylon Hinge Leaves + Brass Pin */}
              <rect x={182} y={95} width={54} height={8} fill="#ffffff" stroke="#b45309" strokeWidth="1.1" />
              <rect x={236} y={95} width={56} height={8} fill="#ffffff" stroke="#b45309" strokeWidth="1.1" />
              <circle cx={236} cy={99} r={6.5} fill="#fde68a" stroke="#78350f" strokeWidth="1.2" />
              <circle cx={236} cy={99} r={2.8} fill="#b45309" />

              {/* Gap & Epoxy Pocket callouts */}
              <line x1={230} y1={82} x2={230} y2={58} stroke="#dc2626" strokeWidth="0.8" />
              <text x={230} y={54} fontSize="4.6" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#dc2626">Gap 0.5–1mm</text>
              <text x={250} y={154} fontSize="4.8" fontFamily="monospace" fontWeight="600" textAnchor="middle" fill="#78350f">Nylon Leaf + Pin Ø1.2 mm</text>
              <text x={250} y={166} fontSize="4.7" fontFamily="monospace" fontWeight="600" textAnchor="middle" fill="#334155">U-Wire Ø1.5 mm + Epoxy 5 mnt</text>
              <text x={250} y={178} fontSize="4.4" fontFamily="monospace" textAnchor="middle" fill="#b45309">(2× Brass Collar di dalam kerucut ekor)</text>
            </g>
          );
        }
        if (view === 'top') {
          return (
            <g>
              <CenterAxis x1={24} y1={112} x2={336} y2={112} show={showCenterlines} />
              {/* CH2 Servo (port side) + 7 mm Horn */}
              <rect x={36} y={122} width={44} height={24} rx={2} fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.4" />
              <text x={58} y={136} fontSize="5.6" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#1e3a8a">5g CH2</text>
              <line x1={74} y1={122} x2={74} y2={140} stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
              {/* Carbon Pushrod + Bowden Sleeve + 2 Clamps -> Left Horn */}
              <line x1={74} y1={134} x2={224} y2={156} stroke="#334155" strokeWidth="2.1" />
              <line x1={104} y1={139} x2={196} y2={152} stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" opacity="0.55" />
              <rect x={124} y={136} width={7} height={14} fill="#334155" />
              <rect x={166} y={142} width={7} height={14} fill="#334155" />
              <circle cx={224} cy={156} r={3.5} fill="#f59e0b" stroke="#78350f" strokeWidth="1" />

              {/* Left & Right Swept Elevator Blades */}
              <polygon points="200,126 238,186 270,180 232,126" fill="#e0f2fe" stroke={SOLID} strokeWidth="1.6" />
              <polygon points="200,98 238,38 270,44 232,98" fill="#e0f2fe" stroke={SOLID} strokeWidth="1.6" />

              {/* Bent Steel U-Wire Joiner + 2 Brass Retention Collars */}
              <path d="M 234 152 L 204 152 L 204 72 L 234 72" fill="none" stroke="#0f172a" strokeWidth="3" strokeLinejoin="round" />
              <rect x={200} y={120} width={8} height={10} fill="#f59e0b" stroke="#78350f" strokeWidth="0.9" />
              <rect x={200} y={94} width={8} height={10} fill="#f59e0b" stroke="#78350f" strokeWidth="0.9" />

              {/* 6× Hinges along swept L/R leading edges */}
              {[
                { x: 208, y: 138 },
                { x: 220, y: 158 },
                { x: 232, y: 176 },
                { x: 208, y: 86 },
                { x: 220, y: 66 },
                { x: 232, y: 48 },
              ].map((h, i) => (
                <circle key={i} cx={h.x} cy={h.y} r={2.8} fill="#fde68a" stroke="#b45309" strokeWidth="0.9" />
              ))}

              <text x={148} y={168} fontSize="5.2" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#475569">Carbon Pushrod + Bowden</text>
              <text x={245} y={114} fontSize="5.2" fontFamily="monospace" fontWeight="700" fill="#0f172a">U-Wire Ø1.5 mm</text>
              <text x={274} y={56} fontSize="5" fontFamily="monospace" fontWeight="700" fill="#b45309">3× Hinge R</text>
              <text x={274} y={176} fontSize="5" fontFamily="monospace" fontWeight="700" fill="#b45309">3× Hinge L</text>
              <DimH x1={74} x2={224} y={196} anchorY1={134} anchorY2={156} label="Sync L & R via U-Wire · 7 mm Horn" show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            {/* Side Section: Servo Tray -> Carbon Pushrod + Bowden -> Under-horn + H-Stab + ±20° Pitch */}
            <rect x={36} y={128} width={54} height={8} rx={1} fill="#cbd5e1" stroke={SOLID} strokeWidth="1.1" />
            <rect x={44} y={104} width={38} height={24} rx={2} fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.4" />
            <text x={63} y={119} fontSize="5.5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#1e3a8a">5g CH2</text>
            <line x1={68} y1={124} x2={76} y2={139} stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />

            {/* Sloped Bowden Guide Sleeve & Pushrod */}
            <line x1={76} y1={139} x2={208} y2={130} stroke="#334155" strokeWidth="2.1" />
            <line x1={102} y1={137} x2={182} y2={132} stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" opacity="0.55" />
            <rect x={122} y={129} width={7} height={13} fill="#334155" />
            <rect x={160} y={127} width={7} height={13} fill="#334155" />

            {/* H-Stab EPO + Spar + Under-Horn + Clevis */}
            <polygon points="154,96 202,96 202,118 154,118" fill="#f1f5f9" stroke="#64748b" strokeWidth="1" strokeDasharray="3 2" />
            <polygon points="204,114 218,114 208,136" fill="#ffffff" stroke={SOLID} strokeWidth="1.2" />
            <circle cx={208} cy={130} r={3.5} fill="#f59e0b" stroke="#78350f" strokeWidth="1" />

            {/* Elevator neutral + ±20° Up/Down pitch arc */}
            <polygon points="202,102 292,106 292,110 202,114" fill="#e0f2fe" stroke={SOLID} strokeWidth="1.7" />
            <line x1={202} y1={108} x2={288} y2={76} stroke="#0284c7" strokeWidth="1.2" strokeDasharray="4 3" />
            <line x1={202} y1={108} x2={288} y2={140} stroke="#0284c7" strokeWidth="1.2" strokeDasharray="4 3" />
            <circle cx={202} cy={108} r={4.5} fill="#fde68a" stroke="#b45309" strokeWidth="1.2" />

            <text x={142} y={155} fontSize="5.4" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#334155">Bowden Sleeve + 2 Clamps</text>
            <text x={300} y={77} fontSize="5.4" fontFamily="monospace" fontWeight="700" fill="#0284c7">+20° UP</text>
            <text x={300} y={142} fontSize="5.4" fontFamily="monospace" fontWeight="700" fill="#0284c7">-20° DN</text>
            <text x={178} y={88} fontSize="5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#475569">H-Stab TE</text>
            <text x={63} y={149} fontSize="5.2" fontFamily="monospace" fontWeight="600" textAnchor="middle" fill="#475569">Servo Tray</text>
            <DimH x1={63} x2={292} y={184} anchorY1={136} anchorY2={110} label="31 mm Chord · 5g Digital ±20° (U-Wire L/R)" show={showDimensions} />
          </g>
        );
      }

      // 8B. RUDDER DRIVE SYSTEM (DEDICATED 3-VIEW + DETAIL H JOINT CROSS-SECTION)
      case 'rudder': {
        if (view === 'front') {
          return (
            <g>
              {/* Left: Full Rudder Vertical Elevation + 4 Hinge Elevations */}
              <CenterAxis x1={74} y1={18} x2={74} y2={198} show={showCenterlines} />
              <polygon points="66,174 69,36 79,36 82,174" fill="#e0f2fe" stroke={SOLID} strokeWidth="1.6" />
              {[
                { y: 49, lbl: '129 mm' },
                { y: 88, lbl: '90 mm' },
                { y: 126, lbl: '51 mm' },
                { y: 162, lbl: '12 mm' },
              ].map((h) => (
                <g key={h.y}>
                  <rect x={68} y={h.y - 4} width={12} height={8} rx={1} fill="#fde68a" stroke="#b45309" strokeWidth="1" />
                  <line x1={82} y1={h.y} x2={96} y2={h.y} stroke="#94a3b8" strokeWidth="0.7" />
                  <text x={98} y={h.y + 2} fontSize="4.8" fontFamily="monospace" fill="#475569">{h.lbl}</text>
                </g>
              ))}
              <DimV x={40} y1={36} y2={174} anchorX1={66} anchorX2={69} label="142" show={showDimensions} />
              <text x={74} y={193} fontSize="5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#334155">4× Hinge (±39 mm)</text>

              {/* Right: Magnified Cross-Section DETAIL H — Rudder-to-Fin Joint */}
              <rect x={142} y={14} width={206} height={184} rx={3} fill="#f8fafc" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 2" />
              <text x={245} y={28} fontSize="6.2" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#0f172a">DETAIL H · JOINT ENGSEL PIN (TOP CUT)</text>

              {/* Stationary Fin EPO Trailing Edge + 1.5 mm Balsa/CFRP Spar */}
              <polygon points="154,72 222,72 222,126 154,126" fill="#e2e8f0" stroke={SOLID} strokeWidth="1.4" />
              <rect x={214} y={72} width={8} height={54} fill="#334155" />
              <text x={182} y={64} fontSize="5.2" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#334155">Sirip / Fin EPO</text>
              <text x={218} y={139} fontSize="4.6" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#0f172a">Spar 1.5mm</text>

              {/* Rudder V-Bevel Chamfer 30°-45° + Internal Spar + Gap */}
              <polygon points="234,99 258,72 336,78 336,120 258,126" fill="#e0f2fe" stroke={SOLID} strokeWidth="1.4" />
              <line x1={258} y1={72} x2={258} y2={126} stroke="#334155" strokeWidth="3.5" opacity="0.7" />
              {/* ±25° dashed swing arc */}
              <line x1={234} y1={99} x2={326} y2={58} stroke="#0284c7" strokeWidth="0.9" strokeDasharray="3 2" />
              <line x1={234} y1={99} x2={326} y2={140} stroke="#0284c7" strokeWidth="0.9" strokeDasharray="3 2" />
              <text x={302} y={64} fontSize="4.9" fontFamily="monospace" fontWeight="700" fill="#0284c7">±25° Clear</text>
              <text x={302} y={142} fontSize="5.2" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#0369a1">Rudder (V-Bevel 35°)</text>

              {/* Forward & Aft Slotted Nylon Hinge Leaves + Epoxy Slot */}
              <rect x={174} y={94} width={60} height={10} fill="#ffffff" stroke="#b45309" strokeWidth="1.1" />
              <rect x={234} y={94} width={62} height={10} fill="#ffffff" stroke="#b45309" strokeWidth="1.1" />
              {/* Center Brass Pivot Pin + Gap Callout */}
              <circle cx={234} cy={99} r={7} fill="#fde68a" stroke="#78350f" strokeWidth="1.2" />
              <circle cx={234} cy={99} r={3} fill="#b45309" />

              {/* Clean callouts */}
              <line x1={228} y1={72} x2={228} y2={52} stroke="#dc2626" strokeWidth="0.8" />
              <text x={228} y={48} fontSize="4.7" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#dc2626">Gap 0.5–1mm</text>
              <text x={245} y={160} fontSize="4.9" fontFamily="monospace" fontWeight="600" textAnchor="middle" fill="#78350f">Nylon Leaf + Pin Kuningan Ø1.2 mm</text>
              <text x={245} y={172} fontSize="4.7" fontFamily="monospace" textAnchor="middle" fill="#475569">Lem: Epoxy 5 mnt / Foam-safe CA</text>
              <text x={245} y={183} fontSize="4.5" fontFamily="monospace" textAnchor="middle" fill="#b45309">(Olesi pin sedikit minyak sebelum ngelem!)</text>
            </g>
          );
        }
        if (view === 'top') {
          return (
            <g>
              <CenterAxis x1={28} y1={112} x2={332} y2={112} show={showCenterlines} />
              {/* 5g Digital Servo + 7 mm Horn (offset starboard) */}
              <rect x={44} y={66} width={44} height={24} rx={2} fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.4" />
              <text x={66} y={80} fontSize="5.8" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#1e3a8a">5g CH4</text>
              <line x1={82} y1={90} x2={82} y2={106} stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx={82} cy={90} r={3} fill="#ffffff" stroke="#1d4ed8" strokeWidth="1.1" />
              {/* Bowden Guide Sleeve + 1.2 mm Pushrod */}
              <rect x={110} y={83} width={78} height={8} rx={3} fill="#f1f5f9" stroke="#64748b" strokeWidth="1.1" />
              <line x1={82} y1={87} x2={224} y2={87} stroke="#334155" strokeWidth="2" />
              <rect x={128} y={79} width={8} height={16} fill="#334155" />
              <rect x={166} y={79} width={8} height={16} fill="#334155" />
              {/* Control Horn & Adjustable Clevis */}
              <polygon points="222,110 232,110 225,84" fill="#ffffff" stroke={SOLID} strokeWidth="1.2" />
              <circle cx={225} cy={87} r={3.5} fill="#f59e0b" stroke="#78350f" strokeWidth="1" />
              {/* Fixed fin spar + Rudder blade neutral + ±25° Left/Right Swing */}
              <rect x={170} y={106} width={34} height={12} fill="#cbd5e1" stroke={SOLID} strokeWidth="1.2" />
              <polygon points="205,108 292,110 292,114 205,116" fill="#e0f2fe" stroke={SOLID} strokeWidth="1.7" />
              <line x1={205} y1={112} x2={284} y2={76} stroke="#0284c7" strokeWidth="1.2" strokeDasharray="4 3" />
              <line x1={205} y1={112} x2={284} y2={148} stroke="#0284c7" strokeWidth="1.2" strokeDasharray="4 3" />
              <circle cx={205} cy={112} r={4.5} fill="#fde68a" stroke="#b45309" strokeWidth="1.2" />
              <text x={149} y={72} fontSize="5.4" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#475569">Bowden Tube + 2 Clamps</text>
              <text x={187} y={132} fontSize="5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#334155">Fin TE</text>
              <text x={298} y={77} fontSize="5.5" fontFamily="monospace" fontWeight="700" fill="#0284c7">+25° L</text>
              <text x={298} y={150} fontSize="5.5" fontFamily="monospace" fontWeight="700" fill="#0284c7">-25° R</text>
              <text x={225} y={62} fontSize="5.3" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#b45309">Clevis</text>
              <DimH x1={82} x2={225} y={182} anchorY1={90} anchorY2={116} label="Pushrod Ø1.2 mm · 7 mm Horn" show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            {/* Side Elevation: Servo Tray -> Sloped Bowden Sleeve -> Lower Rudder Horn + 4 Hinges */}
            <rect x={42} y={142} width={54} height={8} rx={1} fill="#cbd5e1" stroke={SOLID} strokeWidth="1.1" />
            <rect x={50} y={118} width={38} height={24} rx={2} fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.4" />
            <text x={69} y={133} fontSize="5.6" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#1e3a8a">5g CH4</text>
            {/* Tail servo horn */}
            <line x1={74} y1={120} x2={84} y2={132} stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
            {/* Sloped Bowden Guide Sleeve & Steel Pushrod */}
            <line x1={84} y1={132} x2={212} y2={122} stroke="#334155" strokeWidth="2.1" />
            <line x1={106} y1={130} x2={190} y2={124} stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" opacity="0.55" />
            <rect x={126} y={122} width={7} height={13} fill="#334155" />
            <rect x={166} y={119} width={7} height={13} fill="#334155" />
            {/* Fixed Fin TE Spar Strip (dashed reference) */}
            <polygon points="182,160 206,32 224,32 203,160" fill="#f1f5f9" stroke="#64748b" strokeWidth="1" strokeDasharray="3 2" />
            {/* Control Horn & Clevis on rudder root */}
            <polygon points="208,130 226,130 212,115" fill="#ffffff" stroke={SOLID} strokeWidth="1.2" />
            <circle cx={212} cy={122} r={3.5} fill="#f59e0b" stroke="#78350f" strokeWidth="1" />
            {/* Swept Rudder Panel & 4 Pinned Leaf Hinges */}
            <polygon points="205,160 226,32 272,32 254,160" fill="#e0f2fe" stroke={SOLID} strokeWidth="1.8" />
            {[
              { x: 222, y: 52, lbl: '129 mm' },
              { x: 217, y: 86, lbl: '90 mm' },
              { x: 212, y: 120, lbl: '51 mm' },
              { x: 207, y: 148, lbl: '12 mm' },
            ].map((h, idx) => (
              <g key={idx}>
                <rect x={h.x - 9} y={h.y - 3.5} width={18} height={7} rx={1} fill="#ffffff" stroke="#b45309" strokeWidth="0.9" />
                <circle cx={h.x} cy={h.y} r={3.2} fill="#f59e0b" stroke="#78350f" strokeWidth="0.8" />
                <text x={278} y={h.y + 2} fontSize="4.9" fontFamily="monospace" fill="#b45309">{h.lbl}</text>
              </g>
            ))}
            <text x={148} y={108} fontSize="5.6" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#334155">Bowden Sleeve + 2 Clamps</text>
            <text x={278} y={38} fontSize="5.2" fontFamily="monospace" fontWeight="700" fill="#b45309">4× Pin Hinge</text>
            <text x={69} y={162} fontSize="5.3" fontFamily="monospace" fontWeight="600" textAnchor="middle" fill="#475569">Servo Tray</text>
            <DimH x1={69} x2={254} y={188} anchorY1={150} anchorY2={160} label="32 mm Chord · 5g Digital ±25° (Mix NWS)" show={showDimensions} />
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
            {/* 25 A Brushless ESC & 3-Phase U/V/W Wires */}
            <rect x={148} y={32} width={68} height={24} rx={3} fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.3" />
            <text x={182} y={47} fontSize="6.5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#0369a1">ESC 25A</text>
            <line x1={174} y1={56} x2={174} y2={78} stroke="#ef4444" strokeWidth="1.6" />
            <line x1={182} y1={56} x2={182} y2={78} stroke="#3b82f6" strokeWidth="1.6" />
            <line x1={190} y1={56} x2={190} y2={78} stroke="#0f172a" strokeWidth="1.6" />
            <text x={224} y={66} fontSize="5.8" fontFamily="monospace" fill="#334155">3-Phase U/V/W</text>
            <DimH x1={60} x2={318} y={182} anchorY1={120} anchorY2={112} label="88 mm Brushless EDF & 25 A ESC" show={showDimensions} />
            <DimV x={32} y1={72} y2={152} anchorX1={70} anchorX2={70} label="Ø 31" show={showDimensions} />
          </g>
        );
      }

      // 12. 40 mm 11-BLADE BALANCED EDF ROTOR (CROSS-SECTION SHAFT MOUNT)
      case 'fan_left':
      case 'fan_right': {
        if (view === 'front') {
          return (
            <g>
              <CenterAxis x1={180} y1={18} x2={180} y2={205} show={showCenterlines} />
              <CenterAxis x1={85} y1={112} x2={275} y2={112} show={showCenterlines} />
              <circle cx={180} cy={112} r={66} fill="none" stroke={HIDDEN} strokeWidth="1" strokeDasharray="4 3" />
              <circle cx={180} cy={112} r={22} fill="#f8fafc" stroke={SOLID} strokeWidth="1.8" />
              {/* Hex lock nut + D-flat shaft bore */}
              <polygon points="180,101 189.5,106.5 189.5,117.5 180,123 170.5,117.5 170.5,106.5" fill="#fef3c7" stroke="#b45309" strokeWidth="1.1" />
              <circle cx={180} cy={112} r={5} fill="#cbd5e1" stroke={SOLID} strokeWidth="1.2" />
              <line x1={176.5} y1={108.5} x2={183.5} y2={108.5} stroke="#0f172a" strokeWidth="1.6" />
              {Array.from({ length: 11 }).map((_, i) => {
                const deg = (i * 360) / 11;
                return (
                  <g key={i} transform={`rotate(${deg} 180 112)`}>
                    <path d="M 176 90 Q 170 68 175 46 L 185 46 Q 188 70 184 90 Z" fill="none" stroke={SOLID} strokeWidth="1.15" />
                  </g>
                );
              })}
              <DimH x1={114} x2={246} y={196} anchorY1={112} anchorY2={112} label="Ø 40 mm · 11 Blades · Ø 3 mm D-Bore" show={showDimensions} />
            </g>
          );
        }
        return (
          <g>
            <CenterAxis x1={32} y1={112} x2={332} y2={112} show={showCenterlines} />
            {/* Hollow removable spinner nose cone (cutaway) */}
            <path d="M 88 112 L 138 82 L 176 82 L 176 90 L 142 90 L 104 112 L 142 134 L 176 134 L 176 142 L 138 142 Z" fill="#e2e8f0" stroke={SOLID} strokeWidth="1.5" />
            {/* Front M3 spinner retaining bolt */}
            <rect x={82} y={108} width={14} height={8} rx={1} fill="#94a3b8" stroke={SOLID} strokeWidth="1" />
            {/* Blade cross-section */}
            <rect x={156} y={40} width={22} height={42} fill="#f1f5f9" stroke={SOLID} strokeWidth="1.5" />
            <rect x={156} y={142} width={22} height={42} fill="#f1f5f9" stroke={SOLID} strokeWidth="1.5" />
            {/* Internal aluminum hub boss + hex lock nut */}
            <rect x={136} y={96} width={56} height={32} fill="#cbd5e1" stroke={SOLID} strokeWidth="1.3" />
            <rect x={182} y={99} width={12} height={26} fill="#fde68a" stroke="#b45309" strokeWidth="1.1" />
            {/* Split-collet adapter + M3 grub screw */}
            <rect x={194} y={101} width={38} height={22} fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.2" />
            <rect x={208} y={93} width={7} height={11} fill="#f59e0b" stroke="#92400e" strokeWidth="1" />
            {/* Brushless motor shaft (D-flat steel stub) */}
            <rect x={150} y={107} width={132} height={10} fill="#f8fafc" stroke={SOLID} strokeWidth="1.2" />
            <rect x={280} y={84} width={34} height={56} rx={3} fill="#e2e8f0" stroke={HIDDEN} strokeWidth="1" strokeDasharray="3 2" />
            <text x={297} y={115} fontSize="6" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#475569">MOTOR</text>
            {/* Clear technical callout labels */}
            <text x={86} y={76} fontSize="6" fontFamily="monospace" fontWeight="700" fill="#0f172a">M3 Bolt</text>
            <text x={212} y={88} fontSize="6" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#92400e">Grub Screw</text>
            <text x={212} y={136} fontSize="6" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#1d4ed8">Al Collet</text>
            <text x={184} y={156} fontSize="6" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#b45309">Hex Nut</text>
            <text x={256} y={101} fontSize="6" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#334155">Shaft Ø3mm</text>
            <DimH x1={88} x2={178} y={194} anchorY1={112} anchorY2={184} label="32° Pitch · Hollow Hub + Collet" show={showDimensions} />
            <DimV x={54} y1={40} y2={184} anchorX1={156} anchorX2={156} label="Ø 40" show={showDimensions} />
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
            {/* Cutaway Close-Up: Electric Worm-Drive Servoless Retract Mechanism */}
            <CenterAxis x1={32} y1={72} x2={326} y2={72} show={showCenterlines} />
            {/* Auto-Cutoff Controller PCB + MCU + Limit Switches */}
            <rect x={88} y={32} width={118} height={9} rx={1} fill="#bbf7d0" stroke="#15803d" strokeWidth="1.1" />
            <rect x={148} y={26} width={22} height={7} fill="#0f172a" />
            <rect x={92} y={41} width={12} height={9} fill="#f59e0b" stroke="#92400e" strokeWidth="0.9" />
            <rect x={188} y={41} width={12} height={9} fill="#f59e0b" stroke="#92400e" strokeWidth="0.9" />
            <text x={147} y={22} fontSize="5.8" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#15803d">PCB Auto-Cutoff + MCU</text>
            <text x={98} y={56} fontSize="4.8" fontFamily="monospace" fill="#92400e" textAnchor="middle">SW-UP</text>
            <text x={194} y={56} fontSize="4.8" fontFamily="monospace" fill="#92400e" textAnchor="middle">SW-DN</text>

            {/* Open U-Channel CNC Aluminum Housing */}
            <rect x={76} y={50} width={14} height={44} fill="#cbd5e1" stroke={SOLID} strokeWidth="1.4" />
            <rect x={200} y={50} width={14} height={44} fill="#cbd5e1" stroke={SOLID} strokeWidth="1.4" />
            <rect x={76} y={50} width={138} height={6} fill="#94a3b8" stroke={SOLID} strokeWidth="1.1" />
            <rect x={76} y={88} width={138} height={6} fill="none" stroke={SOLID} strokeWidth="1.1" strokeDasharray="4 2" />

            {/* Threaded Brass Worm-Drive Leadscrew + Traveling Nut */}
            <rect x={90} y={66} width={110} height={12} fill="#fde68a" stroke="#b45309" strokeWidth="1.2" />
            {[98, 108, 118, 128, 138, 148, 158, 168, 178, 188].map((tx) => (
              <line key={tx} x1={tx} y1={66} x2={tx + 4} y2={78} stroke="#b45309" strokeWidth="0.9" />
            ))}
            <rect x={118} y={61} width={28} height={22} rx={2} fill="#f59e0b" stroke="#78350f" strokeWidth="1.3" />
            <text x={132} y={107} fontSize="5.4" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#b45309">Leadscrew + Nut</text>

            {/* Gearbox + Brushed Micro DC Motor */}
            <rect x={214} y={55} width={22} height={34} fill="#e2e8f0" stroke={SOLID} strokeWidth="1.2" />
            <rect x={236} y={54} width={52} height={36} rx={3} fill="#475569" stroke="#0f172a" strokeWidth="1.4" />
            <rect x={288} y={59} width={12} height={26} rx={2} fill="#d97706" stroke="#78350f" strokeWidth="1.1" />
            <text x={225} y={49} fontSize="5" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#334155">Gear</text>
            <text x={262} y={74} fontSize="5.8" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#f8fafc">DC MOTOR</text>
            {/* 2-wire motor + 3-pin JR lead */}
            <path d="M 300 66 Q 316 66 322 52" fill="none" stroke="#ef4444" strokeWidth="1.3" />
            <path d="M 300 76 Q 316 76 324 88" fill="none" stroke="#0f172a" strokeWidth="1.3" />
            <text x={312} y={44} fontSize="4.9" fontFamily="monospace" fill="#dc2626" textAnchor="middle">3-Pin JR</text>

            {/* Swing Trunnion Block + Pivot Pin Ø 2 mm + Oleo Strut */}
            <rect x={118} y={83} width={28} height={20} rx={2} fill="#1f2937" stroke="#0f172a" strokeWidth="1.1" />
            <circle cx={132} cy={93} r={5.5} fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.2" />
            <line x1={132} y1={98} x2={132} y2={160} stroke={SOLID} strokeWidth="4" />
            {/* 90° Retract Swing Path (dashed) */}
            <path d="M 132 160 A 67 67 0 0 1 199 93" fill="none" stroke="#0284c7" strokeWidth="1.2" strokeDasharray="4 3" />
            <line x1={132} y1={93} x2={198} y2={93} stroke="#0284c7" strokeWidth="1.4" strokeDasharray="4 3" />
            <text x={182} y={138} fontSize="5.6" fontFamily="monospace" fontWeight="700" fill="#0284c7">90° Fold Arc</text>
            <circle cx={132} cy={160} r={14} fill="none" stroke={SOLID} strokeWidth="2" />
            <circle cx={132} cy={160} r={6} fill="#cbd5e1" stroke={SOLID} strokeWidth="1.1" />

            {/* NWS Micro Servo linked to steering collar */}
            <rect x={42} y={114} width={26} height={20} rx={2} fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.2" />
            <line x1={68} y1={124} x2={125} y2={124} stroke="#334155" strokeWidth="1.6" />
            <text x={55} y={109} fontSize="5.2" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="#1d4ed8">NWS Servo</text>

            <DimH x1={76} x2={300} y={191} anchorY1={94} anchorY2={85} label="≈ 29 mm Servoless Worm-Drive Retract · 90° / 2.5 s" show={showDimensions} />
            <DimV x={32} y1={50} y2={174} anchorX1={76} anchorX2={132} label="57" show={showDimensions} />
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
