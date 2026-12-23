export type Language = 'id' | 'en';

export type TopTab =
  | 'cad'
  | 'rc'
  | 'design_calc'
  | 'drawing'
  | 'cfd'
  | 'aerodynamics'
  | 'propulsion'
  | 'polars'
  | 'hmi'
  | 'wiring';

export type RightTab =
  | 'geometry'
  | 'aero'
  | 'cfd'
  | 'controls'
  | 'propulsion'
  | 'hmi'
  | 'wiring';

export interface RcTransmitterState {
  armed: boolean;
  stickHoldMode: boolean; // false = Spring Center (real RC), true = Hold deflection for CAD inspection
  physicsFlightLink: boolean; // true = Throttle/Elevator dynamically drive airspeed, AoA, and altitude
  dualRatePct: 50 | 75 | 100; // D/R sensitivity scaling (50%, 75%, 100%)
  trimAileronDeg: number;
  trimElevatorDeg: number;
  trimRudderDeg: number;
  keyboardControlEnabled: boolean;
}

export type RenderMode = 'shaded_edges' | 'shaded' | 'wireframe' | 'xray';

export type CutawayMode = 'off' | 'cutaway' | 'closed';

export type CfdContourMode =
  | 'cad_metallic'
  | 'composite'
  | 'velocity'
  | 'pressure'
  | 'lift_dist';

export type CompositeType = 'AFRP' | 'CFRP' | 'GFRP' | 'METALLIC';

export type CameraPreset = 'iso' | 'front' | 'side' | 'top' | 'wing_prop' | 'nose_gear';

export type ComponentCategory =
  | 'airframe'
  | 'wings'
  | 'empennage'
  | 'propulsion'
  | 'undercarriage';

export interface CadComponentSpec {
  id: string;
  partCode: string;
  sectionCode: string;
  compositeType: CompositeType;
  category: ComponentCategory;
  nameEn: string;
  nameId: string;
  descEn: string;
  descId: string;
  materialEn: string;
  materialId: string;
  massKg: number;
  densityKgM3: number;
  dimensions: string;
  explodeVec: [number, number, number];
}

export type FlightPhase =
  | 'parked'
  | 'takeoff'
  | 'cruise'
  | 'cruise_storm'
  | 'landing';

export type MotionControlMode = 'auto' | 'manual';

export type WeatherCondition = 'clear' | 'turbulence_storm';

export type ManualPartSweep =
  | 'none'
  | 'all_sweep'
  | 'flaps_slats'
  | 'spoilers'
  | 'ailerons'
  | 'elevator'
  | 'rudder_nws';

export interface FlightParams {
  flightPhase: FlightPhase;  // Active operational phase
  airspeedMs: number;        // True Airspeed (m/s), 0 (Parkir) to 35 m/s (RC 1:36)
  altitudeM: number;         // Altitude AGL (m), 0 to 150 m (VLOS RC)
  angleOfAttackDeg: number;  // AoA alpha (deg), -5 to +22
  flapDeg: number;           // Trailing edge Fowler flaps (0 to 40 deg)
  slatDeg: number;           // Leading edge slats (0 to 27 deg)
  aileronDeg: number;        // Differential aileron (-25 to +25 deg, + = roll right)
  elevatorDeg: number;       // Elevator (-20 to +20 deg, + = nose up / trailing up)
  rudderDeg: number;         // Rudder (-25 to +25 deg, + = yaw right)
  noseSteerDeg: number;      // Nose Wheel Steering (-45 to +45 deg, + = steer right)
  spoilerDeg: number;        // Flight/ground spoilers (0 to 45 deg)
  gearDown: boolean;         // Retractable landing gear extended
  throttleLeftPct: number;   // Left Wing 40mm EDF (0 to 100%)
  throttleRightPct: number;  // Right Wing 40mm EDF (0 to 100%)
  batterySocPct: number;     // 3S LiPo State of Charge (5 to 100%)
  payloadKg: number;         // Optional FPV cam / telemetry pod (0 to 0.15 kg)
  batteryPackConfig: 'lipo_3s_1800' | 'lipo_3s_2200';
  weatherCondition: WeatherCondition;
  turbulenceIntensity: number; // 0.0 to 1.0
  gustAoADeltaDeg: number;     // Vertical updraft/downdraft AoA perturbation (deg)
  crosswindGustMs: number;     // Lateral crosswind gust (m/s)
}

export interface AeroResults {
  // ISA Atmosphere
  rhoKgM3: number;
  pressurePa: number;
  tempK: number;
  speedOfSoundMs: number;
  mach: number;
  dynamicPressurePa: number;
  reynoldsNumber: number;

  // Mass & Weight
  emptyMassKg: number;
  batteryMassKg: number;
  totalMassKg: number;
  weightN: number;

  // Aerodynamic Coefficients
  effectiveAoADeg: number;
  cl: number;
  clWing: number;
  clFlapSlat: number;
  clElevator: number;
  cd: number;
  cd0: number;
  cdInduced: number;
  cdFlap: number;
  cdGear: number;
  cdSpoiler: number;
  cdWave: number;
  cdWeather: number;
  cmPitch: number;
  stallAoADeg: number;
  isStalled: boolean;
  stallSpeedMs: number;
  lOverDRatio: number;

  // Primary 4 Aerodynamic Forces (Newtons)
  liftN: number;
  dragN: number;
  thrustLeftN: number;
  thrustRightN: number;
  thrustTotalN: number;

  // Net Force Equilibrium & Flight Performance
  netVerticalN: number;       // L - W
  netLongitudinalN: number;   // T - D
  loadFactorG: number;        // L / W
  gustLoadFactorDelta: number;
  climbRateMs: number;        // (T - D)*V / W
  accelMs2: number;           // (T - D) / m
  rollMomentNm: number;
  pitchMomentNm: number;
  yawMomentNm: number;

  // Twin 40mm Brushless EDF Propulsion Telemetry (Left & Right Wings)
  powerRequiredKw: number;    // Aerodynamic drag power required (kW; multiply by 1000 for W)
  powerAvailableKw: number;   // Propulsive thrust power available (kW)
  electricalDrawKw: number;   // Total 3S LiPo electrical draw (kW)
  busVoltageV: number;        // 3S LiPo bus voltage under load (10.5 - 12.6 V)
  batteryCurrentA: number;    // Total 3S LiPo current (A)
  propEfficiency: number;
  n1PctLeft: number;          // Left EDF RPM (%)
  n1PctRight: number;         // Right EDF RPM (%)
  n2PctLeft: number;          // Left EDF RPM (kRPM)
  n2PctRight: number;         // Right EDF RPM (kRPM)
  egtCelsiusLeft: number;     // Left ESC / motor temp (°C)
  egtCelsiusRight: number;    // Right ESC / motor temp (°C)
  jetVelocityMs: number;      // EDF exhaust efflux velocity (m/s)
  fuelFlowKgS: number;        // Reserved (0 for electric EDF)
  batteryCapacityKwh: number; // Pack energy (kWh; multiply by 1000 for Wh)
  enduranceMin: number;
  rangeKm: number;
}

export interface PolarPoint {
  alphaDeg: number;
  cl: number;
  cd: number;
  lOverD: number;
}

export interface SpeedSweepPoint {
  speedMs: number;
  dragN: number;
  thrustAvailableN: number;
  powerRequiredKw: number;
  powerAvailableKw: number;
}
