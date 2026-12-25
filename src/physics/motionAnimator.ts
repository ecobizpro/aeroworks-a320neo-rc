import { FlightParams, ManualPartSweep } from '../types/cad';

/**
 * Computes automatic aerodynamic & Flight Controller part animations for each RC flight phase,
 * or smooth cyclic sweeps for manual part inspection.
 * All speeds & altitudes reflect 1:36 scale RC TwinJet-40 Twin 40 mm EDF.
 */
export function computeAutoFlightAnimation(
  tSec: number,
  current: FlightParams
): Partial<FlightParams> {
  const phase = current.flightPhase;

  // 1. PARKED: Pre-flight servo/surface check & nose wheel steering sweep
  if (phase === 'parked') {
    const u = (tSec % 16) / 16;
    const sweepWave = Math.sin(tSec * 1.15);
    const slowWave = 0.5 - 0.5 * Math.cos(tSec * 0.75);

    const noseSteerDeg = Math.round(Math.sin(tSec * 0.9) * 32);
    const rudderDeg = Math.round(sweepWave * 22);
    const elevatorDeg = Math.round(Math.sin(tSec * 1.35 + 0.6) * 16);
    const aileronDeg = Math.round(Math.sin(tSec * 1.25 + 1.4) * 21);
    const spoilerDeg = u > 0.45 && u < 0.85 ? Math.round(slowWave * 38) : 0;
    const flapDeg = Math.round(slowWave * 24);
    const slatDeg = Math.round((flapDeg / 40) * 27);

    return {
      airspeedMs: 0,
      altitudeM: 0,
      angleOfAttackDeg: 0,
      flapDeg,
      slatDeg,
      aileronDeg,
      elevatorDeg,
      rudderDeg,
      noseSteerDeg,
      spoilerDeg,
      gearDown: true,
      throttleLeftPct: 8,
      throttleRightPct: 8,
      weatherCondition: 'clear',
      turbulenceIntensity: 0,
      gustAoADeltaDeg: 0,
      crosswindGustMs: 0,
    };
  }

  // 2. TAKE OFF: Runway Acceleration -> Rotation (V_R ≈ 11 m/s) -> Climb & Flap Retraction
  if (phase === 'takeoff') {
    const cycle = (tSec % 14) / 14;
    const rotBlend = Math.max(0, Math.min(1, (cycle - 0.25) / 0.45));
    const smoothRot = rotBlend * rotBlend * (3 - 2 * rotBlend);

    const airspeedMs = Number((8.5 + cycle * 8.0).toFixed(1)); // 8.5 -> 16.5 m/s
    const altitudeM = Math.round(smoothRot * 20);
    const angleOfAttackDeg = Number((1.5 + smoothRot * 8.5).toFixed(1));
    const elevatorDeg = Math.round(2 + Math.sin(smoothRot * Math.PI) * 10);
    const flapDeg = Math.round(18 - Math.max(0, cycle - 0.78) * 22);
    const slatDeg = Math.round(18 - Math.max(0, cycle - 0.82) * 15);
    const aileronDeg = Math.round(Math.sin(tSec * 1.4) * 3);
    const rudderDeg = Math.round(Math.sin(tSec * 1.1) * 4);
    const noseSteerDeg = Math.round((1 - smoothRot) * Math.sin(tSec * 1.3) * 4);

    return {
      airspeedMs,
      altitudeM,
      angleOfAttackDeg,
      flapDeg,
      slatDeg,
      aileronDeg,
      elevatorDeg,
      rudderDeg,
      noseSteerDeg,
      spoilerDeg: 0,
      gearDown: true,
      throttleLeftPct: 100,
      throttleRightPct: 100,
      weatherCondition: 'clear',
      turbulenceIntensity: 0,
      gustAoADeltaDeg: 0,
      crosswindGustMs: 0,
    };
  }

  // 3. CRUISE (CLEAR): Clean wing, subtle 3-axis gyro auto-trim
  if (phase === 'cruise') {
    const aileronDeg = Number((Math.sin(tSec * 0.75) * 2.5).toFixed(1));
    const elevatorDeg = Number((Math.sin(tSec * 0.6 + 1.0) * 1.8).toFixed(1));
    const rudderDeg = Number((Math.sin(tSec * 0.55 + 2.1) * 1.4).toFixed(1));
    const angleOfAttackDeg = Number((3.2 + Math.sin(tSec * 0.5) * 0.25).toFixed(1));
    const airspeedMs = Number((16.5 + Math.sin(tSec * 0.4) * 0.5).toFixed(1));

    return {
      airspeedMs,
      altitudeM: 30,
      angleOfAttackDeg,
      flapDeg: 0,
      slatDeg: 0,
      aileronDeg,
      elevatorDeg,
      rudderDeg,
      noseSteerDeg: 0,
      spoilerDeg: 0,
      gearDown: false,
      throttleLeftPct: 50,
      throttleRightPct: 50,
      weatherCondition: 'clear',
      turbulenceIntensity: 0,
      gustAoADeltaDeg: 0,
      crosswindGustMs: 0,
    };
  }

  // 4. CRUISE GUST / WINDY TURBULENCE: RC 3-axis gyro counter-deflections
  if (phase === 'cruise_storm') {
    const gustAoADeltaDeg = Number(
      (2.4 * Math.sin(tSec * 2.1) + 1.3 * Math.cos(tSec * 3.8)).toFixed(2)
    );
    const crosswindGustMs = Number(
      (4.2 * Math.sin(tSec * 1.35) + 1.8 * Math.sin(tSec * 2.9)).toFixed(1)
    );

    const aileronDeg = Math.max(
      -24,
      Math.min(24, Math.round(-12 * Math.sin(tSec * 2.4) - 6 * Math.cos(tSec * 4.1)))
    );
    const elevatorDeg = Math.max(
      -18,
      Math.min(18, Math.round(-gustAoADeltaDeg * 2.4 + Math.sin(tSec * 1.7) * 2))
    );
    const rudderDeg = Math.max(
      -22,
      Math.min(22, Math.round(crosswindGustMs * 2.6))
    );
    const spoilerDeg = Math.max(
      0,
      Math.min(
        30,
        Math.round(
          8 + Math.max(0, gustAoADeltaDeg) * 3.2 + Math.abs(aileronDeg) * 0.3
        )
      )
    );
    const throttleSurge = Math.round(72 + Math.sin(tSec * 1.2) * 8);
    const airspeedMs = Number((17.5 + Math.sin(tSec * 1.6) * 1.4).toFixed(1));
    const angleOfAttackDeg = Number(
      (3.5 + Math.sin(tSec * 1.1) * 0.7).toFixed(1)
    );

    return {
      airspeedMs,
      altitudeM: 35,
      angleOfAttackDeg,
      flapDeg: 0,
      slatDeg: 0,
      aileronDeg,
      elevatorDeg,
      rudderDeg,
      noseSteerDeg: 0,
      spoilerDeg,
      gearDown: false,
      throttleLeftPct: Math.min(100, throttleSurge),
      throttleRightPct: Math.min(100, Math.max(55, throttleSurge - 3)),
      weatherCondition: 'turbulence_storm',
      turbulenceIntensity: 0.8,
      gustAoADeltaDeg,
      crosswindGustMs,
    };
  }

  // 5. LANDING: Final Approach -> Flare -> Touchdown & Rollout
  const cycle = (tSec % 14) / 14;
  const flareBlend = Math.max(0, Math.min(1, (cycle - 0.35) / 0.25));
  const touchdown = cycle > 0.58;
  const rolloutBlend = Math.max(0, Math.min(1, (cycle - 0.58) / 0.42));

  const airspeedMs = Number((11.5 - rolloutBlend * 6.5).toFixed(1)); // 11.5 -> 5.0 m/s
  const angleOfAttackDeg = Number(
    (touchdown ? Math.max(0.5, 6.2 - rolloutBlend * 5.7) : 4.5 + flareBlend * 2.5).toFixed(1)
  );
  const elevatorDeg = Math.round(touchdown ? 1 : 3 + flareBlend * 7);
  const aileronDeg = Math.round((1 - rolloutBlend) * Math.sin(tSec * 1.8) * 7);
  const rudderDeg = Math.round(Math.sin(tSec * 1.4) * (touchdown ? 5 : 9));
  const noseSteerDeg = Math.round(touchdown ? Math.sin(tSec * 1.3) * 6 : 0);
  const spoilerDeg = touchdown
    ? Math.round(24 + Math.min(1, rolloutBlend * 2.5) * 16)
    : 10;

  return {
    airspeedMs,
    altitudeM: touchdown ? 0 : Math.round((1 - cycle / 0.58) * 12),
    angleOfAttackDeg,
    flapDeg: 40,
    slatDeg: 27,
    aileronDeg,
    elevatorDeg,
    rudderDeg,
    noseSteerDeg,
    spoilerDeg,
    gearDown: true,
    throttleLeftPct: touchdown ? 10 : 24,
    throttleRightPct: touchdown ? 10 : 24,
    weatherCondition: 'clear',
    turbulenceIntensity: 0,
    gustAoADeltaDeg: 0,
    crosswindGustMs: 0,
  };
}

