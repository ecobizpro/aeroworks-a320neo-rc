import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CloudLightning,
  Download,
  ExternalLink,
  FileText,
  Gamepad2,
  Grid,
  Info,
  Layers,
  Move3d,
  Pause,
  Play,
  Scissors,
  SlidersHorizontal,
  Wind,
  Wrench,
  X,
} from 'lucide-react';
import { AnalysisViews } from './components/AnalysisViews';
import { CadTreePanel } from './components/CadTreePanel';
import { CadViewport, CadViewportHandle } from './components/CadViewport';
import { PartDrawingSheetView } from './components/PartDrawingSheetView';
import { RcDesignCalculator } from './components/RcDesignCalculator';
import { RcTransmitterDeck } from './components/RcTransmitterDeck';
import { RightInspectorPanel } from './components/RightInspectorPanel';
import { CAD_COMPONENTS } from './data/components';
import {
  FLIGHT_PHASE_PRESETS,
  runAerodynamicSimulation,
} from './physics/aerodynamics';
import {
  computeAutoFlightAnimation,
  computeManualSweepAnimation,
} from './physics/motionAnimator';
import {
  CameraPreset,
  CfdContourMode,
  CutawayMode,
  FlightParams,
  FlightPhase,
  Language,
  ManualPartSweep,
  MotionControlMode,
  RcTransmitterState,
  RenderMode,
  RightTab,
  TopTab,
} from './types/cad';

