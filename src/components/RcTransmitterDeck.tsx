import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CloudLightning,
  Gamepad2,
  Keyboard,
  Lock,
  Power,
  RotateCcw,
  Sun,
  Unlock,
  X,
} from 'lucide-react';
import { FLIGHT_PHASE_PRESETS } from '../physics/aerodynamics';
import {
  AeroResults,
  FlightParams,
  FlightPhase,
  Language,
  MotionControlMode,
  RcTransmitterState,
} from '../types/cad';

interface RcTransmitterDeckProps {
  lang: Language;
  flightParams: FlightParams;
  aero: AeroResults;
  motionMode: MotionControlMode;
  isPropRunning: boolean;
  rcState: RcTransmitterState;
  onChangeRcState: (patch: Partial<RcTransmitterState>) => void;
  onChangeFlightParams: (
    patch: Partial<FlightParams>,
    fromManualUserControl?: boolean
  ) => void;
  onChangeMotionMode: (mode: MotionControlMode) => void;
  onTogglePropRunning: (running: boolean) => void;
  onApplyPhasePreset: (phase: FlightPhase) => void;
  onClose: () => void;
}

export const RcTransmitterDeck: React.FC<RcTransmitterDeckProps> = ({
  lang,
  flightParams,
  aero,
  motionMode,
  isPropRunning,
  rcState,
  onChangeRcState,
  onChangeFlightParams,
  onChangeMotionMode,
  onTogglePropRunning,
  onApplyPhasePreset,
  onClose,
}) => {
  const [minimized, setMinimized] = useState(false);
  const [engineBalance, setEngineBalance] = useState(0); // -100 (left cut) .. 0 (sync) .. +100 (right cut)

  const avgThrottlePct = Math.round(
    (flightParams.throttleLeftPct + flightParams.throttleRightPct) / 2
  );

  // Apply master throttle + L/R differential balance
  const applyMasterThrottle = (masterPct: number, balance = engineBalance) => {
    const clamped = Math.max(0, Math.min(100, Math.round(masterPct)));
    const leftScale = balance > 0 ? Math.max(0, 1 - balance / 100) : 1;
    const rightScale = balance < 0 ? Math.max(0, 1 + balance / 100) : 1;
    if (!rcState.armed) {
      onChangeRcState({ armed: true });
      onTogglePropRunning(true);
    }
    onChangeFlightParams(
      {
        throttleLeftPct: Math.round(clamped * leftScale),
        throttleRightPct: Math.round(clamped * rightScale),
      },
      true
    );
  };

  // Keyboard flight controls when RC deck is open & enabled
  useEffect(() => {
    if (!rcState.keyboardControlEnabled || minimized) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      const rateScale = rcState.dualRatePct / 100;
      switch (e.key) {
        case 'w':
        case 'W': {
          e.preventDefault();
          applyMasterThrottle(avgThrottlePct + 5);
          break;
        }
        case 's':
        case 'S': {
          e.preventDefault();
          applyMasterThrottle(avgThrottlePct - 5);
          break;
        }
        case 'a':
        case 'A': {
          e.preventDefault();
          const rud = Math.max(-25, Math.round(-20 * rateScale + rcState.trimRudderDeg));
          const nws = Math.max(-45, Math.round(-35 * rateScale));
          onChangeFlightParams({ rudderDeg: rud, noseSteerDeg: nws }, true);
          break;
        }
        case 'd':
        case 'D': {
          e.preventDefault();
          const rud = Math.min(25, Math.round(20 * rateScale + rcState.trimRudderDeg));
          const nws = Math.min(45, Math.round(35 * rateScale));
          onChangeFlightParams({ rudderDeg: rud, noseSteerDeg: nws }, true);
          break;
        }
        case 'ArrowLeft': {
          e.preventDefault();
          const ail = Math.max(-25, Math.round(-22 * rateScale + rcState.trimAileronDeg));
          onChangeFlightParams({ aileronDeg: ail }, true);
          break;
        }
        case 'ArrowRight': {
          e.preventDefault();
          const ail = Math.min(25, Math.round(22 * rateScale + rcState.trimAileronDeg));
          onChangeFlightParams({ aileronDeg: ail }, true);
          break;
        }
        case 'ArrowUp': {
          e.preventDefault();
          // Mode 2 push forward = nose down
          const elv = Math.max(-20, Math.round(-16 * rateScale + rcState.trimElevatorDeg));
          onChangeFlightParams({ elevatorDeg: elv }, true);
          break;
        }
        case 'ArrowDown': {
          e.preventDefault();
          // Mode 2 pull back = nose up
          const elv = Math.min(20, Math.round(16 * rateScale + rcState.trimElevatorDeg));
          onChangeFlightParams({ elevatorDeg: elv }, true);
          break;
        }
        case 'g':
        case 'G': {
          e.preventDefault();
          onChangeFlightParams({ gearDown: !flightParams.gearDown }, true);
          break;
        }
        case 'f':
        case 'F': {
          e.preventDefault();
          const steps = [0, 18, 30, 40];
          const slats = [0, 18, 22, 27];
          const idx = steps.findIndex((s) => s >= flightParams.flapDeg);
          const nextIdx = idx === -1 ? 0 : (idx + 1) % steps.length;
          onChangeFlightParams(
            { flapDeg: steps[nextIdx], slatDeg: slats[nextIdx] },
            true
          );
          break;
        }
        case 'b':
        case 'B': {
          e.preventDefault();
          onChangeFlightParams(
            { spoilerDeg: flightParams.spoilerDeg > 10 ? 0 : 45 },
            true
          );
          break;
        }
        case 'x':
        case 'X': {
          e.preventDefault();
          onChangeFlightParams(
            {
              aileronDeg: rcState.trimAileronDeg,
              elevatorDeg: rcState.trimElevatorDeg,
              rudderDeg: rcState.trimRudderDeg,
              noseSteerDeg: 0,
              spoilerDeg: 0,
            },
            true
          );
          break;
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (rcState.stickHoldMode) return;
      if (e.key === 'a' || e.key === 'A' || e.key === 'd' || e.key === 'D') {
        onChangeFlightParams(
          { rudderDeg: rcState.trimRudderDeg, noseSteerDeg: 0 },
          true
        );
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        onChangeFlightParams({ aileronDeg: rcState.trimAileronDeg }, true);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        onChangeFlightParams({ elevatorDeg: rcState.trimElevatorDeg }, true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  });

  if (minimized) {
    return (
      <div className="shrink-0 bg-[#111622] text-slate-100 border-t border-slate-700 px-3 sm:px-4 py-1.5 flex items-center justify-between gap-2 text-xs select-none">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 overflow-hidden">
          <div className="flex items-center gap-1.5 font-semibold shrink-0">
            <Gamepad2 className="w-4 h-4 text-amber-400" />
            <span className="sm:hidden">TX-16</span>
            <span className="hidden sm:inline">AEROWORKS TX-16 · TWINJET-40</span>
          </div>
          <span className="text-slate-600 hidden sm:inline">·</span>
          <span
            className={`font-mono-tabular font-semibold shrink-0 ${
              rcState.armed ? 'text-emerald-400' : 'text-amber-300'
            }`}
          >
            {rcState.armed ? 'ARMED' : 'SAFE'}
          </span>
          <span className="font-mono-tabular text-slate-300 truncate text-[10px] sm:text-xs">
            THR {avgThrottlePct}% · {flightParams.airspeedMs.toFixed(1)} m/s
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setMinimized(false)}
            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <ChevronUp className="w-3.5 h-3.5" />
            {lang === 'id' ? 'Buka Remote RC' : 'Expand RC'}
          </button>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white cursor-pointer"
            title={lang === 'id' ? 'Tutup RC' : 'Close RC'}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  // Normalization helpers for gimbal indicators [-1, 1]
  const rateScale = rcState.dualRatePct / 100;
  const leftStickX = Math.max(-1, Math.min(1, flightParams.rudderDeg / (25 * rateScale || 25)));
  const leftStickY = Math.max(-1, Math.min(1, (avgThrottlePct / 100) * 2 - 1));
  const rightStickX = Math.max(-1, Math.min(1, flightParams.aileronDeg / (25 * rateScale || 25)));
  // Mode 2: pushing forward (top, y=+1) = nose down (-20 deg); pulling back (bottom, y=-1) = nose up (+20 deg)
  const rightStickY = Math.max(-1, Math.min(1, -flightParams.elevatorDeg / (20 * rateScale || 20)));

  const bankVisualDeg = -flightParams.aileronDeg * 0.75;
  const pitchVisualPx = Math.max(-22, Math.min(22, flightParams.angleOfAttackDeg * 1.4));

  return (
    <div className="shrink-0 w-full max-h-[56dvh] md:max-h-none overflow-y-auto md:overflow-visible bg-[#111622] text-slate-100 border-t border-slate-700/90 select-none">
      {/* Transmitter Top Bezel & Master Switches */}
      <div className="px-2.5 sm:px-3.5 py-1.5 border-b border-slate-800 flex flex-wrap md:flex-nowrap items-center justify-between gap-1.5 sm:gap-2 bg-[#0c1018]">
        <div className="flex items-center gap-2 min-w-0">
          <Gamepad2 className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="text-[11px] sm:text-xs font-bold tracking-tight text-white whitespace-nowrap">
            <span className="sm:hidden">TX-16 · TWINJET-40</span>
            <span className="hidden sm:inline">AEROWORKS TX-16 · TWINJET-40</span>
          </span>
          <span className="text-slate-600 hidden sm:inline">·</span>
          <span className="text-[11px] font-mono-tabular text-slate-400 hidden sm:inline whitespace-nowrap">
            MODE 2 · 2.4GHz FHSS
          </span>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar max-w-full">
          {/* Master Arm Safety Switch */}
          <button
            onClick={() => {
              const nextArmed = !rcState.armed;
              onChangeRcState({ armed: nextArmed });
              onTogglePropRunning(nextArmed);
              if (!nextArmed) {
                onChangeFlightParams(
                  { throttleLeftPct: 0, throttleRightPct: 0 },
                  true
                );
              } else if (avgThrottlePct === 0) {
                onChangeFlightParams(
                  { throttleLeftPct: 20, throttleRightPct: 20 },
                  true
                );
              }
            }}
            className={`px-2.5 py-1 rounded text-[11px] font-mono-tabular font-bold border flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
              rcState.armed
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500'
                : 'bg-rose-950/80 hover:bg-rose-900 text-rose-200 border-rose-700'
            }`}
          >
            <Power className="w-3 h-3" />
            {rcState.armed ? 'ARMED' : 'SAFE LOCK'}
          </button>

          {/* Auto FBW vs Manual RC Switch */}
          <button
            onClick={() => {
              const nextMode = motionMode === 'auto' ? 'manual' : 'auto';
              onChangeMotionMode(nextMode);
            }}
            className={`px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer transition-colors whitespace-nowrap ${
              motionMode === 'manual'
                ? 'bg-sky-600 text-white border-sky-500'
                : 'bg-amber-500/20 text-amber-300 border-amber-500/50'
            }`}
          >
            {motionMode === 'manual' ? 'MANUAL RC' : 'AUTO FBW'}
          </button>

          {/* Stick Return Mode: Spring Center vs Hold Position */}
          <button
            onClick={() =>
              onChangeRcState({ stickHoldMode: !rcState.stickHoldMode })
            }
            title={
              lang === 'id'
                ? 'Spring: stik kembali ke tengah saat dilepas. Hold: posisi stik terkunci.'
                : 'Spring: auto-center on release. Hold: lock stick deflection.'
            }
            className={`px-2 py-1 rounded text-[11px] font-semibold border flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              rcState.stickHoldMode
                ? 'bg-amber-600 text-white border-amber-500'
                : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
            }`}
          >
            {rcState.stickHoldMode ? (
              <Lock className="w-3 h-3" />
            ) : (
              <Unlock className="w-3 h-3" />
            )}
            {rcState.stickHoldMode ? 'HOLD' : 'SPRING'}
          </button>

          {/* Physics Flight Link Toggle */}
          <button
            onClick={() =>
              onChangeRcState({ physicsFlightLink: !rcState.physicsFlightLink })
            }
            title={
              lang === 'id'
                ? 'Aktifkan simulasi gerak kecepatan & ketinggian langsung dari throttle/elevator'
                : 'Couple throttle & elevator directly to airspeed & altitude dynamics'
            }
            className={`px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer whitespace-nowrap ${
              rcState.physicsFlightLink
                ? 'bg-cyan-700/80 text-cyan-100 border-cyan-500/60'
                : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            {rcState.physicsFlightLink
              ? lang === 'id'
                ? 'FISIKA: LIVE'
                : 'PHYS: LIVE'
              : lang === 'id'
              ? 'UJI STATIS'
              : 'BENCH TEST'}
          </button>

          {/* Dual Rate D/R 50/75/100 */}
          <button
            onClick={() => {
              const next =
                rcState.dualRatePct === 100
                  ? 75
                  : rcState.dualRatePct === 75
                  ? 50
                  : 100;
              onChangeRcState({ dualRatePct: next });
            }}
            className="px-2 py-1 rounded text-[11px] font-mono-tabular font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer whitespace-nowrap"
          >
            D/R {rcState.dualRatePct}%
          </button>

          {/* Keyboard Fly Toggle */}
          <button
            onClick={() =>
              onChangeRcState({
                keyboardControlEnabled: !rcState.keyboardControlEnabled,
              })
            }
            title="WASD + Arrow Keys + G (Gear) + F (Flaps) + B (Spoilers)"
            className={`p-1.5 rounded border cursor-pointer ${
              rcState.keyboardControlEnabled
                ? 'bg-sky-600/30 border-sky-500 text-sky-300'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
          >
            <Keyboard className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setMinimized(true)}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 cursor-pointer"
            title={lang === 'id' ? 'Perkecil Panel RC' : 'Minimize RC'}
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={onClose}
            className="p-1.5 rounded bg-slate-800 hover:bg-rose-900 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
            title={lang === 'id' ? 'Tutup Panel RC' : 'Close RC'}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main 3-Column Transmitter Hardware Body (Two-thumb side-by-side on mobile!) */}
      <div className="p-2 sm:p-3 grid grid-cols-2 md:grid-cols-[205px_1fr_205px] gap-2 sm:gap-3 items-stretch">
        {/* LEFT GIMBAL: THROTTLE (Y) + RUDDER / NWS (X) */}
        <div className="order-2 md:order-1 bg-[#181f2e] border border-slate-700/80 rounded-lg p-2 sm:p-2.5 flex flex-col justify-between gap-1.5 sm:gap-2 min-w-0">
          <div className="flex items-center justify-between gap-1 text-[9px] sm:text-[10px] font-mono-tabular">
            <span className="font-bold text-amber-400 truncate">
              THR · RUD
            </span>
            <span className="text-slate-300 shrink-0">
              {avgThrottlePct}%/{flightParams.rudderDeg > 0 ? '+' : ''}
              {flightParams.rudderDeg}°
            </span>
          </div>

          <div className="flex items-center justify-center gap-1.5 sm:gap-2">
            {/* Throttle Detent Quick Buttons */}
            <div className="flex flex-col gap-1 text-[8px] sm:text-[9px] font-mono-tabular">
              {[
                { label: 'TOGA', val: 100 },
                { label: 'CLB', val: 78 },
                { label: 'IDLE', val: 20 },
                { label: 'CUT', val: 0 },
              ].map((d) => (
                <button
                  key={d.label}
                  onClick={() => applyMasterThrottle(d.val)}
                  className={`px-1.5 py-1 rounded border cursor-pointer font-semibold ${
                    Math.abs(avgThrottlePct - d.val) <= 4
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <RcGimbalPad
              xNorm={leftStickX}
              yNorm={leftStickY}
              topLabel="TOGA"
              bottomLabel="CUT"
              leftLabel="L"
              rightLabel="R"
              springX={!rcState.stickHoldMode}
              springY={false}
              accentColor="#f59e0b"
              onMove={(nx, ny) => {
                const thr = ((ny + 1) / 2) * 100;
                const rud = Math.round(
                  nx * 25 * rateScale + rcState.trimRudderDeg
                );
                const nws = Math.round(nx * 45 * rateScale);
                const clampedRud = Math.max(-25, Math.min(25, rud));
                const clampedNws = Math.max(-45, Math.min(45, nws));
                const leftScale =
                  engineBalance > 0 ? Math.max(0, 1 - engineBalance / 100) : 1;
                const rightScale =
                  engineBalance < 0 ? Math.max(0, 1 + engineBalance / 100) : 1;
                if (!rcState.armed && thr > 3) {
                  onChangeRcState({ armed: true });
                  onTogglePropRunning(true);
                }
                onChangeFlightParams(
                  {
                    throttleLeftPct: Math.round(
                      Math.max(0, Math.min(100, thr)) * leftScale
                    ),
                    throttleRightPct: Math.round(
                      Math.max(0, Math.min(100, thr)) * rightScale
                    ),
                    rudderDeg: clampedRud,
                    noseSteerDeg: clampedNws,
                  },
                  true
                );
              }}
              onRelease={() => {
                if (!rcState.stickHoldMode) {
                  onChangeFlightParams(
                    { rudderDeg: rcState.trimRudderDeg, noseSteerDeg: 0 },
                    true
                  );
                }
              }}
            />
          </div>

          {/* Rudder Trim & Engine L/R Balance */}
          <div className="space-y-1.5 pt-1 border-t border-slate-800">
            <TrimBar
              label="RUD TRIM"
              value={rcState.trimRudderDeg}
              onChange={(val) => {
                onChangeRcState({ trimRudderDeg: val });
                onChangeFlightParams({ rudderDeg: val }, true);
              }}
            />
            <div className="flex items-center justify-between gap-2 text-[9px] font-mono-tabular">
              <span className="text-slate-400">L/R BAL</span>
              <input
                type="range"
                min={-100}
                max={100}
                step={10}
                value={engineBalance}
                onChange={(e) => {
                  const bal = Number(e.target.value);
                  setEngineBalance(bal);
                  applyMasterThrottle(avgThrottlePct, bal);
                }}
                className="w-20 cad-slider dark-track"
              />
              <button
                onClick={() => {
                  setEngineBalance(0);
                  applyMasterThrottle(avgThrottlePct, 0);
                }}
                className="text-sky-400 hover:text-sky-300 cursor-pointer"
              >
                {engineBalance === 0 ? 'SYNC' : `${engineBalance > 0 ? 'R' : 'L'}`}
              </button>
            </div>
          </div>
        </div>

        {/* CENTER OLED TELEMETRY SCREEN & AUX CHANNEL SWITCHES */}
        <div className="order-1 col-span-2 md:order-2 md:col-span-1 flex flex-col justify-between gap-2">
          {/* OLED Screen: Attitude + 4 Forces + Speed/Alt */}
          <div className="bg-[#080d16] border border-slate-700 rounded-lg p-2 sm:p-2.5 grid grid-cols-[80px_1fr] sm:grid-cols-[106px_1fr] gap-2 sm:gap-3 items-center">
            {/* SVG Artificial Horizon */}
            <div className="relative w-[80px] h-[72px] sm:w-[106px] sm:h-[94px] rounded border border-slate-700 overflow-hidden bg-sky-900">
              <svg viewBox="0 0 100 100" className="w-full h-full">
                <g
                  transform={`translate(50, 50) rotate(${bankVisualDeg}) translate(0, ${pitchVisualPx})`}
                >
                  <rect x="-120" y="-120" width="240" height="120" fill="#0369a1" />
                  <rect x="-120" y="0" width="240" height="120" fill="#78350f" />
                  <line
                    x1="-100"
                    y1="0"
                    x2="100"
                    y2="0"
                    stroke="#f8fafc"
                    strokeWidth="1.8"
                  />
                  {/* Pitch Ladder */}
                  {[-20, -10, 10, 20].map((p) => (
                    <line
                      key={p}
                      x1="-14"
                      y1={-p * 1.4}
                      x2="14"
                      y2={-p * 1.4}
                      stroke="#e2e8f0"
                      strokeWidth="1"
                      strokeDasharray={p < 0 ? '3,2' : undefined}
                    />
                  ))}
                </g>
                {/* Fixed Aircraft Reference Symbol */}
                <path
                  d="M 28 50 L 42 50 L 46 54 M 72 50 L 58 50 L 54 54"
                  stroke="#facc15"
                  strokeWidth="2.4"
                  fill="none"
                  strokeLinecap="round"
                />
                <circle cx="50" cy="50" r="2" fill="#facc15" />
              </svg>
              <div className="absolute top-1 left-1.5 text-[9px] font-mono-tabular font-bold text-white/90">
                α {aero.effectiveAoADeg.toFixed(1)}°
              </div>
              <div className="absolute bottom-1 right-1.5 text-[9px] font-mono-tabular font-bold text-amber-300">
                {aero.loadFactorG.toFixed(2)}g
              </div>
            </div>

            {/* Flight Telemetry Grid */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-mono-tabular border-b border-slate-800 pb-1">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">
                    TAS <strong className="text-white">{flightParams.airspeedMs.toFixed(1)}</strong> m/s
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-slate-400">
                    ALT <strong className="text-cyan-300">{Math.round(flightParams.altitudeM)}</strong> m
                  </span>
                </div>
                <span
                  className={`font-bold ${
                    aero.isStalled
                      ? 'text-rose-400'
                      : flightParams.weatherCondition === 'turbulence_storm'
                      ? 'text-amber-300'
                      : 'text-emerald-400'
                  }`}
                >
                  {aero.isStalled
                    ? '▲ STALL WARN'
                    : flightParams.weatherCondition === 'turbulence_storm'
                    ? '▲ GUSTY WIND'
                    : '● NOMINAL'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 sm:gap-1.5 text-[9px] sm:text-[10px] font-mono-tabular">
                <div className="bg-slate-900/90 border border-slate-800 rounded px-1.5 py-0.5 sm:py-1 flex sm:block items-center justify-between">
                  <div className="text-[8px] sm:text-[9px] text-slate-400">LIFT</div>
                  <div className="font-bold text-sky-400">
                    {aero.liftN.toFixed(2)}N
                  </div>
                </div>
                <div className="bg-slate-900/90 border border-slate-800 rounded px-1.5 py-0.5 sm:py-1 flex sm:block items-center justify-between">
                  <div className="text-[8px] sm:text-[9px] text-slate-400">WEIGHT</div>
                  <div className="font-bold text-amber-400">
                    {aero.weightN.toFixed(2)}N
                  </div>
                </div>
                <div className="bg-slate-900/90 border border-slate-800 rounded px-1.5 py-0.5 sm:py-1 flex sm:block items-center justify-between">
                  <div className="text-[8px] sm:text-[9px] text-slate-400">THRUST</div>
                  <div className="font-bold text-emerald-400">
                    {aero.thrustTotalN.toFixed(2)}N
                  </div>
                </div>
                <div className="bg-slate-900/90 border border-slate-800 rounded px-1.5 py-0.5 sm:py-1 flex sm:block items-center justify-between">
                  <div className="text-[8px] sm:text-[9px] text-slate-400">DRAG</div>
                  <div className="font-bold text-rose-400">
                    {aero.dragN.toFixed(2)}N
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[10px] font-mono-tabular text-slate-400">
                <span>
                  EDF: <strong className="text-slate-200">{aero.n1PctLeft.toFixed(0)}%/{aero.n1PctRight.toFixed(0)}%</strong> · <strong className="text-amber-300">{aero.busVoltageV.toFixed(1)}V</strong>
                </span>
                <span>
                  L/D: <strong className="text-slate-200">{aero.lOverDRatio.toFixed(1)}</strong> · <strong className="text-cyan-300">{Math.round(aero.electricalDrawKw * 1000)}W</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Aux RC Channels: Flaps, Spoilers, Gear, Weather, Phase */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px]">
            {/* CH5 Flaps 3-4 Pos Switch */}
            <div className="bg-[#181f2e] border border-slate-700/80 rounded p-1.5 space-y-1">
              <div className="flex justify-between font-mono-tabular text-slate-400">
                <span>CH5 FLAP</span>
                <span className="text-sky-300 font-bold">{flightParams.flapDeg}°</span>
              </div>
              <div className="grid grid-cols-4 gap-0.5">
                {[
                  { f: 0, s: 0, lbl: '0' },
                  { f: 18, s: 18, lbl: '18' },
                  { f: 30, s: 22, lbl: '30' },
                  { f: 40, s: 27, lbl: '40' },
                ].map((opt) => (
                  <button
                    key={opt.lbl}
                    onClick={() =>
                      onChangeFlightParams(
                        { flapDeg: opt.f, slatDeg: opt.s },
                        true
                      )
                    }
                    className={`py-1 rounded font-mono-tabular font-semibold cursor-pointer ${
                      Math.abs(flightParams.flapDeg - opt.f) <= 3
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {opt.lbl}
                  </button>
                ))}
              </div>
            </div>

            {/* CH6 Spoilers / Airbrake */}
            <div className="bg-[#181f2e] border border-slate-700/80 rounded p-1.5 space-y-1">
              <div className="flex justify-between font-mono-tabular text-slate-400">
                <span>CH6 SPLR</span>
                <span className="text-amber-300 font-bold">{flightParams.spoilerDeg}°</span>
              </div>
              <div className="grid grid-cols-3 gap-0.5">
                {[
                  { val: 0, lbl: 'RET' },
                  { val: 20, lbl: 'ARM' },
                  { val: 45, lbl: 'FULL' },
                ].map((opt) => (
                  <button
                    key={opt.lbl}
                    onClick={() =>
                      onChangeFlightParams({ spoilerDeg: opt.val }, true)
                    }
                    className={`py-1 rounded font-mono-tabular font-semibold cursor-pointer ${
                      Math.abs(flightParams.spoilerDeg - opt.val) <= 5
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {opt.lbl}
                  </button>
                ))}
              </div>
            </div>

            {/* CH7 Landing Gear */}
            <div className="bg-[#181f2e] border border-slate-700/80 rounded p-1.5 space-y-1">
              <div className="flex justify-between font-mono-tabular text-slate-400">
                <span>CH7 GEAR</span>
                <span
                  className={`font-bold ${
                    flightParams.gearDown ? 'text-amber-300' : 'text-emerald-400'
                  }`}
                >
                  {flightParams.gearDown ? 'DN' : 'UP'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  onClick={() => onChangeFlightParams({ gearDown: true }, true)}
                  className={`py-1 rounded font-semibold cursor-pointer ${
                    flightParams.gearDown
                      ? 'bg-amber-600 text-white'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  DOWN
                </button>
                <button
                  onClick={() => onChangeFlightParams({ gearDown: false }, true)}
                  className={`py-1 rounded font-semibold cursor-pointer ${
                    !flightParams.gearDown
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  UP
                </button>
              </div>
            </div>

            {/* CH8 Weather & Quick Reset */}
            <div className="bg-[#181f2e] border border-slate-700/80 rounded p-1.5 space-y-1">
              <div className="flex justify-between font-mono-tabular text-slate-400">
                <span>CH8 WX</span>
                <span className="text-slate-200 font-bold">
                  {flightParams.weatherCondition === 'turbulence_storm'
                    ? 'BADAI'
                    : 'CERAH'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  onClick={() => {
                    const storm =
                      flightParams.weatherCondition !== 'turbulence_storm';
                    onChangeFlightParams({
                      weatherCondition: storm ? 'turbulence_storm' : 'clear',
                      turbulenceIntensity: storm ? 0.8 : 0,
                      gustAoADeltaDeg: storm ? 2.2 : 0,
                      crosswindGustMs: storm ? 4.5 : 0,
                    });
                  }}
                  className={`py-1 rounded font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                    flightParams.weatherCondition === 'turbulence_storm'
                      ? 'bg-amber-600 text-white'
                      : 'bg-slate-900 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {flightParams.weatherCondition === 'turbulence_storm' ? (
                    <CloudLightning className="w-3 h-3" />
                  ) : (
                    <Sun className="w-3 h-3" />
                  )}
                  WX
                </button>
                <button
                  onClick={() => {
                    onChangeRcState({
                      trimAileronDeg: 0,
                      trimElevatorDeg: 0,
                      trimRudderDeg: 0,
                    });
                    onChangeFlightParams(
                      {
                        aileronDeg: 0,
                        elevatorDeg: 0,
                        rudderDeg: 0,
                        noseSteerDeg: 0,
                        spoilerDeg: 0,
                      },
                      true
                    );
                  }}
                  title={lang === 'id' ? 'Netralkan Permukaan' : 'Center Surfaces'}
                  className="py-1 rounded font-semibold bg-slate-900 hover:bg-slate-800 text-slate-200 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  CTR
                </button>
              </div>
            </div>
          </div>

          {/* Flight Phase Quick Launcher + Keyboard Legend */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5 text-[10px]">
            <div className="flex flex-wrap items-center gap-1">
              {(
                ['parked', 'takeoff', 'cruise', 'cruise_storm', 'landing'] as FlightPhase[]
              ).map((ph) => {
                const active = flightParams.flightPhase === ph;
                const p = FLIGHT_PHASE_PRESETS[ph];
                return (
                  <button
                    key={ph}
                    onClick={() => {
                      onChangeRcState({ armed: ph !== 'parked' });
                      onApplyPhasePreset(ph);
                    }}
                    className={`px-2 py-0.5 rounded font-semibold border cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-sky-600 text-white border-sky-500'
                        : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    {lang === 'id' ? p.labelId : p.labelEn}
                  </button>
                );
              })}
            </div>
            {rcState.keyboardControlEnabled && (
              <span className="hidden md:inline text-[10px] font-mono-tabular text-slate-400">
                W/S:THR · A/D:RUD · ↑↓←→:ELV/AIL · G:GEAR · F:FLAP · B:SPLR
              </span>
            )}
          </div>
        </div>

        {/* RIGHT GIMBAL: ELEVATOR (Y) + AILERON (X) */}
        <div className="order-3 bg-[#181f2e] border border-slate-700/80 rounded-lg p-2 sm:p-2.5 flex flex-col justify-between gap-1.5 sm:gap-2 min-w-0">
          <div className="flex items-center justify-between gap-1 text-[9px] sm:text-[10px] font-mono-tabular">
            <span className="font-bold text-cyan-400 truncate">
              AIL · ELV
            </span>
            <span className="text-slate-300 shrink-0">
              {flightParams.aileronDeg > 0 ? '+' : ''}
              {flightParams.aileronDeg}°/{flightParams.elevatorDeg > 0 ? '+' : ''}
              {flightParams.elevatorDeg}°
            </span>
          </div>

          <div className="flex items-center justify-center gap-1.5 sm:gap-2">
            <RcGimbalPad
              xNorm={rightStickX}
              yNorm={rightStickY}
              topLabel="DN"
              bottomLabel="UP"
              leftLabel="L"
              rightLabel="R"
              springX={!rcState.stickHoldMode}
              springY={!rcState.stickHoldMode}
              accentColor="#06b6d4"
              onMove={(nx, ny) => {
                const ail = Math.round(
                  nx * 25 * rateScale + rcState.trimAileronDeg
                );
                // Mode 2: ny > 0 (stick pushed forward) -> negative elevator (nose down)
                const elv = Math.round(
                  -ny * 20 * rateScale + rcState.trimElevatorDeg
                );
                onChangeFlightParams(
                  {
                    aileronDeg: Math.max(-25, Math.min(25, ail)),
                    elevatorDeg: Math.max(-20, Math.min(20, elv)),
                  },
                  true
                );
              }}
              onRelease={() => {
                if (!rcState.stickHoldMode) {
                  onChangeFlightParams(
                    {
                      aileronDeg: rcState.trimAileronDeg,
                      elevatorDeg: rcState.trimElevatorDeg,
                    },
                    true
                  );
                }
              }}
            />

            {/* Bench / Target Airspeed or AoA Quick Stepper */}
            <div className="flex flex-col gap-1 text-[9px] font-mono-tabular">
              <div className="text-slate-400 text-center">AoA</div>
              <button
                onClick={() =>
                  onChangeFlightParams(
                    {
                      angleOfAttackDeg: Math.min(
                        22,
                        Number((flightParams.angleOfAttackDeg + 1).toFixed(1))
                      ),
                    },
                    true
                  )
                }
                className="px-1.5 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold cursor-pointer"
              >
                +1°
              </button>
              <div className="text-center font-bold text-cyan-300">
                {flightParams.angleOfAttackDeg.toFixed(0)}°
              </div>
              <button
                onClick={() =>
                  onChangeFlightParams(
                    {
                      angleOfAttackDeg: Math.max(
                        -5,
                        Number((flightParams.angleOfAttackDeg - 1).toFixed(1))
                      ),
                    },
                    true
                  )
                }
                className="px-1.5 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold cursor-pointer"
              >
                -1°
              </button>
            </div>
          </div>

          <div className="space-y-1.5 pt-1 border-t border-slate-800">
            <TrimBar
              label="AIL TRIM"
              value={rcState.trimAileronDeg}
              onChange={(val) => {
                onChangeRcState({ trimAileronDeg: val });
                onChangeFlightParams({ aileronDeg: val }, true);
              }}
            />
            <TrimBar
              label="ELV TRIM"
              value={rcState.trimElevatorDeg}
              onChange={(val) => {
                onChangeRcState({ trimElevatorDeg: val });
                onChangeFlightParams({ elevatorDeg: val }, true);
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

interface RcGimbalPadProps {
  xNorm: number; // -1..1
  yNorm: number; // -1..1 (+1 = top)
  topLabel: string;
  bottomLabel: string;
  leftLabel: string;
  rightLabel: string;
  springX: boolean;
  springY: boolean;
  accentColor: string;
  onMove: (nx: number, ny: number) => void;
  onRelease: () => void;
}

const RcGimbalPad: React.FC<RcGimbalPadProps> = ({
  xNorm,
  yNorm,
  topLabel,
  bottomLabel,
  leftLabel,
  rightLabel,
  accentColor,
  onMove,
  onRelease,
}) => {
  const padRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const radius = rect.width / 2 - 12;
    const nx = Math.max(-1, Math.min(1, (clientX - cx) / radius));
    const ny = Math.max(-1, Math.min(1, -(clientY - cy) / radius));
    onMove(nx, ny);
  };

  const knobLeftPct = 50 + xNorm * 38;
  const knobTopPct = 50 - yNorm * 38;

  return (
    <div
      ref={padRef}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        draggingRef.current = true;
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current) return;
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (!draggingRef.current) return;
        draggingRef.current = false;
        e.currentTarget.releasePointerCapture(e.pointerId);
        onRelease();
      }}
      onPointerCancel={() => {
        if (!draggingRef.current) return;
        draggingRef.current = false;
        onRelease();
      }}
      className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#0b1019] border-2 border-slate-600 shadow-inner cursor-crosshair touch-none shrink-0"
    >
      {/* Crosshair & Gimbal Rings */}
      <div className="absolute inset-2.5 rounded-full border border-slate-800 pointer-events-none" />
      <div className="absolute left-1/2 top-2 bottom-2 w-px bg-slate-800 -translate-x-1/2 pointer-events-none" />
      <div className="absolute top-1/2 left-2 right-2 h-px bg-slate-800 -translate-y-1/2 pointer-events-none" />

      {/* Axis Edge Labels */}
      <span className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px] font-mono-tabular text-slate-500 pointer-events-none">
        {topLabel}
      </span>
      <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[8px] font-mono-tabular text-slate-500 pointer-events-none">
        {bottomLabel}
      </span>
      <span className="absolute left-1.5 top-1/2 -translate-y-1/2 text-[8px] font-mono-tabular text-slate-500 pointer-events-none">
        {leftLabel}
      </span>
      <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[8px] font-mono-tabular text-slate-500 pointer-events-none">
        {rightLabel}
      </span>

      {/* Machined Gimbal Stick Head */}
      <div
        className="absolute w-7 h-7 -ml-3.5 -mt-3.5 rounded-full border-2 shadow-md pointer-events-none flex items-center justify-center"
        style={{
          left: `${knobLeftPct}%`,
          top: `${knobTopPct}%`,
          background: 'radial-gradient(circle at 35% 35%, #475569, #0f172a)',
          borderColor: accentColor,
        }}
      >
        <div
          className="w-2 h-2 rounded-full"
          style={{ backgroundColor: accentColor }}
        />
      </div>
    </div>
  );
};

interface TrimBarProps {
  label: string;
  value: number;
  onChange: (val: number) => void;
}

const TrimBar: React.FC<TrimBarProps> = ({ label, value, onChange }) => (
  <div className="flex items-center justify-between gap-1.5 text-[9px] font-mono-tabular">
    <span className="text-slate-400 w-14 shrink-0">{label}</span>
    <div className="flex items-center gap-1">
      <button
        onClick={() => onChange(Math.max(-10, value - 1))}
        className="w-5 h-4 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
      >
        −
      </button>
      <button
        onClick={() => onChange(0)}
        className="w-9 h-4 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
      >
        {value > 0 ? `+${value}°` : `${value}°`}
      </button>
      <button
        onClick={() => onChange(Math.min(10, value + 1))}
        className="w-5 h-4 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
      >
        +
      </button>
    </div>
  </div>
);
