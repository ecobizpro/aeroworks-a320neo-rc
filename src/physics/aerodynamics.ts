import {
  AeroResults,
  FlightParams,
  FlightPhase,
  PolarPoint,
  SpeedSweepPoint,
} from '../types/cad';

export const RC_SCALE_RATIO = 36;

export const FLIGHT_PHASE_PRESETS: Record<
  FlightPhase,
  Partial<FlightParams> & { labelEn: string; labelId: string }
> = {
  parked: {
    labelEn: 'Parked',
    labelId: 'Parkir',
    flightPhase: 'parked',
    airspeedMs: 0,
    altitudeM: 0,
    angleOfAttackDeg: 0,
    flapDeg: 0,
    slatDeg: 0,
    aileronDeg: 0,
    elevatorDeg: 0,
    rudderDeg: 0,
    noseSteerDeg: 0,
    spoilerDeg: 0,
    gearDown: true,
    throttleLeftPct: 8,
    throttleRightPct: 8,
    weatherCondition: 'clear',
    turbulenceIntensity: 0,
    gustAoADeltaDeg: 0,
    crosswindGustMs: 0,
  },
  takeoff: {
    labelEn: 'Take Off',
    labelId: 'Take Off',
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
    weatherCondition: 'clear',
    turbulenceIntensity: 0,
    gustAoADeltaDeg: 0,
    crosswindGustMs: 0,
  },
  cruise: {
    labelEn: 'Cruise',
    labelId: 'Cruise',
    flightPhase: 'cruise',
    airspeedMs: 16.5,
    altitudeM: 30,
    angleOfAttackDeg: 3.2,
    flapDeg: 0,
    slatDeg: 0,
    aileronDeg: 0,
    elevatorDeg: 0,
    rudderDeg: 0,
    noseSteerDeg: 0,
    spoilerDeg: 0,
    gearDown: false,
    throttleLeftPct: 50,
    throttleRightPct: 50,
    weatherCondition: 'clear',
    turbulenceIntensity: 0,
    gustAoADeltaDeg: 0,
    crosswindGustMs: 0,
  },
  cruise_storm: {
    labelEn: 'Cruise (Gust)',
    labelId: 'Cruise Berangin',
    flightPhase: 'cruise_storm',
    airspeedMs: 17.5,
    altitudeM: 35,
    angleOfAttackDeg: 3.5,
    flapDeg: 0,
    slatDeg: 0,
    aileronDeg: -8,
    elevatorDeg: 4,
    rudderDeg: 9,
    noseSteerDeg: 0,
    spoilerDeg: 14,
    gearDown: false,
    throttleLeftPct: 72,
    throttleRightPct: 70,
    weatherCondition: 'turbulence_storm',
    turbulenceIntensity: 0.8,
    gustAoADeltaDeg: 2.2,
    crosswindGustMs: 4.5,
  },
  landing: {
    labelEn: 'Landing',
    labelId: 'Landing',
    flightPhase: 'landing',
    airspeedMs: 10.5,
    altitudeM: 0,
    angleOfAttackDeg: 5.5,
    flapDeg: 40,
    slatDeg: 27,
    aileronDeg: 0,
    elevatorDeg: 4,
    rudderDeg: 0,
    noseSteerDeg: 0,
    spoilerDeg: 25,
    gearDown: true,
    throttleLeftPct: 24,
    throttleRightPct: 24,
    weatherCondition: 'clear',
    turbulenceIntensity: 0,
    gustAoADeltaDeg: 0,
    crosswindGustMs: 0,
  },
};