export default function App() {
  const [lang, setLang] = useState<Language>('id');
  const [topTab, setTopTab] = useState<TopTab>('cad');
  const [rightTab, setRightTab] = useState<RightTab>('hmi');

  // CAD & CFD Viewport Controls
  const [renderMode, setRenderMode] = useState<RenderMode>('shaded_edges');
  const [cutawayMode, setCutawayMode] = useState<CutawayMode>('closed');
  const [contourMode, setContourMode] =
    useState<CfdContourMode>('cad_metallic');
  const [sectionView, setSectionView] = useState(false);
  const [explodePct, setExplodePct] = useState(0);
  const [showStreamlines, setShowStreamlines] = useState(true);
  const [showMeshOverlay, setShowMeshOverlay] = useState(false);
  const [showForceVectors, setShowForceVectors] = useState(true);
  const [isPropRunning, setIsPropRunning] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso');

  // Tree & Selection State
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(
    'fan_left'
  );
  const [hiddenComponentIds, setHiddenComponentIds] = useState<Set<string>>(
    () => new Set()
  );
  const isCompactInitial =
    typeof window !== 'undefined' && window.innerWidth < 1024;
  const [leftCollapsed, setLeftCollapsed] = useState(isCompactInitial);
  const [rightCollapsed, setRightCollapsed] = useState(isCompactInitial);
  const [mobileToolbarOpen, setMobileToolbarOpen] = useState(false);
  const [showDisclaimer, setShowDisclaimer] = useState(false);

  // Flight & Propulsion Simulation State
  const [motionMode, setMotionMode] = useState<MotionControlMode>('auto');
  const [autoAnimate, setAutoAnimate] = useState<boolean>(true);
  const [manualSweep, setManualSweep] = useState<ManualPartSweep>('none');
  const [showRcDeck, setShowRcDeck] = useState<boolean>(!isCompactInitial);
  const [rcState, setRcState] = useState<RcTransmitterState>({
    armed: true,
    stickHoldMode: false,
    physicsFlightLink: true,
    dualRatePct: 100,
    trimAileronDeg: 0,
    trimElevatorDeg: 0,
    trimRudderDeg: 0,
    keyboardControlEnabled: true,
  });

  const [flightParams, setFlightParams] = useState<FlightParams>({
    flightPhase: 'takeoff',
    airspeedMs: 12.5,
    altitudeM: 5,
    angleOfAttackDeg: 8.5,
    flapDeg: 18,
    slatDeg: 18,
    aileronDeg: 0,
    elevatorDeg: 7,
    rudderDeg: 0,
    noseSteerDeg: 0,
    spoilerDeg: 0,
    gearDown: true,
    throttleLeftPct: 100,
    throttleRightPct: 100,
    batterySocPct: 90,
    payloadKg: 0.01,
    batteryPackConfig: 'lipo_3s_1800',
    weatherCondition: 'clear',
    turbulenceIntensity: 0,
    gustAoADeltaDeg: 0,
    crosswindGustMs: 0,
  });

  const viewportRef = useRef<CadViewportHandle>(null);

  // Automatic FBW Flight-Phase Animation, Manual Part Sweep, OR Live Manual RC Flight Physics Loop (~18 Hz)
  useEffect(() => {
    const isRunningAuto = motionMode === 'auto' && autoAnimate;
    const isRunningManualSweep =
      motionMode === 'manual' && manualSweep !== 'none';
    const isRunningRcPhysics =
      motionMode === 'manual' &&
      manualSweep === 'none' &&
      showRcDeck &&
      rcState.armed &&
      rcState.physicsFlightLink;

    if (!isRunningAuto && !isRunningManualSweep && !isRunningRcPhysics) return;

    let rafId = 0;
    const startMs = performance.now();
    let lastUpdateMs = 0;

    const step = (nowMs: number) => {
      if (nowMs - lastUpdateMs >= 55) {
        const dtSec = lastUpdateMs > 0 ? Math.min(0.12, (nowMs - lastUpdateMs) / 1000) : 0.055;
        lastUpdateMs = nowMs;
        const tSec = (nowMs - startMs) / 1000;
        setFlightParams((prev) => {
          if (isRunningAuto) {
            return { ...prev, ...computeAutoFlightAnimation(tSec, prev) };
          }
          if (isRunningManualSweep) {
            return { ...prev, ...computeManualSweepAnimation(tSec, manualSweep) };
          }

          // Live 1:36 RC Flight Dynamics (Thrust/Drag -> Speed, Elevator -> AoA, Lift-Weight -> Climb)
          const sim = runAerodynamicSimulation(prev);
          const avgThr = (prev.throttleLeftPct + prev.throttleRightPct) / 2;
          const groundFriction =
            prev.altitudeM <= 0.5 && prev.gearDown && avgThr < 12 ? -1.4 : 0;
          const nextV = Math.max(
            0,
            Math.min(35, prev.airspeedMs + (sim.accelMs2 * 0.9 + groundFriction) * dtSec)
          );

          const canRotate = prev.altitudeM > 0.5 || nextV > 8.5;
          const targetAoA = canRotate
            ? Math.max(-5, Math.min(20, 2.5 + prev.elevatorDeg * 0.65))
            : Math.max(0, Math.min(3, prev.elevatorDeg * 0.15));
          const nextAoA =
            prev.angleOfAttackDeg +
            (targetAoA - prev.angleOfAttackDeg) * Math.min(1, dtSec * 3.8);

          let nextAlt = prev.altitudeM;
          if (nextV > 9.0 && (sim.liftN > sim.weightN * 0.94 || prev.altitudeM > 0.5)) {
            const climb = Math.max(
              -10,
              Math.min(12, sim.climbRateMs * 0.75 + prev.elevatorDeg * 0.3)
            );
            nextAlt = Math.max(0, Math.min(150, prev.altitudeM + climb * dtSec));
          } else if (prev.altitudeM > 0) {
            nextAlt = Math.max(0, prev.altitudeM - 2.5 * dtSec);
          }

          const nextPhase: FlightPhase =
            nextAlt > 18
              ? prev.weatherCondition === 'turbulence_storm'
                ? 'cruise_storm'
                : 'cruise'
              : nextV < 1.5 && nextAlt <= 0.5
              ? 'parked'
              : prev.elevatorDeg >= 0 || sim.climbRateMs >= 0
              ? 'takeoff'
              : 'landing';

          const isStorm = prev.weatherCondition === 'turbulence_storm';
          const gustAoA = isStorm
            ? Number((Math.sin(tSec * 2.5) * 2.4 + Math.cos(tSec * 4.3) * 1.1).toFixed(2))
            : 0;
          const crossGust = isStorm
            ? Number((4.2 + Math.sin(tSec * 1.7) * 1.5).toFixed(1))
            : 0;

          return {
            ...prev,
            airspeedMs: Number(nextV.toFixed(1)),
            altitudeM: Math.round(nextAlt),
            angleOfAttackDeg: Number(nextAoA.toFixed(2)),
            flightPhase: nextPhase,
            gustAoADeltaDeg: gustAoA,
            crosswindGustMs: crossGust,
          };
        });
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [
    motionMode,
    autoAnimate,
    manualSweep,
    showRcDeck,
    rcState.armed,
    rcState.physicsFlightLink,
  ]);

  const aero = useMemo(
    () => runAerodynamicSimulation(flightParams),
    [flightParams]
  );

  const updateFlightParams = (
    patch: Partial<FlightParams>,
    fromManualUserControl = false
  ) => {
    if (fromManualUserControl) {
      if (motionMode === 'auto') {
        setMotionMode('manual');
      }
      if (manualSweep !== 'none') {
        setManualSweep('none');
      }
    }
    setFlightParams((prev) => ({ ...prev, ...patch }));
  };

  const applyPhasePreset = (phase: FlightPhase) => {
    const preset = FLIGHT_PHASE_PRESETS[phase];
    setFlightParams((prev) => ({ ...prev, ...preset }));
    setIsPropRunning(true);
    setManualSweep('none');
  };

  const handleTopTabChange = (tab: TopTab) => {
    setTopTab(tab);
    if (tab === 'rc') {
      setShowRcDeck(true);
      setMotionMode('manual');
      setAutoAnimate(false);
      setManualSweep('none');
      setContourMode('cad_metallic');
      setRightTab('controls');
    } else if (tab === 'cfd') {
      setContourMode('velocity');
      setShowStreamlines(true);
      setRightTab('cfd');
    } else if (tab === 'cad') {
      setContourMode('cad_metallic');
    } else if (tab === 'aerodynamics') {
      setRightTab('aero');
    } else if (tab === 'propulsion') {
      setRightTab('propulsion');
    } else if (tab === 'hmi') {
      setRightTab('hmi');
    } else if (tab === 'wiring') {
      setRightTab('wiring');
    }
  };

  const handleRunCfdSolve = () => {
    setTopTab('cfd');
    setContourMode('velocity');
    setShowStreamlines(true);
    setShowForceVectors(true);
    setIsPropRunning(true);
    setRightTab('aero');
  };

  const handleToggleVisibility = (id: string) => {
    setHiddenComponentIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleExportReport = () => {
    const htmlReport = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>RC 1:36 Airbus A320neo Twin 40mm EDF Engineering Datasheet</title>
<style>body{font-family:sans-serif;max-width:820px;margin:32px auto;color:#0f172a;line-height:1.5}table{width:100%;border-collapse:collapse;margin:16px 0}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left;font-size:13px}th{background:#f1f5f9}</style>
</head>
<body>
<h1>RC 1:36 Airbus A320neo Twin 40 mm EDF · Engineering Report</h1>
<p>Scale: 1:36 (Wingspan 994 mm · Length 1,044 mm) | Airspeed: ${flightParams.airspeedMs.toFixed(1)} m/s | Altitude AGL: ${Math.round(flightParams.altitudeM)} m | AoA: ${flightParams.angleOfAttackDeg}° | Flaps: ${flightParams.flapDeg}°</p>
<h2>Aerodynamic Forces &amp; Twin 40 mm EDF Propulsion</h2>
<table>
<tr><th>Force / Metric</th><th>Value</th><th>Notes</th></tr>
<tr><td>Lift (L)</td><td>${aero.liftN.toFixed(2)} N</td><td>CL = ${aero.cl.toFixed(4)}</td></tr>
<tr><td>Weight (W)</td><td>${aero.weightN.toFixed(2)} N</td><td>AUW = ${Math.round(aero.totalMassKg * 1000)} g</td></tr>
<tr><td>Thrust Total (T_L + T_R)</td><td>${aero.thrustTotalN.toFixed(2)} N</td><td>L: ${aero.thrustLeftN.toFixed(2)} N (${aero.n2PctLeft.toFixed(1)}k RPM), R: ${aero.thrustRightN.toFixed(2)} N (${aero.n2PctRight.toFixed(1)}k RPM)</td></tr>
<tr><td>Drag (D)</td><td>${aero.dragN.toFixed(2)} N</td><td>CD = ${aero.cd.toFixed(5)} | L/D = ${aero.lOverDRatio.toFixed(2)}</td></tr>
<tr><td>EDF Efflux &amp; Temp</td><td>V_jet ${aero.jetVelocityMs.toFixed(1)} m/s</td><td>ESC L: ${Math.round(aero.egtCelsiusLeft)}°C | R: ${Math.round(aero.egtCelsiusRight)}°C | Re = ${(aero.reynoldsNumber / 1e5).toFixed(2)}×10⁵</td></tr>
<tr><td>3S LiPo Power Bus</td><td>${Math.round(aero.electricalDrawKw * 1000)} W</td><td>${aero.busVoltageV.toFixed(1)} VDC | ${aero.batteryCurrentA.toFixed(1)} A | Est. ${aero.enduranceMin.toFixed(1)} min</td></tr>
</table>
<h2>CAD Bill of Materials (${CAD_COMPONENTS.length} Sub-Assemblies · 1:36 RC)</h2>
<table>
<tr><th>Part Code</th><th>Component</th><th>Material</th><th>Mass (g)</th></tr>
${CAD_COMPONENTS.map(
  (c) =>
    `<tr><td>${c.partCode}</td><td>${c.nameEn}</td><td>${c.materialEn}</td><td>${Math.round(c.massKg * 1000)}</td></tr>`
).join('')}
</table>
</body></html>`;
    const blob = new Blob([htmlReport], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `A320neo_RC_1_36_EDF_Datasheet.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedComp =
    CAD_COMPONENTS.find((c) => c.id === selectedComponentId) ||
    CAD_COMPONENTS[0];

  const navItems: { id: TopTab; en: string; idLabel: string }[] = [
    { id: 'cad', en: 'CAD Assembly', idLabel: 'Perakitan CAD' },
    { id: 'rc', en: 'RC Remote', idLabel: 'Remote RC' },
    { id: 'design_calc', en: 'RC Design', idLabel: 'Desain RC' },
    { id: 'drawing', en: '2D Drawings', idLabel: 'Gambar 2D (Sheet)' },
    { id: 'cfd', en: 'Fluent CFD', idLabel: 'Fluent CFD' },
    { id: 'aerodynamics', en: 'Aero Calculator', idLabel: 'Kalkulator Aero' },
    { id: 'propulsion', en: 'Twin 40mm EDF', idLabel: 'Twin EDF 40mm' },
    { id: 'polars', en: 'Polar Curves', idLabel: 'Kurva Polar' },
    { id: 'hmi', en: 'HMI Control', idLabel: 'Kontrol HMI' },
    { id: 'wiring', en: 'Wiring Diagram', idLabel: 'Wiring Diagram' },
  ];

  const is3DStage =
    topTab === 'cad' ||
    topTab === 'rc' ||
    topTab === 'cfd' ||
    topTab === 'hmi';

  return (
    <div className="h-[100dvh] w-full flex flex-col overflow-hidden bg-slate-50 text-slate-900">
      {/* TOP BAR (Row 1 — matching TurboAero CAD & Fluent header) */}
      <header className="h-12 shrink-0 bg-white border-b border-slate-200 px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2 sm:gap-6 min-w-0">
          {/* Mobile Left Parts Drawer Toggle */}
          <button
            onClick={() => {
              setLeftCollapsed((c) => !c);
              if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                setRightCollapsed(true);
              }
            }}
            className={`lg:hidden p-1.5 rounded-md border text-slate-700 cursor-pointer shrink-0 ${
              !leftCollapsed
                ? 'bg-amber-50 border-amber-400 text-amber-900'
                : 'bg-white border-slate-200 hover:bg-slate-100'
            }`}
            title={lang === 'id' ? 'Pohon Komponen CAD' : 'CAD Parts Tree'}
            aria-label={lang === 'id' ? 'Pohon Komponen CAD' : 'CAD Parts Tree'}
          >
            <Layers className="w-4 h-4" />
          </button>

          <span className="text-xs sm:text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap truncate">
            <span className="sm:hidden">A320neo RC 1:36</span>
            <span className="hidden sm:inline">AeroWorks A320neo · RC 1:36 EDF</span>
          </span>

          <nav className="hidden lg:flex items-center gap-1 overflow-x-auto no-scrollbar">
            {navItems.map((item) => {
              const active = topTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTopTabChange(item.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                    active
                      ? 'text-slate-900 border-amber-500 font-semibold'
                      : 'text-slate-500 border-transparent hover:text-slate-900'
                  }`}
                >
                  {lang === 'id' ? item.idLabel : item.en}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <div className="flex items-center bg-slate-100 border border-slate-200 rounded-md p-0.5 text-[11px] font-semibold">
            <button
              onClick={() => setLang('id')}
              className={`px-1.5 sm:px-2 py-0.5 rounded cursor-pointer ${
                lang === 'id'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ID
            </button>
            <button
              onClick={() => setLang('en')}
              className={`px-1.5 sm:px-2 py-0.5 rounded cursor-pointer ${
                lang === 'en'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EN
            </button>
          </div>

          <button
            onClick={handleRunCfdSolve}
            className="px-2.5 sm:px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="sm:hidden">CFD</span>
            <span className="hidden sm:inline">
              {lang === 'id' ? 'Jalankan CFD Solve' : 'Run CFD Solve'}
            </span>
          </button>

          {/* Mobile Right Inspector Drawer Toggle */}
          <button
            onClick={() => {
              setRightCollapsed((c) => !c);
              if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                setLeftCollapsed(true);
              }
            }}
            className={`lg:hidden p-1.5 rounded-md border text-slate-700 cursor-pointer shrink-0 ${
              !rightCollapsed
                ? 'bg-slate-900 border-slate-900 text-white'
                : 'bg-white border-slate-200 hover:bg-slate-100'
            }`}
            title={lang === 'id' ? 'Inspektor & HMI' : 'Inspector & HMI'}
            aria-label={lang === 'id' ? 'Inspektor & HMI' : 'Inspector & HMI'}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* MOBILE / TABLET SCROLLABLE NAVIGATION BAR */}
      <nav className="lg:hidden shrink-0 bg-white border-b border-slate-200 px-2 flex items-center gap-1 overflow-x-auto no-scrollbar">
        {navItems.map((item) => {
          const active = topTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleTopTabChange(item.id)}
              className={`px-2.5 py-2 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                active
                  ? 'text-slate-900 border-amber-500 font-semibold'
                  : 'text-slate-500 border-transparent hover:text-slate-900'
              }`}
            >
              {lang === 'id' ? item.idLabel : item.en}
            </button>
          );
        })}
      </nav>

      {/* COMPACT MOBILE QUICK BAR (replaces giant multi-row toolbar on phones) */}
      <div className="lg:hidden shrink-0 bg-slate-50 border-b border-slate-200 px-2.5 py-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar text-[11px]">
        <button
          onClick={() => setMobileToolbarOpen((o) => !o)}
          className={`flex items-center gap-1 px-2.5 py-1 rounded border font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
            mobileToolbarOpen
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-700 border-slate-200'
          }`}
        >
          {mobileToolbarOpen ? <X className="w-3.5 h-3.5" /> : <Wrench className="w-3.5 h-3.5" />}
          {lang === 'id' ? 'Alat' : 'Tools'}
        </button>

        <button
          onClick={() => {
            const nextOpen = !showRcDeck;
            setShowRcDeck(nextOpen);
            if (nextOpen && !is3DStage) {
              setTopTab('rc');
            }
          }}
          className={`flex items-center gap-1 px-2.5 py-1 rounded font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
            showRcDeck
              ? 'bg-amber-500 text-slate-950 border-amber-500'
              : 'bg-white text-slate-700 border-slate-200'
          }`}
        >
          <Gamepad2 className="w-3.5 h-3.5" />
          RC
        </button>

        <span className="h-4 w-px bg-slate-300 shrink-0" />

        {(
          ['parked', 'takeoff', 'cruise', 'cruise_storm', 'landing'] as FlightPhase[]
        ).map((ph) => {
          const active = flightParams.flightPhase === ph;
          const isStormBtn = ph === 'cruise_storm';
          const p = FLIGHT_PHASE_PRESETS[ph];
          return (
            <button
              key={ph}
              onClick={() => applyPhasePreset(ph)}
              className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? isStormBtn
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-sky-600 text-white border-sky-600'
                  : isStormBtn
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              {isStormBtn && <CloudLightning className="w-3 h-3" />}
              {lang === 'id' ? p.labelId : p.labelEn}
            </button>
          );
        })}
      </div>

      {/* SECONDARY SOLIDWORKS + FLUENT TOOLBAR */}
      <div
        className={`${
          mobileToolbarOpen ? 'flex max-h-[42dvh] overflow-y-auto' : 'hidden lg:flex'
        } bg-white border-b border-slate-200 px-3 py-1.5 flex-wrap items-center justify-between gap-2 text-xs shrink-0`}
      >
        <div className="flex flex-wrap items-center gap-2">
          {/* Flight Phase Simulation Switcher: Parkir, Take Off, Cruise, Cruise Badai, Landing */}
          <div className="hidden lg:flex items-center gap-0.5 pr-2 border-r border-slate-200">
            <span className="text-[11px] text-slate-500 mr-1">
              {lang === 'id' ? 'Fase:' : 'Phase:'}
            </span>
            {(
              ['parked', 'takeoff', 'cruise', 'cruise_storm', 'landing'] as FlightPhase[]
            ).map((ph) => {
              const active = flightParams.flightPhase === ph;
              const isStormBtn = ph === 'cruise_storm';
              const p = FLIGHT_PHASE_PRESETS[ph];
              return (
                <button
                  key={ph}
                  onClick={() => applyPhasePreset(ph)}
                  className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer transition-colors ${
                    active
                      ? isStormBtn
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-sky-600 text-white border-sky-600'
                      : isStormBtn
                      ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {isStormBtn && <CloudLightning className="w-3 h-3" />}
                  {lang === 'id' ? p.labelId : p.labelEn}
                </button>
              );
            })}
          </div>

          {/* Automatic / Manual Part Animation Switch */}
          <div className="flex items-center gap-1 pr-2 border-r border-slate-200">
            <span className="text-[11px] text-slate-500 mr-0.5">
              {lang === 'id' ? 'Gerak:' : 'Motion:'}
            </span>
            <button
              onClick={() => {
                setMotionMode('auto');
                setAutoAnimate(true);
                setManualSweep('none');
              }}
              className={`px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                motionMode === 'auto'
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Auto FBW
            </button>
            <button
              onClick={() => {
                setMotionMode('manual');
                setAutoAnimate(false);
              }}
              className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                motionMode === 'manual'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3" />
              Manual
            </button>
            {motionMode === 'auto' && (
              <button
                onClick={() => setAutoAnimate((a) => !a)}
                title={autoAnimate ? 'Pause Auto' : 'Play Auto'}
                className="p-1 rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
              >
                {autoAnimate ? (
                  <Pause className="w-3.5 h-3.5 text-emerald-700" />
                ) : (
                  <Play className="w-3.5 h-3.5 text-slate-600" />
                )}
              </button>
            )}
            <button
              onClick={() => {
                const nextOpen = !showRcDeck;
                setShowRcDeck(nextOpen);
                if (nextOpen && !is3DStage) {
                  setTopTab('rc');
                }
              }}
              className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer transition-colors ${
                showRcDeck
                  ? 'bg-amber-500 text-slate-950 border-amber-500'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              {lang === 'id' ? 'Remote RC' : 'RC Remote'}
            </button>
          </div>

          {/* Engine Mode Quick Toggle */}
          <div className="flex items-center gap-1 pr-2 border-r border-slate-200">
            <span className="text-[11px] text-slate-500 mr-1">
              {lang === 'id' ? 'Propulsi:' : 'Propulsion:'}
            </span>
            <button
              onClick={() =>
                updateFlightParams({
                  throttleLeftPct: 78,
                  throttleRightPct: 78,
                })
              }
              className={`px-2 py-1 rounded text-[11px] font-medium border cursor-pointer ${
                flightParams.throttleLeftPct > 0 &&
                flightParams.throttleRightPct > 0
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              Dual 40mm EDF
            </button>
            <button
              onClick={() =>
                updateFlightParams({
                  throttleLeftPct: 0,
                  throttleRightPct: 100,
                })
              }
              className={`px-2 py-1 rounded text-[11px] font-medium border cursor-pointer ${
                flightParams.throttleLeftPct === 0 &&
                flightParams.throttleRightPct > 0
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              OEI (L-Fail)
            </button>
          </div>

          {/* Fuselage & Nacelle Cutaway */}
          <div className="flex items-center gap-0.5 pr-2 border-r border-slate-200">
            <span className="text-[11px] text-slate-500 mr-1">
              {lang === 'id' ? 'Potongan:' : 'Enclosure:'}
            </span>
            {(['off', 'cutaway', 'closed'] as CutawayMode[]).map((m) => (
              <button
                key={m}
                onClick={() => setCutawayMode(m)}
                className={`px-2 py-1 rounded text-[11px] font-medium capitalize cursor-pointer ${
                  cutawayMode === m
                    ? 'bg-slate-200 text-slate-900 font-semibold'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {m === 'off'
                  ? 'Translucent'
                  : m === 'cutaway'
                  ? 'Cutaway'
                  : 'Closed'}
              </button>
            ))}
          </div>

          {/* Render Mode */}
          <select
            value={renderMode}
            onChange={(e) => setRenderMode(e.target.value as RenderMode)}
            className="px-2 py-1 text-[11px] font-medium bg-white border border-slate-200 rounded text-slate-700 cursor-pointer"
          >
            <option value="shaded_edges">Shaded With Edges</option>
            <option value="shaded">Shaded</option>
            <option value="wireframe">Wireframe CAD</option>
            <option value="xray">X-Ray Assembly</option>
          </select>

          {/* Section View */}
          <button
            onClick={() => setSectionView((s) => !s)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
              sectionView
                ? 'bg-amber-100 border-amber-400 text-amber-900'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            Section View
          </button>

          {/* Explode Slider + Composite Sections Preset */}
          <div className="flex items-center gap-2 px-2 py-0.5 border border-slate-200 rounded bg-slate-50">
            <span className="text-[11px] font-medium text-slate-600">
              Explode
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={explodePct}
              onChange={(e) => setExplodePct(Number(e.target.value))}
              className="w-20 cad-slider"
            />
            <span className="text-[11px] font-mono-tabular font-semibold text-slate-800 w-8 text-right">
              {explodePct}%
            </span>
          </div>

          <button
            onClick={() => {
              const isCompositeExploded =
                contourMode === 'composite' && explodePct > 0;
              if (isCompositeExploded) {
                setContourMode('cad_metallic');
                setExplodePct(0);
                setShowStreamlines(true);
                setShowForceVectors(true);
              } else {
                setTopTab('cad');
                setContourMode('composite');
                setExplodePct(80);
                setCutawayMode('closed');
                setShowStreamlines(false);
                setShowForceVectors(false);
              }
            }}
            className={`px-2.5 py-1 rounded border text-[11px] font-semibold cursor-pointer transition-colors ${
              contourMode === 'composite'
                ? 'bg-pink-600 text-white border-pink-600'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {lang === 'id' ? 'Komposit Section' : 'Composite Sections'}
          </button>
        </div>

        {/* Row Right: CFD & Actions */}
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={contourMode}
            onChange={(e) => setContourMode(e.target.value as CfdContourMode)}
            className="px-2 py-1 text-[11px] font-medium bg-white border border-slate-200 rounded text-slate-700 cursor-pointer"
          >
            <option value="cad_metallic">Contour: CAD Metallic</option>
            <option value="composite">Contour: Composite (AFRP/CFRP/GFRP)</option>
            <option value="velocity">Contour: Velocity [m/s]</option>
            <option value="pressure">Contour: Pressure Cp</option>
            <option value="lift_dist">Contour: Lift Load</option>
          </select>

          <button
            onClick={() => setShowStreamlines((s) => !s)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
              showStreamlines
                ? 'bg-sky-50 border-sky-400 text-sky-700'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <Wind className="w-3.5 h-3.5" />
            Streamlines
          </button>

          <button
            onClick={() => setShowMeshOverlay((s) => !s)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
              showMeshOverlay
                ? 'bg-sky-50 border-sky-400 text-sky-700'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            Mesh
          </button>

          <button
            onClick={() => setShowForceVectors((s) => !s)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
              showForceVectors
                ? 'bg-emerald-50 border-emerald-400 text-emerald-700'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <Move3d className="w-3.5 h-3.5" />
            {lang === 'id' ? 'Vektor Gaya' : 'Forces'}
          </button>

          <button
            onClick={() => setIsPropRunning((r) => !r)}
            className="flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-medium text-slate-700 cursor-pointer"
          >
            {isPropRunning ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                {lang === 'id' ? 'Jeda Jet' : 'Pause Jet'}
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                {lang === 'id' ? 'Putar Jet' : 'Run Jet'}
              </>
            )}
          </button>

          <button
            onClick={() => viewportRef.current?.captureSnapshot()}
            className="flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-medium text-slate-700 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            Snapshot
          </button>

          <button
            onClick={handleExportReport}
            className="flex items-center gap-1 px-2.5 py-1 rounded border border-amber-300 bg-amber-50 hover:bg-amber-100 text-[11px] font-semibold text-amber-900 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            Datasheet
          </button>

          <button
            onClick={handleExportReport}
            className="flex items-center gap-1 px-2.5 py-1 rounded border border-sky-300 bg-sky-50 hover:bg-sky-100 text-[11px] font-semibold text-sky-900 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export HTML
          </button>
        </div>
      </div>

      {/* MAIN 3-COLUMN WORKBENCH (with mobile slide-over drawers) */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Mobile Backdrop for Drawers */}
        {(!leftCollapsed || !rightCollapsed) && (
          <button
            type="button"
            aria-label="Close panel"
            onClick={() => {
              setLeftCollapsed(true);
              setRightCollapsed(true);
            }}
            className="lg:hidden fixed inset-0 bg-slate-900/40 z-30 backdrop-blur-[1px]"
          />
        )}

        {/* Left SolidWorks FeatureManager Tree */}
        <CadTreePanel
          lang={lang}
          totalMassKg={aero.totalMassKg}
          selectedComponentId={selectedComponentId}
          hiddenComponentIds={hiddenComponentIds}
          collapsed={leftCollapsed}
          onToggleCollapse={() => setLeftCollapsed((c) => !c)}
          onSelectComponent={(id) => {
            setSelectedComponentId(id);
            setRightTab('geometry');
            if (typeof window !== 'undefined' && window.innerWidth < 1024) {
              setLeftCollapsed(true);
            }
          }}
          onToggleVisibility={handleToggleVisibility}
          onShowAll={() => setHiddenComponentIds(new Set())}
        />

        {/* Center 3D CAD Viewport + Docked RC Remote Deck OR Analysis Charts */}
        <main className="flex-1 min-w-0 h-full relative flex flex-col overflow-hidden">
          <div className={is3DStage ? 'flex-1 min-h-0 w-full relative' : 'hidden'}>
            <CadViewport
              ref={viewportRef}
              lang={lang}
              flightParams={flightParams}
              aero={aero}
              motionMode={motionMode}
              renderMode={renderMode}
              cutawayMode={cutawayMode}
              contourMode={contourMode}
              sectionView={sectionView}
              explodePct={explodePct}
              showStreamlines={showStreamlines}
              showMeshOverlay={showMeshOverlay}
              showForceVectors={showForceVectors}
              isPropRunning={isPropRunning}
              selectedComponentId={selectedComponentId}
              hiddenComponentIds={hiddenComponentIds}
              cameraPreset={cameraPreset}
              onSelectCameraPreset={setCameraPreset}
              onSelectComponent={(id) => {
                setSelectedComponentId(id);
                if (id) setRightTab('geometry');
              }}
            />
          </div>

          {is3DStage && showRcDeck && (
            <RcTransmitterDeck
              lang={lang}
              flightParams={flightParams}
              aero={aero}
              motionMode={motionMode}
              isPropRunning={isPropRunning}
              rcState={rcState}
              onChangeRcState={(patch) =>
                setRcState((prev) => ({ ...prev, ...patch }))
              }
              onChangeFlightParams={updateFlightParams}
              onChangeMotionMode={(m) => {
                setMotionMode(m);
                setAutoAnimate(m === 'auto');
                if (m === 'auto') setManualSweep('none');
              }}
              onTogglePropRunning={setIsPropRunning}
              onApplyPhasePreset={applyPhasePreset}
              onClose={() => {
                setShowRcDeck(false);
                if (topTab === 'rc') setTopTab('cad');
              }}
            />
          )}

          {!is3DStage &&
            (topTab === 'drawing' ? (
              <PartDrawingSheetView
                lang={lang}
                selectedComponentId={selectedComponentId}
                onSelectComponent={(id) => {
                  setSelectedComponentId(id);
                  setRightTab('geometry');
                }}
                onReturnTo3D={() => setTopTab('cad')}
              />
            ) : topTab === 'design_calc' ? (
              <RcDesignCalculator
                lang={lang}
                onReturnTo3D={() => setTopTab('cad')}
              />
            ) : (
              <AnalysisViews
                lang={lang}
                activeTab={topTab}
                flightParams={flightParams}
                aero={aero}
                onReturnTo3D={() => setTopTab('cad')}
                onChangeFlightParams={(patch) => updateFlightParams(patch, false)}
              />
            ))}
        </main>

        {/* Right Component Inspector & Dark HMI Console */}
        <RightInspectorPanel
          lang={lang}
          activeTab={rightTab}
          onChangeTab={setRightTab}
          selectedComponentId={selectedComponentId}
          flightParams={flightParams}
          onChangeFlightParams={updateFlightParams}
          motionMode={motionMode}
          onChangeMotionMode={(m) => {
            setMotionMode(m);
            setAutoAnimate(m === 'auto');
            if (m === 'auto') setManualSweep('none');
          }}
          autoAnimate={autoAnimate}
          onToggleAutoAnimate={() => setAutoAnimate((a) => !a)}
          manualSweep={manualSweep}
          onChangeManualSweep={(sw) => {
            setMotionMode('manual');
            setAutoAnimate(false);
            setManualSweep(sw);
          }}
          aero={aero}
          isPropRunning={isPropRunning}
          onTogglePropRunning={setIsPropRunning}
          contourMode={contourMode}
          onChangeContourMode={setContourMode}
          showStreamlines={showStreamlines}
          onToggleStreamlines={() => setShowStreamlines((s) => !s)}
          showForceVectors={showForceVectors}
          onToggleForceVectors={() => setShowForceVectors((s) => !s)}
          onOpenWiringView={() => setTopTab('wiring')}
          onOpenDrawingSheet={() => setTopTab('drawing')}
          onOpenCalculator={() => handleTopTabChange('aerodynamics')}
          collapsed={rightCollapsed}
          onToggleCollapse={() => setRightCollapsed((c) => !c)}
        />
      </div>

      {/* BOTTOM SOLIDWORKS STATUS BAR */}
      <footer className="h-7 shrink-0 bg-white border-t border-slate-200 px-2.5 sm:px-3 flex items-center justify-between gap-3 text-[10px] sm:text-[11px] text-slate-600 overflow-x-auto no-scrollbar">
        <div className="truncate font-medium min-w-0 hidden sm:block">
          {lang === 'id' ? selectedComp.nameId : selectedComp.nameEn} (
          <span className="font-mono-tabular">{selectedComp.partCode}</span>) ·{' '}
          {lang === 'id' ? selectedComp.materialId : selectedComp.materialEn}
        </div>
        <div className="flex items-center gap-2.5 sm:gap-3 font-mono-tabular shrink-0 text-slate-700 whitespace-nowrap">
          <span className="sm:hidden font-semibold text-slate-900">
            {selectedComp.partCode}
          </span>
          <span>L/D {aero.lOverDRatio.toFixed(1)}</span>
          <span>L {aero.liftN.toFixed(2)}N</span>
          <span>W {aero.weightN.toFixed(2)}N</span>
          <span>T {aero.thrustTotalN.toFixed(2)}N</span>
          <span>D {aero.dragN.toFixed(2)}N</span>
          <span className="hidden md:inline">{Math.round(aero.electricalDrawKw * 1000)}W · {aero.busVoltageV.toFixed(1)}V</span>
          <span>EDF {aero.n1PctLeft.toFixed(0)}%</span>
          <span className="text-slate-400 hidden sm:inline">1:36 RC</span>
          <button
            type="button"
            onClick={() => setShowDisclaimer(true)}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 font-sans font-medium cursor-pointer transition-colors"
            title={lang === 'id' ? 'Disclaimer & Atribusi' : 'Disclaimer & Attribution'}
          >
            <Info className="w-3 h-3 text-sky-600" />
            <span>Disclaimer</span>
          </button>
        </div>
      </footer>

      {/* DISCLAIMER & ATTRIBUTION MODAL */}
      {showDisclaimer && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setShowDisclaimer(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="disclaimer-modal-title"
        >
          <div
            className="w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Info className="w-4 h-4 text-sky-400 shrink-0" />
                <h2
                  id="disclaimer-modal-title"
                  className="text-sm font-semibold truncate"
                >
                  {lang === 'id'
                    ? 'Disclaimer & Atribusi Sumber Terbuka'
                    : 'Open-Source Disclaimer & Attribution'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowDisclaimer(false)}
                className="p-1 rounded text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
                aria-label={lang === 'id' ? 'Tutup' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-3 text-xs sm:text-[13px] text-slate-700 leading-relaxed max-h-[75dvh] overflow-y-auto">
              {lang === 'id' ? (
                <>
                  <p>
                    Aplikasi{' '}
                    <strong className="text-slate-900">
                      AeroWorks A320neo · CAD &amp; CFD Workbench (RC 1:36 Twin 40 mm EDF)
                    </strong>{' '}
                    ini dibuat oleh{' '}
                    <strong className="text-slate-900">Eko Sungkowo</strong>{' '}
                    (
                    <a
                      href="https://www.facebook.com/eko.dzanuri"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-sky-700 hover:text-sky-900 underline font-medium"
                    >
                      facebook.com/eko.dzanuri
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    ) menggunakan <strong className="text-slate-900">Gemini</strong>{' '}
                    sebagai <strong className="text-slate-900">bahan belajar</strong>{' '}
                    dan media edukasi di bidang aerodinamika serta desain pesawat RC.
                  </p>
                  <p>
                    Karya ini bersifat{' '}
                    <strong className="text-slate-900">
                      sumber terbuka (open source)
                    </strong>{' '}
                    dan diperbolehkan untuk digunakan, dipelajari, dibagikan,
                    maupun dikembangkan lebih lanjut oleh semua pihak, dengan
                    tetap mencantumkan atribusi pembuat serta menghormati dan
                    mempertimbangkan{' '}
                    <strong className="text-slate-900">Google &amp; Gemini</strong>{' '}
                    sebagai{' '}
                    <strong className="text-slate-900">
                      AI Developer / AI Provider
                    </strong>
                    .
                  </p>
                  <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11.5px] text-amber-900">
                    Seluruh perhitungan, grafik, dan simulasi ditujukan untuk
                    pembelajaran dan perancangan awal (<em>preliminary design</em>
                    ). Untuk pembuatan dan penerbangan pesawat RC secara nyata,
                    tetap lakukan pengujian fisik serta patuhi standar
                    keselamatan penerbangan model yang berlaku.
                  </div>
                </>
              ) : (
                <>
                  <p>
                    <strong className="text-slate-900">
                      AeroWorks A320neo · CAD &amp; CFD Workbench (RC 1:36 Twin 40 mm EDF)
                    </strong>{' '}
                    was created by{' '}
                    <strong className="text-slate-900">Eko Sungkowo</strong>{' '}
                    (
                    <a
                      href="https://www.facebook.com/eko.dzanuri"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-sky-700 hover:text-sky-900 underline font-medium"
                    >
                      facebook.com/eko.dzanuri
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    ) using <strong className="text-slate-900">Gemini</strong> as
                    an educational and{' '}
                    <strong className="text-slate-900">learning resource</strong>{' '}
                    for aerodynamics and RC aircraft design.
                  </p>
                  <p>
                    This project is{' '}
                    <strong className="text-slate-900">open source</strong> and
                    may be freely used, studied, shared, and adapted by anyone,
                    provided proper credit is retained and{' '}
                    <strong className="text-slate-900">Google &amp; Gemini</strong>{' '}
                    are acknowledged as the{' '}
                    <strong className="text-slate-900">
                      AI Developer / AI Provider
                    </strong>
                    .
                  </p>
                  <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11.5px] text-amber-900">
                    All calculations, plots, and simulations are intended for
                    educational and preliminary design purposes only. For
                    real-world RC construction and flight, always perform
                    physical testing and follow applicable model aviation safety
                    rules.
                  </div>
                </>
              )}

              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>
                  Author: <strong className="text-slate-700">Eko Sungkowo</strong>{' '}
                  · AI Provider:{' '}
                  <strong className="text-slate-700">Google &amp; Gemini</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setShowDisclaimer(false)}
                  className="px-3 py-1 rounded-md bg-slate-900 text-white font-semibold hover:bg-slate-800 cursor-pointer"
                >
                  {lang === 'id' ? 'Tutup' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
