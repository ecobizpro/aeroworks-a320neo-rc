import React from 'react';
import {
  generatePolarSweep,
  generateSpeedSweep,
  AIRCRAFT_CONSTANTS,
} from '../physics/aerodynamics';
import { AeroResults, FlightParams, Language, TopTab } from '../types/cad';
import { AerodynamicMathJaxCalculator } from './AerodynamicMathJaxCalculator';
import { MathJaxFormula } from './MathJaxFormula';

interface AnalysisViewsProps {
  lang: Language;
  activeTab: TopTab;
  flightParams: FlightParams;
  aero: AeroResults;
  onReturnTo3D: () => void;
  onChangeFlightParams: (patch: Partial<FlightParams>) => void;
}

export const AnalysisViews: React.FC<AnalysisViewsProps> = ({
  lang,
  activeTab,
  flightParams,
  aero,
  onReturnTo3D,
  onChangeFlightParams,
}) => {
  const polars = generatePolarSweep(flightParams);
  const speedSweep = generateSpeedSweep(flightParams);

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
              RC 1:36 A320neo Twin 40 mm EDF · S ={' '}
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

        {/* 4. WIRING & BUS SCHEMATIC */}
        {activeTab === 'wiring' && (
          <div className="bg-[#0b1220] text-slate-100 border border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-white">
                  RC 1:36 A320neo · 3S LiPo, Dual 25 A ESC &amp; 5 V UBEC Schematic
                </h3>
                <p className="text-xs text-slate-400 mt-0.5 font-mono-tabular">
                  LiPo Voltage: {aero.busVoltageV.toFixed(1)} VDC · Total Current:{' '}
                  {aero.batteryCurrentA.toFixed(1)} A · Power Draw:{' '}
                  {Math.round(aero.electricalDrawKw * 1000)} W
                </p>
              </div>
            </div>

            <svg viewBox="0 0 860 360" className="w-full h-auto bg-[#0f172a] rounded-lg border border-slate-800">
              {/* Grid lines */}
              <defs>
                <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.6" />
                </pattern>
              </defs>
              <rect width="860" height="360" fill="url(#grid)" />

              {/* Left EDF Branch */}
              <path d="M 430 140 L 430 110 L 180 110 L 180 80" fill="none" stroke="#f59e0b" strokeWidth="3" />
              {/* Right EDF Branch */}
              <path d="M 430 140 L 430 110 L 680 110 L 680 80" fill="none" stroke="#f59e0b" strokeWidth="3" />
              {/* 5 V UBEC / PWM Servo Bus */}
              <path d="M 430 220 L 430 275 L 150 275" fill="none" stroke="#0ea5e9" strokeWidth="2" strokeDasharray="5 3" />
              <path d="M 430 275 L 710 275" fill="none" stroke="#0ea5e9" strokeWidth="2" strokeDasharray="5 3" />

              {/* Left Wing EDF Block */}
              <rect x="65" y="20" width="230" height="68" rx="6" fill="#111a2e" stroke="#10b981" strokeWidth="1.5" />
              <text x="80" y="44" fill="#10b981" fontSize="11" fontWeight="700">LEFT 40MM EDF + 25A ESC</text>
              <text x="80" y="62" fill="#e2e8f0" fontSize="11" fontFamily="monospace">
                {aero.n2PctLeft.toFixed(1)}k RPM · {Math.round(aero.egtCelsiusLeft)}°C
              </text>
              <text x="80" y="78" fill="#94a3b8" fontSize="10" fontFamily="monospace">
                Thrust: {aero.thrustLeftN.toFixed(2)} N ({flightParams.throttleLeftPct}%)
              </text>

              {/* Right Wing EDF Block */}
              <rect x="565" y="20" width="230" height="68" rx="6" fill="#111a2e" stroke="#10b981" strokeWidth="1.5" />
              <text x="580" y="44" fill="#10b981" fontSize="11" fontWeight="700">RIGHT 40MM EDF + 25A ESC</text>
              <text x="580" y="62" fill="#e2e8f0" fontSize="11" fontFamily="monospace">
                {aero.n2PctRight.toFixed(1)}k RPM · {Math.round(aero.egtCelsiusRight)}°C
              </text>
              <text x="580" y="78" fill="#94a3b8" fontSize="10" fontFamily="monospace">
                Thrust: {aero.thrustRightN.toFixed(2)} N ({flightParams.throttleRightPct}%)
              </text>

              {/* Central 3S LiPo Battery Bank */}
              <rect x="285" y="140" width="290" height="80" rx="6" fill="#111a2e" stroke="#f59e0b" strokeWidth="2" />
              <text x="305" y="164" fill="#f59e0b" fontSize="12" fontWeight="700">3S LiPo BATTERY PACK (XT60)</text>
              <text x="305" y="184" fill="#e2e8f0" fontSize="11" fontFamily="monospace">
                {(aero.batteryCapacityKwh * 1000).toFixed(1)} Wh · {aero.busVoltageV.toFixed(1)} VDC · SoC {flightParams.batterySocPct}%
              </text>
              <text x="305" y="202" fill="#38bdf8" fontSize="11" fontFamily="monospace">
                Load: {aero.batteryCurrentA.toFixed(1)} A ({Math.round(aero.electricalDrawKw * 1000)} W)
              </text>

              {/* RX / 5V Servo Actuators Bottom Row */}
              {[
                { x: 60, title: 'CH5/6 FLAP & SPLR', val: `${flightParams.flapDeg}° / ${flightParams.spoilerDeg}°` },
                { x: 255, title: 'CH1 AILERONS (5g)', val: `${flightParams.aileronDeg}°` },
                { x: 450, title: 'CH2 ELEVATOR (5g)', val: `${flightParams.elevatorDeg}°` },
                { x: 645, title: 'CH4/7 RUD & RETRACT', val: `${flightParams.rudderDeg}° · ${flightParams.gearDown ? 'DN' : 'UP'}` },
              ].map((b) => (
                <g key={b.title}>
                  <rect x={b.x} y="292" width="165" height="48" rx="5" fill="#111a2e" stroke="#0ea5e9" strokeWidth="1.2" />
                  <text x={b.x + 12} y="313" fill="#38bdf8" fontSize="10" fontWeight="700">{b.title}</text>
                  <text x={b.x + 12} y="330" fill="#e2e8f0" fontSize="11" fontFamily="monospace">{b.val}</text>
                </g>
              ))}
            </svg>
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
