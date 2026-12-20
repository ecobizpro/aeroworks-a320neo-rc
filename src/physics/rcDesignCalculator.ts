import { computeISA } from './aerodynamics';

export type RcAirframeMaterial = 'epo_foam' | 'balsa_ply' | 'gfrp_foam' | 'cfrp_afrp';
export type RcPropulsionType = 'dual_edf' | 'dual_micro_turbine';
export type RcScalePresetId =
  | 'scale_1_36'
  | 'scale_1_18'
  | 'scale_1_12'
  | 'scale_1_10'
  | 'scale_1_6';

export interface RcDesignParams {
  // 1. Scale & Geometry
  scaleRatio: number; // e.g., 12 for 1:12
  wingspanM: number;
  wingAreaM2: number;
  fuselageLengthM: number;
  meanAeroChordM: number;
  taperRatio: number;
  wingSweepDeg: number;
  tailArmM: number;
  hStabAreaM2: number;
  vStabAreaM2: number;

  // 2. Materials & Mass Breakdown (grams)
  airframeMaterial: RcAirframeMaterial;
  airframeMassG: number;
  avionicsAndGearMassG: number;
  propulsionMassG: number;
  batteryOrFuelMassG: number;
  payloadMassG: number;

  // 3. Flight & Aerodynamic Target
  cruiseSpeedMs: number;
  maxSpeedMs: number;
  altitudeM: number;
  clMaxClean: number;
  clFlapDelta: number;
  cd0: number;
  oswaldE: number;
  flapDeflectionDeg: number;
  gearRetracted: boolean;

  // 4. Dual Propulsion & Energy System
  propulsionType: RcPropulsionType;
  fanDiameterMm: number;
  staticThrustPerUnitN: number;
  propEfficiencyPct: number;
  maxCurrentPerUnitA: number; // or fuel ml/min equivalent for turbine
  cruiseThrottlePct: number;
  lipoCellsS: number; // e.g. 6S, 8S, 12S
  batteryCapacityMah: number;
  parallelPacks: number; // 1P or 2P
  batteryCRating: number;
  turbineFuelMl: number;
  turbineFuelFlowMlMin: number;

  // 5. CG, Stability & Control Surface Servo Sizing
  cgPercentMac: number; // % MAC from leading edge
  neutralPointPercentMac: number; // % MAC
  aileronAreaCm2: number;
  elevatorAreaCm2: number;
  rudderAreaCm2: number;
  flapAreaCm2: number;
  maxSurfaceDeflectionDeg: number;
  servoSafetyFactor: number;
}

export interface RcDesignResults {
  // Geometry ratios
  aspectRatio: number;
  macCheckM: number;
  rootChordM: number;
  tipChordM: number;
  horizontalTailVolume: number;
  verticalTailVolume: number;

  // Mass & Weight
  totalMassKg: number;
  totalMassG: number;
  weightN: number;
  airframeFractionPct: number;
  energyFractionPct: number;

  // Wing Loading & Aero Performance
  wingLoadingKgM2: number;
  wingLoadingGDm2: number;
  wingCubeLoading: number;
  wclCategoryId: 'trainer' | 'sport' | 'scale_jet' | 'heavy_fast';
  rhoKgM3: number;
  reynoldsNumber: number;
  machCruise: number;
  machMax: number;
  clCruise: number;
  cdCruise: number;
  lOverDCruise: number;
  dragCruiseN: number;
  stallSpeedCleanMs: number;
  stallSpeedFlapsMs: number;
  takeoffSpeedMs: number;
  takeoffRunM: number;
  minSinkRateMs: number;

  // Propulsion & Energy
  totalStaticThrustN: number;
  totalStaticThrustKgf: number;
  thrustToWeightRatio: number;
  diskAreaTotalM2: number;
  diskLoadingNm2: number;
  jetEffluxMs: number;
  packNominalVoltageV: number;
  packMaxVoltageV: number;
  totalCapacityAh: number;
  totalEnergyWh: number;
  peakTotalCurrentA: number;
  cruiseCurrentA: number;
  batteryMaxSafeCurrentA: number;
  recommendedEscAmp: number;
  peakPowerW: number;
  cruisePowerW: number;
  flightTimeCruiseMin: number;
  flightRangeKm: number;