// 1:36 Scale RC Airbus A320neo · Twin 40 mm Brushless EDF reference constants
export const AIRCRAFT_CONSTANTS = {
  scaleRatio: RC_SCALE_RATIO,
  wingAreaM2: 0.0944,          // Reference wing area S (m^2) = 9.44 dm^2
  wingSpanM: 0.994,            // Wingspan b with Sharklets (m) = 994 mm
  fuselageLengthM: 1.044,      // Overall fuselage length (m) = 1,044 mm
  aspectRatio: (0.994 * 0.994) / 0.0944, // AR ≈ 10.47
  meanAeroChordM: 0.116,       // MAC (m) = 116 mm
  wingSweepRad: (25 * Math.PI) / 180, // Quarter-chord sweep 25 deg
  oswaldBase: 0.76,            // Low-Re EPO foam Oswald efficiency factor e
  zeroLiftAoADeg: -1.8,        // Supercritical airfoil zero-lift AoA
  jetInletDiameterM: 0.04,     // Dual 40 mm EDF inlet diameter (m)
  engineYArmM: 0.16,           // Engine spanwise moment arm from centerline (m)
  tailArmM: 0.494,             // Tail moment arm from CG (m)
  baseStructuralMassKg: 0.485, // EPO airframe (245g) + avionics/gear (105g) + twin 40mm EDF/ESC (135g)
  maxStaticThrustPerUnitN: 3.1,// 3.1 N (≈316 gf) per 40 mm 3S EDF unit
  maxCurrentPerUnitA: 14.0,    // Peak current per 40 mm 3S EDF at 100% throttle (A)
  gravity: 9.80665,            // m/s^2
};

export function computeISA(altitudeM: number) {
  const h = Math.max(0, Math.min(20000, altitudeM));
  const T0 = 288.15; // K
  const P0 = 101325; // Pa
  const L = 0.0065;  // K/m
  const R = 287.058; // J/(kg*K)
  const g = 9.80665;
  const gamma = 1.4;

  let tempK: number;
  let pressurePa: number;

  if (h <= 11000) {
    tempK = T0 - L * h;
    pressurePa = P0 * Math.pow(tempK / T0, g / (R * L));
  } else {
    const T11 = T0 - L * 11000;
    const P11 = P0 * Math.pow(T11 / T0, g / (R * L));
    tempK = T11;
    pressurePa = P11 * Math.exp((-g * (h - 11000)) / (R * T11));
  }

  const rhoKgM3 = pressurePa / (R * tempK);
  const speedOfSoundMs = Math.sqrt(gamma * R * tempK);
  const mu = (1.458e-6 * Math.pow(tempK, 1.5)) / (tempK + 110.4);

  return { tempK, pressurePa, rhoKgM3, speedOfSoundMs, mu };
}

