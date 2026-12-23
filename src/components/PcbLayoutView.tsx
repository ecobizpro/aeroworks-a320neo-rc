import React, { useRef, useState } from 'react';
import { Cpu, Download, Layers, Radio } from 'lucide-react';
import { Language } from '../types/cad';

export const PcbLayoutView: React.FC<{ lang: Language }> = ({ lang }) => {
  const [board, setBoard] = useState<'mainboard' | 'remote'>('mainboard');
  const [showTopCu, setShowTopCu] = useState(true);
  const [showBotCu, setShowBotCu] = useState(true);
  const [showSilk, setShowSilk] = useState(true);
  const [showDims, setShowDims] = useState(true);
  const svgWrapRef = useRef<HTMLDivElement>(null);

  const handleDownloadSvg = () => {
    const svg = svgWrapRef.current?.innerHTML;
    if (!svg) return;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      board === 'mainboard'
        ? 'A320_FCU_Mainboard_36x36mm_PCB.svg'
        : 'A320_TX_Remote_72x48mm_PCB.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Control Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setBoard('mainboard')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer flex items-center gap-1.5 ${
              board === 'mainboard'
                ? 'bg-emerald-800 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            {lang === 'id' ? 'Mainboard 36×36 mm' : 'Mainboard 36×36 mm'}
          </button>
          <button
            onClick={() => setBoard('remote')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer flex items-center gap-1.5 ${
              board === 'remote'
                ? 'bg-emerald-800 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            {lang === 'id' ? 'Remote TX 72×48 mm' : 'Remote TX 72×48 mm'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
          <span className="inline-flex items-center gap-1 text-slate-500 font-semibold mr-1">
            <Layers className="w-3.5 h-3.5" />
            Layer:
          </span>
          {[
            { active: showTopCu, toggle: () => setShowTopCu((v) => !v), label: 'F.Cu (Top)', swatch: 'bg-red-500' },
            { active: showBotCu, toggle: () => setShowBotCu((v) => !v), label: 'B.Cu (GND/5V)', swatch: 'bg-sky-400' },
            { active: showSilk, toggle: () => setShowSilk((v) => !v), label: 'F.SilkS', swatch: 'bg-slate-100 border border-slate-400' },
            { active: showDims, toggle: () => setShowDims((v) => !v), label: lang === 'id' ? 'Dimensi' : 'Dims', swatch: 'bg-amber-400' },
          ].map((l) => (
            <button
              key={l.label}
              onClick={l.toggle}
              className={`px-2 py-1 rounded border font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
                l.active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-500 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-sm ${l.swatch}`} />
              {l.label}
            </button>
          ))}
          <button
            onClick={handleDownloadSvg}
            className="ml-1 flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-700 hover:bg-indigo-800 text-white font-semibold cursor-pointer"
          >
            <Download className="w-3 h-3" />
            {lang === 'id' ? 'Unduh SVG' : 'Export SVG'}
          </button>
        </div>
      </div>

      {/* PCB Canvas */}
      <div className="bg-[#0b1220] border border-slate-800 rounded-xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-bold text-white">
              {board === 'mainboard'
                ? lang === 'id'
                  ? 'Layout PCB 2-Layer · A320-FCU v1.0 Mainboard (36 × 36 mm · 2 oz)'
                  : '2-Layer PCB Layout · A320-FCU v1.0 Mainboard (36 × 36 mm · 2 oz)'
                : lang === 'id'
                  ? 'Layout PCB 2-Layer · A320-TX v1.0 Remote Control (72 × 48 mm · 1 oz)'
                  : '2-Layer PCB Layout · A320-TX v1.0 Remote Control (72 × 48 mm · 1 oz)'}
            </h3>
            <p className="text-[11px] text-slate-400 font-mono-tabular mt-0.5">
              {board === 'mainboard'
                ? 'Mounting 30.5×30.5 mm (4× M3 Ø3.2 mm) · Solder Mask Matte Green · Star Ground · ENIG / HASL'
                : 'Mounting 64×40 mm (4× M3 Ø3.2 mm) · RF Keep-Out Antenna Zones · USB-C Edge Accessible'}
            </p>
          </div>
          <span className="text-[10px] font-mono-tabular px-2 py-0.5 rounded bg-emerald-950 border border-emerald-700 text-emerald-300">
            {board === 'mainboard' ? 'SCALE REF 10:1 · FR4 1.6mm' : 'SCALE REF 6:1 · FR4 1.6mm'}
          </span>
        </div>

        <div ref={svgWrapRef} className="w-full overflow-x-auto">
          {board === 'mainboard' ? <MainboardPcbSvg showTopCu={showTopCu} showBotCu={showBotCu} showSilk={showSilk} showDims={showDims} /> : <RemoteTxPcbSvg showTopCu={showTopCu} showBotCu={showBotCu} showSilk={showSilk} showDims={showDims} />}
        </div>
      </div>

      {/* Fabrication & Design Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-900">
            {lang === 'id' ? 'Aturan Desain & Fabrikasi PCB (KiCad / EasyEDA / JLCPCB)' : 'PCB Design Rules & Fab Specs (KiCad / EasyEDA)'}
          </div>
          <table className="w-full text-[11px] text-left">
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {[
                ['Material / Tebal', 'FR4 TG155 · 1.6 mm · 2 Layer'],
                ['Tebal Tembaga', 'Mainboard: 2 oz (70 µm) | Remote TX: 1 oz (35 µm)'],
                ['Lebar Jalur Sinyal', '0.25 mm (10 mil) — clearance min. 0.20 mm'],
                ['Lebar Jalur Daya', '3S LiPo: ≥ 2.5 mm · Bus +5 V Servo: ≥ 1.2 mm'],
                ['Ukuran Via / Hole', 'Signal Via: 0.3 / 0.6 mm · Power Via: 0.5 / 1.0 mm'],
                ['Solder Mask / Finish', 'Matte Green / HASL Lead-Free (ENIG opsional utk LQFP-64)'],
              ].map(([k, v]) => (
                <tr key={k}>
                  <td className="px-3.5 py-2 font-semibold text-slate-900 whitespace-nowrap">{k}</td>
                  <td className="px-3.5 py-2 font-mono-tabular text-[10.5px]">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-4 text-[11px] text-indigo-950 space-y-1.5">
          <div className="font-bold text-xs">
            {lang === 'id' ? 'Checklist Layout Anti-Noise & RF:' : 'Noise-Free & RF Layout Checklist:'}
          </div>
          <ul className="list-disc pl-4 space-y-1 leading-relaxed">
            <li>
              {lang === 'id'
                ? 'Sisakan area bebas tembaga (keep-out) di bawah antena PCB ESP32-S3 dan modul NRF24L01+ pada kedua layer (F.Cu & B.Cu).'
                : 'Keep both copper layers completely clear beneath the ESP32-S3 PCB antenna and NRF24L01+ antenna edge.'}
            </li>
            <li>
              {lang === 'id'
                ? 'Hubungkan titik massa daya (GND ESC/Servo) dan massa digital (GND MCU/IMU) di satu titik dekat pad negatif XT60 (Star Ground).'
                : 'Tie high-current servo/ESC return ground to sensitive MCU/IMU ground at a single point near the XT60 negative pad.'}
            </li>
            <li>
              {lang === 'id'
                ? 'Letakkan kapasitor decoupling 100 nF sedekat mungkin dengan setiap pin VDD STM32 dan 1000 µF Low-ESR di rel +5 V servo.'
                : 'Place 100 nF bypass caps immediately at every STM32 VDD pin and the 1000 µF Low-ESR bulk cap right on the +5 V servo rail.'}
            </li>
            <li>
              {lang === 'id'
                ? 'Orientasikan tanda panah ↑ NOSE pada IMU tepat menghadap hidung pesawat saat memasang board ke sasis fuselage.'
                : 'Align the ↑ NOSE silkscreen arrow straight forward along the fuselage centerline when mounting the board.'}
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

interface LayerProps {
  showTopCu: boolean;
  showBotCu: boolean;
  showSilk: boolean;
  showDims: boolean;
}

const MainboardPcbSvg: React.FC<LayerProps> = ({ showTopCu, showBotCu, showSilk, showDims }) => (
  <svg viewBox="0 0 880 560" className="w-full h-auto bg-[#0f172a] rounded-lg border border-slate-800">
    {/* Board coordinate system: 36x36 mm -> 420x420 px centered at (440, 275), scale ~11.67 px/mm */}
    <rect width="880" height="560" fill="#0f172a" />

    {/* Outer PCB green substrate */}
    <rect x="230" y="65" width="420" height="420" rx="18" fill="#0b3d2e" stroke="#10b981" strokeWidth="2.5" />

    {/* Subtle Copper Pour Grid when B.Cu active */}
    {showBotCu && (
      <g opacity="0.28">
        <rect x="242" y="77" width="396" height="396" rx="14" fill="#0284c7" />
        {/* Keep-out cut for RF antenna top-right */}
        <rect x="520" y="72" width="110" height="48" fill="#0b3d2e" stroke="#38bdf8" strokeWidth="1" strokeDasharray="3 2" />
      </g>
    )}

    {/* B.Cu Power Planes / Heavy Bus Traces (Blue) */}
    {showBotCu && (
      <g fill="none" stroke="#38bdf8" strokeLinecap="round" strokeLinejoin="round">
        {/* +5V heavy servo bus ring left & right */}
        <path d="M 284 150 L 284 420 L 420 420" strokeWidth="7" opacity="0.85" />
        <path d="M 596 150 L 596 420 L 485 420" strokeWidth="7" opacity="0.85" />
        {/* Heavy 3S GND return star bus */}
        <path d="M 412 452 L 412 396 L 470 396" strokeWidth="8" opacity="0.65" />
        {/* 3.3V clean LDO trace to MCU & RF */}
        <path d="M 355 112 L 415 112 L 415 215" strokeWidth="3.5" opacity="0.9" />
        <path d="M 415 112 L 525 112 L 525 142" strokeWidth="3.5" opacity="0.9" />
      </g>
    )}

    {/* F.Cu Signal & PWM Copper Traces (Red) */}
    {showTopCu && (
      <g fill="none" stroke="#ef4444" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {/* 3S LiPo +BATT heavy trace bottom -> UBEC */}
        <path d="M 378 452 L 378 408 L 520 408 L 520 368" strokeWidth="6" />
        {/* Left servo signals J1-J6 -> MCU left */}
        {[178, 212, 246, 280, 314, 348].map((y, i) => (
          <path key={i} d={`M 268 ${y} L ${328 + (i % 2) * 10} ${y} L ${358} ${228 + i * 14}`} />
        ))}
        {/* Right servo signals J7-J12 -> MCU right */}
        {[178, 212, 246, 280, 314, 348].map((y, i) => (
          <path key={i} d={`M 612 ${y} L ${552 - (i % 2) * 10} ${y} L ${522} ${228 + i * 14}`} />
        ))}
        {/* IMU I2C lines -> MCU top */}
        <path d="M 426 168 L 426 205" stroke="#f97316" strokeWidth="2" />
        <path d="M 438 168 L 438 205" stroke="#f97316" strokeWidth="2" />
        {/* NRF24 SPI2 lines -> MCU upper right */}
        <path d="M 520 156 L 490 198" stroke="#f97316" strokeWidth="2" />
        <path d="M 534 156 L 502 204" stroke="#f97316" strokeWidth="2" />
        <path d="M 548 156 L 512 212" stroke="#f97316" strokeWidth="2" />
        {/* V-Div PC0 -> MCU bottom */}
        <path d="M 455 378 L 455 340" stroke="#f97316" strokeWidth="2" />
      </g>
    )}

    {/* Thermal & Signal Vias */}
    {(showTopCu || showBotCu) && (
      <g>
        {[
          [322, 194], [322, 260], [322, 328], [558, 194], [558, 260], [558, 328],
          [412, 396], [428, 396], [472, 396], [486, 420], [360, 420], [520, 420],
          [400, 128], [492, 128],
        ].map(([vx, vy], idx) => (
          <g key={idx}>
            <circle cx={vx} cy={vy} r="3.6" fill="#d97706" />
            <circle cx={vx} cy={vy} r="1.6" fill="#0f172a" />
          </g>
        ))}
      </g>
    )}

    {/* 4x M3 Mounting Holes (30.5 x 30.5 mm pattern) */}
    {[
      [262, 97],
      [618, 97],
      [262, 453],
      [618, 453],
    ].map(([hx, hy], idx) => (
      <g key={idx}>
        <circle cx={hx} cy={hy} r="18" fill="#d97706" opacity="0.92" />
        <circle cx={hx} cy={hy} r="11" fill="#0f172a" stroke="#facc15" strokeWidth="1.2" />
      </g>
    ))}

    {/* J1-J6 Left 3-Pin Servo/ESC Headers (SIG / +5V / GND) */}
    {['J1 ESC_L', 'J2 ESC_R', 'J3 AIL_L', 'J4 AIL_R', 'J5 ELEV', 'J6 RUDD'].map((lbl, i) => {
      const y = 178 + i * 34;
      return (
        <g key={lbl}>
          {[250, 268, 286].map((px, pi) => (
            <g key={px}>
              <rect x={px - 5} y={y - 5} width="10" height="10" rx={pi === 0 ? '1' : '5'} fill="#eab308" />
              <circle cx={px} cy={y} r="2.8" fill="#0f172a" />
            </g>
          ))}
          {showSilk && (
            <text x="218" y={y + 4} textAnchor="end" fill="#e2e8f0" fontSize="10" fontFamily="monospace" fontWeight="700">
              {lbl}
            </text>
          )}
        </g>
      );
    })}

    {/* J7-J12 Right 3-Pin Servo/Retract Headers */}
    {['J7 FLAP_L', 'J8 FLAP_R', 'J9 SPL_L', 'J10 SPL_R', 'J11 RTRCT', 'J12 NWS'].map((lbl, i) => {
      const y = 178 + i * 34;
      return (
        <g key={lbl}>
          {[594, 612, 630].map((px, pi) => (
            <g key={px}>
              <rect x={px - 5} y={y - 5} width="10" height="10" rx={pi === 2 ? '1' : '5'} fill="#eab308" />
              <circle cx={px} cy={y} r="2.8" fill="#0f172a" />
            </g>
          ))}
          {showSilk && (
            <text x="662" y={y + 4} fill="#e2e8f0" fontSize="10" fontFamily="monospace" fontWeight="700">
              {lbl}
            </text>
          )}
        </g>
      );
    })}

    {/* Central STM32F405RGT6 LQFP-64 Package */}
    <g>
      <rect x="385" y="218" width="110" height="110" rx="4" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.6" />
      {/* 16 SMD pads per side */}
      {Array.from({ length: 16 }).map((_, i) => {
        const off = 392 + i * 6.35;
        return (
          <g key={i} fill="#fbbf24">
            <rect x={off - 1.5} y="207" width="3" height="11" />
            <rect x={off - 1.5} y="328" width="3" height="11" />
            <rect x="374" y={225 + i * 6.35 - 1.5} width="11" height="3" />
            <rect x="495" y={225 + i * 6.35 - 1.5} width="11" height="3" />
          </g>
        );
      })}
      <circle cx="397" cy="230" r="3.5" fill="#f8fafc" />
      {showSilk && (
        <>
          <text x="440" y="268" fill="#f8fafc" fontSize="11" fontWeight="800" textAnchor="middle" fontFamily="monospace">
            STM32F405
          </text>
          <text x="440" y="283" fill="#cbd5e1" fontSize="8.8" textAnchor="middle" fontFamily="monospace">
            RGT6 · LQFP-64
          </text>
          <text x="440" y="298" fill="#38bdf8" fontSize="8" textAnchor="middle" fontFamily="monospace">
            U1 · 168 MHz
          </text>
        </>
      )}
    </g>

    {/* IMU (MPU-6050 / ICM-42688) aligned center-forward */}
    <g>
      <rect x="404" y="136" width="58" height="36" rx="3" fill="#1e293b" stroke="#22c55e" strokeWidth="1.4" />
      {showSilk && (
        <>
          <text x="433" y="154" fill="#86efac" fontSize="8.4" fontWeight="700" textAnchor="middle" fontFamily="monospace">
            U2 IMU
          </text>
          <text x="433" y="166" fill="#e2e8f0" fontSize="7.4" textAnchor="middle" fontFamily="monospace">
            ↑ NOSE
          </text>
        </>
      )}
    </g>

    {/* Top Left: SWD 4-pin + AP2112K-3.3 LDO */}
    <rect x="302" y="88" width="76" height="40" rx="3" fill="#1e293b" stroke="#a78bfa" strokeWidth="1.4" />
    {showSilk && (
      <text x="340" y="106" fill="#c4b5fd" fontSize="8" fontWeight="700" textAnchor="middle" fontFamily="monospace">
        U3 3.3V LDO
      </text>
    )}
    {[312, 326, 340, 354].map((px) => (
      <circle key={px} cx={px} cy="119" r="3.2" fill="#eab308" />
    ))}

    {/* Top Right: NRF24L01+ 2x4 Pin Header + Keep-out RF */}
    <g>
      <rect x="506" y="128" width="66" height="34" rx="2" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.4" />
      {[516, 530, 544, 558].map((px) => (
        <g key={px}>
          <circle cx={px} cy="139" r="3.6" fill="#eab308" />
          <circle cx={px} cy="152" r="3.6" fill="#eab308" />
        </g>
      ))}
      {showSilk && (
        <>
          <text x="539" y="122" fill="#7dd3fc" fontSize="8" fontWeight="700" textAnchor="middle" fontFamily="monospace">
            NRF24 / 10µF
          </text>
          <text x="575" y="96" fill="#38bdf8" fontSize="7.4" fontWeight="700" textAnchor="middle" fontFamily="monospace">
            RF KEEP-OUT
          </text>
          <text x="575" y="106" fill="#94a3b8" fontSize="6.8" textAnchor="middle" fontFamily="monospace">
            NO COPPER
          </text>
        </>
      )}
    </g>

    {/* Bottom Center: Heavy XT60 Solder Pads + TVS SMBJ15A */}
    <g>
      <rect x="358" y="438" width="40" height="32" rx="4" fill="#eab308" stroke="#fef08a" strokeWidth="1.2" />
      <rect x="404" y="438" width="40" height="32" rx="4" fill="#eab308" stroke="#fef08a" strokeWidth="1.2" />
      <circle cx="378" cy="454" r="7" fill="#0f172a" />
      <circle cx="424" cy="454" r="7" fill="#0f172a" />
      {showSilk && (
        <>
          <text x="378" y="432" fill="#fca5a5" fontSize="9.5" fontWeight="800" textAnchor="middle" fontFamily="monospace">
            +BATT
          </text>
          <text x="424" y="432" fill="#e2e8f0" fontSize="9.5" fontWeight="800" textAnchor="middle" fontFamily="monospace">
            GND
          </text>
          <text x="401" y="481" fill="#fde047" fontSize="7.6" fontWeight="700" textAnchor="middle" fontFamily="monospace">
            XT60 16AWG IN
          </text>
        </>
      )}
    </g>

    {/* Bottom Right: UBEC 5V/5A Buck + 1000µF Low-ESR Bulk Cap */}
    <g>
      <rect x="476" y="362" width="76" height="48" rx="3" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.4" />
      <circle cx="520" cy="442" r="24" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.6" />
      <path d="M 520 418 A 24 24 0 0 1 544 442 A 24 24 0 0 1 520 466 Z" fill="#334155" />
      {showSilk && (
        <>
          <text x="514" y="384" fill="#fbbf24" fontSize="8.2" fontWeight="700" textAnchor="middle" fontFamily="monospace">
            UBEC 5V/5A
          </text>
          <text x="514" y="397" fill="#cbd5e1" fontSize="7.2" textAnchor="middle" fontFamily="monospace">
            TVS + Shunt
          </text>
          <text x="520" y="445" fill="#fde68a" fontSize="7.4" fontWeight="700" textAnchor="middle" fontFamily="monospace">
            1000µF
          </text>
        </>
      )}
    </g>

    {/* Bottom Left: Buzzer + LED + V-Div */}
    <g>
      <circle cx="322" cy="422" r="18" fill="#1e293b" stroke="#a5b4fc" strokeWidth="1.4" />
      {showSilk && (
        <>
          <text x="322" y="425" fill="#c7d2fe" fontSize="7.4" fontWeight="700" textAnchor="middle" fontFamily="monospace">
            BUZ
          </text>
          <text x="440" y="88" fill="#ffffff" fontSize="11" fontWeight="800" textAnchor="middle" fontFamily="monospace">
            ▲ FRONT / NOSE ▲
          </text>
          <text x="440" y="360" fill="#cbd5e1" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
            R1/R2 10k/2.2k → PC0 · LED PC13
          </text>
        </>
      )}
    </g>

    {/* Dimensions Overlay */}
    {showDims && (
      <g stroke="#fbbf24" fill="#fbbf24" fontSize="11" fontFamily="monospace" fontWeight="700">
        {/* Top width 36 mm */}
        <line x1="230" y1="36" x2="650" y2="36" strokeWidth="1.3" />
        <line x1="230" y1="28" x2="230" y2="62" strokeWidth="1" strokeDasharray="3 2" />
        <line x1="650" y1="28" x2="650" y2="62" strokeWidth="1" strokeDasharray="3 2" />
        <rect x="404" y="26" width="72" height="18" fill="#0f172a" stroke="none" />
        <text x="440" y="39" textAnchor="middle" stroke="none">36.0 mm</text>

        {/* Bottom mount hole pitch 30.5 mm */}
        <line x1="262" y1="518" x2="618" y2="518" strokeWidth="1.3" />
        <line x1="262" y1="472" x2="262" y2="526" strokeWidth="1" strokeDasharray="3 2" />
        <line x1="618" y1="472" x2="618" y2="526" strokeWidth="1" strokeDasharray="3 2" />
        <rect x="380" y="508" width="120" height="18" fill="#0f172a" stroke="none" />
        <text x="440" y="521" textAnchor="middle" stroke="none">30.5 mm (M3 ×4)</text>

        {/* Right height 36 mm */}
        <line x1="760" y1="65" x2="760" y2="485" strokeWidth="1.3" />
        <line x1="654" y1="65" x2="770" y2="65" strokeWidth="1" strokeDasharray="3 2" />
        <line x1="654" y1="485" x2="770" y2="485" strokeWidth="1" strokeDasharray="3 2" />
        <rect x="734" y="265" width="70" height="20" fill="#0f172a" stroke="none" />
        <text x="769" y="279" textAnchor="middle" stroke="none">36.0 mm</text>
      </g>
    )}
  </svg>
);

const RemoteTxPcbSvg: React.FC<LayerProps> = ({ showTopCu, showBotCu, showSilk, showDims }) => (
  <svg viewBox="0 0 880 520" className="w-full h-auto bg-[#0f172a] rounded-lg border border-slate-800">
    <rect width="880" height="520" fill="#0f172a" />

    {/* 72x48 mm PCB substrate centered: 576 x 384 px (8 px/mm) */}
    <rect x="152" y="68" width="576" height="384" rx="16" fill="#0b3d2e" stroke="#10b981" strokeWidth="2.5" />

    {/* Bottom GND Plane */}
    {showBotCu && (
      <g opacity="0.28">
        <rect x="164" y="80" width="552" height="360" rx="12" fill="#0284c7" />
        {/* Antenna keep-out cuts (ESP32-S3 top-center & NRF24 top-right) */}
        <rect x="380" y="72" width="120" height="54" fill="#0b3d2e" stroke="#38bdf8" strokeWidth="1" strokeDasharray="3 2" />
        <rect x="598" y="72" width="114" height="54" fill="#0b3d2e" stroke="#38bdf8" strokeWidth="1" strokeDasharray="3 2" />
      </g>
    )}

    {/* B.Cu Power Traces (Blue) */}
    {showBotCu && (
      <g fill="none" stroke="#38bdf8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 218 398 L 218 320 L 440 320 L 440 245" strokeWidth="5.5" opacity="0.85" />
        <path d="M 650 184 L 650 320 L 440 320" strokeWidth="4.5" opacity="0.8" />
        <path d="M 225 148 L 350 148" strokeWidth="3.5" opacity="0.85" />
      </g>
    )}

    {/* F.Cu Signal Traces (Red) */}
    {showTopCu && (
      <g fill="none" stroke="#ef4444" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        {/* Left gimbal & flap pot -> ESP32-S3 ADC1 */}
        <path d="M 232 214 L 380 214" />
        <path d="M 232 268 L 380 236" />
        <path d="M 310 388 L 380 258" />
        {/* Right gimbal & spoiler pot -> ESP32-S3 ADC1 */}
        <path d="M 648 268 L 500 236" />
        <path d="M 570 388 L 500 258" />
        {/* Switches -> ESP32-S3 */}
        <path d="M 440 388 L 440 278" stroke="#f97316" />
        {/* SPI -> NRF24 */}
        <path d="M 500 184 L 604 184" stroke="#f97316" strokeWidth="2.2" />
        <path d="M 500 198 L 604 198" stroke="#f97316" strokeWidth="2.2" />
        {/* I2C -> OLED */}
        <path d="M 364 176 L 270 150" stroke="#f97316" strokeWidth="2" />
      </g>
    )}

    {/* 4x M3 Corner Holes (64 x 40 mm) */}
    {[
      [184, 100],
      [696, 100],
      [184, 420],
      [696, 420],
    ].map(([hx, hy], i) => (
      <g key={i}>
        <circle cx={hx} cy={hy} r="15" fill="#d97706" />
        <circle cx={hx} cy={hy} r="9" fill="#0f172a" stroke="#facc15" strokeWidth="1" />
      </g>
    ))}

    {/* Central ESP32-S3-WROOM-1 Module */}
    <g>
      <rect x="380" y="96" width="120" height="176" rx="4" fill="#1e293b" stroke="#10b981" strokeWidth="1.8" />
      {/* Shield can */}
      <rect x="392" y="138" width="96" height="114" rx="3" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
      {/* PCB meander antenna zone */}
      <path d="M 396 120 h 16 v -12 h 14 v 12 h 14 v -12 h 14 v 12 h 14 v -12 h 14" fill="none" stroke="#eab308" strokeWidth="2" />
      {showSilk && (
        <>
          <text x="440" y="190" fill="#f8fafc" fontSize="10.5" fontWeight="800" textAnchor="middle" fontFamily="monospace">
            ESP32-S3
          </text>
          <text x="440" y="205" fill="#a7f3d0" fontSize="8.2" textAnchor="middle" fontFamily="monospace">
            WROOM-1
          </text>
          <text x="440" y="88" fill="#38bdf8" fontSize="7.5" fontWeight="700" textAnchor="middle" fontFamily="monospace">
            RF KEEP-OUT (NO CU)
          </text>
        </>
      )}
    </g>

    {/* Top Left: OLED I2C 4-pin Header */}
    <rect x="208" y="128" width="128" height="44" rx="3" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.4" />
    {[228, 256, 284, 312].map((px) => (
      <circle key={px} cx={px} cy="154" r="4" fill="#eab308" />
    ))}
    {showSilk && (
      <text x="272" y="142" fill="#7dd3fc" fontSize="8.4" fontWeight="700" textAnchor="middle" fontFamily="monospace">
        J_OLED (I2C 4P)
      </text>
    )}

    {/* Top Right: NRF24L01+ PA/LNA + Dedicated 3.3V LDO */}
    <rect x="580" y="138" width="124" height="84" rx="3" fill="#1e293b" stroke="#0ea5e9" strokeWidth="1.5" />
    {[600, 622, 644, 666].map((px) => (
      <g key={px}>
        <circle cx={px} cy="168" r="3.8" fill="#eab308" />
        <circle cx={px} cy="184" r="3.8" fill="#eab308" />
      </g>
    ))}
    {showSilk && (
      <>
        <text x="642" y="154" fill="#38bdf8" fontSize="8.4" fontWeight="700" textAnchor="middle" fontFamily="monospace">
          NRF24L01+ PA
        </text>
        <text x="642" y="206" fill="#fbbf24" fontSize="7.4" textAnchor="middle" fontFamily="monospace">
          LDO 3.3V + 10µF
        </text>
        <text x="655" y="102" fill="#38bdf8" fontSize="7.4" fontWeight="700" textAnchor="middle" fontFamily="monospace">
          ANT KEEP-OUT
        </text>
      </>
    )}

    {/* Left Gimbal Header */}
    <rect x="174" y="196" width="68" height="92" rx="3" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.4" />
    {showSilk && (
      <>
        <text x="208" y="232" fill="#fbbf24" fontSize="8" fontWeight="700" textAnchor="middle" fontFamily="monospace">
          GIMBAL L
        </text>
        <text x="208" y="246" fill="#fef3c7" fontSize="7.4" textAnchor="middle" fontFamily="monospace">
          THR / YAW
        </text>
        <text x="208" y="260" fill="#94a3b8" fontSize="6.8" textAnchor="middle" fontFamily="monospace">
          GPIO1, 2
        </text>
      </>
    )}

    {/* Right Gimbal Header */}
    <rect x="638" y="244" width="68" height="92" rx="3" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.4" />
    {showSilk && (
      <>
        <text x="672" y="280" fill="#fbbf24" fontSize="8" fontWeight="700" textAnchor="middle" fontFamily="monospace">
          GIMBAL R
        </text>
        <text x="672" y="294" fill="#fef3c7" fontSize="7.4" textAnchor="middle" fontFamily="monospace">
          PIT / ROL
        </text>
        <text x="672" y="308" fill="#94a3b8" fontSize="6.8" textAnchor="middle" fontFamily="monospace">
          GPIO3, 4
        </text>
      </>
    )}

    {/* Bottom Left: TP4056 + USB-C + 18650 */}
    <rect x="180" y="346" width="110" height="58" rx="3" fill="#450a0a" stroke="#ef4444" strokeWidth="1.4" />
    <rect x="206" y="424" width="58" height="28" rx="3" fill="#94a3b8" stroke="#e2e8f0" strokeWidth="1.2" />
    {showSilk && (
      <>
        <text x="235" y="370" fill="#fca5a5" fontSize="8.1" fontWeight="700" textAnchor="middle" fontFamily="monospace">
          TP4056 + 18650
        </text>
        <text x="235" y="384" fill="#fecaca" fontSize="7" textAnchor="middle" fontFamily="monospace">
          3.7V → 3.3V LDO
        </text>
        <text x="235" y="442" fill="#0f172a" fontSize="7.4" fontWeight="800" textAnchor="middle" fontFamily="monospace">
          USB-C
        </text>
      </>
    )}

    {/* Bottom Center: Pots & Switches Header */}
    <rect x="314" y="366" width="268" height="46" rx="3" fill="#052e16" stroke="#22c55e" strokeWidth="1.4" />
    {[340, 380, 420, 460, 500, 540].map((px) => (
      <circle key={px} cx={px} cy="396" r="4" fill="#eab308" />
    ))}
    {showSilk && (
      <text x="448" y="382" fill="#86efac" fontSize="8" fontWeight="700" textAnchor="middle" fontFamily="monospace">
        FLAP(G5) · SPL(G6) · ARM(G7) · GEAR(G8) · GYRO(G9)
      </text>
    )}

    {/* Bottom Right: Buzzer */}
    <circle cx="628" cy="392" r="20" fill="#1e293b" stroke="#a5b4fc" strokeWidth="1.4" />
    {showSilk && (
      <text x="628" y="395" fill="#c7d2fe" fontSize="7.6" fontWeight="700" textAnchor="middle" fontFamily="monospace">
        BUZ
      </text>
    )}

    {/* Dimensions Overlay */}
    {showDims && (
      <g stroke="#fbbf24" fill="#fbbf24" fontSize="11" fontFamily="monospace" fontWeight="700">
        <line x1="152" y1="36" x2="728" y2="36" strokeWidth="1.3" />
        <line x1="152" y1="28" x2="152" y2="62" strokeWidth="1" strokeDasharray="3 2" />
        <line x1="728" y1="28" x2="728" y2="62" strokeWidth="1" strokeDasharray="3 2" />
        <rect x="404" y="26" width="72" height="18" fill="#0f172a" stroke="none" />
        <text x="440" y="39" textAnchor="middle" stroke="none">72.0 mm</text>

        <line x1="184" y1="484" x2="696" y2="484" strokeWidth="1.3" />
        <line x1="184" y1="440" x2="184" y2="492" strokeWidth="1" strokeDasharray="3 2" />
        <line x1="696" y1="440" x2="696" y2="492" strokeWidth="1" strokeDasharray="3 2" />
        <rect x="380" y="474" width="120" height="18" fill="#0f172a" stroke="none" />
        <text x="440" y="487" textAnchor="middle" stroke="none">64.0 mm (M3 ×4)</text>

        <line x1="794" y1="68" x2="794" y2="452" strokeWidth="1.3" />
        <line x1="734" y1="68" x2="804" y2="68" strokeWidth="1" strokeDasharray="3 2" />
        <line x1="734" y1="452" x2="804" y2="452" strokeWidth="1" strokeDasharray="3 2" />
        <rect x="764" y="250" width="70" height="20" fill="#0f172a" stroke="none" />
        <text x="799" y="264" textAnchor="middle" stroke="none">48.0 mm</text>
      </g>
    )}
  </svg>
);
