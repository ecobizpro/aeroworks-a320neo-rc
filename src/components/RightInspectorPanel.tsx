import React from 'react';
import {
  Calculator,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FileSpreadsheet,
  OctagonAlert,
  Play,
  Square,
  Zap,
} from 'lucide-react';
import { CAD_COMPONENTS, COMPOSITE_BADGE_META } from '../data/components';
import { FLIGHT_PHASE_PRESETS } from '../physics/aerodynamics';
import {
  AeroResults,
  CfdContourMode,
  FlightParams,
  FlightPhase,
  Language,
  ManualPartSweep,
  MotionControlMode,
  RightTab,
} from '../types/cad';

interface RightInspectorPanelProps {
  lang: Language;
  activeTab: RightTab;
  onChangeTab: (tab: RightTab) => void;
  selectedComponentId: string | null;
  flightParams: FlightParams;
  onChangeFlightParams: (
    patch: Partial<FlightParams>,
    fromManualUserControl?: boolean
  ) => void;
  motionMode: MotionControlMode;
  onChangeMotionMode: (mode: MotionControlMode) => void;
  autoAnimate: boolean;
  onToggleAutoAnimate: () => void;
  manualSweep: ManualPartSweep;
  onChangeManualSweep: (sweep: ManualPartSweep) => void;
  aero: AeroResults;
  isPropRunning: boolean;
  onTogglePropRunning: (running: boolean) => void;
  contourMode: CfdContourMode;
  onChangeContourMode: (mode: CfdContourMode) => void;
  showStreamlines: boolean;
  onToggleStreamlines: () => void;
  showForceVectors: boolean;
  onToggleForceVectors: () => void;
  onOpenWiringView: () => void;
  onOpenDrawingSheet?: () => void;
  onOpenCalculator?: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

const RIGHT_TAB_GROUPS: {
  id: string;
  labelId: string;
  labelEn: string;
  headerText: string;
  activeClass: string;
  tabs: { id: RightTab; labelEn: string; labelId: string }[];
}[] = [
  {
    id: 'build',
    labelId: 'Struktur & Listrik',
    labelEn: 'Build & Wiring',
    headerText: 'text-amber-700',
    activeClass: 'bg-amber-600 text-white',
    tabs: [
      { id: 'geometry', labelEn: 'Geometry', labelId: 'Geometri' },
      { id: 'propulsion', labelEn: 'Propulsion', labelId: 'Propulsi' },
      { id: 'wiring', labelEn: 'Wiring', labelId: 'Skematik' },
    ],
  },
  {
    id: 'analysis',
    labelId: 'Analisis',
    labelEn: 'Analysis',
    headerText: 'text-sky-700',
    activeClass: 'bg-sky-700 text-white',
    tabs: [
      { id: 'aero', labelEn: 'Aero', labelId: 'Aero' },
      { id: 'cfd', labelEn: 'CFD', labelId: 'CFD' },
    ],
  },
  {
    id: 'control',
    labelId: 'Kontrol',
    labelEn: 'Control',
    headerText: 'text-emerald-700',
    activeClass: 'bg-emerald-700 text-white',
    tabs: [
      { id: 'controls', labelEn: 'Controls', labelId: 'Kendali' },
      { id: 'hmi', labelEn: 'HMI', labelId: 'HMI' },
    ],
  },
];

export const RightInspectorPanel: React.FC<RightInspectorPanelProps> = ({
  lang,
  activeTab,
  onChangeTab,
  selectedComponentId,
  flightParams,
  onChangeFlightParams,
  motionMode,
  onChangeMotionMode,
  autoAnimate,
  onToggleAutoAnimate,
  manualSweep,
  onChangeManualSweep,
  aero,
  isPropRunning,
  onTogglePropRunning,
  contourMode,
  onChangeContourMode,
  showStreamlines,
  onToggleStreamlines,
  showForceVectors,
  onToggleForceVectors,
  onOpenWiringView,
  onOpenDrawingSheet,
  onOpenCalculator,
  collapsed,
  onToggleCollapse,
}) => {
  if (collapsed) {
    return (
      <aside className="hidden lg:flex w-10 shrink-0 bg-white border-l border-slate-200 flex-col items-center py-3">
        <button
          onClick={onToggleCollapse}
          title={lang === 'id' ? 'Buka Inspektor' : 'Expand Inspector'}
          className="p-1.5 rounded hover:bg-slate-100 text-slate-600 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </aside>
    );
  }

  const selectedComp =
    CAD_COMPONENTS.find((c) => c.id === selectedComponentId) ||
    CAD_COMPONENTS[0];

  const applyFlightPhase = (phase: FlightPhase) => {
    const preset = FLIGHT_PHASE_PRESETS[phase];
    onChangeFlightParams(preset);
    onTogglePropRunning(true);
  };

  return (
    <aside className="fixed lg:static inset-y-0 right-0 z-40 w-[90vw] max-w-[360px] lg:w-[360px] shrink-0 bg-white border-l border-slate-200 flex flex-col h-full overflow-hidden shadow-2xl lg:shadow-none">
      {/* Grouped Sub-tabs header */}
      <div className="px-3 py-2 border-b border-slate-200 flex items-start justify-between gap-2 bg-slate-50/70">
        <div className="flex flex-wrap items-start gap-x-2.5 gap-y-1.5 min-w-0">
          {RIGHT_TAB_GROUPS.map((group) => (
            <div key={group.id} className="flex flex-col gap-0.5">
              <span
                className={`text-[8.5px] font-bold uppercase tracking-wider leading-none pl-0.5 ${group.headerText}`}
              >
                {lang === 'id' ? group.labelId : group.labelEn}
              </span>
              <div className="flex items-center gap-0.5">
                {group.tabs.map((t) => {
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => onChangeTab(t.id)}
                      className={`px-2 py-1 text-[10.5px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? group.activeClass
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                      }`}
                    >
                      {lang === 'id' ? t.labelId : t.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <button
          onClick={onToggleCollapse}
          className="p-1 rounded hover:bg-slate-200/70 text-slate-500 cursor-pointer shrink-0 mt-1"
          title={lang === 'id' ? 'Tutup Panel' : 'Collapse Panel'}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {/* Selected CAD Component Spec Card (always visible on Geometry or HMI) */}
        {(activeTab === 'geometry' || activeTab === 'hmi') && (
          <div className="border border-amber-300/80 bg-amber-50/40 rounded-lg p-3">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-900 leading-snug">
                {lang === 'id' ? selectedComp.nameId : selectedComp.nameEn}
              </h3>
              <span className="text-[11px] font-mono-tabular font-semibold text-amber-700 shrink-0">
                {selectedComp.partCode}
              </span>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed mt-1.5">
              {lang === 'id' ? selectedComp.descId : selectedComp.descEn}
            </p>
            <div className="mt-2.5 pt-2 border-t border-amber-200/70 space-y-1 text-[11px]">
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-500">
                  {lang === 'id' ? 'Section & Komposit' : 'Section & Class'}
                </span>
                <span className="flex items-center gap-1.5 font-mono-tabular">
                  <span className="text-slate-700 font-semibold">
                    {selectedComp.sectionCode}
                  </span>
                  <span
                    className={`px-1.5 py-0.2 rounded text-[10px] font-bold border ${
                      COMPOSITE_BADGE_META[selectedComp.compositeType].bgClass
                    } ${COMPOSITE_BADGE_META[selectedComp.compositeType].textClass} ${
                      COMPOSITE_BADGE_META[selectedComp.compositeType].borderClass
                    }`}
                  >
                    {COMPOSITE_BADGE_META[selectedComp.compositeType].label}
                  </span>
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Material</span>
                <span className="font-medium text-slate-800 text-right">
                  {lang === 'id'
                    ? selectedComp.materialId
                    : selectedComp.materialEn}
                </span>
              </div>
              <div className="flex justify-between gap-2 font-mono-tabular">
                <span className="text-slate-500">
                  {lang === 'id' ? 'Massa Komponen' : 'Component Mass'}
                </span>
                <span className="font-semibold text-slate-900">
                  {Math.round(selectedComp.massKg * 1000)} g
                </span>
              </div>
              <div className="flex justify-between gap-2 font-mono-tabular">
                <span className="text-slate-500">
                  {lang === 'id' ? 'Densitas' : 'Density'}
                </span>
                <span className="text-slate-800">
                  {selectedComp.densityKgM3.toLocaleString()} kg/m³
                </span>
              </div>
              <div className="flex justify-between gap-2 font-mono-tabular">
                <span className="text-slate-500">
                  {lang === 'id' ? 'Dimensi' : 'Envelope'}
                </span>
                <span className="text-slate-800">{selectedComp.dimensions}</span>
              </div>
            </div>
            {onOpenDrawingSheet && (
              <button
                onClick={onOpenDrawingSheet}
                className="mt-2.5 w-full py-1.5 px-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-md text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-amber-400" />
                {lang === 'id'
                  ? 'Buka Sheet Gambar 2D + 3D Part Ini'
                  : 'Open 2D + 3D Part Drawing Sheet'}
              </button>
            )}
          </div>
        )}

        {/* Dark Slate HMI Console (matching TurboAero HMI-10 in screenshot) */}
        {(activeTab === 'hmi' || activeTab === 'geometry') && (
          <div className="bg-[#0b1220] text-slate-100 rounded-xl p-3.5 border border-slate-800">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-800">
              <div className="flex items-start gap-2.5">
                <div className="p-1.5 rounded bg-sky-500/10 border border-sky-500/30 text-sky-400 shrink-0 mt-0.5">
                  <Cpu className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[11px] font-bold tracking-wide text-white">
                    RC 1:36 · TWIN 40MM EDF
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {lang === 'id'
                      ? 'Telemetri EDF Ganda, ESC & LiPo 3S'
                      : 'Twin 40 mm EDF, ESC & 3S LiPo Telemetry'}
                  </div>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono-tabular font-semibold border shrink-0 ${
                  isPropRunning
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                    : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                }`}
              >
                {isPropRunning ? 'RUN ACTIVE' : 'STANDBY'}
              </span>
            </div>

            {/* START / IDLE / E-STOP */}
            <div className="grid grid-cols-3 gap-2 my-3">
              <button
                onClick={() => {
                  onTogglePropRunning(true);
                  if (
                    flightParams.throttleLeftPct < 10 &&
                    flightParams.throttleRightPct < 10
                  ) {
                    onChangeFlightParams({
                      throttleLeftPct: 50,
                      throttleRightPct: 50,
                    });
                  }
                }}
                className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                ARM/RUN
              </button>
              <button
                onClick={() =>
                  onChangeFlightParams({
                    throttleLeftPct: 10,
                    throttleRightPct: 10,
                  })
                }
                className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors cursor-pointer"
              >
                <Square className="w-3 h-3" />
                IDLE
              </button>
              <button
                onClick={() => {
                  onTogglePropRunning(false);
                  onChangeFlightParams({
                    throttleLeftPct: 0,
                    throttleRightPct: 0,
                  });
                }}
                className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-md bg-rose-950/90 hover:bg-rose-900 text-rose-200 text-xs font-semibold border border-rose-700/60 transition-colors cursor-pointer"
              >
                <OctagonAlert className="w-3.5 h-3.5" />
                CUT
              </button>
            </div>

            {/* 6 Telemetry Readout Cards (Lift, Weight, Thrust, Drag, L/D, LiPo Draw) */}
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-[#111a2e] border border-slate-800 rounded-lg p-2">
                <div className="text-[10px] text-slate-400">LIFT (L)</div>
                <div className="text-base font-mono-tabular font-bold text-sky-400 mt-0.5">
                  {aero.liftN.toFixed(2)}
                </div>
                <div className="text-[10px] text-slate-500">
                  N · CL {aero.cl.toFixed(2)}
                </div>
              </div>

              <div className="bg-[#111a2e] border border-slate-800 rounded-lg p-2">
                <div className="text-[10px] text-slate-400">WEIGHT (W)</div>
                <div className="text-base font-mono-tabular font-bold text-amber-400 mt-0.5">
                  {aero.weightN.toFixed(2)}
                </div>
                <div className="text-[10px] text-slate-500">
                  N · {Math.round(aero.totalMassKg * 1000)} g
                </div>
              </div>

              <div className="bg-[#111a2e] border border-slate-800 rounded-lg p-2">
                <div className="text-[10px] text-slate-400">THRUST (T)</div>
                <div className="text-base font-mono-tabular font-bold text-emerald-400 mt-0.5">
                  {aero.thrustTotalN.toFixed(2)}
                </div>
                <div className="text-[10px] text-slate-500">
                  N · 2×40mm
                </div>
              </div>

              <div className="bg-[#111a2e] border border-slate-800 rounded-lg p-2">
                <div className="text-[10px] text-slate-400">DRAG (D)</div>
                <div className="text-base font-mono-tabular font-bold text-rose-400 mt-0.5">
                  {aero.dragN.toFixed(2)}
                </div>
                <div className="text-[10px] text-slate-500">
                  N · CD {aero.cd.toFixed(3)}
                </div>
              </div>

              <div className="bg-[#111a2e] border border-slate-800 rounded-lg p-2">
                <div className="text-[10px] text-slate-400">L / D RATIO</div>
                <div className="text-base font-mono-tabular font-bold text-white mt-0.5">
                  {aero.lOverDRatio.toFixed(1)}
                </div>
                <div className="text-[10px] text-slate-500">
                  {aero.isStalled ? 'STALL WARN' : `${Math.round(aero.reynoldsNumber / 1000)}k Re`}
                </div>
              </div>

              <div className="bg-[#111a2e] border border-slate-800 rounded-lg p-2">
                <div className="text-[10px] text-slate-400">3S DRAW</div>
                <div className="text-base font-mono-tabular font-bold text-cyan-300 mt-0.5">
                  {Math.round(aero.electricalDrawKw * 1000)}
                </div>
                <div className="text-[10px] text-slate-500">
                  W · {aero.busVoltageV.toFixed(1)} V
                </div>
              </div>
            </div>

            <button
              onClick={onOpenWiringView}
              className="mt-3 w-full py-2 px-3 rounded-md bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              {lang === 'id'
                ? 'Buka Skematik LiPo 3S & ESC 25 A'
                : 'Open 3S LiPo & Dual ESC Schematic'}
            </button>
          </div>
        )}

        {/* Flight Phase Presets & Aero Sliders */}
        {(activeTab === 'aero' || activeTab === 'hmi') && (
          <div className="space-y-3 border border-slate-200 rounded-lg p-3 bg-slate-50/50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">
                {lang === 'id'
                  ? 'Kondisi Terbang & Aerodinamika'
                  : 'Flight State & Aerodynamics'}
              </span>
              <span className="text-[11px] font-mono-tabular text-slate-500">
                ρ {aero.rhoKgM3.toFixed(3)} kg/m³
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1">
              {(
                ['parked', 'takeoff', 'cruise', 'cruise_storm', 'landing'] as FlightPhase[]
              ).map((id) => {
                const active = flightParams.flightPhase === id;
                const p = FLIGHT_PHASE_PRESETS[id];
                const isStorm = id === 'cruise_storm';
                return (
                  <button
                    key={id}
                    onClick={() => applyFlightPhase(id)}
                    className={`py-1.5 px-1 text-[10px] font-semibold border rounded cursor-pointer truncate transition-colors ${
                      active
                        ? isStorm
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-sky-600 text-white border-sky-600'
                        : isStorm
                        ? 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
                        : 'bg-white border-slate-200 hover:border-slate-400 text-slate-700'
                    }`}
                  >
                    {lang === 'id' ? p.labelId : p.labelEn}
                  </button>
                );
              })}
              <button
                onClick={() => {
                  const nextStorm =
                    flightParams.weatherCondition !== 'turbulence_storm';
                  onChangeFlightParams({
                    weatherCondition: nextStorm ? 'turbulence_storm' : 'clear',
                    turbulenceIntensity: nextStorm ? 0.8 : 0,
                    gustAoADeltaDeg: nextStorm ? 2.2 : 0,
                    crosswindGustMs: nextStorm ? 4.5 : 0,
                  });
                }}
                className={`py-1.5 px-1 text-[10px] font-semibold border rounded cursor-pointer truncate transition-colors ${
                  flightParams.weatherCondition === 'turbulence_storm'
                    ? 'bg-slate-900 text-amber-300 border-slate-900'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {flightParams.weatherCondition === 'turbulence_storm'
                  ? lang === 'id'
                    ? 'Angin: Kencang'
                    : 'Wind: Gusty'
                  : lang === 'id'
                  ? 'Cuaca: Tenang'
                  : 'Wind: Calm'}
              </button>
            </div>

            <SliderField
              label={lang === 'id' ? 'Kecepatan Udara (V)' : 'Airspeed (V)'}
              valueDisplay={`${flightParams.airspeedMs.toFixed(1)} m/s (${Math.round(
                flightParams.airspeedMs * 3.6
              )} km/h)`}
              min={0}
              max={35}
              step={0.5}
              value={flightParams.airspeedMs}
              onChange={(v) => onChangeFlightParams({ airspeedMs: v })}
            />

            <SliderField
              label={lang === 'id' ? 'Ketinggian AGL (h)' : 'Altitude AGL (h)'}
              valueDisplay={`${Math.round(flightParams.altitudeM)} m (${Math.round(
                flightParams.altitudeM * 3.28084
              )} ft)`}
              min={0}
              max={150}
              step={5}
              value={flightParams.altitudeM}
              onChange={(v) => onChangeFlightParams({ altitudeM: v })}
            />

            <SliderField
              label={
                lang === 'id' ? 'Sudut Serang (AoA α)' : 'Angle of Attack (α)'
              }
              valueDisplay={`${flightParams.angleOfAttackDeg.toFixed(1)}°`}
              min={-5}
              max={22}
              step={0.5}
              value={flightParams.angleOfAttackDeg}
              onChange={(v) => onChangeFlightParams({ angleOfAttackDeg: v })}
            />

            <SliderField
              label={lang === 'id' ? 'Payload (FPV / Sensor)' : 'Payload (FPV Pod)'}
              valueDisplay={`${Math.round(flightParams.payloadKg * 1000)} g`}
              min={0}
              max={0.15}
              step={0.005}
              value={flightParams.payloadKg}
              onChange={(v) => onChangeFlightParams({ payloadKg: v })}
            />

            {/* Force Equilibrium Summary */}
            <div className="pt-2 border-t border-slate-200 space-y-1 text-[11px] font-mono-tabular">
              <div className="flex justify-between">
                <span className="text-slate-500">L − W (Vertical):</span>
                <span
                  className={
                    aero.netVerticalN >= 0
                      ? 'text-emerald-600 font-semibold'
                      : 'text-rose-600 font-semibold'
                  }
                >
                  {aero.netVerticalN >= 0 ? '+' : ''}
                  {aero.netVerticalN.toFixed(2)} N ({aero.loadFactorG.toFixed(2)} g)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">T − D (Longitudinal):</span>
                <span
                  className={
                    aero.netLongitudinalN >= 0
                      ? 'text-emerald-600 font-semibold'
                      : 'text-rose-600 font-semibold'
                  }
                >
                  {aero.netLongitudinalN >= 0 ? '+' : ''}
                  {aero.netLongitudinalN.toFixed(2)} N (RoC{' '}
                  {aero.climbRateMs.toFixed(1)} m/s)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">
                  V_stall / CD_wx:
                </span>
                <span className="text-slate-800">
                  {aero.stallSpeedMs.toFixed(1)} m/s · +{aero.cdWeather.toFixed(4)}
                </span>
              </div>
            </div>
            {onOpenCalculator && (
              <button
                onClick={onOpenCalculator}
                className="w-full py-1.5 px-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-md text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Calculator className="w-3.5 h-3.5 text-amber-400" />
                {lang === 'id'
                  ? 'Buka Kalkulator MathJax Aerodinamika'
                  : 'Open MathJax Aero Calculator'}
              </button>
            )}
          </div>
        )}

        {/* Control Surfaces Tab (Flap, Slat, Aileron, Elevator, Rudder, Spoiler, Gear) */}
        {(activeTab === 'controls' || activeTab === 'geometry') && (
          <div className="space-y-3 border border-slate-200 rounded-lg p-3 bg-slate-50/50">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800">
                {lang === 'id'
                  ? 'Animasi & Kendali Part 3D'
                  : '3D Part Motion & Controls'}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onChangeMotionMode('auto')}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                    motionMode === 'auto'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  Auto
                </button>
                <button
                  onClick={() => onChangeMotionMode('manual')}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                    motionMode === 'manual'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  Manual
                </button>
              </div>
            </div>

            {motionMode === 'auto' ? (
              <div className="p-2 rounded bg-emerald-50 border border-emerald-200 text-[10px] text-emerald-900 flex items-center justify-between gap-2">
                <span>
                  {lang === 'id'
                    ? 'Animasi otomatis aktif mengikuti fase & aerodinamika.'
                    : 'Auto FBW animating surfaces per flight phase & weather.'}
                </span>
                <button
                  onClick={onToggleAutoAnimate}
                  className="px-2 py-1 rounded bg-emerald-700 text-white font-semibold shrink-0 cursor-pointer"
                >
                  {autoAnimate
                    ? lang === 'id'
                      ? 'Jeda'
                      : 'Pause'
                    : lang === 'id'
                    ? 'Putar'
                    : 'Play'}
                </button>
              </div>
            ) : (
              <div className="space-y-1.5 p-2 rounded bg-white border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-600 uppercase">
                    {lang === 'id'
                      ? 'Animasi Uji Gerak Part (Manual)'
                      : 'Manual Part Motion Test'}
                  </span>
                  <button
                    onClick={() => {
                      onChangeManualSweep('none');
                      onChangeFlightParams(
                        {
                          flapDeg: 0,
                          slatDeg: 0,
                          aileronDeg: 0,
                          elevatorDeg: 0,
                          rudderDeg: 0,
                          noseSteerDeg: 0,
                          spoilerDeg: 0,
                        },
                        true
                      );
                    }}
                    className="text-[10px] text-sky-600 hover:text-sky-700 font-semibold cursor-pointer"
                  >
                    {lang === 'id' ? 'Netralkan' : 'Zero All'}
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ['all_sweep', 'Semua Part', 'Cycle All'],
                      ['flaps_slats', 'Flap & Slat', 'Flap & Slat'],
                      ['spoilers', 'Spoiler', 'Spoilers'],
                      ['ailerons', 'Aileron', 'Ailerons'],
                      ['elevator', 'Elevator', 'Elevator'],
                      ['rudder_nws', 'Rudder/NWS', 'Rudder/NWS'],
                    ] as const
                  ).map(([id, idLbl, enLbl]) => {
                    const active = manualSweep === id;
                    return (
                      <button
                        key={id}
                        onClick={() =>
                          onChangeManualSweep(active ? 'none' : id)
                        }
                        className={`py-1 px-1.5 rounded text-[10px] font-semibold border cursor-pointer truncate ${
                          active
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {active ? '■ ' : '▶ '}
                        {lang === 'id' ? idLbl : enLbl}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <SliderField
              label={
                lang === 'id'
                  ? 'Kemudi Roda Depan (NWS)'
                  : 'Nose Wheel Steering (NWS)'
              }
              valueDisplay={`${flightParams.noseSteerDeg > 0 ? '+' : ''}${
                flightParams.noseSteerDeg
              }°`}
              min={-45}
              max={45}
              step={1}
              value={flightParams.noseSteerDeg}
              onChange={(v) => onChangeFlightParams({ noseSteerDeg: v }, true)}
            />
            <SliderField
              label="Fowler Flaps (L & R)"
              valueDisplay={`${flightParams.flapDeg}°`}
              min={0}
              max={40}
              step={1}
              value={flightParams.flapDeg}
              onChange={(v) => onChangeFlightParams({ flapDeg: v }, true)}
            />
            <SliderField
              label="Leading Edge Slats"
              valueDisplay={`${flightParams.slatDeg}°`}
              min={0}
              max={27}
              step={1}
              value={flightParams.slatDeg}
              onChange={(v) => onChangeFlightParams({ slatDeg: v }, true)}
            />
            <SliderField
              label="Aileron (Roll L/R)"
              valueDisplay={`${flightParams.aileronDeg > 0 ? '+' : ''}${
                flightParams.aileronDeg
              }°`}
              min={-25}
              max={25}
              step={1}
              value={flightParams.aileronDeg}
              onChange={(v) => onChangeFlightParams({ aileronDeg: v }, true)}
            />
            <SliderField
              label="Elevator (Pitch)"
              valueDisplay={`${flightParams.elevatorDeg > 0 ? '+' : ''}${
                flightParams.elevatorDeg
              }°`}
              min={-20}
              max={20}
              step={1}
              value={flightParams.elevatorDeg}
              onChange={(v) => onChangeFlightParams({ elevatorDeg: v }, true)}
            />
            <SliderField
              label="Rudder (Yaw)"
              valueDisplay={`${flightParams.rudderDeg > 0 ? '+' : ''}${
                flightParams.rudderDeg
              }°`}
              min={-25}
              max={25}
              step={1}
              value={flightParams.rudderDeg}
              onChange={(v) => onChangeFlightParams({ rudderDeg: v }, true)}
            />
            <SliderField
              label="Wing Spoilers"
              valueDisplay={`${flightParams.spoilerDeg}°`}
              min={0}
              max={45}
              step={1}
              value={flightParams.spoilerDeg}
              onChange={(v) => onChangeFlightParams({ spoilerDeg: v }, true)}
            />

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-medium text-slate-700">
                {lang === 'id' ? 'Roda Pendarat (Gear)' : 'Landing Gear'}
              </span>
              <button
                onClick={() =>
                  onChangeFlightParams({ gearDown: !flightParams.gearDown }, true)
                }
                className={`px-3 py-1 rounded text-xs font-semibold border cursor-pointer transition-colors ${
                  flightParams.gearDown
                    ? 'bg-amber-100 border-amber-400 text-amber-900'
                    : 'bg-slate-200 border-slate-300 text-slate-700'
                }`}
              >
                {flightParams.gearDown
                  ? lang === 'id'
                    ? 'DOWN (Terbuka)'
                    : 'DOWN (Extended)'
                  : lang === 'id'
                  ? 'UP (Terlipat)'
                  : 'UP (Retracted)'}
              </button>
            </div>
          </div>
        )}

        {/* Propulsion & Twin 40mm EDF Tab */}
        {activeTab === 'propulsion' && (
          <div className="space-y-3 border border-slate-200 rounded-lg p-3 bg-slate-50/50">
            <div className="text-xs font-bold text-slate-800">
              {lang === 'id'
                ? 'Propulsi Twin EDF 40 mm Brushless (L & R)'
                : 'Twin 40 mm Brushless EDF Propulsion (L & R)'}
            </div>

            <SliderField
              label={
                lang === 'id'
                  ? 'Throttle EDF Kiri (L)'
                  : 'Left 40 mm EDF Throttle'
              }
              valueDisplay={`${flightParams.throttleLeftPct}% · ${aero.thrustLeftN.toFixed(
                2
              )} N`}
              min={0}
              max={100}
              step={1}
              value={flightParams.throttleLeftPct}
              onChange={(v) => onChangeFlightParams({ throttleLeftPct: v })}
            />

            <SliderField
              label={
                lang === 'id'
                  ? 'Throttle EDF Kanan (R)'
                  : 'Right 40 mm EDF Throttle'
              }
              valueDisplay={`${flightParams.throttleRightPct}% · ${aero.thrustRightN.toFixed(
                2
              )} N`}
              min={0}
              max={100}
              step={1}
              value={flightParams.throttleRightPct}
              onChange={(v) => onChangeFlightParams({ throttleRightPct: v })}
            />

            <div className="flex gap-2">
              <button
                onClick={() => {
                  const avg = Math.round(
                    (flightParams.throttleLeftPct +
                      flightParams.throttleRightPct) /
                      2
                  );
                  onChangeFlightParams({
                    throttleLeftPct: avg,
                    throttleRightPct: avg,
                  });
                }}
                className="flex-1 py-1.5 text-[11px] font-semibold bg-white border border-slate-200 rounded hover:bg-slate-100 cursor-pointer"
              >
                {lang === 'id' ? 'Sinkron L = R' : 'Sync L = R'}
              </button>
              <button
                onClick={() =>
                  onChangeFlightParams({
                    throttleLeftPct: 0,
                    throttleRightPct: 100,
                  })
                }
                className="flex-1 py-1.5 text-[11px] font-semibold bg-white border border-rose-200 text-rose-700 rounded hover:bg-rose-50 cursor-pointer"
              >
                {lang === 'id' ? 'Uji OEI (Kiri Mati)' : 'Test OEI (L Out)'}
              </button>
            </div>

            <SliderField
              label={
                lang === 'id'
                  ? 'Status Baterai LiPo 3S (SoC)'
                  : '3S LiPo Battery SoC'
              }
              valueDisplay={`${flightParams.batterySocPct}% · ${aero.enduranceMin.toFixed(
                1
              )} min`}
              min={5}
              max={100}
              step={1}
              value={flightParams.batterySocPct}
              onChange={(v) => onChangeFlightParams({ batterySocPct: v })}
            />

            <div className="pt-2 border-t border-slate-200 space-y-1 text-[11px] font-mono-tabular">
              <div className="flex justify-between">
                <span className="text-slate-500">EDF RPM (L / R):</span>
                <span className="text-slate-900">
                  {aero.n2PctLeft.toFixed(1)}k / {aero.n2PctRight.toFixed(1)}k
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">ESC/Motor Temp:</span>
                <span className="text-slate-900">
                  {Math.round(aero.egtCelsiusLeft)}°C / {Math.round(aero.egtCelsiusRight)}°C
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">V_jet / Current:</span>
                <span className="text-slate-900">
                  {aero.jetVelocityMs.toFixed(1)} m/s · {aero.batteryCurrentA.toFixed(1)} A
                </span>
              </div>
            </div>
          </div>
        )}

        {/* CFD Controls Tab */}
        {activeTab === 'cfd' && (
          <div className="space-y-3 border border-slate-200 rounded-lg p-3 bg-slate-50/50">
            <div className="text-xs font-bold text-slate-800">
              {lang === 'id'
                ? 'Pengaturan Kontur & Aliran CFD'
                : 'Fluent CFD Contour & Flow Settings'}
            </div>
            <div className="space-y-1.5">
              {(
                [
                  ['cad_metallic', 'CAD Metallic (SolidWorks)', 'Logam CAD (SolidWorks)'],
                  ['composite', 'Composite: AFRP / CFRP / GFRP', 'Komposit: AFRP / CFRP / GFRP'],
                  ['velocity', 'Velocity Magnitude [m/s]', 'Kontur Kecepatan Aliran [m/s]'],
                  ['pressure', 'Static Pressure Cp [-]', 'Kontur Tekanan Statis Cp'],
                  ['lift_dist', 'Spanwise Lift Distribution', 'Distribusi Gaya Angkat Sayap'],
                ] as const
              ).map(([mode, en, idLabel]) => (
                <button
                  key={mode}
                  onClick={() => onChangeContourMode(mode)}
                  className={`w-full text-left px-3 py-2 rounded-md text-xs font-medium border cursor-pointer transition-colors ${
                    contourMode === mode
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {lang === 'id' ? idLabel : en}
                </button>
              ))}
            </div>

            <div className="flex gap-2 pt-1">
              <button
                onClick={onToggleStreamlines}
                className={`flex-1 py-2 px-2 rounded text-xs font-semibold border cursor-pointer ${
                  showStreamlines
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {showStreamlines ? 'Streamlines: ON' : 'Streamlines: OFF'}
              </button>
              <button
                onClick={onToggleForceVectors}
                className={`flex-1 py-2 px-2 rounded text-xs font-semibold border cursor-pointer ${
                  showForceVectors
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {showForceVectors ? 'Vectors: ON' : 'Vectors: OFF'}
              </button>
            </div>
          </div>
        )}

        {/* Wiring Summary Tab */}
        {activeTab === 'wiring' && (
          <div className="space-y-3 border border-slate-200 rounded-lg p-3 bg-slate-50/50">
            <div className="text-xs font-bold text-slate-800">
              {lang === 'id'
                ? 'Arsitektur Kelistrikan LiPo 3S & ESC'
                : '3S LiPo & Dual ESC Power Bus'}
            </div>
            <div className="space-y-2 text-xs text-slate-600">
              <div className="p-2.5 bg-white border border-slate-200 rounded">
                <div className="font-semibold text-slate-900">
                  1. 3S LiPo Flight Battery Pack
                </div>
                <div className="font-mono-tabular text-[11px] text-slate-500 mt-0.5">
                  {(aero.batteryCapacityKwh * 1000).toFixed(1)} Wh ·{' '}
                  {aero.busVoltageV.toFixed(1)} VDC · SoC{' '}
                  {flightParams.batterySocPct}%
                </div>
              </div>
              <div className="p-2.5 bg-white border border-slate-200 rounded">
                <div className="font-semibold text-slate-900">
                  2. Dual 25 A Brushless ESCs + 5 V UBEC
                </div>
                <div className="font-mono-tabular text-[11px] text-slate-500 mt-0.5">
                  Total Draw: {Math.round(aero.electricalDrawKw * 1000)} W ·{' '}
                  {aero.batteryCurrentA.toFixed(1)} A
                </div>
              </div>
              <button
                onClick={onOpenWiringView}
                className="w-full py-2 px-3 rounded bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                {lang === 'id'
                  ? 'Tampilkan Diagram Skematik Penuh'
                  : 'Open Full Interactive Schematic'}
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

interface SliderFieldProps {
  label: string;
  valueDisplay: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (val: number) => void;
}

const SliderField: React.FC<SliderFieldProps> = ({
  label,
  valueDisplay,
  min,
  max,
  step,
  value,
  onChange,
}) => (
  <div>
    <div className="flex items-center justify-between text-[11px] mb-1">
      <span className="font-medium text-slate-700">{label}</span>
      <span className="font-mono-tabular font-semibold text-slate-900">
        {valueDisplay}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full cad-slider"
    />
  </div>
);