function computeAeroCoefficients(params: FlightParams, mach: number) {
  const { aspectRatio, wingSweepRad, oswaldBase, zeroLiftAoADeg } =
    AIRCRAFT_CONSTANTS;

  const isStorm = params.weatherCondition === 'turbulence_storm';
  const turb = isStorm ? Math.max(0.2, params.turbulenceIntensity) : 0;
  const effectiveAoADeg =
    params.angleOfAttackDeg + (isStorm ? params.gustAoADeltaDeg : 0);

  const alphaRad = ((effectiveAoADeg - zeroLiftAoADeg) * Math.PI) / 180;
  const machClamped = Math.min(0.86, mach);
  const beta = Math.sqrt(Math.max(0.2, 1 - machClamped * machClamped));

  // Prandtl-Glauert + Helmbold finite swept wing lift curve slope
  const clAlpha =
    (2 * Math.PI * aspectRatio) /
    (2 +
      Math.sqrt(
        4 +
          aspectRatio *
            aspectRatio *
            beta *
            beta *
            (1 + Math.pow(Math.tan(wingSweepRad), 2) / (beta * beta))
      ));

  const flapFrac = params.flapDeg / 40;
  const slatFrac = params.slatDeg / 27;
  const spoilerFrac = params.spoilerDeg / 45;

  // Low-Re EPO foam stall margin (earlier stall than full-size swept wing)
  const stallAoADeg = 12.2 + 3.8 * slatFrac + 1.4 * flapFrac - 1.5 * turb;
  const clWingLinear = clAlpha * alphaRad;

  const clFlapSlat = 0.65 * flapFrac + 0.22 * slatFrac;
  const clElevator = -0.0085 * params.elevatorDeg;
  const clSpoilerDrop = -0.36 * spoilerFrac;

  let clRaw = clWingLinear + clFlapSlat + clElevator + clSpoilerDrop;

  const isStalled = effectiveAoADeg > stallAoADeg;
  if (isStalled) {
    const excess = effectiveAoADeg - stallAoADeg;
    const stallDrop = Math.min(0.62, 0.08 * excess + 0.015 * excess * excess);
    clRaw = Math.max(0.28, clRaw * (1 - stallDrop));
  }

  const clWing = clWingLinear + clSpoilerDrop;
  const cl = clRaw;

  // 1:36 RC EPO foam drag polar (CD0 ≈ 0.031 matches rcDesignCalculator scale_1_36)
  const cd0 = 0.031;
  const eEffective = Math.max(
    0.55,
    oswaldBase - 0.08 * flapFrac - 0.05 * turb
  );
  const cdInduced = (cl * cl) / (Math.PI * aspectRatio * eEffective);
  const cdFlap = 0.044 * Math.pow(flapFrac, 1.35) + 0.01 * slatFrac;
  const cdGear = params.gearDown ? 0.019 : 0;
  const cdSpoiler = 0.058 * Math.pow(spoilerFrac, 1.15);
  const cdWeather = isStorm
    ? 0.007 * turb + 0.0012 * Math.abs(params.crosswindGustMs)
    : 0;

  // Wave drag negligible at RC subsonic speeds (M < 0.12)
  const cdWave = 0;

  const cdStall = isStalled
    ? 0.038 * Math.pow(effectiveAoADeg - stallAoADeg, 1.4)
    : 0;

  const cd = cd0 + cdInduced + cdFlap + cdGear + cdSpoiler + cdWeather + cdWave + cdStall;
  const cmPitch = -0.04 - 0.018 * params.elevatorDeg - 0.004 * effectiveAoADeg;

  return {
    effectiveAoADeg,
    cl,
    clWing,
    clFlapSlat,
    clElevator,
    cd,
    cd0,
    cdInduced,
    cdFlap,
    cdGear,
    cdSpoiler,
    cdWave,
    cdWeather,
    cmPitch,
    stallAoADeg,
    isStalled,
  };
}

function computeSingleEdfUnit(
  throttlePct: number,
  airspeedMs: number,
  rhoKgM3: number,
  busVoltageV: number
) {
  const { maxStaticThrustPerUnitN, maxCurrentPerUnitA, jetInletDiameterM } =
    AIRCRAFT_CONSTANTS;
  const throttle = Math.max(0, Math.min(1, throttlePct / 100));

  // EDF brushless rotor speed (%) and kRPM (max ~48,000 RPM on 3S LiPo)
  const rpmPct = throttle > 0.01 ? 8 + 92 * Math.pow(throttle, 0.92) : 0;
  const maxRpmK = 48 * (busVoltageV / 11.1);
  const rpmK = throttle > 0.01 ? maxRpmK * (rpmPct / 100) : 0;

  // Density lapse + actuator-disk dynamic thrust decay with forward airspeed
  const densityRatio = rhoKgM3 / 1.225;
  const ramFactor = Math.max(0.2, 1 - 0.48 * (airspeedMs / 40));
  const thrustN =
    throttle > 0.01
      ? maxStaticThrustPerUnitN *
        Math.pow(throttle, 1.3) *
        densityRatio *
        ramFactor
      : 0;

  // Ducted fan actuator-disk exhaust jet velocity: V_jet = sqrt(V_0^2 + T / (rho * A_fan))
  const fanArea = Math.PI * Math.pow(jetInletDiameterM / 2, 2);
  const vHoverSq =
    thrustN > 0 ? thrustN / Math.max(1e-6, rhoKgM3 * fanArea) : 0;
  const jetVelocityMs =
    thrustN > 0
      ? Math.sqrt(airspeedMs * airspeedMs + vHoverSq)
      : airspeedMs;

  // ESC & brushless motor temperature (°C)
  const motorTempC =
    throttle > 0.01 ? 26 + 42 * Math.pow(throttle, 1.35) : 25;

  // Propulsive efficiency eta_p = 2 / (1 + V_jet / V_0), capped for 40 mm micro-EDF
  const propEff =
    thrustN > 0 && airspeedMs > 1.5
      ? Math.min(0.62, (2 * airspeedMs) / (airspeedMs + jetVelocityMs))
      : 0;

  const thrustPowerW = thrustN * airspeedMs;

  // Electrical current draw per 40 mm EDF (cubic-like load curve)
  const currentA =
    throttle > 0.01 ? 0.25 + maxCurrentPerUnitA * Math.pow(throttle, 2.05) : 0;
  const elecPowerW = currentA * busVoltageV;

  return {
    thrustN,
    n1Pct: rpmPct,
    n2Pct: rpmK,
    egtCelsius: motorTempC,
    jetVelocityMs,
    propEff,
    thrustPowerW,
    currentA,
    elecPowerKw: elecPowerW / 1000,
    fuelFlowKgS: 0,
  };
}