/**
 * Computes manual part sweep test motion when user triggers a manual servo demo.
 */
export function computeManualSweepAnimation(
  tSec: number,
  sweep: ManualPartSweep
): Partial<FlightParams> {
  const wave = Math.sin(tSec * 1.9);
  const uni = 0.5 - 0.5 * Math.cos(tSec * 1.6);

  switch (sweep) {
    case 'flaps_slats':
      return {
        flapDeg: Math.round(uni * 40),
        slatDeg: Math.round(uni * 27),
      };
    case 'spoilers':
      return {
        spoilerDeg: Math.round(uni * 45),
      };
    case 'ailerons':
      return {
        aileronDeg: Math.round(wave * 25),
      };
    case 'elevator':
      return {
        elevatorDeg: Math.round(wave * 20),
      };
    case 'rudder_nws':
      return {
        rudderDeg: Math.round(wave * 25),
        noseSteerDeg: Math.round(wave * 40),
      };
    case 'all_sweep':
      return {
        flapDeg: Math.round(uni * 40),
        slatDeg: Math.round(uni * 27),
        spoilerDeg: Math.round((0.5 - 0.5 * Math.cos(tSec * 1.2)) * 42),
        aileronDeg: Math.round(wave * 24),
        elevatorDeg: Math.round(Math.sin(tSec * 1.5 + 0.8) * 18),
        rudderDeg: Math.round(Math.sin(tSec * 1.35 + 1.6) * 24),
        noseSteerDeg: Math.round(Math.sin(tSec * 1.35 + 1.6) * 35),
      };
    default:
      return {};
  }
}