  // Stability & CG
  staticMarginPct: number;
  cgFromLeMm: number;
  npFromLeMm: number;
  stabilityStatus: 'unstable' | 'agile_scale' | 'stable' | 'nose_heavy';

  // Servo Torque Requirements (kg·cm)
  aileronServoTorqueKgCm: number;
  elevatorServoTorqueKgCm: number;
  rudderServoTorqueKgCm: number;
  flapServoTorqueKgCm: number;
}

export const RC_MATERIAL_META: Record<
  RcAirframeMaterial,
  { labelId: string; labelEn: string; densityFactor: number; cd0Base: number }
> = {
  epo_foam: {
    labelId: 'EPO / EPS Foam + Carbon Spar',
    labelEn: 'EPO / EPS Foam + Carbon Spar',
    densityFactor: 0.72,
    cd0Base: 0.029,
  },
  balsa_ply: {
    labelId: 'Balsa / Lite-Ply + Monokote',
    labelEn: 'Balsa / Lite-Ply + Film Cover',
    densityFactor: 0.85,
    cd0Base: 0.026,
  },
  gfrp_foam: {
    labelId: 'GFRP Fiberglass + Foam Core',
    labelEn: 'GFRP Fiberglass + Foam Core',
    densityFactor: 0.98,
    cd0Base: 0.023,
  },
  cfrp_afrp: {
    labelId: 'CFRP / AFRP Kevlar Sandwich',
    labelEn: 'CFRP / AFRP Honeycomb Sandwich',
    densityFactor: 1.0,
    cd0Base: 0.0205,
  },
};

export const RC_SCALE_PRESETS: Record<
  RcScalePresetId,
  { labelId: string; labelEn: string; params: RcDesignParams }
