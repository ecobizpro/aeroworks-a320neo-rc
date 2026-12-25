import React, { useState } from 'react';
import {
  generatePolarSweep,
  generateSpeedSweep,
  AIRCRAFT_CONSTANTS,
} from '../physics/aerodynamics';
import { AeroResults, FlightParams, Language, TopTab } from '../types/cad';
import { AerodynamicMathJaxCalculator } from './AerodynamicMathJaxCalculator';
import { MathJaxFormula } from './MathJaxFormula';
import {
  FirmwareCodePanel,
  MainboardSchematicView,
  RemoteTxSchematicView,
} from './McuSchematicsAndFirmware';
import { PcbLayoutView } from './PcbLayoutView';

export type WiringSubTab = 'overview' | 'mainboard' | 'remote' | 'pcb' | 'firmware';

interface AnalysisViewsProps {
  lang: Language;
  activeTab: TopTab;
  flightParams: FlightParams;
  aero: AeroResults;
  onReturnTo3D: () => void;
  onChangeFlightParams: (patch: Partial<FlightParams>) => void;
  wiringSubTab?: WiringSubTab;
  onChangeWiringSubTab?: (tab: WiringSubTab) => void;
}

export const AnalysisViews: React.FC<AnalysisViewsProps> = ({
  lang,
  activeTab,
  flightParams,
  aero,
  onReturnTo3D,
  onChangeFlightParams,
  wiringSubTab,
  onChangeWiringSubTab,
}) => {
  const polars = generatePolarSweep(flightParams);
  const speedSweep = generateSpeedSweep(flightParams);
  const [localWiringView, setLocalWiringView] = useState<WiringSubTab>('overview');
  const wiringView = wiringSubTab ?? localWiringView;
  const setWiringView = (tab: WiringSubTab) => {
    setLocalWiringView(tab);
    onChangeWiringSubTab?.(tab);
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-slate-50 p-3 sm:p-6">
      <div className="max-w-5xl mx-auto space-y-4 sm:space-y-6">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 sm:pb-4">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
              {activeTab === 'aerodynamics'
                ? lang === 'id'
                  ? 'Kalkulasi & Keseimbangan Gaya Aerodinamika RC 1:36'
                  : 'RC 1:36 Aerodynamic Forces & Equilibrium Analysis'
                : activeTab === 'polars'
                ? lang === 'id'
                  ? 'Kurva Polar Aerodinamika (CL, CD, Daya)'
                  : 'Aerodynamic Polar & Performance Curves'
                : activeTab === 'propulsion'
                ? lang === 'id'
                  ? 'Analisis Twin EDF 40 mm & Baterai LiPo 3S (L & R)'
                  : 'Twin 40 mm Brushless EDF & 3S LiPo Analysis'
                : lang === 'id'
                ? 'Skematik Kelistrikan LiPo 3S, Dual ESC 25 A & Servo'
                : '3S LiPo, Dual 25 A ESC & RC Servo Wiring Schematic'}
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 font-mono-tabular">
              RC 1:36 TwinJet-40 Twin 40 mm EDF · S ={' '}
              {AIRCRAFT_CONSTANTS.wingAreaM2} m² · b ={' '}
              {AIRCRAFT_CONSTANTS.wingSpanM} m · AR ={' '}
              {AIRCRAFT_CONSTANTS.aspectRatio.toFixed(2)}
            </p>
          </div>
          <button
            onClick={onReturnTo3D}
            className="px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-md hover:bg-slate-800 cursor-pointer shrink-0"
          >
            {lang === 'id' ? 'Kembali ke Viewport 3D' : 'Back to 3D Viewport'}
          </button>
        </div>

        {/* 1. AERODYNAMICS & 4 FORCES VIEW */}
        {activeTab === 'aerodynamics' && (
          <div className="space-y-6">
            {/* 4 Fundamental Forces Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* LIFT */}
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-sky-700">
                    1. {lang === 'id' ? 'Gaya Angkat (Lift)' : 'Lift Force (L)'}
                  </span>
                  <span className="text-xl font-mono-tabular font-bold text-slate-900">
                    {aero.liftN.toFixed(2)} N
                  </span>
                </div>
                <div className="mt-2 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded text-slate-800">
                  <MathJaxFormula
                    display={true}
                    className="text-xs"
                    tex={String.raw`L = \frac{1}{2}\rho V^2 S C_L = 0.5(${aero.rhoKgM3.toFixed(
                      3
                    )})(${flightParams.airspeedMs.toFixed(
                      1
                    )})^2(${AIRCRAFT_CONSTANTS.wingAreaM2})(${aero.cl.toFixed(
                      4
                    )}) = ${aero.liftN.toFixed(2)}\text{ N}`}
                  />
                </div>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular text-slate-600">
                  <div className="flex gap-3">
                    <span>CLw: {aero.clWing.toFixed(3)}</span>
                    <span>ΔCL: {aero.clFlapSlat.toFixed(3)}</span>
                    <span>CLe: {aero.clElevator.toFixed(3)}</span>
                  </div>
                  <span className="text-[10px] text-sky-700">[Anderson 2017, §1.5] Eq. (1)</span>
                </div>
              </div>

              {/* WEIGHT */}
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-700">
                    2. {lang === 'id' ? 'Gaya Berat (Weight)' : 'Weight Force (W)'}
                  </span>
                  <span className="text-xl font-mono-tabular font-bold text-slate-900">
                    {aero.weightN.toFixed(2)} N
                  </span>
                </div>
                <div className="mt-2 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded text-slate-800">
                  <MathJaxFormula
                    display={true}
                    className="text-xs"
                    tex={String.raw`W = m\,g = (${Math.round(
                      aero.emptyMassKg * 1000
                    )} + ${Math.round(aero.batteryMassKg * 1000)} + ${Math.round(
                      flightParams.payloadKg * 1000
                    )})\text{ g} \times 9.807 = ${aero.weightN.toFixed(2)}\text{ N}`}
                  />
                </div>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular text-slate-600">
                  <div className="flex gap-3">
                    <span>{Math.round(aero.totalMassKg * 1000)} g</span>
                    <span>n: {aero.loadFactorG.toFixed(2)} g</span>
                    <span>L−W: {aero.netVerticalN.toFixed(2)} N</span>
                  </div>
                  <span className="text-[10px] text-amber-700">[ISO 80000-3] Eq. (2)</span>
                </div>
              </div>

              {/* THRUST */}
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-700">
                    3.{' '}
                    {lang === 'id'
                      ? 'Gaya Dorong Total (Twin EDF 40 mm)'
                      : 'Total Thrust Force (Twin 40 mm EDF)'}
                  </span>
                  <span className="text-xl font-mono-tabular font-bold text-slate-900">
                    {aero.thrustTotalN.toFixed(2)} N
                  </span>
                </div>
                <div className="mt-2 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded text-slate-800">
                  <MathJaxFormula
                    display={true}
                    className="text-xs"
                    tex={String.raw`T = T_L + T_R = ${aero.thrustLeftN.toFixed(
                      2
                    )} + ${aero.thrustRightN.toFixed(2)} = ${aero.thrustTotalN.toFixed(
                      2
                    )}\text{ N}\;\;(\approx ${Math.round(
                      (aero.thrustTotalN / 9.80665) * 1000
                    )}\text{ gf})`}
                  />
                </div>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular text-slate-600">
                  <div className="flex gap-3">
                    <span>η_p: {(aero.propEfficiency * 100).toFixed(1)}%</span>
                    <span>V_jet: {aero.jetVelocityMs.toFixed(1)} m/s</span>
                    <span>T−D: {aero.netLongitudinalN.toFixed(2)} N</span>
                  </div>
                  <span className="text-[10px] text-emerald-700">[Mattingly 2006, §2.2] Eq. (3)</span>
                </div>
              </div>

              {/* DRAG */}
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-rose-700">
                    4. {lang === 'id' ? 'Gaya Hambat (Drag)' : 'Drag Force (D)'}
                  </span>
                  <span className="text-xl font-mono-tabular font-bold text-slate-900">
                    {aero.dragN.toFixed(2)} N
                  </span>
                </div>
                <div className="mt-2 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded text-slate-800">
                  <MathJaxFormula
                    display={true}
                    className="text-xs"
                    tex={String.raw`D = qS\!\left(C_{D0} + \frac{C_L^2}{\pi \cdot AR \cdot e} + \Delta C_D\right) = (${aero.dynamicPressurePa.toFixed(
                      1
                    )})(${AIRCRAFT_CONSTANTS.wingAreaM2})(${aero.cd.toFixed(5)})`}
                  />
                </div>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular text-slate-600">
                  <div className="flex gap-3">
                    <span>CD0: {aero.cd0.toFixed(4)}</span>
                    <span>CDi: {aero.cdInduced.toFixed(4)}</span>
                    <span>ΔCD: {(aero.cdFlap + aero.cdGear).toFixed(4)}</span>
                  </div>
                  <span className="text-[10px] text-rose-700">[Roskam Pt. VI] Eq. (4)</span>
                </div>
              </div>
            </div>

            {/* Interactive MathJax Aerodynamic Calculator */}
            <AerodynamicMathJaxCalculator
              lang={lang}
              liveFlightParams={flightParams}
              liveAero={aero}
              onApplyToAircraft={onChangeFlightParams}
            />

            {/* ISA Atmosphere + Stability Moments Table */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <h3 className="text-xs font-bold text-slate-900 mb-3">
                  {lang === 'id'
                    ? 'Atmosfer Standar Internasional (ISA)'
                    : 'International Standard Atmosphere (ISA)'}
                </h3>
                <div className="space-y-2 text-xs font-mono-tabular">
                  <RowStat label="Air Density (ρ)" value={`${aero.rhoKgM3.toFixed(4)} kg/m³`} />
                  <RowStat label="Static Pressure (p)" value={`${(aero.pressurePa / 1000).toFixed(2)} kPa`} />
                  <RowStat label="Temperature (T)" value={`${aero.tempK.toFixed(1)} K (${(aero.tempK - 273.15).toFixed(1)} °C)`} />
                  <RowStat label="Speed of Sound (a)" value={`${aero.speedOfSoundMs.toFixed(1)} m/s`} />
                  <RowStat label="Mach Number (M)" value={`${aero.mach.toFixed(3)}`} />
                  <RowStat label="Reynolds Number (Re)" value={`${(aero.reynoldsNumber / 1e5).toFixed(2)} × 10⁵`} />
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <h3 className="text-xs font-bold text-slate-900 mb-3">
                  {lang === 'id'
                    ? 'Momen Kendali 3-Sumbu (Roll, Pitch, Yaw)'
                    : '3-Axis Flight Control Moments'}
                </h3>
                <div className="space-y-2 text-xs font-mono-tabular">
                  <RowStat
                    label="Roll Moment (Ailerons)"
                    value={`${aero.rollMomentNm.toFixed(3)} N·m`}
                  />
                  <RowStat
                    label="Pitch Moment (Wing + Elevator)"
                    value={`${aero.pitchMomentNm.toFixed(3)} N·m`}
                  />
                  <RowStat
                    label="Yaw Moment (Rudder + Asym EDF)"
                    value={`${aero.yawMomentNm.toFixed(3)} N·m`}
                  />
                  <RowStat
                    label="Climb / Descent Rate"
                    value={`${aero.climbRateMs.toFixed(2)} m/s (${Math.round(
                      aero.climbRateMs * 196.85
                    )} fpm)`}
                  />
                  <RowStat
                    label="Stall Speed (Vs)"
                    value={`${aero.stallSpeedMs.toFixed(1)} m/s (${Math.round(
                      aero.stallSpeedMs * 3.6
                    )} km/h)`}
                  />
                  <RowStat
                    label="Lift-to-Drag Ratio (L/D)"
                    value={`${aero.lOverDRatio.toFixed(2)}`}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. POLAR CURVES VIEW */}
        {activeTab === 'polars' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <SvgLinePlot
              title={
                lang === 'id'
                  ? 'Kurva Gaya Angkat: CL vs Sudut Serang (α)'
                  : 'Lift Curve: CL vs Angle of Attack (α)'
              }
              xLabel="α [deg]"
              yLabel="CL [-]"
              points={polars.map((p) => ({ x: p.alphaDeg, y: p.cl }))}
              currentPoint={{
                x: flightParams.angleOfAttackDeg,
                y: aero.cl,
              }}
              stroke="#0284c7"
            />

            <SvgLinePlot
              title={
                lang === 'id'
                  ? 'Polar Hambatan: Drag Polar (CD vs CL)'
                  : 'Drag Polar: CL vs CD'
              }
              xLabel="CD [-]"
              yLabel="CL [-]"
              points={polars.map((p) => ({ x: p.cd, y: p.cl }))}
              currentPoint={{
                x: aero.cd,
                y: aero.cl,
              }}
              stroke="#e11d48"
            />

            <SvgLinePlot
              title={
                lang === 'id'
                  ? 'Efisiensi Aerodinamika: L/D vs α'
                  : 'Aerodynamic Efficiency: L/D vs α'
              }
              xLabel="α [deg]"
              yLabel="L / D"
              points={polars.map((p) => ({ x: p.alphaDeg, y: p.lOverD }))}
              currentPoint={{
                x: flightParams.angleOfAttackDeg,
                y: aero.lOverDRatio,
              }}
              stroke="#10b981"
            />

            <SvgDualSpeedPlot
              title={
                lang === 'id'
                  ? 'Gaya Dorong EDF Tersedia vs Hambat (T vs D)'
                  : 'EDF Thrust Available vs Drag Required (N)'
              }
              points={speedSweep}
              currentSpeedMs={flightParams.airspeedMs}
            />
          </div>
        )}

        {/* 3. PROPULSION & 3S LiPo BATTERY VIEW */}
        {activeTab === 'propulsion' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs font-bold text-slate-800">
                  {lang === 'id'
                    ? 'EDF 40 mm Sayap Kiri (11-Bilah)'
                    : 'Left Wing 40 mm EDF (11-Blade)'}
                </div>
                <div className="text-2xl font-mono-tabular font-bold text-emerald-600 mt-1">
                  {aero.thrustLeftN.toFixed(2)} N
                </div>
                <div className="mt-3 space-y-1 text-xs font-mono-tabular text-slate-600">
                  <RowStat label="Throttle" value={`${flightParams.throttleLeftPct}%`} />
                  <RowStat label="Rotor RPM" value={`${aero.n2PctLeft.toFixed(1)}k RPM (${aero.n1PctLeft.toFixed(0)}%)`} />
                  <RowStat label="ESC / Motor Temp" value={`${Math.round(aero.egtCelsiusLeft)} °C`} />
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs font-bold text-slate-800">
                  {lang === 'id'
                    ? 'EDF 40 mm Sayap Kanan (11-Bilah)'
                    : 'Right Wing 40 mm EDF (11-Blade)'}
                </div>
                <div className="text-2xl font-mono-tabular font-bold text-emerald-600 mt-1">
                  {aero.thrustRightN.toFixed(2)} N
                </div>
                <div className="mt-3 space-y-1 text-xs font-mono-tabular text-slate-600">
                  <RowStat label="Throttle" value={`${flightParams.throttleRightPct}%`} />
                  <RowStat label="Rotor RPM" value={`${aero.n2PctRight.toFixed(1)}k RPM (${aero.n1PctRight.toFixed(0)}%)`} />
                  <RowStat label="Efflux V_jet" value={`${aero.jetVelocityMs.toFixed(1)} m/s`} />
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs font-bold text-slate-800">
                  {lang === 'id'
                    ? 'Baterai LiPo 3S & Daya Terbang'
                    : '3S LiPo Flight Pack & Endurance'}
                </div>
                <div className="text-2xl font-mono-tabular font-bold text-sky-600 mt-1">
                  {flightParams.batterySocPct}% SoC
                </div>
                <div className="mt-3 space-y-1 text-xs font-mono-tabular text-slate-600">
                  <RowStat label="Current / Power" value={`${aero.batteryCurrentA.toFixed(1)} A · ${Math.round(aero.electricalDrawKw * 1000)} W`} />
                  <RowStat label="Flight Time (80%)" value={`${aero.enduranceMin.toFixed(1)} min`} />
                  <RowStat label="Est. Path Range" value={`${aero.rangeKm.toFixed(1)} km`} />
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs font-bold text-slate-800 mb-3">
                {lang === 'id'
                  ? 'Pilihan Paket Baterai LiPo 3S (11.1 V Nominal)'
                  : '3S LiPo Battery Pack Options (11.1 V Nominal)'}
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() =>
                    onChangeFlightParams({ batteryPackConfig: 'lipo_3s_1800' })
                  }
                  className={`px-4 py-2 rounded-md text-xs font-semibold border cursor-pointer ${
                    flightParams.batteryPackConfig === 'lipo_3s_1800'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  3S 1800 mAh 45C LiPo (20.0 Wh · 155 g)
                </button>
                <button
                  onClick={() =>
                    onChangeFlightParams({ batteryPackConfig: 'lipo_3s_2200' })
                  }
                  className={`px-4 py-2 rounded-md text-xs font-semibold border cursor-pointer ${
                    flightParams.batteryPackConfig === 'lipo_3s_2200'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  3S 2200 mAh 45C LiPo (24.4 Wh · 190 g)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 4. WIRING, ELECTRONICS, MCU MAINBOARD, REMOTE TX & FIRMWARE */}
        {activeTab === 'wiring' && (
          <div className="space-y-4">
            {/* Sub-tab switcher for Electrical System, MCU Schematics & Code */}
            <div className="bg-white border border-slate-200 rounded-xl p-2 flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'overview', labelId: 'Skema Kelistrikan Pesawat', labelEn: 'Aircraft Power & Wiring' },
                  { id: 'mainboard', labelId: 'Mainboard MCU (STM32F405)', labelEn: 'Mainboard MCU (STM32F405)' },
                  { id: 'remote', labelId: 'Remote TX (ESP32-S3)', labelEn: 'Remote TX (ESP32-S3)' },
                  { id: 'pcb', labelId: 'Skema PCB (2-Layer)', labelEn: 'PCB Layout (2-Layer)' },
                  { id: 'firmware', labelId: 'Program / Firmware (C++)', labelEn: 'Firmware Code (C++)' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setWiringView(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    wiringView === tab.id
                      ? 'bg-indigo-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {lang === 'id' ? tab.labelId : tab.labelEn}
                </button>
              ))}
            </div>

            {wiringView === 'mainboard' && <MainboardSchematicView lang={lang} />}
            {wiringView === 'remote' && <RemoteTxSchematicView lang={lang} />}
            {wiringView === 'pcb' && <PcbLayoutView lang={lang} />}
            {wiringView === 'firmware' && <FirmwareCodePanel lang={lang} />}

            {wiringView === 'overview' && (
              <>
                <div className="bg-[#0b1220] text-slate-100 border border-slate-800 rounded-xl p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <h3 className="text-sm font-bold text-white">
                        {lang === 'id'
                          ? 'RC 1:36 TwinJet-40 · Skema Kelistrikan, Avionik & Aktuator Lengkap'
                      : 'RC 1:36 TwinJet-40 · Complete Electrical, Avionics & Actuator Schematic'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5 font-mono-tabular">
                    LiPo 3S: {aero.busVoltageV.toFixed(1)} VDC · {aero.batteryCurrentA.toFixed(1)} A ·{' '}
                    {Math.round(aero.electricalDrawKw * 1000)} W · UBEC 5.0 V (3 A) · RX 2.4 GHz 7-CH
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono-tabular">
                  <span className="inline-flex items-center gap-1"><span className="w-3 h-1 bg-red-500 inline-block" /> +11.1V/+5V</span>
                  <span className="inline-flex items-center gap-1"><span className="w-3 h-1 bg-slate-400 inline-block" /> GND</span>
                  <span className="inline-flex items-center gap-1"><span className="w-3 h-1 bg-orange-400 inline-block" /> PWM Sig</span>
                  <span className="inline-flex items-center gap-1"><span className="w-3 h-1 bg-sky-400 inline-block" /> 3-Phase U/V/W</span>
                </div>
              </div>

              <svg viewBox="0 0 920 470" className="w-full h-auto bg-[#0f172a] rounded-lg border border-slate-800">
                <defs>
                  <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                    <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.6" />
                  </pattern>
                </defs>
                <rect width="920" height="470" fill="url(#grid)" />

                {/* 16 AWG DC Power Y-Harness (LiPo → XT60 → Dual 25A ESC & 5V UBEC) */}
                <path d="M 460 156 L 460 124 L 220 124 L 220 100" fill="none" stroke="#ef4444" strokeWidth="3.2" />
                <path d="M 460 124 L 700 124 L 700 100" fill="none" stroke="#ef4444" strokeWidth="3.2" />
                <path d="M 466 156 L 466 130 L 226 130 L 226 100" fill="none" stroke="#64748b" strokeWidth="2.2" />
                <path d="M 466 130 L 706 130 L 706 100" fill="none" stroke="#64748b" strokeWidth="2.2" />

                {/* 3-Phase Brushless Wires (ESC → 40mm EDF Motors) */}
                {[
                  { x: 120, y1: 58, x2: 145 },
                  { x: 750, y1: 58, x2: 775 },
                ].map((m, idx) => (
                  <g key={idx}>
                    <line x1={m.x} y1={m.y1 - 8} x2={m.x + 25} y2={m.y1 - 8} stroke="#ef4444" strokeWidth="2" />
                    <line x1={m.x} y1={m.y1} x2={m.x + 25} y2={m.y1} stroke="#38bdf8" strokeWidth="2" />
                    <line x1={m.x} y1={m.y1 + 8} x2={m.x + 25} y2={m.y1 + 8} stroke="#94a3b8" strokeWidth="2" />
                  </g>
                ))}

                {/* Power Feed from XT60 → 5V UBEC → RX 2.4 GHz & 3-Axis Gyro */}
                <line x1="460" y1="226" x2="460" y2="250" stroke="#ef4444" strokeWidth="2.4" />
                <line x1="390" y1="274" x2="340" y2="274" stroke="#ef4444" strokeWidth="2" />
                <line x1="530" y1="274" x2="580" y2="274" stroke="#f97316" strokeWidth="2" strokeDasharray="5 3" />

                {/* Throttle CH3 PWM from RX → L/R ESC */}
                <path d="M 215 250 L 215 100" fill="none" stroke="#f97316" strokeWidth="1.6" strokeDasharray="4 3" />
                <path d="M 650 250 L 650 100" fill="none" stroke="#f97316" strokeWidth="1.6" strokeDasharray="4 3" />

                {/* 5V + PWM Signal Bus from RX/Gyro → All Servos & Retract Motorizers */}
                <path d="M 460 298 L 460 338 L 95 338 L 95 360" fill="none" stroke="#f97316" strokeWidth="1.9" strokeDasharray="5 3" />
                <path d="M 460 338 L 825 338 L 825 360" fill="none" stroke="#f97316" strokeWidth="1.9" strokeDasharray="5 3" />
                {[240, 385, 535, 680].map((px) => (
                  <line key={px} x1={px} y1="338" x2={px} y2="360" stroke="#f97316" strokeWidth="1.9" strokeDasharray="5 3" />
                ))}

                {/* LEFT 40mm EDF MOTOR + 25A ESC */}
                <rect x="24" y="24" width="96" height="72" rx="6" fill="#172554" stroke="#10b981" strokeWidth="1.5" />
                <text x="72" y="48" fill="#10b981" fontSize="10" fontWeight="700" textAnchor="middle">EDF L 40mm</text>
                <text x="72" y="64" fill="#e2e8f0" fontSize="9.5" fontFamily="monospace" textAnchor="middle">4300 KV · 3S</text>
                <text x="72" y="80" fill="#94a3b8" fontSize="9.5" fontFamily="monospace" textAnchor="middle">{aero.thrustLeftN.toFixed(2)} N</text>

                <rect x="145" y="24" width="165" height="76" rx="6" fill="#111a2e" stroke="#0284c7" strokeWidth="1.6" />
                <text x="158" y="46" fill="#38bdf8" fontSize="10.5" fontWeight="700">LEFT 25 A ESC</text>
                <text x="158" y="63" fill="#e2e8f0" fontSize="10" fontFamily="monospace">
                  {aero.n2PctLeft.toFixed(1)}k RPM · {Math.round(aero.egtCelsiusLeft)}°C
                </text>
                <text x="158" y="79" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
                  CH3 Thr: {flightParams.throttleLeftPct}% · U/V/W
                </text>
                <text x="158" y="92" fill="#f59e0b" fontSize="8.5" fontFamily="monospace">16 AWG IN · Heatsink</text>

                {/* RIGHT 25A ESC + 40mm EDF MOTOR */}
                <rect x="610" y="24" width="140" height="76" rx="6" fill="#111a2e" stroke="#0284c7" strokeWidth="1.6" />
                <text x="622" y="46" fill="#38bdf8" fontSize="10.5" fontWeight="700">RIGHT 25 A ESC</text>
                <text x="622" y="63" fill="#e2e8f0" fontSize="10" fontFamily="monospace">
                  {aero.n2PctRight.toFixed(1)}k RPM · {Math.round(aero.egtCelsiusRight)}°C
                </text>
                <text x="622" y="79" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
                  CH3 Thr: {flightParams.throttleRightPct}% · U/V/W
                </text>
                <text x="622" y="92" fill="#f59e0b" fontSize="8.5" fontFamily="monospace">16 AWG IN · Heatsink</text>

                <rect x="775" y="24" width="120" height="72" rx="6" fill="#172554" stroke="#10b981" strokeWidth="1.5" />
                <text x="835" y="48" fill="#10b981" fontSize="10" fontWeight="700" textAnchor="middle">EDF R 40mm</text>
                <text x="835" y="64" fill="#e2e8f0" fontSize="9.5" fontFamily="monospace" textAnchor="middle">4300 KV · 3S</text>
                <text x="835" y="80" fill="#94a3b8" fontSize="9.5" fontFamily="monospace" textAnchor="middle">{aero.thrustRightN.toFixed(2)} N</text>

                {/* CENTRAL 3S LiPo BATTERY + XT60 + JST-XH */}
                <rect x="330" y="156" width="260" height="70" rx="6" fill="#111a2e" stroke="#facc15" strokeWidth="2" />
                <text x="348" y="178" fill="#facc15" fontSize="11.5" fontWeight="700">3S LiPo PACK · XT60 (16 AWG)</text>
                <text x="348" y="196" fill="#e2e8f0" fontSize="10.5" fontFamily="monospace">
                  {(aero.batteryCapacityKwh * 1000).toFixed(1)} Wh · {aero.busVoltageV.toFixed(1)} V · SoC {flightParams.batterySocPct}%
                </text>
                <text x="348" y="213" fill="#38bdf8" fontSize="10" fontFamily="monospace">
                  Load: {aero.batteryCurrentA.toFixed(1)} A ({Math.round(aero.electricalDrawKw * 1000)} W) · JST-XH 4-Pin
                </text>

                {/* 5V UBEC */}
                <rect x="390" y="250" width="140" height="48" rx="6" fill="#450a0a" stroke="#ef4444" strokeWidth="1.5" />
                <text x="460" y="271" fill="#fca5a5" fontSize="10.5" fontWeight="700" textAnchor="middle">5 V / 3 A UBEC</text>
                <text x="460" y="287" fill="#fecaca" fontSize="9" fontFamily="monospace" textAnchor="middle">Step-Down Regulated</text>

                {/* 2.4 GHz RECEIVER */}
                <rect x="145" y="250" width="195" height="48" rx="6" fill="#082f49" stroke="#38bdf8" strokeWidth="1.5" />
                <text x="242" y="270" fill="#7dd3fc" fontSize="10.5" fontWeight="700" textAnchor="middle">2.4 GHz RECEIVER (7-CH)</text>
                <text x="242" y="286" fill="#e0f2fe" fontSize="9" fontFamily="monospace" textAnchor="middle">Dual Diversity Ant · PWM Out</text>

                {/* 3-AXIS GYRO / FLIGHT CONTROLLER */}
                <rect x="580" y="250" width="195" height="48" rx="6" fill="#052e16" stroke="#22c55e" strokeWidth="1.5" />
                <text x="677" y="270" fill="#86efac" fontSize="10.5" fontWeight="700" textAnchor="middle">3-AXIS GYRO / FC</text>
                <text x="677" y="286" fill="#dcfce7" fontSize="9" fontFamily="monospace" textAnchor="middle">Roll/Pitch/Yaw Stabilizer</text>

                {/* 6 ACTUATOR / MOTORIZER CARDS (BOTTOM ROW) */}
                {[
                  { x: 24, ch: 'CH1 · AILERON L/R', type: '2× 5g Digital Servo', link: 'Horn + 1.2mm Rod', val: `${flightParams.aileronDeg}°` },
                  { x: 170, ch: 'CH2 · ELEVATOR', type: '5g Micro Servo', link: 'U-Wire + Pushrod', val: `${flightParams.elevatorDeg}°` },
                  { x: 316, ch: 'CH4 · RUDDER', type: '5g Micro Servo', link: 'Horn + Pushrod', val: `${flightParams.rudderDeg}°` },
                  { x: 462, ch: 'CH5 · FLAP L/R', type: '2× 5g Micro Servo', link: 'Arm + Track Horn', val: `${flightParams.flapDeg}°` },
                  { x: 608, ch: 'CH6 · SPOILER', type: '2× 5g Micro Servo', link: 'Torque Rod Link', val: `${flightParams.spoilerDeg}°` },
                  { x: 754, ch: 'CH7 · RETRACT + NWS', type: '3× Worm Motorizer', link: 'Leadscrew + Tiller', val: flightParams.gearDown ? 'DOWN' : 'UP' },
                ].map((b) => (
                  <g key={b.ch}>
                    <rect x={b.x} y="360" width="142" height="90" rx="6" fill="#111a2e" stroke="#3b82f6" strokeWidth="1.4" />
                    <text x={b.x + 8} y="379" fill="#60a5fa" fontSize="9" fontWeight="700">{b.ch}</text>
                    <text x={b.x + 8} y="397" fill="#f8fafc" fontSize="9.5" fontFamily="monospace">{b.type}</text>
                    <text x={b.x + 8} y="413" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">{b.link}</text>
                    <rect x={b.x + 8} y="423" width="126" height="19" rx="3" fill="#1e293b" />
                    <text x={b.x + 71} y="436" fill="#fbbf24" fontSize="10" fontWeight="700" fontFamily="monospace" textAnchor="middle">
                      {b.val}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            {/* 5V UBEC POWER, CURRENT & ACTUATOR MASS BUDGET */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  label: lang === 'id' ? 'Total Aktuator & Bobot Ref.' : 'Actuator Count & Ref. Mass',
                  value: '9× Servo + 3× Retract',
                  sub: lang === 'id' ? '≈ 66 g total (45 g servo + 21 g retract)*' : '≈ 66 g total (45 g servos + 21 g retracts)*',
                  tone: 'text-slate-900',
                },
                {
                  label: lang === 'id' ? 'Arus Rata-Rata Bus 5 V' : '5 V Bus Typical Load',
                  value: '≈ 1.35 A',
                  sub: lang === 'id' ? 'Terbang normal (RX + Gyro + servo aktif)' : 'Normal flight (RX + Gyro + active servos)',
                  tone: 'text-emerald-700',
                },
                {
                  label: lang === 'id' ? 'Beban Puncak / Stall Maks.' : 'Peak / Worst-Case Stall',
                  value: '≈ 2.75 A / 4.8 A†',
                  sub: lang === 'id' ? 'UBEC 5 V: 3 A kontinyu · 5 A burst (3 dtk)' : '5 V UBEC: 3 A cont. · 5 A burst (3 s)',
                  tone: 'text-amber-700',
                },
                {
                  label: lang === 'id' ? 'Standar Sinyal PWM' : 'Standard PWM Signal',
                  value: '50 Hz · 1500 µs',
                  sub: lang === 'id' ? '1000–2000 µs · Deadband ≤ 4 µs' : '1000–2000 µs · Deadband ≤ 4 µs',
                  tone: 'text-sky-700',
                },
              ].map((stat) => (
                <div key={stat.label} className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{stat.label}</div>
                  <div className={`text-sm font-bold font-mono-tabular mt-0.5 ${stat.tone}`}>{stat.value}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">{stat.sub}</div>
                </div>
              ))}
            </div>

            {/* DETAILED ACTUATOR, SERVO & ELECTRONICS SPEC TABLE */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-slate-900">
                  {lang === 'id'
                    ? 'Spesifikasi Lengkap Servo, Motorizer Roda & Elektronika (Skala 1:36 RC)'
                    : 'Complete Servo, Retract Motorizer & Electronics Specifications (1:36 RC)'}
                </h4>
                <span className="text-[10px] font-mono-tabular text-slate-500">
                  {lang === 'id' ? 'Ref. kelas ES08D / SG51R / 10–15 g Servoless' : 'Ref. ES08D / SG51R / 10–15 g Servoless class'}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[10.5px] text-left border-collapse min-w-[980px]">
                  <thead className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2">{lang === 'id' ? 'Komponen (Qty)' : 'Component (Qty)'}</th>
                      <th className="px-2.5 py-2">{lang === 'id' ? 'Kanal' : 'Ch.'}</th>
                      <th className="px-2.5 py-2">{lang === 'id' ? 'Tegangan, Torsi & Kec.' : 'Voltage, Torque & Speed'}</th>
                      <th className="px-2.5 py-2">{lang === 'id' ? 'Arus (Idle / Run / Stall)' : 'Current (Idle / Run / Stall)'}</th>
                      <th className="px-2.5 py-2">{lang === 'id' ? 'Dimensi, Bobot & Gear' : 'Dimensions, Mass & Gear'}</th>
                      <th className="px-2.5 py-2">{lang === 'id' ? 'PWM, Horn & Travel' : 'PWM, Horn & Travel'}</th>
                      <th className="px-3 py-2">{lang === 'id' ? 'Linkage & Konektor' : 'Linkage & Connector'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 align-top">
                    {[
                      {
                        name: lang === 'id' ? 'Retract Roda Depan & Utama (3×)' : 'Nose & Main Retract Units (3×)',
                        ch: 'CH7',
                        rating: '4.8–6.0 V · 90° arc · ~2.5 s/siklus · maks. beban ~1.0 kg',
                        current: '3 mA / 250 mA / 800 mA per unit (auto-cutoff ~10 s)',
                        mech: lang === 'id' ? '29×16×13 mm · 7 g/unit · Worm-drive kuningan + rel Al CNC' : '29×16×13 mm · 7 g/unit · Brass worm-drive + CNC Al rail',
                        pwm: lang === 'id' ? '≤1300 µs UP · ≥1700 µs DOWN (switch 2-pos)' : '≤1300 µs UP · ≥1700 µs DOWN (2-pos switch)',
                        link: lang === 'id' ? 'Trunnion baja 2.0 mm Ø · 3-pin JR ke RX (2-wire ke motor DC internal)' : '2.0 mm Ø steel trunnion · 3-pin JR to RX (2-wire internal DC motor)',
                      },
                      {
                        name: lang === 'id' ? 'Servo Kemudi Roda Depan / NWS (1×)' : 'Nose Wheel Steering / NWS Servo (1×)',
                        ch: 'CH4 (Y-mix)',
                        rating: '4.8–6.0 V · 0.8 / 1.0 kg·cm · 0.12 / 0.10 s/60°',
                        current: '5 mA / 140 mA / 550 mA',
                        mech: lang === 'id' ? '21.2×9.2×18.8 mm · 5 g · Digital · Metal/POM hybrid gear' : '21.2×9.2×18.8 mm · 5 g · Digital · Metal/POM hybrid gear',
                        pwm: lang === 'id' ? '50 Hz · 1500 µs · DB ≤4 µs · Horn 7 mm · ±45° (mix RUD)' : '50 Hz · 1500 µs · DB ≤4 µs · 7 mm horn · ±45° (RUD mix)',
                        link: lang === 'id' ? 'Pushrod 1.0 mm ke tiller arm collar · 3-pin PWM 26 AWG' : '1.0 mm rod to steering collar tiller arm · 3-pin PWM 26 AWG',
                      },
                      {
                        name: lang === 'id' ? 'Servo Flap Kiri & Kanan (2×)' : 'Left & Right Flap Servos (2×)',
                        ch: 'CH5',
                        rating: '4.8–6.0 V · 0.8 / 1.0 kg·cm · 0.12 / 0.10 s/60°',
                        current: '5 mA / 150 mA / 580 mA per unit',
                        mech: lang === 'id' ? '21.2×9.2×18.8 mm · 5 g/unit · Metal gear (tahan beban drag)' : '21.2×9.2×18.8 mm · 5 g/unit · Metal gear (drag-load rated)',
                        pwm: lang === 'id' ? '50 Hz · 1000–2000 µs · Horn 8 mm · 0°–40° (slow 1.2 s di TX)' : '50 Hz · 1000–2000 µs · 8 mm horn · 0°–40° (TX slow 1.2 s)',
                        link: lang === 'id' ? 'Pushrod baja 1.2 mm ke horn flap · Y-harness 26 AWG (cek arah mirror)' : '1.2 mm steel rod to flap horn · 26 AWG Y-harness (check reverse)',
                      },
                      {
                        name: lang === 'id' ? 'Servo Spoiler / Airbrake (2×)' : 'Spoiler / Airbrake Servos (2×)',
                        ch: 'CH6',
                        rating: '4.8–6.0 V · 0.8 / 1.0 kg·cm · 0.12 / 0.10 s/60°',
                        current: '5 mA / 130 mA / 500 mA per unit',
                        mech: lang === 'id' ? '21.2×9.2×18.8 mm · 5 g/unit · POM/nylon gear' : '21.2×9.2×18.8 mm · 5 g/unit · POM/nylon gear',
                        pwm: lang === 'id' ? '50 Hz · 1000–2000 µs · Horn 6 mm · 0°–45° (5 panel/sayap)' : '50 Hz · 1000–2000 µs · 6 mm horn · 0°–45° (5 panels/wing)',
                        link: lang === 'id' ? 'Arm memutar torque rod spanwise · 3-pin PWM 26 AWG' : 'Arm drives spanwise torque rod · 3-pin PWM 26 AWG',
                      },
                      {
                        name: lang === 'id' ? 'Servo Aileron Kiri & Kanan (2×)' : 'Left & Right Aileron Servos (2×)',
                        ch: 'CH1',
                        rating: '4.8–6.0 V · 0.8 / 1.0 kg·cm · 0.12 / 0.10 s/60°',
                        current: '5 mA / 140 mA / 550 mA per unit',
                        mech: lang === 'id' ? '21.2×9.2×18.8 mm · 5 g/unit · Digital · Coreless / brushed' : '21.2×9.2×18.8 mm · 5 g/unit · Digital · Coreless / brushed',
                        pwm: lang === 'id' ? '50 Hz · DB ≤4 µs · Horn 7 mm · ±25° (expo +30% di TX)' : '50 Hz · DB ≤4 µs · 7 mm horn · ±25° (+30% TX expo)',
                        link: lang === 'id' ? 'Pushrod Z-bend 1.2 mm ke horn nilon · Y-harness 26 AWG' : '1.2 mm Z-bend steel rod to nylon horn · 26 AWG Y-harness',
                      },
                      {
                        name: lang === 'id' ? 'Servo Elevator (1×)' : 'Elevator Servo (1×)',
                        ch: 'CH2',
                        rating: '4.8–6.0 V · 0.8 / 1.0 kg·cm · 0.12 / 0.10 s/60°',
                        current: '5 mA / 140 mA / 550 mA',
                        mech: lang === 'id' ? '21.2×9.2×18.8 mm · 5 g · Digital · Metal gear (presisi pitch)' : '21.2×9.2×18.8 mm · 5 g · Digital · Metal gear (pitch precision)',
                        pwm: lang === 'id' ? '50 Hz · DB ≤4 µs · Horn 7 mm · ±20° (expo +25% di TX)' : '50 Hz · DB ≤4 µs · 7 mm horn · ±20° (+25% TX expo)',
                        link: lang === 'id' ? 'Pushrod karbon + joiner U baja 1.5 mm L–R · Ext. 26 AWG' : 'Carbon pushrod + 1.5 mm steel U-joiner L–R · 26 AWG ext.',
                      },
                      {
                        name: lang === 'id' ? 'Servo Rudder (1×)' : 'Rudder Servo (1×)',
                        ch: 'CH4',
                        rating: '4.8–6.0 V · 0.8 / 1.0 kg·cm · 0.12 / 0.10 s/60°',
                        current: '5 mA / 140 mA / 550 mA',
                        mech: lang === 'id' ? '21.2×9.2×18.8 mm · 5 g · Digital · Metal/POM hybrid gear' : '21.2×9.2×18.8 mm · 5 g · Digital · Metal/POM hybrid gear',
                        pwm: lang === 'id' ? '50 Hz · DB ≤4 µs · Horn 7 mm · ±25° (mix ke NWS)' : '50 Hz · DB ≤4 µs · 7 mm horn · ±25° (mixed to NWS)',
                        link: lang === 'id' ? 'Pushrod berselongsong nilon ke horn pangkal · Ext. 26 AWG' : 'Sleeved pushrod to rudder root horn · 26 AWG ext.',
                      },
                      {
                        name: lang === 'id' ? 'Dual ESC 25 A & Motor EDF 40 mm (2×)' : 'Dual 25 A ESC & 40 mm EDF Motors (2×)',
                        ch: 'CH3',
                        rating: '2S–3S LiPo (7.4–12.6 V) · 25 A cont / 30 A burst · 4,300 KV',
                        current: lang === 'id' ? '~14 A peak/unit (~28 A total · ~310 W)' : '~14 A peak/unit (~28 A total · ~310 W)',
                        mech: lang === 'id' ? 'Rotor 11-bilah 40 mm Ø · Inrunner + heatsink aluminium' : '11-blade 40 mm Ø impeller · Inrunner + Al heatsink',
                        pwm: lang === 'id' ? '50 Hz (1000–2000 µs) · LVC 3.2 V/cell · 8–16 kHz timing Auto' : '50 Hz (1000–2000 µs) · LVC 3.2 V/cell · 8–16 kHz Auto timing',
                        link: lang === 'id' ? '16 AWG XT60 IN · 3-fasa U/V/W OUT (putus kabel merah BEC!)' : '16 AWG XT60 IN · 3-phase U/V/W OUT (remove red BEC lead!)',
                      },
                      {
                        name: 'UBEC 5 V / 3 A + RX 2.4 GHz + Gyro',
                        ch: 'BUS',
                        rating: 'IN 2S–6S LiPo · OUT 5.0 V ±2% (ripple <30 mV) · 3 A / 5 A peak',
                        current: 'RX ~60 mA · Gyro ~40 mA · Quiescent ~15 mA',
                        mech: lang === 'id' ? '7-CH Diversity RX · 3-Axis MEMS Gyro/FC · Antena ganda 90°' : '7-CH Diversity RX · 3-Axis MEMS Gyro/FC · Dual 90° antennas',
                        pwm: lang === 'id' ? 'Failsafe throttle 1000 µs · Mode Gyro: Off / Stabilize' : 'Failsafe throttle 1000 µs · Gyro mode: Off / Stabilize',
                        link: lang === 'id' ? 'Bus teregulasi 5 V + plug balance JST-XH 4-pin (LiPo 3S)' : 'Regulated 5 V bus + JST-XH 4-pin balance plug (3S LiPo)',
                      },
                    ].map((row) => (
                      <tr key={row.name} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-semibold text-slate-900 whitespace-nowrap">{row.name}</td>
                        <td className="px-2.5 py-2 font-mono-tabular text-sky-700 font-semibold whitespace-nowrap">{row.ch}</td>
                        <td className="px-2.5 py-2 font-mono-tabular">{row.rating}</td>
                        <td className="px-2.5 py-2 font-mono-tabular text-slate-600">{row.current}</td>
                        <td className="px-2.5 py-2">{row.mech}</td>
                        <td className="px-2.5 py-2 font-mono-tabular text-slate-600">{row.pwm}</td>
                        <td className="px-3 py-2 text-slate-600">{row.link}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-4 py-2.5 bg-amber-50/70 border-t border-amber-200/70 text-[10.5px] text-amber-900 space-y-1">
                <p>
                  <span className="font-bold">{lang === 'id' ? 'Catatan Kelistrikan & Kalibrasi:' : 'Wiring & Calibration Notes:'}</span>{' '}
                  {lang === 'id'
                    ? '†Jangan biarkan ke-3 retract macet (stall) bersamaan saat flap/aileron menahan beban penuh karena arus total bisa menembus 4.8 A; gunakan UBEC 5 V eksternal dan lepas kabel merah (+5 V) pada konektor sinyal kedua ESC agar tidak terjadi backfeed.'
                    : '†Avoid stalling all 3 retracts simultaneously under heavy servo load (worst-case stall can reach ~4.8 A); always power the bus from the external 5 V UBEC and disconnect the red (+5 V) lead from both ESC signal plugs to prevent BEC backfeed.'}
                </p>
                <p className="text-[10px] text-amber-800/90">
                  {lang === 'id'
                    ? '*Bobot referensi aktuator (≈ 66 g) sudah dialokasikan ke dalam sub-rakitan model 1:36 RC (total 640 g kering / 650 g AUW). Jarak lubang baut mounting servo 5 g umumnya 25.0 mm dengan lubang horn ke-2 (±7 mm) sebagai titik awal netral 1500 µs.'
                    : '*Reference actuator mass (≈ 66 g) is accounted for inside the 1:36 RC sub-assemblies (640 g dry / 650 g AUW). Typical 5 g micro servo mounting hole spacing is 25.0 mm; start linkage setup at the 2nd horn hole (~7 mm radius) centered at 1500 µs.'}
                </p>
              </div>
            </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const RowStat: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex justify-between gap-2 py-0.5 border-b border-slate-100 last:border-none">
    <span className="text-slate-500">{label}</span>
    <span className="font-semibold text-slate-900">{value}</span>
  </div>
);

const SvgLinePlot: React.FC<{
  title: string;
  xLabel: string;
  yLabel: string;
  points: { x: number; y: number }[];
  currentPoint: { x: number; y: number };
  stroke: string;
}> = ({ title, xLabel, yLabel, points, currentPoint, stroke }) => {
  const w = 440;
  const h = 240;
  const pad = 40;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys, 0);
  const maxY = Math.max(...ys, 0.1);

  const mapX = (x: number) =>
    pad + ((x - minX) / (maxX - minX || 1)) * (w - pad * 1.5);
  const mapY = (y: number) =>
    h - pad - ((y - minY) / (maxY - minY || 1)) * (h - pad * 1.5);

  const pathD = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapX(p.x).toFixed(1)} ${mapY(p.y).toFixed(1)}`)
    .join(' ');

  const cx = mapX(Math.max(minX, Math.min(maxX, currentPoint.x)));
  const cy = mapY(Math.max(minY, Math.min(maxY, currentPoint.y)));

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4">
      <div className="text-xs font-bold text-slate-900 mb-2">{title}</div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto">
        <line x1={pad} y1={h - pad} x2={w - 15} y2={h - pad} stroke="#94a3b8" strokeWidth="1" />
        <line x1={pad} y1={15} x2={pad} y2={h - pad} stroke="#94a3b8" strokeWidth="1" />
        <path d={pathD} fill="none" stroke={stroke} strokeWidth="2.2" />
        <circle cx={cx} cy={cy} r="5" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.5" />
        <text x={w - 45} y={h - 12} fontSize="10" fill="#64748b" fontFamily="monospace">
          {xLabel}
        </text>
        <text x={8} y={24} fontSize="10" fill="#64748b" fontFamily="monospace">
          {yLabel}
        </text>
        <text x={pad + 8} y={h - pad - 8} fontSize="10" fill="#0f172a" fontFamily="monospace">
          Now: ({currentPoint.x.toFixed(2)}, {currentPoint.y.toFixed(2)})
        </text>
      </svg>
    </div>
  );
};

const SvgDualSpeedPlot: React.FC<{
  title: string;
  points: { speedMs: number; dragN: number; thrustAvailableN: number }[];
  currentSpeedMs: number;
}> = ({ title, points, currentSpeedMs }) => {
  const w = 440;
  const h = 240;
  const pad = 42;
  const minX = 6;
  const maxX = 34;
  const maxY = Math.max(
    ...points.map((p) => Math.max(p.dragN, p.thrustAvailableN)),
    2.0
  );

  const mapX = (x: number) =>
    pad + ((x - minX) / (maxX - minX)) * (w - pad * 1.5);
  const mapY = (yN: number) =>
    h - pad - (yN / (maxY || 1)) * (h - pad * 1.5);

  const dragPath = points
    .map(
      (p, i) =>
        `${i === 0 ? 'M' : 'L'} ${mapX(p.speedMs).toFixed(1)} ${mapY(
          p.dragN
        ).toFixed(1)}`
    )
    .join(' ');

  const thrustPath = points
    .map(
      (p, i) =>
        `${i === 0 ? 'M' : 'L'} ${mapX(p.speedMs).toFixed(1)} ${mapY(
          p.thrustAvailableN
        ).toFixed(1)}`
    )
    .join(' ');

  const curX = mapX(Math.max(minX, Math.min(maxX, currentSpeedMs)));

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold text-slate-900">{title}</span>
        <span className="text-[10px] font-mono-tabular text-slate-500">
          <span className="text-emerald-600 font-semibold">─ Thrust</span> ·{' '}
          <span className="text-rose-600 font-semibold">─ Drag</span>
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto">
        <line x1={pad} y1={h - pad} x2={w - 15} y2={h - pad} stroke="#94a3b8" strokeWidth="1" />
        <line x1={pad} y1={15} x2={pad} y2={h - pad} stroke="#94a3b8" strokeWidth="1" />
        <path d={thrustPath} fill="none" stroke="#10b981" strokeWidth="2.2" />
        <path d={dragPath} fill="none" stroke="#e11d48" strokeWidth="2.2" />
        <line
          x1={curX}
          y1={18}
          x2={curX}
          y2={h - pad}
          stroke="#f59e0b"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <text x={w - 50} y={h - 12} fontSize="10" fill="#64748b" fontFamily="monospace">
          V [m/s]
        </text>
        <text x={8} y={24} fontSize="10" fill="#64748b" fontFamily="monospace">
          N
        </text>
      </svg>
    </div>
  );
};
