import React, { useMemo, useState } from 'react';
import { Calculator, CloudLightning, RefreshCw, Send, Sun } from 'lucide-react';
import {
  AIRCRAFT_CONSTANTS,
  FLIGHT_PHASE_PRESETS,
  runAerodynamicSimulation,
} from '../physics/aerodynamics';
import { AERO_NOMENCLATURE } from '../data/engineeringReferences';
import { AeroResults, FlightParams, FlightPhase, Language } from '../types/cad';
import { EngineeringReferencePanel } from './EngineeringReferencePanel';
import { MathJaxFormula } from './MathJaxFormula';

interface AerodynamicMathJaxCalculatorProps {
  lang: Language;
  liveFlightParams: FlightParams;
  liveAero: AeroResults;
  onApplyToAircraft: (patch: Partial<FlightParams>) => void;
}

type CalcTopic = 'all' | 'lift' | 'drag' | 'thrust' | 'isa' | 'moments';

export const AerodynamicMathJaxCalculator: React.FC<
  AerodynamicMathJaxCalculatorProps
> = ({ lang, liveFlightParams, liveAero, onApplyToAircraft }) => {
  const [syncLive, setSyncLive] = useState(true);
  const [sandboxParams, setSandboxParams] = useState<FlightParams>(liveFlightParams);
  const [activeTopic, setActiveTopic] = useState<CalcTopic>('all');

  const params = syncLive ? liveFlightParams : sandboxParams;
  const calcAero = useMemo(
    () => (syncLive ? liveAero : runAerodynamicSimulation(sandboxParams)),
    [syncLive, liveAero, sandboxParams]
  );

  const updateSandbox = (patch: Partial<FlightParams>) => {
    if (syncLive) {
      setSandboxParams({ ...liveFlightParams, ...patch });
      setSyncLive(false);
    } else {
      setSandboxParams((prev) => ({ ...prev, ...patch }));
    }
  };

  const applyPreset = (phase: FlightPhase) => {
    const preset = FLIGHT_PHASE_PRESETS[phase];
    setSandboxParams((prev) => ({ ...prev, ...preset }));
    setSyncLive(false);
  };

  const S = AIRCRAFT_CONSTANTS.wingAreaM2;
  const AR = AIRCRAFT_CONSTANTS.aspectRatio;
  const cBar = AIRCRAFT_CONSTANTS.meanAeroChordM;
  const g = 9.80665;

  const qPa = calcAero.dynamicPressurePa;
  const liftN = calcAero.liftN;
  const weightN = calcAero.weightN;
  const thrustN = calcAero.thrustTotalN;
  const dragN = calcAero.dragN;

  const topics: { id: CalcTopic; idLbl: string; enLbl: string }[] = [
    { id: 'all', idLbl: 'Semua Rumus', enLbl: 'All Formulas' },
    { id: 'lift', idLbl: 'Gaya Angkat & Stall', enLbl: 'Lift & Stall' },
    { id: 'drag', idLbl: 'Gaya Hambat & L/D', enLbl: 'Drag & L/D' },
    { id: 'thrust', idLbl: 'Dorong EDF & Tanjak', enLbl: 'EDF Thrust & Climb' },
    { id: 'isa', idLbl: 'Atmosfer ISA & Re', enLbl: 'ISA & Reynolds' },
    { id: 'moments', idLbl: 'Momen 3-Sumbu', enLbl: '3-Axis Moments' },
  ];

  const showSection = (t: CalcTopic) => activeTopic === 'all' || activeTopic === t;

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Calculator Header */}
      <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-300">
            <Calculator className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold tracking-tight">
              {lang === 'id'
                ? 'Kalkulator Aerodinamika RC 1:36 & MathJax'
                : 'RC 1:36 MathJax Aerodynamic Calculator'}
            </h3>
            <p className="text-[11px] text-slate-300">
              {lang === 'id'
                ? 'Substitusi numerik otomatis untuk RC TwinJet-40 skala 1:36 (Twin EDF 40 mm)'
                : 'Live symbolic and numeric TeX/MathJax solver for 1:36 RC TwinJet-40'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-slate-800 border border-slate-700 rounded-md p-0.5 text-[11px] font-semibold">
            <button
              onClick={() => setSyncLive(true)}
              className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
                syncLive
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {lang === 'id' ? 'Sinkron 3D Live' : 'Sync Live 3D'}
            </button>
            <button
              onClick={() => {
                if (syncLive) setSandboxParams(liveFlightParams);
                setSyncLive(false);
              }}
              className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
                !syncLive
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {lang === 'id' ? 'Mode Kalkulator Bebas' : 'Custom Sandbox'}
            </button>
          </div>

          {!syncLive && (
            <>
              <button
                onClick={() => setSandboxParams(liveFlightParams)}
                className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                {lang === 'id' ? 'Salin Live' : 'Pull Live'}
              </button>
              <button
                onClick={() => onApplyToAircraft(sandboxParams)}
                className="px-2.5 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Send className="w-3 h-3" />
                {lang === 'id' ? 'Terapkan ke 3D' : 'Apply to 3D'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Calculator Parameter Input Bar */}
      <div className="p-3 sm:p-4 bg-slate-50 border-b border-slate-200 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-slate-700">
            {lang === 'id'
              ? 'Parameter Input Kalkulator RC 1:36'
              : 'RC 1:36 Calculator Input Parameters'}
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {(
              ['parked', 'takeoff', 'cruise', 'cruise_storm', 'landing'] as FlightPhase[]
            ).map((ph) => {
              const p = FLIGHT_PHASE_PRESETS[ph];
              const active = params.flightPhase === ph;
              return (
                <button
                  key={ph}
                  onClick={() => applyPreset(ph)}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold border cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {lang === 'id' ? p.labelId : p.labelEn}
                </button>
              );
            })}
            <button
              onClick={() => {
                const storm = params.weatherCondition !== 'turbulence_storm';
                updateSandbox({
                  weatherCondition: storm ? 'turbulence_storm' : 'clear',
                  turbulenceIntensity: storm ? 0.8 : 0,
                  gustAoADeltaDeg: storm ? 2.2 : 0,
                  crosswindGustMs: storm ? 4.5 : 0,
                });
              }}
              className={`px-2 py-0.5 rounded text-[11px] font-semibold border flex items-center gap-1 cursor-pointer ${
                params.weatherCondition === 'turbulence_storm'
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {params.weatherCondition === 'turbulence_storm' ? (
                <CloudLightning className="w-3 h-3" />
              ) : (
                <Sun className="w-3 h-3" />
              )}
              {params.weatherCondition === 'turbulence_storm'
                ? lang === 'id'
                  ? 'Berangin'
                  : 'Gusty'
                : lang === 'id'
                ? 'Tenang'
                : 'Calm'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          <NumberInputBox
            label="V [m/s]"
            value={params.airspeedMs}
            min={0}
            max={35}
            step={0.5}
            onChange={(v) => updateSandbox({ airspeedMs: v })}
          />
          <NumberInputBox
            label="Alt h [m]"
            value={params.altitudeM}
            min={0}
            max={150}
            step={5}
            onChange={(v) => updateSandbox({ altitudeM: v })}
          />
          <NumberInputBox
            label="AoA α [°]"
            value={params.angleOfAttackDeg}
            min={-5}
            max={22}
            step={0.5}
            onChange={(v) => updateSandbox({ angleOfAttackDeg: v })}
          />
          <NumberInputBox
            label="Flap [°]"
            value={params.flapDeg}
            min={0}
            max={40}
            step={1}
            onChange={(v) => updateSandbox({ flapDeg: v })}
          />
          <NumberInputBox
            label="Spoiler [°]"
            value={params.spoilerDeg}
            min={0}
            max={45}
            step={1}
            onChange={(v) => updateSandbox({ spoilerDeg: v })}
          />
          <NumberInputBox
            label="EDF L [%]"
            value={params.throttleLeftPct}
            min={0}
            max={100}
            step={1}
            onChange={(v) => updateSandbox({ throttleLeftPct: v })}
          />
          <NumberInputBox
            label="EDF R [%]"
            value={params.throttleRightPct}
            min={0}
            max={100}
            step={1}
            onChange={(v) => updateSandbox({ throttleRightPct: v })}
          />
          <NumberInputBox
            label="Payload [g]"
            value={Math.round(params.payloadKg * 1000)}
            min={0}
            max={150}
            step={5}
            onChange={(gVal) => updateSandbox({ payloadKg: gVal / 1000 })}
          />
        </div>

        {/* Topic Filter Bar */}
        <div className="flex flex-nowrap sm:flex-wrap items-center gap-1 pt-1 overflow-x-auto no-scrollbar">
          {topics.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTopic(t.id)}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                activeTopic === t.id
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {lang === 'id' ? t.idLbl : t.enLbl}
            </button>
          ))}
        </div>
      </div>

      {/* MathJax Equation Cards */}
      <div className="p-3 sm:p-4 space-y-3 sm:space-y-4">
        {showSection('lift') && (
          <FormulaBlock
            title={
              lang === 'id'
                ? '1. Gaya Angkat, Koefisien Lift & Kecepatan Stall'
                : '1. Lift Force, Lift Coefficient & Stall Speed'
            }
            accentClass="text-sky-700"
            sectionRef="Anderson 2017, Ch. 1 & 4 · Anderson 2016, Ch. 5"
            equations={[
              {
                eqNo: 'Eq. (1.1)',
                refTag: 'Anderson 2017, §1.5',
                label:
                  lang === 'id'
                    ? 'Tekanan Dinamik & Koefisien Gaya Angkat Total'
                    : 'Dynamic Pressure & Total Lift Coefficient',
                tex: String.raw`q = \frac{1}{2}\rho V^2 = \frac{1}{2}(${calcAero.rhoKgM3.toFixed(
                  4
                )})(${params.airspeedMs.toFixed(1)})^2 = ${qPa.toFixed(
                  1
                )}\text{ Pa}, \qquad C_L = C_{L,\text{wing}} + \Delta C_{L,\text{flap/slat}} + C_{L,\text{elev}} = ${calcAero.clWing.toFixed(
                  3
                )} + ${calcAero.clFlapSlat.toFixed(
                  3
                )} + ${calcAero.clElevator.toFixed(3)} = ${calcAero.cl.toFixed(
                  4
                )}`,
                note:
                  lang === 'id'
                    ? 'Aliran tak termampatkan (incompressible, M < 0.1) pada sayap RC 1:36 berbusa EPO.'
                    : 'Incompressible low-Re flow (M < 0.1) for the 1:36 EPO RC wing.',
              },
              {
                eqNo: 'Eq. (1.2)',
                refTag: 'Anderson 2016, §5.3',
                label:
                  lang === 'id'
                    ? 'Gaya Angkat (Lift) & Kecepatan Stall Minimum'
                    : 'Lift Force & Minimum Stall Speed',
                tex: String.raw`L = q\,S\,C_L = (${qPa.toFixed(
                  1
                )})(${S})(${calcAero.cl.toFixed(4)}) = ${liftN.toFixed(
                  2
                )}\text{ N}, \qquad V_{\text{stall}} = \sqrt{\frac{2W}{\rho\,S\,C_{L,\max}}} = ${calcAero.stallSpeedMs.toFixed(
                  1
                )}\text{ m/s}`,
                note: 'SI: L, W [N]; ρ [kg/m³]; S = 0.0944 m²; V [m/s]. 1 g level flight assumption for V_stall.',
              },
            ]}
          />
        )}

        {showSection('drag') && (
          <FormulaBlock
            title={
              lang === 'id'
                ? '2. Gaya Hambat Aerodinamika, Drag Induksi & Rasio L/D'
                : '2. Aerodynamic Drag, Induced Drag & L/D Efficiency'
            }
            accentClass="text-rose-700"
            sectionRef="Anderson 2017, §5.3 · Roskam Pt. VI, Ch. 4"
            equations={[
              {
                eqNo: 'Eq. (2.1)',
                refTag: 'Roskam Pt. VI, §4.2',
                label:
                  lang === 'id'
                    ? 'Dekomposisi Koefisien Hambat (Parasitik + Induksi + Konfigurasi + Angin)'
                    : 'Drag Coefficient Decomposition (Zero-Lift + Induced + Configuration + Wind)',
                tex: String.raw`C_{Di} = \frac{C_L^2}{\pi \cdot AR \cdot e} = ${calcAero.cdInduced.toFixed(
                  5
                )}, \qquad C_D = C_{D0} + C_{Di} + C_{D,\text{flap}} + C_{D,\text{gear}} + C_{D,\text{splr}} + C_{D,\text{wx}} = ${calcAero.cd.toFixed(
                  5
                )}`,
                note: 'Low-Re RC drag polar (C_D0 = 0.031, e = 0.76) with flap, gear & gust increments.',
              },
              {
                eqNo: 'Eq. (2.2)',
                refTag: 'Anderson 2017, §1.5',
                label:
                  lang === 'id'
                    ? 'Gaya Hambat Total & Efisiensi L/D'
                    : 'Total Drag Force & Lift-to-Drag Ratio',
                tex: String.raw`D = q\,S\,C_D = (${qPa.toFixed(
                  1
                )})(${S})(${calcAero.cd.toFixed(5)}) = ${dragN.toFixed(
                  2
                )}\text{ N}, \qquad \frac{L}{D} = \frac{${liftN.toFixed(
                  2
                )}}{${Math.max(0.01, dragN).toFixed(2)}} = ${calcAero.lOverDRatio.toFixed(
                  2
                )}`,
              },
            ]}
          />
        )}

        {showSection('thrust') && (
          <FormulaBlock
            title={
              lang === 'id'
                ? '3. Gaya Berat, Dorong Twin EDF 40 mm & Laju Tanjak'
                : '3. Weight, Twin 40 mm EDF Thrust & Climb Performance'
            }
            accentClass="text-emerald-700"
            sectionRef="Mattingly 2006, Ch. 2 · Anderson 2016, §6.7"
            equations={[
              {
                eqNo: 'Eq. (3.1)',
                refTag: 'Anderson 2016, §6.2',
                label:
                  lang === 'id'
                    ? 'Gaya Berat Total (AUW) & Faktor Beban (Load Factor)'
                    : 'Total Aircraft Weight (AUW) & Load Factor',
                tex: String.raw`W = (m_{\text{air}} + m_{\text{LiPo}} + m_{\text{pay}})\,g = (${Math.round(
                  calcAero.emptyMassKg * 1000
                )} + ${Math.round(calcAero.batteryMassKg * 1000)} + ${Math.round(
                  params.payloadKg * 1000
                )})\times 10^{-3}(${g}) = ${weightN.toFixed(
                  2
                )}\text{ N}, \qquad n = \frac{L}{W} = ${calcAero.loadFactorG.toFixed(
                  2
                )}\text{ g}`,
                note: 'Standard gravity g = 9.80665 m/s² (ISO 80000-3). Masses displayed in grams [g].',
              },
              {
                eqNo: 'Eq. (3.2)',
                refTag: 'Anderson 2016, §6.7 · Mattingly 2006',
                label:
                  lang === 'id'
                    ? 'Gaya Dorong Twin EDF, Percepatan Aksial & Laju Tanjak'
                    : 'Twin EDF Thrust, Longitudinal Acceleration & Rate of Climb',
                tex: String.raw`T = T_L + T_R = ${calcAero.thrustLeftN.toFixed(
                  2
                )} + ${calcAero.thrustRightN.toFixed(2)} = ${thrustN.toFixed(
                  2
                )}\text{ N}, \qquad \text{RoC} = \frac{(T - D)\,V}{W} = ${calcAero.climbRateMs.toFixed(
                  2
                )}\text{ m/s}, \qquad a_x = \frac{T - D}{m} = ${calcAero.accelMs2.toFixed(
                  2
                )}\text{ m/s}^2`,
                note: 'Actuator-disk ducted fan thrust decay with forward speed; P_s = RoC for small flight-path angle γ.',
              },
            ]}
          />
        )}

        {showSection('isa') && (
          <FormulaBlock
            title={
              lang === 'id'
                ? '4. Atmosfer Standar (ISA), Mach & Bilangan Reynolds Rendah'
                : '4. Standard Atmosphere (ISA), Mach & Low-Re Number'
            }
            accentClass="text-indigo-700"
            sectionRef="ISO 2533:1975 / U.S. Standard Atmosphere 1976 · Anderson 2017"
            equations={[
              {
                eqNo: 'Eq. (4.1)',
                refTag: 'ISO 2533:1975, §2',
                label:
                  lang === 'id'
                    ? 'Suhu, Tekanan & Kerapatan Udara pada Ketinggian AGL h'
                    : 'Temperature, Pressure & Air Density at AGL Altitude h',
                tex: String.raw`T(h) = ${calcAero.tempK.toFixed(
                  1
                )}\text{ K}, \qquad p(h) = ${(calcAero.pressurePa / 1000).toFixed(
                  2
                )}\text{ kPa}, \qquad \rho = \frac{p}{R\,T} = ${calcAero.rhoKgM3.toFixed(
                  4
                )}\text{ kg/m}^3`,
                note: 'R = 287.058 J/(kg·K), lapse rate L_0 = −6.5 K/km (troposphere, VLOS RC 0–150 m).',
              },
              {
                eqNo: 'Eq. (4.2)',
                refTag: 'Anderson 2017, §1.10 & §8.3',
                label:
                  lang === 'id'
                    ? 'Kecepatan Suara, Bilangan Mach & Bilangan Reynolds'
                    : 'Speed of Sound, Mach Number & Reynolds Number',
                tex: String.raw`a = \sqrt{\gamma R T} = ${calcAero.speedOfSoundMs.toFixed(
                  1
                )}\text{ m/s}, \qquad M = \frac{V}{a} = ${calcAero.mach.toFixed(
                  3
                )}, \qquad Re = \frac{\rho\,V\,\bar{c}}{\mu} = ${(
                  calcAero.reynoldsNumber / 1e5
                ).toFixed(2)} \times 10^5\text{ (}\bar{c}=${cBar}\text{ m, }AR=${AR.toFixed(
                  2
                )}\text{)}`,
                note: 'Low-Re RC regime (Re ~ 10⁵): boundary layer transition strongly affects stall & C_D0.',
              },
            ]}
          />
        )}

        {showSection('moments') && (
          <FormulaBlock
            title={
              lang === 'id'
                ? '5. Momen Aerodinamika 3-Sumbu (Roll, Pitch, Yaw)'
                : '5. 3-Axis Control & Stability Moments (Roll, Pitch, Yaw)'
            }
            accentClass="text-amber-700"
            sectionRef="Etkin & Reid 1996, Ch. 4 · Sadraey 2013, Ch. 11"
            equations={[
              {
                eqNo: 'Eq. (5.1)',
                refTag: 'Etkin & Reid 1996, §4.4',
                label:
                  lang === 'id'
                    ? 'Momen Roll (Aileron), Pitch (Sayap + Elevator) & Yaw (Rudder + EDF Asimetris)'
                    : 'Roll, Pitch & Yaw Aerodynamic Control Moments',
                tex: String.raw`M_{\text{roll}} = ${calcAero.rollMomentNm.toFixed(
                  3
                )}\text{ N}\cdot\text{m}, \qquad M_{\text{pitch}} = ${calcAero.pitchMomentNm.toFixed(
                  3
                )}\text{ N}\cdot\text{m}, \qquad M_{\text{yaw}} = ${calcAero.yawMomentNm.toFixed(
                  3
                )}\text{ N}\cdot\text{m}`,
                note: 'Body-axis convention: roll (+right wing down), pitch (+nose up), yaw (+nose right).',
              },
            ]}
          />
        )}

        <EngineeringReferencePanel
          lang={lang}
          nomenclature={AERO_NOMENCLATURE}
          refKeys={[
            'anderson2017',
            'anderson2016',
            'roskam2005',
            'raymer2018',
            'mattingly2006',
            'etkin1996',
            'iso2533',
          ]}
        />
      </div>
    </div>
  );
};

interface FormulaBlockProps {
  title: string;
  accentClass: string;
  sectionRef: string;
  equations: {
    eqNo: string;
    refTag: string;
    label: string;
    tex: string;
    note?: string;
  }[];
}

const FormulaBlock: React.FC<FormulaBlockProps> = ({
  title,
  accentClass,
  sectionRef,
  equations,
}) => (
  <div className="border border-slate-200 rounded-lg p-3 sm:p-3.5 bg-slate-50/60 space-y-2.5">
    <div className="flex flex-wrap items-center justify-between gap-1.5">
      <div className={`text-xs font-bold ${accentClass}`}>{title}</div>
      <span className="text-[10px] font-mono-tabular text-slate-500">
        [{sectionRef}]
      </span>
    </div>
    <div className="space-y-2">
      {equations.map((eq) => (
        <div
          key={eq.eqNo}
          className="bg-white border border-slate-200 rounded-md px-3 py-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
            <span className="text-[11px] font-medium text-slate-600">
              {eq.label}
            </span>
            <div className="flex items-center gap-1.5 shrink-0 font-mono-tabular text-[10px]">
              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-sky-800 border border-slate-200">
                [{eq.refTag}]
              </span>
              <span className="font-bold text-slate-700">{eq.eqNo}</span>
            </div>
          </div>
          <MathJaxFormula
            tex={eq.tex}
            display={true}
            className="text-slate-900 text-[13px]"
          />
          {eq.note && (
            <div className="mt-1 text-[10px] text-slate-500 italic leading-snug">
              {eq.note}
            </div>
          )}
        </div>
      ))}
    </div>
  </div>
);

interface NumberInputBoxProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}

const NumberInputBox: React.FC<NumberInputBoxProps> = ({
  label,
  value,
  min,
  max,
  step,
  onChange,
}) => (
  <label className="block bg-white border border-slate-200 rounded-md px-2 py-1.5">
    <span className="block text-[10px] font-medium text-slate-500">
      {label}
    </span>
    <input
      type="number"
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={(e) => {
        const num = Number(e.target.value);
        if (!Number.isNaN(num)) {
          onChange(Math.max(min, Math.min(max, num)));
        }
      }}
      className="w-full mt-0.5 text-xs font-mono-tabular font-semibold text-slate-900 bg-transparent focus:outline-none"
    />
  </label>
);