> = {
  scale_1_36: {
    labelId: '1:36 RC Standar (1.0 m · 650 g)',
    labelEn: '1:36 Standard RC (1.0 m · 650 g)',
    params: {
      scaleRatio: 36,
      wingspanM: 0.994,
      wingAreaM2: 0.0944,
      fuselageLengthM: 1.044,
      meanAeroChordM: 0.116,
      taperRatio: 0.28,
      wingSweepDeg: 25,
      tailArmM: 0.494,
      hStabAreaM2: 0.022,
      vStabAreaM2: 0.0153,
      airframeMaterial: 'epo_foam',
      airframeMassG: 245,
      avionicsAndGearMassG: 105,
      propulsionMassG: 135,
      batteryOrFuelMassG: 155,
      payloadMassG: 10,
      cruiseSpeedMs: 16,
      maxSpeedMs: 25,
      altitudeM: 30,
      clMaxClean: 1.22,
      clFlapDelta: 0.5,
      cd0: 0.031,
      oswaldE: 0.76,
      flapDeflectionDeg: 18,
      gearRetracted: true,
      propulsionType: 'dual_edf',
      fanDiameterMm: 40,
      staticThrustPerUnitN: 3.1,
      propEfficiencyPct: 58,
      maxCurrentPerUnitA: 18,
      cruiseThrottlePct: 50,
      lipoCellsS: 3,
      batteryCapacityMah: 1800,
      parallelPacks: 1,
      batteryCRating: 45,
      turbineFuelMl: 0,
      turbineFuelFlowMlMin: 0,
      cgPercentMac: 26,
      neutralPointPercentMac: 37,
      aileronAreaCm2: 36,
      elevatorAreaCm2: 51,
      rudderAreaCm2: 56,
      flapAreaCm2: 74,
      maxSurfaceDeflectionDeg: 25,
      servoSafetyFactor: 2.2,
    },
  },
  scale_1_18: {
    labelId: '1:18 Park EDF (2.0 m)',
    labelEn: '1:18 Sport EDF (2.0 m)',
    params: {
      scaleRatio: 18,
      wingspanM: 1.99,
      wingAreaM2: 0.378,
      fuselageLengthM: 2.09,
      meanAeroChordM: 0.233,
      taperRatio: 0.28,
      wingSweepDeg: 25,
      tailArmM: 0.99,
      hStabAreaM2: 0.088,
      vStabAreaM2: 0.062,
      airframeMaterial: 'epo_foam',
      airframeMassG: 1850,
      avionicsAndGearMassG: 520,
      propulsionMassG: 560,
      batteryOrFuelMassG: 920,
      payloadMassG: 150,
      cruiseSpeedMs: 24,
      maxSpeedMs: 38,
      altitudeM: 50,
      clMaxClean: 1.28,
      clFlapDelta: 0.55,
      cd0: 0.029,
      oswaldE: 0.78,
      flapDeflectionDeg: 18,
      gearRetracted: true,
      propulsionType: 'dual_edf',
      fanDiameterMm: 70,
      staticThrustPerUnitN: 17.5,
      propEfficiencyPct: 62,
      maxCurrentPerUnitA: 58,
      cruiseThrottlePct: 52,
      lipoCellsS: 6,
      batteryCapacityMah: 5200,
      parallelPacks: 1,
      batteryCRating: 45,
      turbineFuelMl: 0,
      turbineFuelFlowMlMin: 0,
      cgPercentMac: 27,
      neutralPointPercentMac: 37,
      aileronAreaCm2: 145,
      elevatorAreaCm2: 210,
      rudderAreaCm2: 230,
      flapAreaCm2: 310,
      maxSurfaceDeflectionDeg: 25,
      servoSafetyFactor: 2.2,
    },
  },
  scale_1_12: {
    labelId: '1:12 Scale Dual 90mm EDF (3.0 m)',
    labelEn: '1:12 Scale Dual 90mm EDF (3.0 m)',
    params: {
      scaleRatio: 12,
      wingspanM: 2.98,
      wingAreaM2: 0.85,
      fuselageLengthM: 3.13,
      meanAeroChordM: 0.349,
      taperRatio: 0.28,
      wingSweepDeg: 25,
      tailArmM: 1.48,
      hStabAreaM2: 0.198,
      vStabAreaM2: 0.138,
      airframeMaterial: 'gfrp_foam',
      airframeMassG: 4650,
      avionicsAndGearMassG: 1350,
      propulsionMassG: 1420,
      batteryOrFuelMassG: 2650,
      payloadMassG: 330,
      cruiseSpeedMs: 32,
      maxSpeedMs: 52,
      altitudeM: 80,
      clMaxClean: 1.34,
      clFlapDelta: 0.65,
      cd0: 0.0235,
      oswaldE: 0.81,
      flapDeflectionDeg: 20,
      gearRetracted: true,
      propulsionType: 'dual_edf',
      fanDiameterMm: 90,
      staticThrustPerUnitN: 41.2,
      propEfficiencyPct: 66,
      maxCurrentPerUnitA: 98,
      cruiseThrottlePct: 50,
      lipoCellsS: 8,
      batteryCapacityMah: 6500,
      parallelPacks: 2,
      batteryCRating: 45,
      turbineFuelMl: 0,
      turbineFuelFlowMlMin: 0,
      cgPercentMac: 26,
      neutralPointPercentMac: 37,
      aileronAreaCm2: 320,
      elevatorAreaCm2: 460,
      rudderAreaCm2: 510,
      flapAreaCm2: 680,
      maxSurfaceDeflectionDeg: 25,
      servoSafetyFactor: 2.2,
    },
  },
  scale_1_10: {
    labelId: '1:10 Giant Twin 120mm EDF (3.6 m)',
    labelEn: '1:10 Giant Twin 120mm EDF (3.6 m)',
    params: {
      scaleRatio: 10,
      wingspanM: 3.58,
      wingAreaM2: 1.224,
      fuselageLengthM: 3.76,
      meanAeroChordM: 0.419,
      taperRatio: 0.28,
      wingSweepDeg: 25,
      tailArmM: 1.78,
      hStabAreaM2: 0.285,
      vStabAreaM2: 0.198,
      airframeMaterial: 'cfrp_afrp',
      airframeMassG: 7400,
      avionicsAndGearMassG: 2100,
      propulsionMassG: 2450,
      batteryOrFuelMassG: 4350,
      payloadMassG: 500,
      cruiseSpeedMs: 38,
      maxSpeedMs: 64,
      altitudeM: 100,
      clMaxClean: 1.38,
      clFlapDelta: 0.72,
      cd0: 0.021,
      oswaldE: 0.82,
      flapDeflectionDeg: 20,
      gearRetracted: true,
      propulsionType: 'dual_edf',
      fanDiameterMm: 120,
      staticThrustPerUnitN: 72,
      propEfficiencyPct: 68,
      maxCurrentPerUnitA: 125,
      cruiseThrottlePct: 48,
      lipoCellsS: 12,
      batteryCapacityMah: 8000,
      parallelPacks: 2,
      batteryCRating: 40,
      turbineFuelMl: 0,
      turbineFuelFlowMlMin: 0,
      cgPercentMac: 25,
      neutralPointPercentMac: 37.5,
      aileronAreaCm2: 460,
      elevatorAreaCm2: 660,
      rudderAreaCm2: 720,
      flapAreaCm2: 960,
      maxSurfaceDeflectionDeg: 25,
      servoSafetyFactor: 2.4,
    },
  },
  scale_1_6: {
    labelId: '1:6 Twin Micro-Turbojet (6.0 m)',
    labelEn: '1:6 Twin Micro-Turbojet (6.0 m)',
    params: {
      scaleRatio: 6,
      wingspanM: 5.97,
      wingAreaM2: 3.4,
      fuselageLengthM: 6.26,
      meanAeroChordM: 0.698,
      taperRatio: 0.28,
      wingSweepDeg: 25,
      tailArmM: 2.97,
      hStabAreaM2: 0.79,
      vStabAreaM2: 0.55,
      airframeMaterial: 'cfrp_afrp',
      airframeMassG: 19500,
      avionicsAndGearMassG: 4800,
      propulsionMassG: 5600,
      batteryOrFuelMassG: 6200,
      payloadMassG: 1500,
      cruiseSpeedMs: 54,
      maxSpeedMs: 92,
      altitudeM: 150,
      clMaxClean: 1.42,
      clFlapDelta: 0.78,
      cd0: 0.0205,
      oswaldE: 0.83,
      flapDeflectionDeg: 20,
      gearRetracted: true,
      propulsionType: 'dual_micro_turbine',
      fanDiameterMm: 112,
      staticThrustPerUnitN: 160,
      propEfficiencyPct: 58,
      maxCurrentPerUnitA: 12,
      cruiseThrottlePct: 54,
      lipoCellsS: 3,
      batteryCapacityMah: 4000,
      parallelPacks: 2,
      batteryCRating: 30,
      turbineFuelMl: 6000,
      turbineFuelFlowMlMin: 420,
      cgPercentMac: 26,
      neutralPointPercentMac: 38,
      aileronAreaCm2: 1280,
      elevatorAreaCm2: 1850,
      rudderAreaCm2: 2020,
      flapAreaCm2: 2650,
      maxSurfaceDeflectionDeg: 25,
      servoSafetyFactor: 2.5,
    },
  },
};