export function runAerodynamicSimulation(params: FlightParams): AeroResults {
  const isa = computeISA(params.altitudeM);
  const mach = params.airspeedMs / isa.speedOfSoundMs;
  const q = 0.5 * isa.rhoKgM3 * params.airspeedMs * params.airspeedMs;
  const reynoldsNumber =
    (isa.rhoKgM3 * params.airspeedMs * AIRCRAFT_CONSTANTS.meanAeroChordM) /
    isa.mu;

  const isLongPack = params.batteryPackConfig === 'lipo_3s_2200';
  const batteryMassKg = isLongPack ? 0.19 : 0.155; // 190 g vs 155 g (3S LiPo)
  const batteryCapacityAh = isLongPack ? 2.2 : 1.8;
  const batteryCapacityKwh = (batteryCapacityAh * 11.1) / 1000; // ≈ 0.020 kWh (20 Wh) or 0.0244 kWh
  const emptyMassKg = AIRCRAFT_CONSTANTS.baseStructuralMassKg; // 0.485 kg (485 g)
  const totalMassKg = emptyMassKg + batteryMassKg + params.payloadKg;
  const weightN = totalMassKg * AIRCRAFT_CONSTANTS.gravity;

  const coeffs = computeAeroCoefficients(params, mach);

  const S = AIRCRAFT_CONSTANTS.wingAreaM2;
  const liftN = q * S * coeffs.cl;
  const dragN = q * S * coeffs.cd;

  // 3S LiPo voltage under load (10.5 V empty -> 12.6 V full)
  const busVoltageV = 10.5 + (params.batterySocPct / 100) * 2.1;

  const leftEngine = computeSingleEdfUnit(
    params.throttleLeftPct,
    params.airspeedMs,
    isa.rhoKgM3,
    busVoltageV
  );
  const rightEngine = computeSingleEdfUnit(
    params.throttleRightPct,
    params.airspeedMs,
    isa.rhoKgM3,
    busVoltageV
  );

  const thrustLeftN = leftEngine.thrustN;
  const thrustRightN = rightEngine.thrustN;
  const thrustTotalN = thrustLeftN + thrustRightN;

  const netVerticalN = liftN - weightN;
  const netLongitudinalN = thrustTotalN - dragN;
  const loadFactorG = weightN > 0 ? liftN / weightN : 1;
  const gustLoadFactorDelta =
    params.weatherCondition === 'turbulence_storm'
      ? (q * S * 0.095 * params.gustAoADeltaDeg) / Math.max(0.01, weightN)
      : 0;
  const climbRateMs =
    weightN > 0 ? ((thrustTotalN - dragN) * params.airspeedMs) / weightN : 0;
  const accelMs2 = totalMassKg > 0 ? (thrustTotalN - dragN) / totalMassKg : 0;

  const b = AIRCRAFT_CONSTANTS.wingSpanM;
  const c = AIRCRAFT_CONSTANTS.meanAeroChordM;
  const clRoll =
    0.0028 * params.aileronDeg +
    (params.weatherCondition === 'turbulence_storm'
      ? 0.0012 * Math.sin(params.gustAoADeltaDeg)
      : 0);
  const rollMomentNm = q * S * b * clRoll;
  const pitchMomentNm = q * S * c * coeffs.cmPitch;
  const sideslipBeta =
    params.weatherCondition === 'turbulence_storm' && params.airspeedMs > 2
      ? params.crosswindGustMs / params.airspeedMs
      : 0;
  const cnYawRudder = -0.0019 * params.rudderDeg + 0.018 * sideslipBeta;
  const engineYawNm =
    (thrustLeftN - thrustRightN) * AIRCRAFT_CONSTANTS.engineYArmM;
  const yawMomentNm = q * S * b * cnYawRudder + engineYawNm;

  const powerRequiredKw = (dragN * params.airspeedMs) / 1000;
  const powerAvailableKw =
    (leftEngine.thrustPowerW + rightEngine.thrustPowerW) / 1000;

  // Avionics (RX, gyro/FC, 9g servos) draw ≈ 0.45 A
  const avionicsCurrentA = 0.45;
  const batteryCurrentA =
    leftEngine.currentA + rightEngine.currentA + avionicsCurrentA;
  const electricalDrawKw = (batteryCurrentA * busVoltageV) / 1000;

  // 80% safe LiPo discharge rule for endurance & range
  const usableAh = batteryCapacityAh * 0.8 * (params.batterySocPct / 100);
  const enduranceHours =
    batteryCurrentA > 0.3 ? usableAh / batteryCurrentA : 1.0;
  const enduranceMin = Math.min(45, enduranceHours * 60);
  const rangeKm = enduranceHours * params.airspeedMs * 3.6;

  const clMaxEst =
    1.22 + 0.65 * (params.flapDeg / 40) + 0.22 * (params.slatDeg / 27);
  const stallSpeedMs = Math.sqrt(
    (2 * weightN) / (isa.rhoKgM3 * S * clMaxEst)
  );

  const propEfficiency =
    (leftEngine.propEff + rightEngine.propEff) /
    ((params.throttleLeftPct > 1 ? 1 : 0) +
      (params.throttleRightPct > 1 ? 1 : 0) || 1);

  const jetVelocityMs = Math.max(
    leftEngine.jetVelocityMs,
    rightEngine.jetVelocityMs
  );

  return {
    rhoKgM3: isa.rhoKgM3,
    pressurePa: isa.pressurePa,
    tempK: isa.tempK,
    speedOfSoundMs: isa.speedOfSoundMs,
    mach,
    dynamicPressurePa: q,
    reynoldsNumber,
    emptyMassKg,
    batteryMassKg,
    totalMassKg,
    weightN,
    effectiveAoADeg: coeffs.effectiveAoADeg,
    cl: coeffs.cl,
    clWing: coeffs.clWing,
    clFlapSlat: coeffs.clFlapSlat,
    clElevator: coeffs.clElevator,
    cd: coeffs.cd,
    cd0: coeffs.cd0,
    cdInduced: coeffs.cdInduced,
    cdFlap: coeffs.cdFlap,
    cdGear: coeffs.cdGear,
    cdSpoiler: coeffs.cdSpoiler,
    cdWave: coeffs.cdWave,
    cdWeather: coeffs.cdWeather,
    cmPitch: coeffs.cmPitch,
    stallAoADeg: coeffs.stallAoADeg,
    isStalled: coeffs.isStalled,
    stallSpeedMs,
    lOverDRatio: coeffs.cd > 0 ? coeffs.cl / coeffs.cd : 0,
    liftN,
    dragN,
    thrustLeftN,
    thrustRightN,
    thrustTotalN,
    netVerticalN,
    netLongitudinalN,
    loadFactorG,
    gustLoadFactorDelta,
    climbRateMs,
    accelMs2,
    rollMomentNm,
    pitchMomentNm,
    yawMomentNm,
    powerRequiredKw,
    powerAvailableKw,
    electricalDrawKw,
    busVoltageV,
    batteryCurrentA,
    propEfficiency,
    n1PctLeft: leftEngine.n1Pct,
    n1PctRight: rightEngine.n1Pct,
    n2PctLeft: leftEngine.n2Pct,
    n2PctRight: rightEngine.n2Pct,
    egtCelsiusLeft: leftEngine.egtCelsius,
    egtCelsiusRight: rightEngine.egtCelsius,
    jetVelocityMs,
    fuelFlowKgS: 0,
    batteryCapacityKwh,
    enduranceMin,
    rangeKm,
  };
}

