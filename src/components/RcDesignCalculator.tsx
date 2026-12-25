import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Calculator,
  CheckCircle2,
  Compass,
  Download,
  Gauge,
  Layers,
  Scale,
  Sliders,
  Wind,
} from 'lucide-react';
import {
  RC_MATERIAL_META,
  RC_SCALE_PRESETS,
  RcAirframeMaterial,
  RcDesignParams,
  RcPropulsionType,
  RcScalePresetId,
  runRcDesignCalculation,
} from '../physics/rcDesignCalculator';
import { RC_DESIGN_NOMENCLATURE } from '../data/engineeringReferences';
import { Language } from '../types/cad';
import { EngineeringReferencePanel } from './EngineeringReferencePanel';
import { MathJaxFormula } from './MathJaxFormula';

interface RcDesignCalculatorProps {
  lang: Language;
  onReturnTo3D: () => void;
}

type DesignSectionTab =
  | 'geometry'
  | 'mass'
  | 'aero'
  | 'propulsion'
  | 'stability';

export const RcDesignCalculator: React.FC<RcDesignCalculatorProps> = ({
  lang,
  onReturnTo3D,
}) => {
  const [presetId, setPresetId] = useState<RcScalePresetId>('scale_1_36');
  const [params, setParams] = useState<RcDesignParams>(
    RC_SCALE_PRESETS.scale_1_36.params
  );
  const [activeInputTab, setActiveInputTab] =
    useState<DesignSectionTab>('geometry');
  const [formulaGroup, setFormulaGroup] = useState<
    'all' | 'wing_loading' | 'propulsion' | 'stability' | 'servo'
  >('all');

  const res = useMemo(() => runRcDesignCalculation(params), [params]);

  const applyPreset = (id: RcScalePresetId) => {
    setPresetId(id);
    setParams(RC_SCALE_PRESETS[id].params);
  };

  // Auto-scale full-size reference twin-jet airliner dimensions by 1 : N
  const applyScaleRatio = (ratio: number) => {
    const r = Math.max(4, Math.min(60, ratio));
    const s = 1 / r;
    const refScale = params.scaleRatio || 36;
    const rel = refScale / r;
    const massFactor = Math.pow(rel, 2.65);

    setParams((prev) => ({
      ...prev,
      scaleRatio: r,
      wingspanM: Number((35.8 * s).toFixed(3)),
      wingAreaM2: Number((122.4 * s * s).toFixed(4)),
      fuselageLengthM: Number((37.57 * s).toFixed(3)),
      meanAeroChordM: Number((4.19 * s).toFixed(3)),
      tailArmM: Number((17.8 * s).toFixed(3)),
      hStabAreaM2: Number((28.5 * s * s).toFixed(4)),
      vStabAreaM2: Number((19.8 * s * s).toFixed(4)),
      airframeMassG: Math.round(prev.airframeMassG * massFactor),
      avionicsAndGearMassG: Math.round(prev.avionicsAndGearMassG * Math.pow(rel, 2.1)),
      propulsionMassG: Math.round(prev.propulsionMassG * Math.pow(rel, 2.4)),
      batteryOrFuelMassG: Math.round(prev.batteryOrFuelMassG * Math.pow(rel, 2.5)),
      staticThrustPerUnitN: Number(
        (prev.staticThrustPerUnitN * Math.pow(rel, 2.65)).toFixed(1)
      ),
      aileronAreaCm2: Math.round(46000 * s * s),
      elevatorAreaCm2: Math.round(66000 * s * s),
      rudderAreaCm2: Math.round(72000 * s * s),
      flapAreaCm2: Math.round(96000 * s * s),
    }));
  };

  const updateMaterial = (mat: RcAirframeMaterial) => {
    const prevFactor = RC_MATERIAL_META[params.airframeMaterial].densityFactor;
    const nextMeta = RC_MATERIAL_META[mat];
    setParams((prev) => ({
      ...prev,
      airframeMaterial: mat,
      cd0: nextMeta.cd0Base,
      airframeMassG: Math.round(
        prev.airframeMassG * (nextMeta.densityFactor / prevFactor)
      ),
    }));
  };

  const handleExportSpec = () => {
    const html = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>RC TwinJet-40 Design Specification (1:${params.scaleRatio})</title>
<style>body{font-family:sans-serif;max-width:860px;margin:32px auto;color:#0f172a;line-height:1.5}table{width:100%;border-collapse:collapse;margin:14px 0}th,td{border:1px solid #cbd5e1;padding:7px 10px;text-align:left;font-size:13px}th{background:#f1f5f9}</style>
</head>
<body>
<h1>RC TwinJet-40 · Engineering Design Specification (Scale 1:${params.scaleRatio})</h1>
<p>Material: ${RC_MATERIAL_META[params.airframeMaterial].labelEn} · Propulsion: ${params.propulsionType === 'dual_edf' ? `Dual ${params.fanDiameterMm}mm EDF` : 'Dual Micro-Turbojet'}</p>
<table>
<tr><th>Parameter</th><th>Value</th><th>Notes</th></tr>
<tr><td>Wingspan / Fuselage</td><td>${params.wingspanM.toFixed(2)} m / ${params.fuselageLengthM.toFixed(2)} m</td><td>S = ${params.wingAreaM2.toFixed(3)} m² · AR = ${res.aspectRatio.toFixed(2)} · MAC = ${(params.meanAeroChordM * 1000).toFixed(0)} mm</td></tr>
<tr><td>All-Up Weight (AUW)</td><td>${res.totalMassKg.toFixed(2)} kg (${res.totalMassG.toLocaleString()} g)</td><td>Weight = ${res.weightN.toFixed(1)} N</td></tr>
<tr><td>Wing Loading / WCL</td><td>${res.wingLoadingGDm2.toFixed(1)} g/dm²</td><td>Cubic Wing Loading (WCL) = ${res.wingCubeLoading.toFixed(2)} (${res.wclCategoryId})</td></tr>
<tr><td>Static Thrust &amp; T/W</td><td>${res.totalStaticThrustN.toFixed(1)} N (${res.totalStaticThrustKgf.toFixed(2)} kgf)</td><td>T/W = ${res.thrustToWeightRatio.toFixed(2)} · Takeoff Run ≈ ${res.takeoffRunM.toFixed(1)} m</td></tr>
<tr><td>Stall / Takeoff / Cruise</td><td>${res.stallSpeedFlapsMs.toFixed(1)} / ${res.takeoffSpeedMs.toFixed(1)} / ${params.cruiseSpeedMs.toFixed(1)} m/s</td><td>Re = ${(res.reynoldsNumber / 1e3).toFixed(0)} × 10³ · L/D = ${res.lOverDCruise.toFixed(2)}</td></tr>
<tr><td>Energy &amp; Endurance</td><td>${res.flightTimeCruiseMin.toFixed(1)} min · ${res.flightRangeKm.toFixed(1)} km</td><td>${params.lipoCellsS}S ${params.batteryCapacityMah * params.parallelPacks} mAh (${res.totalEnergyWh.toFixed(0)} Wh) · ESC ≥ ${res.recommendedEscAmp} A</td></tr>
<tr><td>CG &amp; Static Margin</td><td>${params.cgPercentMac}% MAC (${res.cgFromLeMm.toFixed(0)} mm from LE)</td><td>Static Margin = ${res.staticMarginPct.toFixed(1)}% · V_H = ${res.horizontalTailVolume.toFixed(3)} · V_V = ${res.verticalTailVolume.toFixed(3)}</td></tr>
<tr><td>Servo Torque Req (Min)</td><td>Ail ${res.aileronServoTorqueKgCm.toFixed(1)} · Elv ${res.elevatorServoTorqueKgCm.toFixed(1)} · Rud ${res.rudderServoTorqueKgCm.toFixed(1)} · Flap ${res.flapServoTorqueKgCm.toFixed(1)} kg·cm</td><td>Safety Factor = ${params.servoSafetyFactor}× at V_max = ${params.maxSpeedMs} m/s</td></tr>
</table>
<h2>Engineering Literature References</h2>
<ul>
<li>[1] Raymer, D. P. (2018). <em>Aircraft Design: A Conceptual Approach</em> (6th ed.), AIAA. (W/S, T/W, s_TO, V_H, V_V, SM)</li>
<li>[2] Gudmundsson, S. (2022). <em>General Aviation Aircraft Design</em> (2nd ed.), Butterworth-Heinemann. (WCL, Electric Endurance)</li>
<li>[3] Sadraey, M. H. (2013). <em>Aircraft Design: A Systems Engineering Approach</em>, Wiley. (Empennage, Servo Hinge Torque)</li>
<li>[4] Mattingly, J. D. (2006). <em>Elements of Propulsion: Gas Turbines and Rockets</em>, AIAA. (Momentum Thrust &amp; V_jet)</li>
<li>[5] Anderson, J. D., Jr. (2016). <em>Introduction to Flight</em> (8th ed.), McGraw-Hill. (Stall Speed &amp; Flight Performance)</li>
</ul>
</body></html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RC_TwinJet40_1-${params.scaleRatio}_Design_Spec.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const wclLabel = {
    trainer: lang === 'id' ? 'Trainer / Ringan (< 9)' : 'Light / Trainer (< 9)',
    sport: lang === 'id' ? 'Sport Aerobatik (9–14)' : 'Sport Scale (9–14)',
    scale_jet: lang === 'id' ? 'Scale Airliner Jet (14–20)' : 'Scale Jet (14–20)',
    heavy_fast: lang === 'id' ? 'Berat / Kecepatan Tinggi (> 20)' : 'Heavy Fast Jet (> 20)',
  }[res.wclCategoryId];

  const stabilityLabel = {
    unstable: lang === 'id' ? 'Tak Stabil (< 3%)' : 'Unstable (< 3%)',
    agile_scale: lang === 'id' ? 'Ideal Scale (5–12%)' : 'Optimal Scale (5–12%)',
    stable: lang === 'id' ? 'Sangat Stabil (12–18%)' : 'Very Stable (12–18%)',
    nose_heavy: lang === 'id' ? 'Terlalu Berat Depan (> 18%)' : 'Nose Heavy (> 18%)',
  }[res.stabilityStatus];

  const servoRecommend = (kgCm: number) => {
    if (kgCm < 2.2) return lang === 'id' ? 'Micro 9–12g MG (≥ 2.5 kg·cm)' : 'Micro 9–12g MG';
    if (kgCm < 6) return lang === 'id' ? 'Mini 20–25g HV (≥ 6.5 kg·cm)' : 'Mini 25g HV MG';
    if (kgCm < 15) return lang === 'id' ? 'Standard Coreless (≥ 16 kg·cm)' : 'Std Coreless HV';
    return lang === 'id' ? 'HV Brushless High-Torque (≥ 28 kg·cm)' : 'HV Brushless HT';
  };

  const showFormula = (g: typeof formulaGroup) =>
    formulaGroup === 'all' || formulaGroup === g;

  const twPass = res.thrustToWeightRatio >= 0.55;
  const smPass = res.staticMarginPct >= 5 && res.staticMarginPct <= 16;
  const batPass =
    params.propulsionType === 'dual_micro_turbine' ||
    res.peakTotalCurrentA <= res.batteryMaxSafeCurrentA * 0.9;
  const wclPass = res.wingCubeLoading <= 21;

  return (
    <div className="w-full h-full overflow-y-auto bg-slate-50 p-3 sm:p-5">
      <div className="max-w-7xl mx-auto space-y-4 sm:space-y-5">
        {/* Top Header + Scale Presets */}
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-b border-slate-200 pb-3 sm:pb-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Calculator className="w-5 h-5 text-amber-600 shrink-0" />
              <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                {lang === 'id'
                  ? 'Kalkulator Desain Komprehensif Pesawat RC TwinJet-40'
                  : 'Comprehensive RC TwinJet-40 Aircraft Design Calculator'}
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 font-mono-tabular">
              Skala 1:{params.scaleRatio} · {RC_MATERIAL_META[params.airframeMaterial].labelId} ·{' '}
              {params.propulsionType === 'dual_edf'
                ? `Dual ${params.fanDiameterMm}mm EDF (${params.lipoCellsS}S LiPo)`
                : 'Dual Micro-Turbojet (Kerosene)'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportSpec}
              className="px-3 py-1.5 text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-md flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {lang === 'id' ? 'Ekspor Spec Sheet' : 'Export Spec Sheet'}
            </button>
            <button
              onClick={onReturnTo3D}
              className="px-3.5 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-md hover:bg-slate-800 cursor-pointer"
            >
              {lang === 'id' ? 'Kembali ke Viewport 3D' : 'Back to 3D Viewport'}
            </button>
          </div>
        </div>

        {/* Scale Preset Selector Bar */}
        <div className="bg-white border border-slate-200 rounded-lg p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
            <span className="text-xs font-bold text-slate-700 mr-1 whitespace-nowrap shrink-0">
              {lang === 'id' ? 'Preset:' : 'Presets:'}
            </span>
            {(Object.keys(RC_SCALE_PRESETS) as RcScalePresetId[]).map((id) => {
              const p = RC_SCALE_PRESETS[id];
              const active = presetId === id && Math.abs(params.scaleRatio - p.params.scaleRatio) < 0.5;
              return (
                <button
                  key={id}
                  onClick={() => applyPreset(id)}
                  className={`px-2.5 py-1.5 rounded text-xs font-semibold border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {lang === 'id' ? p.labelId : p.labelEn}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2 text-xs shrink-0">
            <span className="text-slate-500">
              {lang === 'id' ? 'Auto-Skala 1:N' : 'Auto-Scale 1:N'}
            </span>
            <input
              type="number"
              min={4}
              max={60}
              step={1}
              value={params.scaleRatio}
              onChange={(e) => applyScaleRatio(Number(e.target.value) || 36)}
              className="w-16 px-2 py-1 border border-slate-300 rounded font-mono-tabular font-semibold text-slate-900 bg-white"
            />
          </div>
        </div>

        {/* 5 Primary KPI Readout Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-3">
          <KpiCard
            label={lang === 'id' ? 'Total Berat Terbang (AUW)' : 'All-Up Weight (AUW)'}
            value={`${res.totalMassKg.toFixed(2)} kg`}
            sub={`${res.totalMassG.toLocaleString()} g · ${res.weightN.toFixed(1)} N`}
            tone="text-slate-900"
          />
          <KpiCard
            label="Wing Cube Loading (WCL)"
            value={res.wingCubeLoading.toFixed(2)}
            sub={`${res.wingLoadingGDm2.toFixed(1)} g/dm² · ${wclLabel}`}
            tone={wclPass ? 'text-sky-700' : 'text-rose-600'}
          />
          <KpiCard
            label={lang === 'id' ? 'Rasio Dorong / Berat (T/W)' : 'Thrust-to-Weight (T/W)'}
            value={res.thrustToWeightRatio.toFixed(2)}
            sub={`${res.totalStaticThrustKgf.toFixed(2)} kgf (${res.totalStaticThrustN.toFixed(1)} N)`}
            tone={twPass ? 'text-emerald-700' : 'text-amber-600'}
          />
          <KpiCard
            label={lang === 'id' ? 'Durasi & Jarak Terbang' : 'Endurance & Range'}
            value={`${res.flightTimeCruiseMin.toFixed(1)} min`}
            sub={`${res.flightRangeKm.toFixed(1)} km · V_s ${res.stallSpeedFlapsMs.toFixed(1)} m/s`}
            tone="text-indigo-700"
          />
          <KpiCard
            label="Static Margin & CG"
            value={`${res.staticMarginPct.toFixed(1)}%`}
            sub={`CG ${res.cgFromLeMm.toFixed(0)} mm (${params.cgPercentMac}% MAC)`}
            tone={smPass ? 'text-emerald-700' : 'text-rose-600'}
          />
        </div>

        {/* Main Split Engineering Console: Left Parameter Deck (420px) + Right Visual Blueprint, Diagnostics & MathJax */}
        <div className="grid grid-cols-1 lg:grid-cols-[430px_1fr] gap-5 items-start">
          {/* LEFT: COMPREHENSIVE PARAMETER INPUTS */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-2 bg-slate-100 border-b border-slate-200 grid grid-cols-5 gap-1">
              {(
                [
                  ['geometry', Compass, 'Geometri', 'Geom'],
                  ['mass', Scale, 'Massa', 'Mass'],
                  ['aero', Wind, 'Aero', 'Aero'],
                  ['propulsion', BatteryCharging, 'Propulsi', 'Power'],
                  ['stability', Sliders, 'CG/Servo', 'CG/Servo'],
                ] as const
              ).map(([id, Icon, idLbl, enLbl]) => {
                const active = activeInputTab === id;
                return (
                  <button
                    key={id}
                    onClick={() => setActiveInputTab(id)}
                    className={`py-1.5 px-1 rounded text-[11px] font-semibold flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-white hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="truncate">{lang === 'id' ? idLbl : enLbl}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-4 space-y-3.5">
              {activeInputTab === 'geometry' && (
                <>
                  <SectionHeading
                    title={lang === 'id' ? 'Dimensi & Planform Sayap RC' : 'RC Wing & Airframe Geometry'}
                    note={`AR = ${res.aspectRatio.toFixed(2)} · λ = ${params.taperRatio.toFixed(2)}`}
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <ParamNumber
                      label={lang === 'id' ? 'Bentang Sayap b (m)' : 'Wingspan b (m)'}
                      value={params.wingspanM}
                      min={0.4}
                      max={10}
                      step={0.01}
                      onChange={(v) => setParams((p) => ({ ...p, wingspanM: v }))}
                    />
                    <ParamNumber
                      label={lang === 'id' ? 'Luas Sayap S (m²)' : 'Wing Area S (m²)'}
                      value={params.wingAreaM2}
                      min={0.03}
                      max={10}
                      step={0.005}
                      onChange={(v) => setParams((p) => ({ ...p, wingAreaM2: v }))}
                    />
                    <ParamNumber
                      label={lang === 'id' ? 'Panjang Fuselage (m)' : 'Fuselage Length (m)'}
                      value={params.fuselageLengthM}
                      min={0.4}
                      max={10}
                      step={0.01}
                      onChange={(v) => setParams((p) => ({ ...p, fuselageLengthM: v }))}
                    />
                    <ParamNumber
                      label="MAC c̄ (m)"
                      value={params.meanAeroChordM}
                      min={0.04}
                      max={1.8}
                      step={0.005}
                      onChange={(v) => setParams((p) => ({ ...p, meanAeroChordM: v }))}
                    />
                    <ParamNumber
                      label={lang === 'id' ? 'Rasio Taper λ' : 'Taper Ratio λ'}
                      value={params.taperRatio}
                      min={0.15}
                      max={1}
                      step={0.02}
                      onChange={(v) => setParams((p) => ({ ...p, taperRatio: v }))}
                    />
                    <ParamNumber
                      label={lang === 'id' ? 'Sudut Sweep Λ (°)' : 'Wing Sweep Λ (°)'}
                      value={params.wingSweepDeg}
                      min={0}
                      max={40}
                      step={1}
                      onChange={(v) => setParams((p) => ({ ...p, wingSweepDeg: v }))}
                    />
                    <ParamNumber
                      label={lang === 'id' ? 'Lengan Ekor l_t (m)' : 'Tail Arm l_t (m)'}
                      value={params.tailArmM}
                      min={0.15}
                      max={5}
                      step={0.01}
                      onChange={(v) => setParams((p) => ({ ...p, tailArmM: v }))}
                    />
                    <ParamNumber
                      label="H-Stab Area S_h (m²)"
                      value={params.hStabAreaM2}
                      min={0.005}
                      max={2.5}
                      step={0.002}
                      onChange={(v) => setParams((p) => ({ ...p, hStabAreaM2: v }))}
                    />
                    <ParamNumber
                      label="V-Fin Area S_v (m²)"
                      value={params.vStabAreaM2}
                      min={0.005}
                      max={2.0}
                      step={0.002}
                      onChange={(v) => setParams((p) => ({ ...p, vStabAreaM2: v }))}
                    />
                  </div>
                </>
              )}

              {activeInputTab === 'mass' && (
                <>
                  <SectionHeading
                    title={lang === 'id' ? 'Material & Anggaran Massa (gram)' : 'Airframe Material & Mass Budget (g)'}
                    note={`${res.totalMassKg.toFixed(2)} kg`}
                  />
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {lang === 'id' ? 'Material Konstruksi Airframe' : 'Airframe Construction Material'}
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(Object.keys(RC_MATERIAL_META) as RcAirframeMaterial[]).map((mat) => (
                        <button
                          key={mat}
                          onClick={() => updateMaterial(mat)}
                          className={`px-2 py-1.5 rounded text-[11px] font-semibold border text-left cursor-pointer ${
                            params.airframeMaterial === mat
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {lang === 'id'
                            ? RC_MATERIAL_META[mat].labelId
                            : RC_MATERIAL_META[mat].labelEn}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <ParamNumber
                      label={lang === 'id' ? 'Struktur Airframe (g)' : 'Airframe Mass (g)'}
                      value={params.airframeMassG}
                      min={50}
                      max={40000}
                      step={10}
                      onChange={(v) => setParams((p) => ({ ...p, airframeMassG: v }))}
                    />
                    <ParamNumber
                      label={lang === 'id' ? 'Avionik, Servo & Gear (g)' : 'Avionics & Gear (g)'}
                      value={params.avionicsAndGearMassG}
                      min={30}
                      max={15000}
                      step={5}
                      onChange={(v) => setParams((p) => ({ ...p, avionicsAndGearMassG: v }))}
                    />
                    <ParamNumber
                      label={lang === 'id' ? '2× Motor / Jet & ESC (g)' : 'Dual Propulsion (g)'}
                      value={params.propulsionMassG}
                      min={40}
                      max={15000}
                      step={5}
                      onChange={(v) => setParams((p) => ({ ...p, propulsionMassG: v }))}
                    />
                    <ParamNumber
                      label={
                        params.propulsionType === 'dual_edf'
                          ? lang === 'id'
                            ? 'Baterai LiPo Pack (g)'
                            : 'LiPo Battery Mass (g)'
                          : lang === 'id'
                          ? 'Tangki & Bahan Bakar (g)'
                          : 'Fuel & Tank Mass (g)'
                      }
                      value={params.batteryOrFuelMassG}
                      min={40}
                      max={15000}
                      step={5}
                      onChange={(v) => setParams((p) => ({ ...p, batteryOrFuelMassG: v }))}
                    />
                    <ParamNumber
                      label={lang === 'id' ? 'Payload / FPV / Gyro (g)' : 'Payload / FPV (g)'}
                      value={params.payloadMassG}
                      min={0}
                      max={5000}
                      step={25}
                      onChange={(v) => setParams((p) => ({ ...p, payloadMassG: v }))}
                    />
                  </div>
                  {/* Mass Fraction Stacked Bar */}
                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    <div className="flex justify-between text-[11px] font-mono-tabular text-slate-600">
                      <span>Airframe: {res.airframeFractionPct.toFixed(1)}%</span>
                      <span>Energy: {res.energyFractionPct.toFixed(1)}%</span>
                    </div>
                    <div className="w-full h-2.5 rounded overflow-hidden flex bg-slate-100">
                      <div
                        className="bg-slate-700"
                        style={{ width: `${(params.airframeMassG / Math.max(1, res.totalMassG)) * 100}%` }}
                      />
                      <div
                        className="bg-sky-500"
                        style={{ width: `${(params.avionicsAndGearMassG / Math.max(1, res.totalMassG)) * 100}%` }}
                      />
                      <div
                        className="bg-emerald-500"
                        style={{ width: `${(params.propulsionMassG / Math.max(1, res.totalMassG)) * 100}%` }}
                      />
                      <div
                        className="bg-amber-500"
                        style={{ width: `${(params.batteryOrFuelMassG / Math.max(1, res.totalMassG)) * 100}%` }}
                      />
                    </div>
                  </div>
                </>
              )}

              {activeInputTab === 'aero' && (
                <>
                  <SectionHeading
                    title={lang === 'id' ? 'Target Terbang & Koefisien Aero' : 'Flight Envelope & Aero Coeffs'}
                    note={`Re = ${(res.reynoldsNumber / 1e3).toFixed(0)}k`}
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <ParamNumber
                      label={lang === 'id' ? 'Kecepatan Jelajah (m/s)' : 'Cruise Speed (m/s)'}
                      value={params.cruiseSpeedMs}
                      min={8}
                      max={120}
                      step={1}
                      onChange={(v) => setParams((p) => ({ ...p, cruiseSpeedMs: v }))}
                    />
                    <ParamNumber
                      label={lang === 'id' ? 'Kecepatan Maks V_max (m/s)' : 'Max Speed V_max (m/s)'}
                      value={params.maxSpeedMs}
                      min={15}
                      max={150}
                      step={1}
                      onChange={(v) => setParams((p) => ({ ...p, maxSpeedMs: v }))}
                    />
                    <ParamNumber
                      label={lang === 'id' ? 'Ketinggian Operasi (m)' : 'Operating Alt (m)'}
                      value={params.altitudeM}
                      min={0}
                      max={2000}
                      step={10}
                      onChange={(v) => setParams((p) => ({ ...p, altitudeM: v }))}
                    />
                    <ParamNumber
                      label="CL_max Clean"
                      value={params.clMaxClean}
                      min={0.8}
                      max={1.8}
                      step={0.02}
                      onChange={(v) => setParams((p) => ({ ...p, clMaxClean: v }))}
                    />
                    <ParamNumber
                      label="ΔCL Flap"
                      value={params.clFlapDelta}
                      min={0}
                      max={1.1}
                      step={0.02}
                      onChange={(v) => setParams((p) => ({ ...p, clFlapDelta: v }))}
                    />
                    <ParamNumber
                      label="Zero-Lift Drag CD0"
                      value={params.cd0}
                      min={0.012}
                      max={0.06}
                      step={0.0005}
                      onChange={(v) => setParams((p) => ({ ...p, cd0: v }))}
                    />
                    <ParamNumber
                      label="Oswald Efficiency e"
                      value={params.oswaldE}
                      min={0.55}
                      max={0.95}
                      step={0.01}
                      onChange={(v) => setParams((p) => ({ ...p, oswaldE: v }))}
                    />
                    <ParamNumber
                      label="Flap Setting (°)"
                      value={params.flapDeflectionDeg}
                      min={0}
                      max={40}
                      step={1}
                      onChange={(v) => setParams((p) => ({ ...p, flapDeflectionDeg: v }))}
                    />
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-medium text-slate-700">
                      {lang === 'id' ? 'Retract Landing Gear (Cruise)' : 'Landing Gear Retracted'}
                    </span>
                    <button
                      onClick={() => setParams((p) => ({ ...p, gearRetracted: !p.gearRetracted }))}
                      className={`px-3 py-1 rounded text-xs font-semibold border cursor-pointer ${
                        params.gearRetracted
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-amber-100 text-amber-900 border-amber-300'
                      }`}
                    >
                      {params.gearRetracted ? 'UP (Retracted)' : 'DOWN (Extended)'}
                    </button>
                  </div>
                </>
              )}

              {activeInputTab === 'propulsion' && (
                <>
                  <SectionHeading
                    title={lang === 'id' ? 'Propulsi Ganda, LiPo & ESC' : 'Dual Propulsion, Battery & ESC'}
                    note={`T/W = ${res.thrustToWeightRatio.toFixed(2)}`}
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['dual_edf', 'Dual Electric EDF', 'Dual Electric EDF'],
                        ['dual_micro_turbine', 'Dual Micro-Turbojet', 'Dual Micro-Turbojet'],
                      ] as [RcPropulsionType, string, string][]
                    ).map(([type, idLbl, enLbl]) => (
                      <button
                        key={type}
                        onClick={() => setParams((p) => ({ ...p, propulsionType: type }))}
                        className={`py-1.5 px-2 rounded text-xs font-semibold border cursor-pointer ${
                          params.propulsionType === type
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {lang === 'id' ? idLbl : enLbl}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <ParamNumber
                      label={lang === 'id' ? 'Diameter Fan/Nozzle (mm)' : 'Fan/Nozzle Dia (mm)'}
                      value={params.fanDiameterMm}
                      min={28}
                      max={160}
                      step={2}
                      onChange={(v) => setParams((p) => ({ ...p, fanDiameterMm: v }))}
                    />
                    <ParamNumber
                      label={lang === 'id' ? 'Dorong per Unit (N)' : 'Thrust / Unit (N)'}
                      value={params.staticThrustPerUnitN}
                      min={0.5}
                      max={250}
                      step={0.1}
                      onChange={(v) => setParams((p) => ({ ...p, staticThrustPerUnitN: v }))}
                    />
                    <ParamNumber
                      label={lang === 'id' ? 'Throttle Jelajah (%)' : 'Cruise Throttle (%)'}
                      value={params.cruiseThrottlePct}
                      min={15}
                      max={100}
                      step={1}
                      onChange={(v) => setParams((p) => ({ ...p, cruiseThrottlePct: v }))}
                    />
                    <ParamNumber
                      label={lang === 'id' ? 'Efisiensi Propulsi (%)' : 'Prop Efficiency (%)'}
                      value={params.propEfficiencyPct}
                      min={35}
                      max={85}
                      step={1}
                      onChange={(v) => setParams((p) => ({ ...p, propEfficiencyPct: v }))}
                    />
                    {params.propulsionType === 'dual_edf' ? (
                      <>
                        <ParamNumber
                          label="LiPo Cells (S)"
                          value={params.lipoCellsS}
                          min={2}
                          max={14}
                          step={1}
                          onChange={(v) => setParams((p) => ({ ...p, lipoCellsS: v }))}
                        />
                        <ParamNumber
                          label={lang === 'id' ? 'Arus Puncak / Motor (A)' : 'Peak Amp / Motor (A)'}
                          value={params.maxCurrentPerUnitA}
                          min={4}
                          max={200}
                          step={1}
                          onChange={(v) => setParams((p) => ({ ...p, maxCurrentPerUnitA: v }))}
                        />
                        <ParamNumber
                          label="Kapasitas / Pack (mAh)"
                          value={params.batteryCapacityMah}
                          min={450}
                          max={22000}
                          step={50}
                          onChange={(v) => setParams((p) => ({ ...p, batteryCapacityMah: v }))}
                        />
                        <ParamNumber
                          label="Parallel Packs (P)"
                          value={params.parallelPacks}
                          min={1}
                          max={4}
                          step={1}
                          onChange={(v) => setParams((p) => ({ ...p, parallelPacks: v }))}
                        />
                        <ParamNumber
                          label="Battery C-Rating"
                          value={params.batteryCRating}
                          min={15}
                          max={120}
                          step={5}
                          onChange={(v) => setParams((p) => ({ ...p, batteryCRating: v }))}
                        />
                      </>
                    ) : (
                      <>
                        <ParamNumber
                          label={lang === 'id' ? 'Kapasitas Tangki (mL)' : 'Fuel Tank (mL)'}
                          value={params.turbineFuelMl}
                          min={500}
                          max={12000}
                          step={100}
                          onChange={(v) => setParams((p) => ({ ...p, turbineFuelMl: v }))}
                        />
                        <ParamNumber
                          label={lang === 'id' ? 'Konsumsi Puncak (mL/min)' : 'Peak Fuel Flow (mL/min)'}
                          value={params.turbineFuelFlowMlMin}
                          min={60}
                          max={1000}
                          step={10}
                          onChange={(v) => setParams((p) => ({ ...p, turbineFuelFlowMlMin: v }))}
                        />
                      </>
                    )}
                  </div>
                </>
              )}

              {activeInputTab === 'stability' && (
                <>
                  <SectionHeading
                    title={lang === 'id' ? 'CG, Neutral Point & Torsi Servo' : 'CG, Static Margin & Servos'}
                    note={`SM = ${res.staticMarginPct.toFixed(1)}%`}
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <ParamNumber
                      label="Posisi CG (% MAC)"
                      value={params.cgPercentMac}
                      min={15}
                      max={40}
                      step={0.5}
                      onChange={(v) => setParams((p) => ({ ...p, cgPercentMac: v }))}
                    />
                    <ParamNumber
                      label="Neutral Point (% MAC)"
                      value={params.neutralPointPercentMac}
                      min={28}
                      max={48}
                      step={0.5}
                      onChange={(v) => setParams((p) => ({ ...p, neutralPointPercentMac: v }))}
                    />
                    <ParamNumber
                      label="Luas Aileron (cm²)"
                      value={params.aileronAreaCm2}
                      min={10}
                      max={3000}
                      step={2}
                      onChange={(v) => setParams((p) => ({ ...p, aileronAreaCm2: v }))}
                    />
                    <ParamNumber
                      label="Luas Elevator (cm²)"
                      value={params.elevatorAreaCm2}
                      min={10}
                      max={4000}
                      step={2}
                      onChange={(v) => setParams((p) => ({ ...p, elevatorAreaCm2: v }))}
                    />
                    <ParamNumber
                      label="Luas Rudder (cm²)"
                      value={params.rudderAreaCm2}
                      min={10}
                      max={4000}
                      step={2}
                      onChange={(v) => setParams((p) => ({ ...p, rudderAreaCm2: v }))}
                    />
                    <ParamNumber
                      label="Luas Flap (cm²)"
                      value={params.flapAreaCm2}
                      min={15}
                      max={5000}
                      step={2}
                      onChange={(v) => setParams((p) => ({ ...p, flapAreaCm2: v }))}
                    />
                    <ParamNumber
                      label="Defleksi Maks (°)"
                      value={params.maxSurfaceDeflectionDeg}
                      min={10}
                      max={45}
                      step={1}
                      onChange={(v) => setParams((p) => ({ ...p, maxSurfaceDeflectionDeg: v }))}
                    />
                    <ParamNumber
                      label="Safety Factor Servo"
                      value={params.servoSafetyFactor}
                      min={1.2}
                      max={4.0}
                      step={0.1}
                      onChange={(v) => setParams((p) => ({ ...p, servoSafetyFactor: v }))}
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* RIGHT: LIVE BLUEPRINT + DIAGNOSTICS + MATHJAX + SERVO SIZING */}
          <div className="space-y-5">
            {/* Top Row: Live Planform Blueprint SVG + Readiness Diagnostics */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {/* Live Scaled RC Planform & CG Visualizer */}
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-900">
                    {lang === 'id'
                      ? 'Cetak Biru Planform & Posisi CG Live'
                      : 'Live Scaled Planform & CG Blueprint'}
                  </span>
                  <span className="text-[11px] font-mono-tabular text-slate-500">
                    MAC {(params.meanAeroChordM * 1000).toFixed(0)} mm · AR {res.aspectRatio.toFixed(2)}
                  </span>
                </div>
                <RcPlanformSvg params={params} res={res} />
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular text-slate-600">
                  <span>
                    <strong className="text-amber-600">● CG</strong>: {res.cgFromLeMm.toFixed(0)} mm ({params.cgPercentMac}% MAC)
                  </span>
                  <span>
                    <strong className="text-cyan-600">● NP</strong>: {res.npFromLeMm.toFixed(0)} mm ({params.neutralPointPercentMac}% MAC)
                  </span>
                  <span>SM: {res.staticMarginPct.toFixed(1)}%</span>
                </div>
              </div>

              {/* Engineering Readiness & Design Checkpoints */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">
                    {lang === 'id'
                      ? 'Verifikasi Kelayakan Desain RC'
                      : 'RC Design Readiness Diagnostics'}
                  </span>
                  <span className="text-[11px] font-mono-tabular text-slate-500">
                    {stabilityLabel}
                  </span>
                </div>

                <DiagnosticRow
                  ok={twPass}
                  title={lang === 'id' ? 'Daya Dorong Take Off (T/W ≥ 0.55)' : 'Takeoff Thrust Ratio (T/W ≥ 0.55)'}
                  detail={`T/W = ${res.thrustToWeightRatio.toFixed(2)} · Run ≈ ${res.takeoffRunM.toFixed(1)} m @ V_TO ${res.takeoffSpeedMs.toFixed(1)} m/s`}
                />
                <DiagnosticRow
                  ok={wclPass}
                  title={lang === 'id' ? 'Beban Sayap Kubik (WCL ≤ 21)' : 'Wing Cube Loading (WCL ≤ 21)'}
                  detail={`WCL = ${res.wingCubeLoading.toFixed(2)} (${wclLabel}) · ${res.wingLoadingGDm2.toFixed(1)} g/dm²`}
                />
                <DiagnosticRow
                  ok={smPass}
                  title={lang === 'id' ? 'Stabilitas Longitudinal (SM 5%–16%)' : 'Static Margin (5%–16% MAC)'}
                  detail={`SM = ${res.staticMarginPct.toFixed(1)}% · V_H = ${res.horizontalTailVolume.toFixed(3)} · V_V = ${res.verticalTailVolume.toFixed(3)}`}
                />
                <DiagnosticRow
                  ok={batPass}
                  title={
                    params.propulsionType === 'dual_edf'
                      ? lang === 'id'
                        ? 'Kapasitas Arus Baterai & ESC'
                        : 'Battery C-Rate & ESC Headroom'
                      : lang === 'id'
                      ? 'Suplai Bahan Bakar Micro-Turbojet'
                      : 'Micro-Turbojet Fuel Supply'
                  }
                  detail={
                    params.propulsionType === 'dual_edf'
                      ? `Peak ${res.peakTotalCurrentA.toFixed(0)} A / Max Safe ${res.batteryMaxSafeCurrentA.toFixed(0)} A · ESC ≥ ${res.recommendedEscAmp} A`
                      : `Tank ${params.turbineFuelMl} mL · Endurance ${res.flightTimeCruiseMin.toFixed(1)} min`
                  }
                />
              </div>
            </div>

            {/* Servo Torque Sizing Table */}
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Gauge className="w-4 h-4 text-sky-600" />
                  <span className="text-xs font-bold text-slate-900">
                    {lang === 'id'
                      ? 'Sizing Torsi Servo Permukaan Kendali (pada V_max)'
                      : 'Control Surface Servo Torque Sizing (at V_max)'}
                  </span>
                </div>
                <span className="text-[11px] font-mono-tabular text-slate-500">
                  V_max {params.maxSpeedMs} m/s · δ ±{params.maxSurfaceDeflectionDeg}° · SF {params.servoSafetyFactor}×
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5 text-xs">
                {[
                  {
                    name: 'Aileron (L & R)',
                    area: params.aileronAreaCm2,
                    torque: res.aileronServoTorqueKgCm,
                  },
                  {
                    name: 'Elevator (THS)',
                    area: params.elevatorAreaCm2,
                    torque: res.elevatorServoTorqueKgCm,
                  },
                  {
                    name: 'Rudder (Fin)',
                    area: params.rudderAreaCm2,
                    torque: res.rudderServoTorqueKgCm,
                  },
                  {
                    name: 'Fowler Flaps',
                    area: params.flapAreaCm2,
                    torque: res.flapServoTorqueKgCm,
                  },
                ].map((s) => (
                  <div
                    key={s.name}
                    className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1"
                  >
                    <div className="flex justify-between font-semibold text-slate-900">
                      <span>{s.name}</span>
                      <span className="font-mono-tabular text-sky-700">
                        {s.torque.toFixed(1)} kg·cm
                      </span>
                    </div>
                    <div className="text-[10px] font-mono-tabular text-slate-500">
                      Area {s.area} cm² · {servoRecommend(s.torque)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Comprehensive MathJax Engineering Derivation Sheet */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-bold">
                    {lang === 'id'
                      ? 'Persamaan & Penurunan Numerik MathJax Desain RC'
                      : 'MathJax RC Design Equations & Live Derivations'}
                  </span>
                </div>
                <div className="flex flex-nowrap sm:flex-wrap gap-1 text-[11px] overflow-x-auto no-scrollbar max-w-full">
                  {(
                    [
                      ['all', 'Semua', 'All'],
                      ['wing_loading', 'Sayap & Stall', 'Wing & Stall'],
                      ['propulsion', 'Propulsi & LiPo', 'Power & LiPo'],
                      ['stability', 'CG & Volume Ekor', 'CG & Tail'],
                      ['servo', 'Torsi Servo', 'Servo Torque'],
                    ] as const
                  ).map(([id, idLbl, enLbl]) => (
                    <button
                      key={id}
                      onClick={() => setFormulaGroup(id)}
                      className={`px-2 py-1 rounded font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                        formulaGroup === id
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {lang === 'id' ? idLbl : enLbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 sm:p-4 space-y-3">
                {showFormula('wing_loading') && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-xs font-bold text-sky-800">
                        1. Wing Loading, Cubic Wing Loading (WCL) &amp; Kecepatan Stall / Take Off
                      </span>
                      <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-white border border-slate-200 text-sky-800">
                        [Raymer 2018, §5.2 &amp; §17.8 · Gudmundsson 2022, Ch. 6]
                      </span>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-md px-3 py-2 space-y-1">
                      <div className="flex justify-between items-center text-[10px] font-mono-tabular text-slate-500">
                        <span>{lang === 'id' ? 'Beban Sayap & Kubik (Skala RC)' : 'Wing & Cubic Loading (RC Scale)'}</span>
                        <span className="font-bold text-slate-700">Eq. (RC-1.1)</span>
                      </div>
                      <MathJaxFormula
                        display={true}
                        className="text-[13px] text-slate-900"
                        tex={String.raw`\frac{W}{S} = \frac{${res.totalMassG}\text{ g}}{${(
                          params.wingAreaM2 * 100
                        ).toFixed(1)}\text{ dm}^2} = ${res.wingLoadingGDm2.toFixed(
                          1
                        )}\text{ g/dm}^2, \qquad \text{WCL} = \frac{m}{S^{1.5}} = \frac{${res.totalMassKg.toFixed(
                          2
                        )}}{(${params.wingAreaM2.toFixed(
                          3
                        )})^{1.5}} = ${res.wingCubeLoading.toFixed(2)}`}
                      />
                    </div>
                    <div className="bg-white border border-slate-200 rounded-md px-3 py-2 space-y-1">
                      <div className="flex justify-between items-center text-[10px] font-mono-tabular text-slate-500">
                        <span>{lang === 'id' ? 'Kecepatan Stall, Rotasi & Jarak Lepas Landas' : 'Stall, Takeoff Rotation & Ground Roll'}</span>
                        <span className="font-bold text-slate-700">Eq. (RC-1.2) · [Anderson 2016]</span>
                      </div>
                      <MathJaxFormula
                        display={true}
                        className="text-[13px] text-slate-900"
                        tex={String.raw`V_{\text{stall,flap}} = \sqrt{\frac{2W}{\rho S C_{L,\max,\text{flap}}}} = ${res.stallSpeedFlapsMs.toFixed(
                          1
                        )}\text{ m/s}, \qquad V_{\text{TO}} = 1.15\,V_{\text{stall}} = ${res.takeoffSpeedMs.toFixed(
                          1
                        )}\text{ m/s}, \qquad s_{\text{TO}} \approx ${res.takeoffRunM.toFixed(
                          1
                        )}\text{ m}`}
                      />
                      <div className="text-[10px] text-slate-500 italic">
                        {lang === 'id'
                          ? 'Klasifikasi WCL: < 9 Trainer, 9–14 Sport, 14–20 Scale Airliner Jet, > 20 High-Speed.'
                          : 'WCL classes: < 9 Trainer, 9–14 Sport, 14–20 Scale Jet, > 20 Heavy/Fast.'}
                      </div>
                    </div>
                  </div>
                )}

                {showFormula('propulsion') && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-xs font-bold text-emerald-800">
                        2. Propulsi Ganda, Rasio T/W, Kecepatan Jet &amp; Daya Tahan Baterai
                      </span>
                      <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-white border border-slate-200 text-emerald-800">
                        [Mattingly 2006, Ch. 2 · Raymer 2018, §5.3]
                      </span>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-md px-3 py-2 space-y-1">
                      <div className="flex justify-between items-center text-[10px] font-mono-tabular text-slate-500">
                        <span>{lang === 'id' ? 'Rasio Dorong/Berat & Teori Cakram Aktuator' : 'T/W Ratio & Actuator Disk Efflux'}</span>
                        <span className="font-bold text-slate-700">Eq. (RC-2.1)</span>
                      </div>
                      <MathJaxFormula
                        display={true}
                        className="text-[13px] text-slate-900"
                        tex={String.raw`\frac{T}{W} = \frac{2 \times ${params.staticThrustPerUnitN.toFixed(
                          1
                        )}}{${res.weightN.toFixed(
                          1
                        )}} = ${res.thrustToWeightRatio.toFixed(
                          2
                        )}, \qquad V_{\text{jet}} = \sqrt{\frac{2T}{\rho A_{\text{disk}}}} = ${res.jetEffluxMs.toFixed(
                          1
                        )}\text{ m/s}, \qquad P_{\text{peak}} = ${res.packNominalVoltageV.toFixed(
                          1
                        )}\text{ V} \times ${res.peakTotalCurrentA.toFixed(
                          0
                        )}\text{ A} = ${(res.peakPowerW / 1000).toFixed(2)}\text{ kW}`}
                      />
                    </div>
                    <div className="bg-white border border-slate-200 rounded-md px-3 py-2 space-y-1">
                      <div className="flex justify-between items-center text-[10px] font-mono-tabular text-slate-500">
                        <span>{lang === 'id' ? 'Energi Baterai & Estimasi Durasi Jelajah' : 'Energy Pack & Cruise Endurance'}</span>
                        <span className="font-bold text-slate-700">Eq. (RC-2.2) · [Gudmundsson 2022]</span>
                      </div>
                      <MathJaxFormula
                        display={true}
                        className="text-[13px] text-slate-900"
                        tex={String.raw`E_{\text{pack}} = ${res.packNominalVoltageV.toFixed(
                          1
                        )}\,\text{V} \times ${res.totalCapacityAh.toFixed(
                          1
                        )}\,\text{Ah} = ${res.totalEnergyWh.toFixed(
                          0
                        )}\,\text{Wh}, \qquad t_{\text{cruise}} = ${res.flightTimeCruiseMin.toFixed(
                          1
                        )}\,\text{menit}, \qquad R = ${res.flightRangeKm.toFixed(
                          1
                        )}\,\text{km}`}
                      />
                      <div className="text-[10px] text-slate-500 italic">
                        {lang === 'id'
                          ? '80% usable LiPo DoD margin applied to avoid over-discharge.'
                          : 'Includes 80% usable LiPo Depth-of-Discharge (DoD) safety margin.'}
                      </div>
                    </div>
                  </div>
                )}

                {showFormula('stability') && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-xs font-bold text-amber-800">
                        3. Volume Ekor Stabilitas (V_H, V_V) &amp; Static Margin CG
                      </span>
                      <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-white border border-slate-200 text-amber-800">
                        [Raymer 2018, §6.4 · Sadraey 2013, Ch. 6]
                      </span>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-md px-3 py-2 space-y-1">
                      <div className="flex justify-between items-center text-[10px] font-mono-tabular text-slate-500">
                        <span>{lang === 'id' ? 'Koefisien Volume Ekor Horizontal & Vertikal' : 'Horizontal & Vertical Tail Volume Ratios'}</span>
                        <span className="font-bold text-slate-700">Eq. (RC-3.1)</span>
                      </div>
                      <MathJaxFormula
                        display={true}
                        className="text-[13px] text-slate-900"
                        tex={String.raw`V_H = \frac{S_h \cdot l_t}{S \cdot \bar{c}} = \frac{(${params.hStabAreaM2.toFixed(
                          3
                        )})(${params.tailArmM.toFixed(2)})}{(${params.wingAreaM2.toFixed(
                          3
                        )})(${params.meanAeroChordM.toFixed(
                          3
                        )})} = ${res.horizontalTailVolume.toFixed(
                          3
                        )}, \qquad V_V = \frac{S_v \cdot l_t}{S \cdot b} = ${res.verticalTailVolume.toFixed(
                          3
                        )}`}
                      />
                    </div>
                    <div className="bg-white border border-slate-200 rounded-md px-3 py-2 space-y-1">
                      <div className="flex justify-between items-center text-[10px] font-mono-tabular text-slate-500">
                        <span>{lang === 'id' ? 'Static Margin Stabilitas Statis Longitudinal' : 'Longitudinal Static Margin (MAC)'}</span>
                        <span className="font-bold text-slate-700">Eq. (RC-3.2) · [Etkin &amp; Reid 1996]</span>
                      </div>
                      <MathJaxFormula
                        display={true}
                        className="text-[13px] text-slate-900"
                        tex={String.raw`\text{SM} = x_{NP} - x_{CG} = ${params.neutralPointPercentMac}\% - ${params.cgPercentMac}\% = ${res.staticMarginPct.toFixed(
                          1
                        )}\%\text{ MAC} \implies \text{CG} = ${res.cgFromLeMm.toFixed(
                          0
                        )}\text{ mm dari Leading Edge}`}
                      />
                      <div className="text-[10px] text-slate-500 italic">
                        {lang === 'id'
                          ? 'Target transport/airliner: V_H ≈ 0.90–1.10, V_V ≈ 0.07–0.09, SM ≈ 5%–16% MAC.'
                          : 'Transport airliner target: V_H ≈ 0.90–1.10, V_V ≈ 0.07–0.09, SM ≈ 5%–16% MAC.'}
                      </div>
                    </div>
                  </div>
                )}

                {showFormula('servo') && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-xs font-bold text-indigo-800">
                        4. Kalkulasi Torsi Engsel Servo Permukaan Kendali (kg·cm)
                      </span>
                      <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-white border border-slate-200 text-indigo-800">
                        [Sadraey 2013, Ch. 11 · Gudmundsson 2022]
                      </span>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-md px-3 py-2 space-y-1">
                      <div className="flex justify-between items-center text-[10px] font-mono-tabular text-slate-500">
                        <span>{lang === 'id' ? 'Estimasi Momen Engsel Empiris dengan Faktor Keamanan (SF)' : 'Empirical Hinge Torque with Safety Factor (SF)'}</span>
                        <span className="font-bold text-slate-700">Eq. (RC-4.1)</span>
                      </div>
                      <MathJaxFormula
                        display={true}
                        className="text-[13px] text-slate-900"
                        tex={String.raw`\tau_{\text{servo}} = 8.5\times 10^{-6}\,c_s^2\,L_s\,V_{\max}^2\,\sin(\delta_{\max})\,\text{SF} \implies \tau_{\text{ail}} = ${res.aileronServoTorqueKgCm.toFixed(
                          2
                        )},\; \tau_{\text{elv}} = ${res.elevatorServoTorqueKgCm.toFixed(
                          2
                        )},\; \tau_{\text{rud}} = ${res.rudderServoTorqueKgCm.toFixed(
                          2
                        )},\; \tau_{\text{flap}} = ${res.flapServoTorqueKgCm.toFixed(
                          2
                        )}\text{ kg}\cdot\text{cm}`}
                      />
                      <div className="text-[10px] text-slate-500 italic">
                        c_s: mean control chord [cm]; L_s: span [cm]; V_max: dive/max airspeed [m/s]; 1:1 servo horn geometry assumed.
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <EngineeringReferencePanel
              lang={lang}
              nomenclature={RC_DESIGN_NOMENCLATURE}
              refKeys={[
                'raymer2018',
                'gudmundsson2022',
                'sadraey2013',
                'mattingly2006',
                'anderson2016',
                'etkin1996',
                'iso2533',
              ]}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

const KpiCard: React.FC<{
  label: string;
  value: string;
  sub: string;
  tone: string;
}> = ({ label, value, sub, tone }) => (
  <div className="bg-white border border-slate-200 rounded-xl p-3.5">
    <div className="text-[11px] font-medium text-slate-500 truncate">{label}</div>
    <div className={`text-xl font-mono-tabular font-bold mt-0.5 ${tone}`}>
      {value}
    </div>
    <div className="text-[11px] font-mono-tabular text-slate-500 mt-0.5 truncate">
      {sub}
    </div>
  </div>
);

const SectionHeading: React.FC<{ title: string; note: string }> = ({
  title,
  note,
}) => (
  <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
    <span className="text-xs font-bold text-slate-900">{title}</span>
    <span className="text-[11px] font-mono-tabular font-semibold text-sky-700">
      {note}
    </span>
  </div>
);

const ParamNumber: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, step, onChange }) => (
  <label className="block bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 focus-within:border-sky-500">
    <span className="block text-[10px] font-medium text-slate-500 truncate">
      {label}
    </span>
    <input
      type="number"
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={(e) => {
        const n = Number(e.target.value);
        if (!Number.isNaN(n)) {
          onChange(Math.max(min, Math.min(max, n)));
        }
      }}
      className="w-full mt-0.5 text-xs font-mono-tabular font-semibold text-slate-900 bg-transparent focus:outline-none"
    />
  </label>
);

const DiagnosticRow: React.FC<{
  ok: boolean;
  title: string;
  detail: string;
}> = ({ ok, title, detail }) => (
  <div
    className={`p-2 rounded-lg border flex items-start gap-2 ${
      ok
        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
        : 'bg-amber-50/80 border-amber-300 text-amber-950'
    }`}
  >
    {ok ? (
      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
    ) : (
      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
    )}
    <div className="min-w-0">
      <div className="text-[11px] font-bold leading-tight">{title}</div>
      <div className="text-[10px] font-mono-tabular opacity-85 mt-0.5 truncate">
        {detail}
      </div>
    </div>
  </div>
);

const RcPlanformSvg: React.FC<{
  params: RcDesignParams;
  res: ReturnType<typeof runRcDesignCalculation>;
}> = ({ params, res }) => {
  const W = 440;
  const H = 220;
  const cx = W / 2;
  const cy = H / 2;

  // Scale wingspan & fuselage proportionally to fit SVG canvas
  const maxDim = Math.max(params.wingspanM, params.fuselageLengthM, 1);
  const pxPerM = 175 / maxDim;

  const halfSpan = (params.wingspanM * pxPerM) / 2;
  const fusLen = params.fuselageLengthM * pxPerM;
  const fusRad = Math.max(8, fusLen * 0.055);
  const rootC = Math.max(18, res.rootChordM * pxPerM * 1.15);
  const tipC = Math.max(7, res.tipChordM * pxPerM * 1.15);
  const sweepOffset = Math.tan((params.wingSweepDeg * Math.PI) / 180) * halfSpan * 0.65;

  const wingLeX = cx - fusLen * 0.1;
  const tailArmPx = Math.min(fusLen * 0.45, params.tailArmM * pxPerM);
  const hStabHalfSpan = Math.max(24, halfSpan * 0.34);

  // CG and NP markers along fuselage MAC
  const macLeX = wingLeX + sweepOffset * 0.36;
  const macPx = Math.max(16, params.meanAeroChordM * pxPerM * 1.15);
  const cgX = macLeX + (params.cgPercentMac / 100) * macPx;
  const npX = macLeX + (params.neutralPointPercentMac / 100) * macPx;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto bg-slate-50 border border-slate-200 rounded-lg"
    >
      {/* Grid */}
      <defs>
        <pattern id="rcGrid" width="22" height="22" patternUnits="userSpaceOnUse">
          <path d="M 22 0 L 0 0 0 22" fill="none" stroke="#e2e8f0" strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="url(#rcGrid)" />

      {/* Left & Right Swept Wings */}
      <polygon
        points={`${wingLeX},${cy} ${wingLeX + sweepOffset},${cy - halfSpan} ${
          wingLeX + sweepOffset + tipC
        },${cy - halfSpan} ${wingLeX + rootC},${cy}`}
        fill="#cbd5e1"
        stroke="#334155"
        strokeWidth="1.4"
      />
      <polygon
        points={`${wingLeX},${cy} ${wingLeX + sweepOffset},${cy + halfSpan} ${
          wingLeX + sweepOffset + tipC
        },${cy + halfSpan} ${wingLeX + rootC},${cy}`}
        fill="#cbd5e1"
        stroke="#334155"
        strokeWidth="1.4"
      />

      {/* Horizontal Tailplane */}
      <polygon
        points={`${wingLeX + tailArmPx},${cy} ${
          wingLeX + tailArmPx + 12
        },${cy - hStabHalfSpan} ${wingLeX + tailArmPx + 24},${
          cy - hStabHalfSpan
        } ${wingLeX + tailArmPx + 16},${cy}`}
        fill="#e2e8f0"
        stroke="#334155"
        strokeWidth="1.2"
      />
      <polygon
        points={`${wingLeX + tailArmPx},${cy} ${
          wingLeX + tailArmPx + 12
        },${cy + hStabHalfSpan} ${wingLeX + tailArmPx + 24},${
          cy + hStabHalfSpan
        } ${wingLeX + tailArmPx + 16},${cy}`}
        fill="#e2e8f0"
        stroke="#334155"
        strokeWidth="1.2"
      />

      {/* Dual Wing-Mounted EDF / Turbojet Pods */}
      {[-halfSpan * 0.34, halfSpan * 0.34].map((yOff, i) => (
        <rect
          key={i}
          x={wingLeX + sweepOffset * 0.28 - 12}
          y={cy + yOff - 5}
          width="24"
          height="10"
          rx="3"
          fill="#0f172a"
          stroke="#0ea5e9"
          strokeWidth="1.2"
        />
      ))}

      {/* Fuselage Planform */}
      <rect
        x={cx - fusLen / 2}
        y={cy - fusRad}
        width={fusLen}
        height={fusRad * 2}
        rx={fusRad}
        fill="#f8fafc"
        stroke="#0f172a"
        strokeWidth="1.6"
      />

      {/* Centerline */}
      <line
        x1={cx - fusLen / 2 - 14}
        y1={cy}
        x2={cx + fusLen / 2 + 14}
        y2={cy}
        stroke="#94a3b8"
        strokeDasharray="4 3"
        strokeWidth="1"
      />

      {/* CG & NP Markers */}
      <circle cx={cgX} cy={cy} r="4.5" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.2" />
      <circle cx={npX} cy={cy} r="4" fill="#06b6d4" stroke="#0f172a" strokeWidth="1.2" />

      {/* Dimension Labels */}
      <text x="12" y="18" fontSize="10" fill="#334155" fontFamily="monospace">
        b = {params.wingspanM.toFixed(2)} m · L = {params.fuselageLengthM.toFixed(2)} m
      </text>
      <text x="12" y={H - 10} fontSize="10" fill="#64748b" fontFamily="monospace">
        S = {params.wingAreaM2.toFixed(3)} m² · {params.propulsionType === 'dual_edf' ? `${params.fanDiameterMm}mm EDF` : 'Turbojet'}
      </text>
    </svg>
  );
};