export function runRcDesignCalculation(p: RcDesignParams): RcDesignResults {
  const isa = computeISA(p.altitudeM);
  const g = 9.80665;

  const aspectRatio = p.wingAreaM2 > 0 ? (p.wingspanM * p.wingspanM) / p.wingAreaM2 : 10;
  const macCheckM = p.wingspanM > 0 ? p.wingAreaM2 / p.wingspanM : p.meanAeroChordM;
  const avgChord = p.meanAeroChordM > 0 ? p.meanAeroChordM : macCheckM;
  const rootChordM = (2 * avgChord) / (1 + p.taperRatio);
  const tipChordM = rootChordM * p.taperRatio;

  const horizontalTailVolume =
    p.wingAreaM2 * avgChord > 0 ? (p.hStabAreaM2 * p.tailArmM) / (p.wingAreaM2 * avgChord) : 0;
  const verticalTailVolume =
    p.wingAreaM2 * p.wingspanM > 0 ? (p.vStabAreaM2 * p.tailArmM) / (p.wingAreaM2 * p.wingspanM) : 0;

  const totalMassG =
    p.airframeMassG +
    p.avionicsAndGearMassG +
    p.propulsionMassG +
    p.batteryOrFuelMassG +
    p.payloadMassG;
  const totalMassKg = totalMassG / 1000;
  const weightN = totalMassKg * g;

  const airframeFractionPct = totalMassG > 0 ? (p.airframeMassG / totalMassG) * 100 : 0;
  const energyFractionPct = totalMassG > 0 ? (p.batteryOrFuelMassG / totalMassG) * 100 : 0;

  const wingLoadingKgM2 = p.wingAreaM2 > 0 ? totalMassKg / p.wingAreaM2 : 0;
  const wingLoadingGDm2 = wingLoadingKgM2 * 10;
  const wingCubeLoading = p.wingAreaM2 > 0 ? totalMassKg / Math.pow(p.wingAreaM2, 1.5) : 0;

  const wclCategoryId: RcDesignResults['wclCategoryId'] =
    wingCubeLoading < 9
      ? 'trainer'
      : wingCubeLoading < 14
      ? 'sport'
      : wingCubeLoading < 20
      ? 'scale_jet'
      : 'heavy_fast';

  const reynoldsNumber = (isa.rhoKgM3 * p.cruiseSpeedMs * avgChord) / isa.mu;
  const machCruise = p.cruiseSpeedMs / isa.speedOfSoundMs;
  const machMax = p.maxSpeedMs / isa.speedOfSoundMs;

  const qCruise = 0.5 * isa.rhoKgM3 * p.cruiseSpeedMs * p.cruiseSpeedMs;
  const clCruise = qCruise * p.wingAreaM2 > 0 ? weightN / (qCruise * p.wingAreaM2) : 0;
  const flapFrac = p.flapDeflectionDeg / 40;
  const cdGear = p.gearRetracted ? 0 : 0.016;
  const cdFlap = 0.042 * Math.pow(flapFrac, 1.3);
  const cdInduced = (clCruise * clCruise) / (Math.PI * Math.max(1, aspectRatio) * Math.max(0.4, p.oswaldE));
  const cdCruise = p.cd0 + cdInduced + cdGear + cdFlap;
  const dragCruiseN = qCruise * p.wingAreaM2 * cdCruise;
  const lOverDCruise = cdCruise > 0 ? clCruise / cdCruise : 0;

  const clMaxFlaps = p.clMaxClean + p.clFlapDelta * flapFrac;
  const stallSpeedCleanMs = Math.sqrt((2 * weightN) / Math.max(0.01, isa.rhoKgM3 * p.wingAreaM2 * p.clMaxClean));
  const stallSpeedFlapsMs = Math.sqrt((2 * weightN) / Math.max(0.01, isa.rhoKgM3 * p.wingAreaM2 * clMaxFlaps));
  const takeoffSpeedMs = 1.15 * stallSpeedFlapsMs;

  // Dual Propulsion
  const totalStaticThrustN = 2 * p.staticThrustPerUnitN;
  const totalStaticThrustKgf = totalStaticThrustN / g;
  const thrustToWeightRatio = weightN > 0 ? totalStaticThrustN / weightN : 0;

  const muRoll = 0.035; // Smooth asphalt runway rolling friction
  const avgAccel = Math.max(0.4, (totalStaticThrustN * 0.85 - muRoll * weightN) / Math.max(0.1, totalMassKg));
  const takeoffRunM = (takeoffSpeedMs * takeoffSpeedMs) / (2 * avgAccel);

  const minSinkRateMs = lOverDCruise > 0 ? p.cruiseSpeedMs / lOverDCruise : 0;

  const singleDiskArea = Math.PI * Math.pow((p.fanDiameterMm / 1000) / 2, 2);
  const diskAreaTotalM2 = 2 * singleDiskArea;
  const diskLoadingNm2 = diskAreaTotalM2 > 0 ? totalStaticThrustN / diskAreaTotalM2 : 0;
  // Momentum disk efflux V_jet ≈ sqrt(2 * T / (rho * A))
  const jetEffluxMs =
    diskAreaTotalM2 > 0
      ? Math.sqrt((2 * totalStaticThrustN) / (isa.rhoKgM3 * diskAreaTotalM2))
      : 0;

  const packNominalVoltageV = p.lipoCellsS * 3.7;
  const packMaxVoltageV = p.lipoCellsS * 4.2;
  const totalCapacityAh = (p.batteryCapacityMah * p.parallelPacks) / 1000;
  const totalEnergyWh = packNominalVoltageV * totalCapacityAh;

  const peakTotalCurrentA = 2 * p.maxCurrentPerUnitA;
  const throttleFactor = Math.pow(Math.max(0.1, p.cruiseThrottlePct / 100), 1.35);
  const cruiseCurrentA = peakTotalCurrentA * throttleFactor;
  const batteryMaxSafeCurrentA = totalCapacityAh * p.batteryCRating;
  const recommendedEscAmp = Math.ceil((p.maxCurrentPerUnitA * 1.25) / 10) * 10;

  const peakPowerW = packNominalVoltageV * peakTotalCurrentA;
  const cruisePowerW = packNominalVoltageV * cruiseCurrentA;

  let flightTimeCruiseMin = 0;
  if (p.propulsionType === 'dual_edf') {
    const usableAh = totalCapacityAh * 0.8; // 80% safe LiPo DoD
    flightTimeCruiseMin = cruiseCurrentA > 0.5 ? (usableAh / cruiseCurrentA) * 60 : 0;
  } else {
    const usableFuelMl = p.turbineFuelMl * 0.85;
    const cruiseFuelFlow = Math.max(10, p.turbineFuelFlowMlMin * (p.cruiseThrottlePct / 100));
    flightTimeCruiseMin = usableFuelMl / cruiseFuelFlow;
  }
  const flightRangeKm = (flightTimeCruiseMin / 60) * p.cruiseSpeedMs * 3.6;

  // CG & Stability
  const staticMarginPct = p.neutralPointPercentMac - p.cgPercentMac;
  const cgFromLeMm = (p.cgPercentMac / 100) * avgChord * 1000;
  const npFromLeMm = (p.neutralPointPercentMac / 100) * avgChord * 1000;
  const stabilityStatus: RcDesignResults['stabilityStatus'] =
    staticMarginPct < 3
      ? 'unstable'
      : staticMarginPct <= 12
      ? 'agile_scale'
      : staticMarginPct <= 18
      ? 'stable'
      : 'nose_heavy';

  // Control Surface Servo Torque Formula (kg·cm):
  // τ ≈ 8.5e-6 * c_cm * L_cm * V_ms^2 * sin(δ) * SF  (with A = c * L => geometric estimate c ≈ sqrt(A * 0.22), L ≈ A / c)
  const calcServoTorque = (areaCm2: number) => {
    const chordCm = Math.sqrt(Math.max(1, areaCm2) * 0.22);
    const spanCm = Math.max(1, areaCm2) / chordCm;
    const sinDefl = Math.sin((p.maxSurfaceDeflectionDeg * Math.PI) / 180);
    // Standard dynamic pressure torque equation converted to kg·cm
    const rawKgCm =
      0.0000085 *
      chordCm *
      chordCm *
      spanCm *
      (p.maxSpeedMs * p.maxSpeedMs) *
      sinDefl *
      p.servoSafetyFactor;
    return Math.max(0.8, rawKgCm);
  };

  return {
    aspectRatio,
    macCheckM,
    rootChordM,
    tipChordM,
    horizontalTailVolume,
    verticalTailVolume,
    totalMassKg,
    totalMassG,
    weightN,
    airframeFractionPct,
    energyFractionPct,
    wingLoadingKgM2,
    wingLoadingGDm2,
    wingCubeLoading,
    wclCategoryId,
    rhoKgM3: isa.rhoKgM3,
    reynoldsNumber,
    machCruise,
    machMax,
    clCruise,
    cdCruise,
    lOverDCruise,
    dragCruiseN,
    stallSpeedCleanMs,
    stallSpeedFlapsMs,
    takeoffSpeedMs,
    takeoffRunM,
    minSinkRateMs,
    totalStaticThrustN,
    totalStaticThrustKgf,
    thrustToWeightRatio,
    diskAreaTotalM2,
    diskLoadingNm2,
    jetEffluxMs,
    packNominalVoltageV,
    packMaxVoltageV,
    totalCapacityAh,
    totalEnergyWh,
    peakTotalCurrentA,
    cruiseCurrentA,
    batteryMaxSafeCurrentA,
    recommendedEscAmp,
    peakPowerW,
    cruisePowerW,
    flightTimeCruiseMin,
    flightRangeKm,
    staticMarginPct,
    cgFromLeMm,
    npFromLeMm,
    stabilityStatus,
    aileronServoTorqueKgCm: calcServoTorque(p.aileronAreaCm2),
    elevatorServoTorqueKgCm: calcServoTorque(p.elevatorAreaCm2),
    rudderServoTorqueKgCm: calcServoTorque(p.rudderAreaCm2),
    flapServoTorqueKgCm: calcServoTorque(p.flapAreaCm2 * 1.15),
  };
}