export function generatePolarSweep(params: FlightParams): PolarPoint[] {
  const isa = computeISA(params.altitudeM);
  const mach = params.airspeedMs / isa.speedOfSoundMs;
  const points: PolarPoint[] = [];

  for (let alpha = -6; alpha <= 20; alpha += 1) {
    const c = computeAeroCoefficients(
      { ...params, angleOfAttackDeg: alpha },
      mach
    );
    points.push({
      alphaDeg: alpha,
      cl: Number(c.cl.toFixed(4)),
      cd: Number(c.cd.toFixed(5)),
      lOverD: Number((c.cl / Math.max(0.001, c.cd)).toFixed(2)),
    });
  }
  return points;
}

export function generateSpeedSweep(params: FlightParams): SpeedSweepPoint[] {
  const isa = computeISA(params.altitudeM);
  const S = AIRCRAFT_CONSTANTS.wingAreaM2;
  const batteryMassKg =
    params.batteryPackConfig === 'lipo_3s_2200' ? 0.19 : 0.155;
  const weightN =
    (AIRCRAFT_CONSTANTS.baseStructuralMassKg +
      batteryMassKg +
      params.payloadKg) *
    AIRCRAFT_CONSTANTS.gravity;
  const busVoltageV = 10.5 + (params.batterySocPct / 100) * 2.1;

  const points: SpeedSweepPoint[] = [];
  for (let v = 6; v <= 34; v += 2) {
    const q = 0.5 * isa.rhoKgM3 * v * v;
    const clTrim = Math.min(1.85, weightN / Math.max(0.01, q * S));
    const flapFrac = params.flapDeg / 40;
    const eEff = Math.max(
      0.58,
      AIRCRAFT_CONSTANTS.oswaldBase - 0.08 * flapFrac
    );
    const cdTrim =
      0.031 +
      (clTrim * clTrim) /
        (Math.PI * AIRCRAFT_CONSTANTS.aspectRatio * eEff) +
      0.044 * Math.pow(flapFrac, 1.35) +
      (params.gearDown ? 0.019 : 0);

    const dragN = q * S * cdTrim;
    const leftE = computeSingleEdfUnit(
      params.throttleLeftPct,
      v,
      isa.rhoKgM3,
      busVoltageV
    );
    const rightE = computeSingleEdfUnit(
      params.throttleRightPct,
      v,
      isa.rhoKgM3,
      busVoltageV
    );
    const thrustAvailableN = leftE.thrustN + rightE.thrustN;

    points.push({
      speedMs: v,
      dragN,
      thrustAvailableN,
      powerRequiredKw: (dragN * v) / 1000,
      powerAvailableKw: (thrustAvailableN * v) / 1000,
    });
  }

  return points;
}
