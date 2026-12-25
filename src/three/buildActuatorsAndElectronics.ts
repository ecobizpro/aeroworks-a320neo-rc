import * as THREE from 'three';

export interface RcActuatorRefs {
  flapServoArmLeft: THREE.Group;
  flapServoArmRight: THREE.Group;
  aileronServoArmLeft: THREE.Group;
  aileronServoArmRight: THREE.Group;
  spoilerServoArmLeft: THREE.Group;
  spoilerServoArmRight: THREE.Group;
  elevatorServoArm: THREE.Group;
  rudderServoArm: THREE.Group;
  nwsServoArm: THREE.Group;
  noseRetractScrew: THREE.Group;
  mainRetractScrewLeft: THREE.Group;
  mainRetractScrewRight: THREE.Group;
  rxStatusLed: THREE.Mesh;
  gyroStatusLed: THREE.Mesh;
}

type RegisterMeshFn = (
  mesh: THREE.Mesh,
  componentId: string,
  colorHex: number,
  roughness?: number,
  metalness?: number,
  addEdges?: boolean,
  hasVertexColors?: boolean,
  compositeColor?: number
) => THREE.Mesh;

const COMPOSITE_ELECTRONICS = 0x22c55e; // Vivid green accent in composite view
const COMPOSITE_SERVO = 0x3b82f6; // Blue accent for servos/motorizers
const COMPOSITE_WIRE = 0xf97316; // Orange accent for wiring looms

export function buildActuatorsAndElectronics(params: {
  componentGroups: Record<string, THREE.Group>;
  registerMesh: RegisterMeshFn;
  makeMat: (
    color: number,
    roughness?: number,
    metalness?: number,
    extra?: Partial<THREE.MeshPhysicalMaterialParameters>
  ) => THREE.MeshPhysicalMaterial;
  flapLeftGroup: THREE.Group;
  flapRightGroup: THREE.Group;
  aileronLeftPivot: THREE.Group;
  aileronRightPivot: THREE.Group;
  spoilersLeftPivots: THREE.Group[];
  spoilersRightPivots: THREE.Group[];
  elevatorLeftPivot: THREE.Group;
  elevatorRightPivot: THREE.Group;
  rudderPivot: THREE.Group;
  landingGearGroup: THREE.Group;
  noseWheelSteerPivot: THREE.Group;
}): RcActuatorRefs {
  const {
    componentGroups,
    registerMesh,
    makeMat,
    flapLeftGroup,
    flapRightGroup,
    aileronLeftPivot,
    aileronRightPivot,
    spoilersLeftPivots,
    spoilersRightPivots,
    elevatorLeftPivot,
    elevatorRightPivot,
    rudderPivot,
    landingGearGroup,
    noseWheelSteerPivot,
  } = params;

  // Shared PBR Materials for realistic RC actuators & avionics
  const servoCaseMat = makeMat(0x1d4ed8, 0.34, 0.12); // Iconic translucent-blue micro servo housing
  const servoCapMat = makeMat(0x1e3a8a, 0.38, 0.18);
  const hornWhiteMat = makeMat(0xf8fafc, 0.42, 0.05); // Nylon white servo arm / control horn
  const steelRodMat = makeMat(0xcbd5e1, 0.16, 0.94); // Spring steel pushrod
  const brassMat = makeMat(0xd97706, 0.22, 0.9); // Brass screw / gear / trunnion
  const alloyMat = makeMat(0x94a3b8, 0.26, 0.86); // CNC aluminum retract frame / heatsink
  const darkMetalMat = makeMat(0x334155, 0.38, 0.78); // Micro motor can
  const pcbMat = makeMat(0x14532d, 0.48, 0.18); // Matte solder-mask green PCB
  const icMat = makeMat(0x0f172a, 0.35, 0.22); // QFN chip package
  const rxCaseMat = makeMat(0x1f2937, 0.46, 0.15); // Receiver matte enclosure
  const escWrapMat = makeMat(0x0284c7, 0.32, 0.16); // Heat-shrink blue ESC wrap
  const ubecWrapMat = makeMat(0xdc2626, 0.36, 0.12); // Heat-shrink red UBEC wrap
  const xt60Mat = makeMat(0xfacc15, 0.35, 0.08); // Amass yellow XT60 nylon body
  const wireRedMat = makeMat(0xef4444, 0.55, 0.05); // +5V / +11.1V silicone lead
  const wireBlackMat = makeMat(0x111827, 0.6, 0.05); // GND silicone lead
  const wireSignalMat = makeMat(0xf97316, 0.5, 0.05); // PWM signal orange lead
  const wirePhaseBlueMat = makeMat(0x3b82f6, 0.5, 0.08); // ESC 3-phase lead
  const velcroMat = makeMat(0x1e293b, 0.92, 0.02); // Matte Velcro battery strap
  const kaptonMat = makeMat(0xd97706, 0.25, 0.25); // Kapton insulation tape

  // Reusable small geometries
  const hornGeo = new THREE.BoxGeometry(0.11, 0.04, 0.44);
  hornGeo.translate(0, 0, -0.2); // pivot at one end
  const hubGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.07, 12);
  const screwGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.09, 8);
  const clevisGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.09, 8);

  // Helper: 5g / 9g micro servo with mounting ears, gear dome, animated horn & 3-wire stub
  const createMicroServo = (
    compId: string,
    scale = 1,
    hornOffsetY = 0
  ): { root: THREE.Group; armPivot: THREE.Group } => {
    const g = new THREE.Group();
    g.scale.setScalar(scale);

    // Main rectangular servo body
    const body = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.62), servoCaseMat),
      compId,
      0x1d4ed8,
      0.34,
      0.12,
      true,
      false,
      COMPOSITE_SERVO
    );
    g.add(body);

    // Mounting flange tabs (left/right ends)
    const tab = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.88), servoCapMat),
      compId,
      0x1e3a8a,
      0.38,
      0.18,
      false,
      false,
      COMPOSITE_SERVO
    );
    tab.position.y = 0.08;
    g.add(tab);

    // Brass mounting screws on tabs
    [-0.38, 0.38].forEach((sz) => {
      const sc = registerMesh(
        new THREE.Mesh(screwGeo, brassMat),
        compId,
        0xd97706,
        0.22,
        0.9,
        false,
        false,
        0xf59e0b
      );
      sc.position.set(0, 0.11, sz);
      g.add(sc);
    });

    // Top gear-train housing dome
    const gearDome = registerMesh(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 0.12, 14),
        servoCapMat
      ),
      compId,
      0x1e3a8a,
      0.38,
      0.18,
      false,
      false,
      COMPOSITE_SERVO
    );
    gearDome.position.set(0, 0.28, -0.15);
    g.add(gearDome);

    // Animated servo output spline + white nylon horn (arm)
    const armPivot = new THREE.Group();
    armPivot.position.set(0, 0.36, -0.15);
    g.add(armPivot);

    const hornGroup = new THREE.Group();
    hornGroup.rotation.y = hornOffsetY;
    armPivot.add(hornGroup);

    const hub = registerMesh(
      new THREE.Mesh(hubGeo, hornWhiteMat),
      compId,
      0xf8fafc,
      0.42,
      0.05,
      false,
      false,
      0xf8fafc
    );
    hornGroup.add(hub);

    const arm = registerMesh(
      new THREE.Mesh(hornGeo, hornWhiteMat),
      compId,
      0xf8fafc,
      0.42,
      0.05,
      true,
      false,
      0xf8fafc
    );
    arm.position.y = 0.02;
    hornGroup.add(arm);

    const tipPin = registerMesh(
      new THREE.Mesh(clevisGeo, brassMat),
      compId,
      0xd97706,
      0.22,
      0.9,
      false,
      false,
      0xf59e0b
    );
    tipPin.position.set(0, 0.02, -0.36);
    hornGroup.add(tipPin);

    // 3-wire PWM pigtail stub (Signal/Orange, +5V/Red, GND/Black)
    [
      { dx: -0.05, mat: wireSignalMat, col: 0xf97316 },
      { dx: 0, mat: wireRedMat, col: 0xef4444 },
      { dx: 0.05, mat: wireBlackMat, col: 0x111827 },
    ].forEach((w) => {
      const lead = registerMesh(
        new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 6), w.mat),
        compId,
        w.col,
        0.55,
        0.05,
        false,
        false,
        COMPOSITE_WIRE
      );
      lead.rotation.x = Math.PI / 2;
      lead.position.set(w.dx, -0.14, 0.48);
      g.add(lead);
    });

    return { root: g, armPivot };
  };

  // Helper: triangular nylon control horn attached to moving control surface
  const createControlHorn = (compId: string, scale = 1): THREE.Group => {
    const g = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(-0.14, 0);
    shape.lineTo(0.14, 0);
    shape.lineTo(0.03, 0.38);
    shape.lineTo(-0.04, 0.38);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      steps: 1,
      depth: 0.05,
      bevelEnabled: false,
    });
    geo.rotateY(Math.PI / 2);
    geo.translate(-0.025, 0, 0);
    const mesh = registerMesh(
      new THREE.Mesh(geo, hornWhiteMat),
      compId,
      0xf8fafc,
      0.42,
      0.05,
      true,
      false,
      0xf8fafc
    );
    g.add(mesh);

    const basePlate = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.34), hornWhiteMat),
      compId,
      0xf8fafc,
      0.42,
      0.05,
      false,
      false,
      0xf8fafc
    );
    g.add(basePlate);
    g.scale.setScalar(scale);
    return g;
  };

  // Helper: rigid straight steel pushrod connecting two local points
  const createPushrod = (
    compId: string,
    from: THREE.Vector3,
    to: THREE.Vector3,
    radius = 0.028
  ): THREE.Group => {
    const g = new THREE.Group();
    const dir = new THREE.Vector3().subVectors(to, from);
    const len = dir.length();
    const rod = registerMesh(
      new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, len, 8),
        steelRodMat
      ),
      compId,
      0xcbd5e1,
      0.16,
      0.94,
      false,
      false,
      0xe2e8f0
    );
    rod.position.copy(from).addScaledVector(dir, 0.5);
    rod.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize()
    );
    g.add(rod);

    // Brass clevis couplers at both ends
    [from, to].forEach((pt) => {
      const cap = registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(radius * 2.8, radius * 2.8, radius * 4.5), brassMat),
        compId,
        0xd97706,
        0.22,
        0.9,
        false,
        false,
        0xf59e0b
      );
      cap.position.copy(pt);
      cap.quaternion.copy(rod.quaternion);
      g.add(cap);
    });
    return g;
  };

  // Helper: Electric Retract Gear Motorizer (CNC block + worm-drive motor can + brass leadscrew)
  const createRetractMotorizer = (
    compId: string,
    scale = 1
  ): { group: THREE.Group; leadscrew: THREE.Group } => {
    const g = new THREE.Group();
    g.scale.setScalar(scale);

    // Open U-channel CNC aluminum side rails (so internal worm-drive is clearly visible!)
    [-0.19, 0.19].forEach((rx) => {
      const rail = registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.30, 0.94), alloyMat),
        compId,
        0x94a3b8,
        0.24,
        0.88,
        true,
        false,
        COMPOSITE_SERVO
      );
      rail.position.set(rx, 0, 0);
      g.add(rail);

      // Top mounting flange tab with 2 brass screw heads
      const flange = registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.94), alloyMat),
        compId,
        0x94a3b8,
        0.26,
        0.86,
        false,
        false,
        COMPOSITE_SERVO
      );
      flange.position.set(rx + (rx < 0 ? -0.09 : 0.09), 0.13, 0);
      g.add(flange);

      [-0.32, 0.32].forEach((fz) => {
        const screw = registerMesh(
          new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.06, 8), brassMat),
          compId,
          0xd97706,
          0.24,
          0.88,
          false,
          false,
          0xf59e0b
        );
        screw.position.set(rx + (rx < 0 ? -0.1 : 0.1), 0.15, fz);
        g.add(screw);
      });

      // Curved/angled cam lock groove decal strip on rail face
      const camSlot = registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.042, 0.56), icMat),
        compId,
        0x0f172a,
        0.55,
        0.25,
        false,
        false,
        0x1e293b
      );
      camSlot.position.set(rx, -0.06, -0.05);
      g.add(camSlot);
    });

    // Front thrust bearing end-block & rear gearbox bulkhead
    const frontBlock = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.30, 0.11), darkMetalMat),
      compId,
      0x334155,
      0.32,
      0.84,
      true,
      false,
      COMPOSITE_SERVO
    );
    frontBlock.position.set(0, 0, -0.46);
    g.add(frontBlock);

    const rearBulkhead = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.30, 0.11), darkMetalMat),
      compId,
      0x334155,
      0.32,
      0.84,
      true,
      false,
      COMPOSITE_SERVO
    );
    rearBulkhead.position.set(0, 0, 0.44);
    g.add(rearBulkhead);

    // Planetary reduction gearbox collar between bulkhead and brushed DC motor
    const gearbox = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.16, 16), alloyMat),
      compId,
      0x94a3b8,
      0.24,
      0.9,
      false,
      false,
      COMPOSITE_SERVO
    );
    gearbox.rotation.x = Math.PI / 2;
    gearbox.position.set(0, 0.02, 0.56);
    g.add(gearbox);

    // Brushed micro electric motor cylinder (motorizer)
    const motor = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.42, 18), darkMetalMat),
      compId,
      0x334155,
      0.34,
      0.82,
      true,
      false,
      COMPOSITE_SERVO
    );
    motor.rotation.x = Math.PI / 2;
    motor.position.set(0, 0.02, 0.84);
    g.add(motor);

    // Motor rear end-bell (copper/amber brush cap)
    const endBell = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.14, 0.1, 14), brassMat),
      compId,
      0xd97706,
      0.24,
      0.88,
      false,
      false,
      0xf59e0b
    );
    endBell.rotation.x = Math.PI / 2;
    endBell.position.set(0, 0.02, 1.08);
    g.add(endBell);

    // Threaded brass worm-drive leadscrew (grouped so all thread rings spin visibly!)
    const leadscrew = new THREE.Group();
    leadscrew.position.set(0, 0.03, -0.02);
    g.add(leadscrew);

    const screwCore = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.84, 12), brassMat),
      compId,
      0xd97706,
      0.22,
      0.9,
      false,
      false,
      0xf59e0b
    );
    screwCore.rotation.x = Math.PI / 2;
    leadscrew.add(screwCore);

    // Machined screw thread ridges along shaft so rotation reads unmistakably
    for (let i = 0; i < 11; i++) {
      const zOff = -0.35 + i * 0.07;
      const ridge = registerMesh(
        new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.011, 6, 12), brassMat),
        compId,
        0xf59e0b,
        0.2,
        0.92,
        false,
        false,
        0xf59e0b
      );
      ridge.position.z = zOff;
      ridge.rotation.y = 0.22; // helical tilt look
      leadscrew.add(ridge);
    }

    // Traveling bronze drive nut / slider block engaged on leadscrew
    const travelNut = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.18), brassMat),
      compId,
      0xd97706,
      0.25,
      0.86,
      false,
      false,
      0xf59e0b
    );
    travelNut.position.set(0, 0.01, -0.18);
    g.add(travelNut);

    // Swing trunnion cam block & 2.0 mm steel pivot pin
    const trunnionBlock = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.22), darkMetalMat),
      compId,
      0x1f2937,
      0.34,
      0.8,
      false,
      false,
      COMPOSITE_SERVO
    );
    trunnionBlock.position.set(0, -0.12, -0.2);
    g.add(trunnionBlock);

    const trunnion = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.56, 14), steelRodMat),
      compId,
      0xcbd5e1,
      0.16,
      0.94,
      false,
      false,
      0xe2e8f0
    );
    trunnion.rotation.z = Math.PI / 2;
    trunnion.position.set(0, -0.1, -0.22);
    g.add(trunnion);

    // Auto-cutoff controller PCB + IC chip + micro limit switches (UP / DOWN)
    const ctrlPcb = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.032, 0.54), pcbMat),
      compId,
      0x15803d,
      0.45,
      0.25,
      false,
      false,
      COMPOSITE_ELECTRONICS
    );
    ctrlPcb.position.set(0, 0.175, 0.24);
    g.add(ctrlPcb);

    const mcuChip = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.14), icMat),
      compId,
      0x0f172a,
      0.4,
      0.2,
      false,
      false,
      0x1e293b
    );
    mcuChip.position.set(0, 0.198, 0.28);
    g.add(mcuChip);

    // Front (UP) & Rear (DOWN) micro limit switches
    [-0.36, 0.34].forEach((sz) => {
      const sw = registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.09), icMat),
        compId,
        0x0f172a,
        0.4,
        0.3,
        false,
        false,
        0xf59e0b
      );
      sw.position.set(0.13, 0.16, sz);
      g.add(sw);
    });

    // Red/Black 2-wire DC motor power lead + Orange/Red/Black 3-pin JR control lead
    [
      { dx: -0.05, dy: 0.12, z: 1.18, mat: wireRedMat, col: 0xef4444 },
      { dx: 0.05, dy: 0.12, z: 1.18, mat: wireBlackMat, col: 0x111827 },
      { dx: -0.09, dy: 0.21, z: 0.62, mat: wireSignalMat, col: 0xf97316 },
    ].forEach((w) => {
      const lead = registerMesh(
        new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 6), w.mat),
        compId,
        w.col,
        0.55,
        0.05,
        false,
        false,
        COMPOSITE_WIRE
      );
      lead.rotation.x = Math.PI / 2;
      lead.position.set(w.dx, w.dy, w.z);
      g.add(lead);
    });

    return { group: g, leadscrew };
  };

  // ==========================================================
  // A. LANDING GEAR MOTORIZERS & NOSE WHEEL STEERING (NWS) SERVO
  // ==========================================================
  const noseRetract = createRetractMotorizer('landing_gear', 1.05);
  noseRetract.group.position.set(0, -1.24, -12.95);
  landingGearGroup.add(noseRetract.group);

  // Nose Wheel Steering (NWS) Servo + Tiller Arm & Pushrod
  const nwsServo = createMicroServo('landing_gear', 0.85);
  nwsServo.root.position.set(0.55, -1.16, -13.15);
  nwsServo.root.rotation.set(0, Math.PI, Math.PI / 2);
  landingGearGroup.add(nwsServo.root);

  const nwsHorn = createControlHorn('landing_gear', 0.72);
  nwsHorn.position.set(0.18, 0.68, 0);
  nwsHorn.rotation.z = -Math.PI / 2;
  noseWheelSteerPivot.add(nwsHorn);

  landingGearGroup.add(
    createPushrod(
      'landing_gear',
      new THREE.Vector3(0.45, -1.35, -13.1),
      new THREE.Vector3(0.24, -2.18, -13.1),
      0.024
    )
  );

  // Main Left & Right Electric Retract Motorizers
  const mainRetractL = createRetractMotorizer('landing_gear', 1.25);
  mainRetractL.group.position.set(-3.8, -0.92, 0.25);
  landingGearGroup.add(mainRetractL.group);

  const mainRetractR = createRetractMotorizer('landing_gear', 1.25);
  mainRetractR.group.position.set(3.8, -0.92, 0.25);
  landingGearGroup.add(mainRetractR.group);

  // ==========================================================
  // B. FOWLER FLAP SERVOS, TRACK RAILS, ROLLERS, HORNS & PUSHRODS (CH5)
  // ==========================================================
  const flapSparMat = makeMat(0x1f2937, 0.42, 0.35);
  const FLAP_Y_AXIS = new THREE.Vector3(0, 1, 0);

  const buildFlapDrive = (side: -1 | 1): THREE.Group => {
    const compId = side === -1 ? 'flap_left' : 'flap_right';
    const grp = componentGroups[compId];
    const flapGrp = side === -1 ? flapLeftGroup : flapRightGroup;
    const flapOrigin = new THREE.Vector3(side * 1.75, -0.75, 1.3);

    // Exact swept flap coordinate helper matching createSweptWingGeometry in buildTwinJetModel.ts
    const flapLocal = (t: number, c: number) =>
      new THREE.Vector3(
        side * t * 9.2,
        t * 0.72,
        t * 2.35 + c * THREE.MathUtils.lerp(1.05, 0.65, t)
      );
    const flapWorld = (t: number, c: number) => flapLocal(t, c).add(flapOrigin);

    // 1) Stationary Wing TE Shroud / Spar Strip parallel to flap LE
    const shroudStart = flapWorld(0, 0).add(new THREE.Vector3(0, 0.06, -0.16));
    const shroudEnd = flapWorld(1, 0).add(new THREE.Vector3(0, 0.06, -0.16));
    const shroudDir = new THREE.Vector3().subVectors(shroudEnd, shroudStart);
    const shroudStrip = registerMesh(
      new THREE.Mesh(
        new THREE.BoxGeometry(shroudDir.length(), 0.1, 0.14),
        flapSparMat
      ),
      compId,
      0x1f2937,
      0.42,
      0.35,
      true,
      false,
      0x334155
    );
    shroudStrip.position.copy(shroudStart).addScaledVector(shroudDir, 0.5);
    shroudStrip.quaternion.setFromUnitVectors(
      new THREE.Vector3(side, 0, 0),
      shroudDir.clone().normalize()
    );
    grp.add(shroudStrip);

    // 2) Moving Flap LE Reinforcing Spar Strip inside flapGroup
    const leStart = flapLocal(0, 0.04);
    const leEnd = flapLocal(1, 0.04);
    const leDir = new THREE.Vector3().subVectors(leEnd, leStart);
    const leStrip = registerMesh(
      new THREE.Mesh(
        new THREE.BoxGeometry(leDir.length(), 0.075, 0.06),
        flapSparMat
      ),
      compId,
      0x1f2937,
      0.42,
      0.35,
      false,
      false,
      0x334155
    );
    leStrip.position.copy(leStart).addScaledVector(leDir, 0.5);
    leStrip.quaternion.setFromUnitVectors(
      new THREE.Vector3(side, 0, 0),
      leDir.clone().normalize()
    );
    flapGrp.add(leStrip);

    // 3) 3 Chordwise CNC Fowler Track Rails + Slotted Roller Carriages (aligned w/ 3 fairings)
    [0.22, 0.55, 0.85].forEach((ft) => {
      const fW = flapWorld(ft, 0.12);
      const fL = flapLocal(ft, 0.12);

      // Stationary chordwise I-beam guide rail (slopes aft-down along flight Z axis)
      const railStart = fW.clone().add(new THREE.Vector3(0, -0.08, -0.78));
      const railEnd = fW.clone().add(new THREE.Vector3(0, -0.34, 0.55));
      const railDir = new THREE.Vector3().subVectors(railEnd, railStart);
      const rail = registerMesh(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 0.12, railDir.length()),
          alloyMat
        ),
        compId,
        0x94a3b8,
        0.28,
        0.84,
        true,
        false,
        COMPOSITE_SERVO
      );
      rail.position.copy(railStart).addScaledVector(railDir, 0.5);
      rail.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        railDir.clone().normalize()
      );
      grp.add(rail);

      // Forward & aft track hanger brackets anchoring rail to wing underside
      [0.18, 0.72].forEach((u) => {
        const bp = railStart.clone().lerp(railEnd, u);
        const hanger = registerMesh(
          new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.12), darkMetalMat),
          compId,
          0x334155,
          0.38,
          0.78,
          false,
          false,
          COMPOSITE_SERVO
        );
        hanger.position.copy(bp).add(new THREE.Vector3(0, 0.1, 0));
        grp.add(hanger);
      });

      // Moving Fowler carriage block + dual brass rollers attached to flapGroup
      const carriage = registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.18, 0.34), darkMetalMat),
        compId,
        0x334155,
        0.36,
        0.78,
        true,
        false,
        0x64748b
      );
      carriage.position.copy(fL).add(new THREE.Vector3(0, -0.14, 0.08));
      flapGrp.add(carriage);

      [-0.1, 0.1].forEach((rz) => {
        const roller = registerMesh(
          new THREE.Mesh(
            new THREE.CylinderGeometry(0.044, 0.044, 0.2, 10),
            brassMat
          ),
          compId,
          0xd97706,
          0.22,
          0.9,
          false,
          false,
          0xf59e0b
        );
        roller.rotation.z = Math.PI / 2;
        roller.position.copy(fL).add(new THREE.Vector3(0, -0.2, 0.08 + rz));
        flapGrp.add(roller);
      });
    });

    // 4) Low-profile Flat/Side-Mounted 5 g CH5 Micro Servo at Mid-Span (t = 0.55)
    const sScale = 0.9;
    const midT = 0.55;
    const hornLocal = flapLocal(midT, 0.28);
    const hornWorld = hornLocal.clone().add(flapOrigin);
    const hornTipWorldY = hornWorld.y - 0.045 - 0.32 * sScale; // matches inverted horn tip hole

    // Align servo horn tip pin strictly chordwise with flap horn along global Z
    const servoRootPos = new THREE.Vector3(
      hornWorld.x - side * 0.36 * sScale,
      hornTipWorldY + 0.36 * sScale,
      hornWorld.z - 0.96 - 0.15 * sScale
    );

    // CNC pocket mounting tray
    const tray = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.98), alloyMat),
      compId,
      0x94a3b8,
      0.32,
      0.78,
      true,
      false,
      COMPOSITE_SERVO
    );
    tray.position.copy(servoRootPos).add(new THREE.Vector3(0, 0.16, 0));
    grp.add(tray);

    // Side-mount clamping brackets
    [-0.34, 0.34].forEach((bz) => {
      const bracket = registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.24, 0.075), darkMetalMat),
        compId,
        0x334155,
        0.38,
        0.75,
        false,
        false,
        COMPOSITE_SERVO
      );
      bracket.position.copy(servoRootPos).add(new THREE.Vector3(0, 0.03, bz));
      grp.add(bracket);
    });

    // Flat-mounted servo basis: horn points straight DOWN (-Y) at 0° neutral,
    // swings cleanly fore-and-aft along global Z when armPivot.rotation.y turns!
    const servo = createMicroServo(compId, sScale, side * (Math.PI / 2));
    const basis = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(0, side, 0),
      new THREE.Vector3(side, 0, 0),
      new THREE.Vector3(0, 0, -1)
    );
    servo.root.quaternion.setFromRotationMatrix(basis);
    servo.root.position.copy(servoRootPos);
    grp.add(servo.root);

    // 5) Under-Flap Control Horn + Upper GFRP Backing Plate + Brass Clevis Pin
    const backingPlate = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.028, 0.3), darkMetalMat),
      compId,
      0x334155,
      0.42,
      0.28,
      false,
      false,
      0x64748b
    );
    backingPlate.position.copy(hornLocal).add(new THREE.Vector3(0, 0.055, 0));
    flapGrp.add(backingPlate);

    const flapHorn = createControlHorn(compId, sScale);
    flapHorn.position.copy(hornLocal).add(new THREE.Vector3(0, -0.045, 0));
    flapHorn.rotation.x = Math.PI;
    flapGrp.add(flapHorn);

    const clevisPin = registerMesh(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.026, 0.16, 8),
        brassMat
      ),
      compId,
      0xd97706,
      0.22,
      0.9,
      false,
      false,
      0xf59e0b
    );
    clevisPin.rotation.z = Math.PI / 2;
    clevisPin.position
      .copy(hornLocal)
      .add(new THREE.Vector3(0, -0.045 - 0.32 * sScale, 0));
    flapGrp.add(clevisPin);

    // 6) Exact-Aligned Chordwise Steel Pushrod + Dual Brass Clevis Collars
    const pushFrom = new THREE.Vector3(
      hornWorld.x,
      hornTipWorldY,
      servoRootPos.z + 0.15 * sScale
    );
    const pushTo = new THREE.Vector3(hornWorld.x, hornTipWorldY, hornWorld.z);
    grp.add(createPushrod(compId, pushFrom, pushTo, 0.026));

    [pushFrom.z + 0.09, pushTo.z - 0.09].forEach((cz) => {
      const collar = registerMesh(
        new THREE.Mesh(
          new THREE.CylinderGeometry(0.038, 0.038, 0.12, 8),
          brassMat
        ),
        compId,
        0xd97706,
        0.22,
        0.9,
        false,
        false,
        0xf59e0b
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.set(hornWorld.x, hornTipWorldY, cz);
      grp.add(collar);
    });

    // 7) Pushrod Exit Slot Guide / Grommet beneath Wing TE Shroud
    const grommet = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.16), alloyMat),
      compId,
      0x94a3b8,
      0.34,
      0.72,
      true,
      false,
      COMPOSITE_SERVO
    );
    grommet.position.set(hornWorld.x, hornTipWorldY, hornWorld.z - 0.56);
    grp.add(grommet);

    // 8) 3-Wire PWM Servo Lead routed cleanly inboard to wing root
    const leadStart = servoRootPos.clone().add(new THREE.Vector3(0, 0.04, -0.58));
    const leadEnd = new THREE.Vector3(side * 1.4, leadStart.y, leadStart.z);
    [
      { dy: 0.03, mat: wireSignalMat, col: 0xf97316 },
      { dy: 0, mat: wireRedMat, col: 0xef4444 },
      { dy: -0.03, mat: wireBlackMat, col: 0x111827 },
    ].forEach((w) => {
      const d = new THREE.Vector3().subVectors(leadEnd, leadStart);
      const wire = registerMesh(
        new THREE.Mesh(
          new THREE.CylinderGeometry(0.016, 0.016, d.length(), 6),
          w.mat
        ),
        compId,
        w.col,
        0.55,
        0.05,
        false,
        false,
        COMPOSITE_WIRE
      );
      wire.position
        .copy(leadStart)
        .addScaledVector(d, 0.5)
        .add(new THREE.Vector3(0, w.dy, 0));
      wire.quaternion.setFromUnitVectors(FLAP_Y_AXIS, d.clone().normalize());
      grp.add(wire);
    });

    return servo.armPivot;
  };

  const flapServoL = { armPivot: buildFlapDrive(-1) };
  const flapServoR = { armPivot: buildFlapDrive(1) };

  // ==========================================================
  // C. AILERON SERVOS, POCKET TRAYS, PUSHRODS, HORNS & 6 HINGES (CH1)
  // ==========================================================
  const ailSparMat = makeMat(0x1f2937, 0.42, 0.35);
  const Y_AXIS = new THREE.Vector3(0, 1, 0);

  const buildAileronDrive = (side: -1 | 1): THREE.Group => {
    const compId = side === -1 ? 'aileron_left' : 'aileron_right';
    const grp = componentGroups[compId];
    const pivot = side === -1 ? aileronLeftPivot : aileronRightPivot;
    const rotY = pivot.rotation.y;

    // Exact local-to-parent coordinate transform matching aileron pivot orientation
    const toGrp = (lx: number, ly: number, lz: number) =>
      pivot.position
        .clone()
        .add(new THREE.Vector3(lx, ly, lz).applyAxisAngle(Y_AXIS, rotY));

    // 1) Stationary Wing TE Reinforcing Spar Strip (gives hinge-gap context even in isolated part view)
    const teStrip = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(4.48, 0.1, 0.08), ailSparMat),
      compId,
      0x1f2937,
      0.42,
      0.35,
      true,
      false,
      0x334155
    );
    teStrip.position.copy(toGrp(side * 2.2, 0, -0.08));
    teStrip.rotation.y = rotY;
    grp.add(teStrip);

    // 2) Moving Aileron LE V-Bevel Reinforcing Spar Strip
    const leStrip = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.085, 0.05), ailSparMat),
      compId,
      0x1f2937,
      0.42,
      0.35,
      false,
      false,
      0x334155
    );
    leStrip.position.set(side * 2.2, 0, 0.02);
    pivot.add(leStrip);

    // 3) 3 Two-Leaf Pinned Nylon Hinges with Ø 1.0 mm Brass Pins per side
    [0.55, 2.2, 3.85].forEach((hxAbs) => {
      const hx = side * hxAbs;

      // Stationary forward leaf embedded into wing TE spar strip
      const fixedLeaf = registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.024, 0.16), hornWhiteMat),
        compId,
        0xf8fafc,
        0.42,
        0.08,
        false,
        false,
        0xe2e8f0
      );
      fixedLeaf.position.copy(toGrp(hx, 0, -0.075));
      fixedLeaf.rotation.y = rotY;
      grp.add(fixedLeaf);

      // Moving aft leaf bonded inside aileron LE
      const movingLeaf = registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.024, 0.16), hornWhiteMat),
        compId,
        0xf8fafc,
        0.42,
        0.08,
        false,
        false,
        0xe2e8f0
      );
      movingLeaf.position.set(hx, 0, 0.07);
      pivot.add(movingLeaf);

      // Center nylon knuckle barrel + protruding brass hinge pin
      const knuckle = registerMesh(
        new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.2, 10), hornWhiteMat),
        compId,
        0xf8fafc,
        0.42,
        0.08,
        false,
        false,
        0xe2e8f0
      );
      knuckle.rotation.z = Math.PI / 2;
      knuckle.position.set(hx, 0, 0);
      pivot.add(knuckle);

      const hPin = registerMesh(
        new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.28, 8), brassMat),
        compId,
        0xd97706,
        0.22,
        0.9,
        false,
        false,
        0xf59e0b
      );
      hPin.rotation.z = Math.PI / 2;
      hPin.position.set(hx, 0, 0);
      pivot.add(hPin);
    });

    // 4) Low-profile Flat/Side-Mounted 5 g CH1 Micro Servo inside Wing Bay Pocket
    const sScale = 0.85;
    const hornX = side * 1.95;
    const servoOffsetX = -side * 0.36 * sScale; // keeps servo horn tip pin strictly aligned with hornX!
    const servoCenterZ = -0.78;
    const servoCenterY = -0.02;

    // Servo pocket mounting tray frame (CNC alloy rail + cutouts)
    const trayPos = toGrp(hornX + servoOffsetX, servoCenterY + 0.14, servoCenterZ);
    const tray = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.055, 0.94), alloyMat),
      compId,
      0x94a3b8,
      0.32,
      0.78,
      true,
      false,
      COMPOSITE_SERVO
    );
    tray.position.copy(trayPos);
    tray.rotation.y = rotY;
    grp.add(tray);

    // Side-mount standoff brackets clamping servo flange ears to tray
    [-0.32, 0.32].forEach((bz) => {
      const bracket = registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.07), darkMetalMat),
        compId,
        0x334155,
        0.38,
        0.75,
        false,
        false,
        COMPOSITE_SERVO
      );
      bracket.position.copy(
        toGrp(hornX + servoOffsetX, servoCenterY + 0.02, servoCenterZ + bz)
      );
      bracket.rotation.y = rotY;
      grp.add(bracket);
    });

    // Thin vertical-profile flat-mounted servo basis:
    //   local X (thin 0.32) -> vertical ±Y
    //   local Y (output spline) -> spanwise side*X
    //   local Z (0.62 length) -> forward -Z
    //   hornOffsetY = side * Math.PI/2 points horn straight DOWN (-Y) at neutral!
    const servo = createMicroServo(compId, sScale, side * (Math.PI / 2));
    const basis = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(0, side, 0),
      new THREE.Vector3(side, 0, 0),
      new THREE.Vector3(0, 0, -1)
    );
    const rotMat = new THREE.Matrix4().makeRotationY(rotY);
    servo.root.quaternion.setFromRotationMatrix(rotMat.multiply(basis));
    servo.root.position.copy(toGrp(hornX + servoOffsetX, servoCenterY, servoCenterZ));
    grp.add(servo.root);

    // 5) Under-Surface Nylon Control Horn + Upper GFRP Backing Plate on Aileron
    const backingPlate = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.026, 0.26), darkMetalMat),
      compId,
      0x334155,
      0.42,
      0.28,
      false,
      false,
      0x64748b
    );
    backingPlate.position.set(hornX, 0.06, 0.24);
    pivot.add(backingPlate);

    const ailHorn = createControlHorn(compId, sScale);
    ailHorn.position.set(hornX, -0.055, 0.24);
    ailHorn.rotation.x = Math.PI;
    pivot.add(ailHorn);

    // Tiny brass clevis pin at horn tip hole
    const hornClevisPin = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.14, 8), brassMat),
      compId,
      0xd97706,
      0.22,
      0.9,
      false,
      false,
      0xf59e0b
    );
    hornClevisPin.rotation.z = Math.PI / 2;
    hornClevisPin.position.set(hornX, -0.326, 0.24);
    pivot.add(hornClevisPin);

    // 6) Exact-Aligned Spring-Steel Pushrod (servo horn tip -> aileron horn clevis pin)
    const servoTipLocalZ = servoCenterZ + 0.15 * sScale; // -0.6525
    const pushFrom = toGrp(hornX, -0.326, servoTipLocalZ);
    const pushTo = toGrp(hornX, -0.326, 0.24);
    grp.add(createPushrod(compId, pushFrom, pushTo, 0.024));

    // Threaded brass clevis collars on both pushrod ends
    [servoTipLocalZ + 0.08, 0.16].forEach((cz) => {
      const collar = registerMesh(
        new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.11, 8), brassMat),
        compId,
        0xd97706,
        0.22,
        0.9,
        false,
        false,
        0xf59e0b
      );
      collar.rotation.x = Math.PI / 2;
      collar.rotation.y = rotY;
      collar.position.copy(toGrp(hornX, -0.326, cz));
      grp.add(collar);
    });

    // 7) Pushrod Exit Slot Guide / Grommet beneath TE spar strip
    const grommet = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.14), alloyMat),
      compId,
      0x94a3b8,
      0.34,
      0.72,
      true,
      false,
      COMPOSITE_SERVO
    );
    grommet.position.copy(toGrp(hornX, -0.326, -0.14));
    grommet.rotation.y = rotY;
    grp.add(grommet);

    // 8) 3-Wire Servo Lead Extension routed cleanly inboard along wing bay
    const leadStart = toGrp(hornX + servoOffsetX, servoCenterY + 0.04, servoCenterZ - 0.56);
    const leadEnd = toGrp(side * 0.15, servoCenterY + 0.04, servoCenterZ - 0.56);
    [
      { dy: 0.03, mat: wireSignalMat, col: 0xf97316 },
      { dy: 0, mat: wireRedMat, col: 0xef4444 },
      { dy: -0.03, mat: wireBlackMat, col: 0x111827 },
    ].forEach((w) => {
      const d = new THREE.Vector3().subVectors(leadEnd, leadStart);
      const wire = registerMesh(
        new THREE.Mesh(
          new THREE.CylinderGeometry(0.015, 0.015, d.length(), 6),
          w.mat
        ),
        compId,
        w.col,
        0.55,
        0.05,
        false,
        false,
        COMPOSITE_WIRE
      );
      wire.position
        .copy(leadStart)
        .addScaledVector(d, 0.5)
        .add(new THREE.Vector3(0, w.dy, 0));
      wire.quaternion.setFromUnitVectors(Y_AXIS, d.clone().normalize());
      grp.add(wire);
    });

    return servo.armPivot;
  };

  const ailServoL = { armPivot: buildAileronDrive(-1) };
  const ailServoR = { armPivot: buildAileronDrive(1) };

  // ==========================================================
  // D. SPOILER / AIRBRAKE SERVOS, TORQUE SHAFTS, CRANKS & HINGES (CH6)
  // ==========================================================
  const spGroup = componentGroups['spoilers'];

  // Panel geometry helper matching buildTwinJetModel.ts lines 1073-1116
  const spPanelPos = (side: -1 | 1, t: number) =>
    new THREE.Vector3(
      side * (1.8 + t * 13.5),
      -0.58 + t * 1.15,
      -0.35 + t * 4.5
    );

  // Build left & right spoiler torque-rod drive assemblies
  const spServoRefs: { L?: THREE.Group; R?: THREE.Group } = {};

  ([-1, 1] as const).forEach((side) => {
    const rotY = side * 0.24;
    const pStart = spPanelPos(side, 0.18).add(new THREE.Vector3(0, -0.14, 0.16));
    const pEnd = spPanelPos(side, 0.72).add(new THREE.Vector3(0, -0.14, 0.16));

    // 1) Spanwise Ø 1.5 mm Steel Torque Shaft running underneath all 5 panels
    spGroup.add(createPushrod('spoilers', pStart, pEnd, 0.032));

    // 2) 4 Pillow-Block Bearing Brackets anchoring torque rod to wing spar
    [0.2, 0.36, 0.54, 0.7].forEach((bt) => {
      const bPos = spPanelPos(side, bt).add(new THREE.Vector3(0, -0.14, 0.16));
      const block = registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.18), darkMetalMat),
        'spoilers',
        0x334155,
        0.35,
        0.8,
        true,
        false,
        COMPOSITE_SERVO
      );
      block.position.copy(bPos);
      block.rotation.y = rotY;
      spGroup.add(block);

      const bush = registerMesh(
        new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.22, 10), brassMat),
        'spoilers',
        0xd97706,
        0.24,
        0.88,
        false,
        false,
        0xf59e0b
      );
      bush.rotation.z = Math.PI / 2;
      bush.rotation.y = rotY;
      bush.position.copy(bPos);
      spGroup.add(bush);
    });

    // 3) Mid-span 5 g CH6 Micro Servo + Mounting Tray + Drive Crank Link (aligned to panel #3!)
    const midT = 0.45;
    const midBase = spPanelPos(side, midT);
    const servoTray = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.84), alloyMat),
      'spoilers',
      0x64748b,
      0.42,
      0.45,
      true,
      false,
      COMPOSITE_SERVO
    );
    servoTray.position.copy(midBase.clone().add(new THREE.Vector3(0, -0.32, -0.26)));
    servoTray.rotation.y = rotY;
    spGroup.add(servoTray);

    const spServo = createMicroServo('spoilers', 0.8);
    spServo.root.position.copy(midBase.clone().add(new THREE.Vector3(0, -0.22, -0.26)));
    spServo.root.rotation.set(0, rotY, 0);
    spGroup.add(spServo.root);

    if (side === -1) spServoRefs.L = spServo.armPivot;
    else spServoRefs.R = spServo.armPivot;

    // Drive pushrod from servo horn forward to central torque-shaft crank collar
    const shaftCrankPt = midBase.clone().add(new THREE.Vector3(0, -0.14, 0.16));
    const driveCollar = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.12, 10), brassMat),
      'spoilers',
      0xd97706,
      0.22,
      0.9,
      false,
      false,
      0xf59e0b
    );
    driveCollar.rotation.z = Math.PI / 2;
    driveCollar.rotation.y = rotY;
    driveCollar.position.copy(shaftCrankPt);
    spGroup.add(driveCollar);

    spGroup.add(
      createPushrod(
        'spoilers',
        midBase.clone().add(new THREE.Vector3(0, -0.14, -0.2)),
        shaftCrankPt,
        0.024
      )
    );

    // 4) 5 Actuator Crank Arms, Mini Lift Links, Under-Panel Horns & 10 Pinned Hinges per wing
    for (let i = 0; i < 5; i++) {
      const t = 0.22 + i * 0.115;
      const pBase = spPanelPos(side, t);
      const spPivot = side === -1 ? spoilersLeftPivots[i] : spoilersRightPivots[i];

      // Stationary crank arm rising off torque shaft
      const shaftPt = pBase.clone().add(new THREE.Vector3(0, -0.14, 0.16));
      const crankArm = registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.05), brassMat),
        'spoilers',
        0xd97706,
        0.24,
        0.88,
        false,
        false,
        0xf59e0b
      );
      crankArm.position.copy(shaftPt.clone().add(new THREE.Vector3(0, 0.07, 0.04)));
      crankArm.rotation.y = rotY;
      spGroup.add(crankArm);

      // Under-panel horn & lift link directly inside each moving spoiler panel pivot
      const panelHorn = createControlHorn('spoilers', 0.42);
      panelHorn.position.set(0, -0.02, 0.26);
      panelHorn.rotation.x = Math.PI;
      spPivot.add(panelHorn);

      // Tiny vertical steel lift link pin
      const liftLink = registerMesh(
        new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8), steelRodMat),
        'spoilers',
        0xcbd5e1,
        0.16,
        0.94,
        false,
        false,
        COMPOSITE_WIRE
      );
      liftLink.position.set(0, -0.08, 0.22);
      spPivot.add(liftLink);

      // 2 Pinned Nylon Hinges with Brass Pins along leading edge of every spoiler panel
      [-0.38, 0.38].forEach((hx) => {
        const barrel = registerMesh(
          new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.18, 10), hornWhiteMat),
          'spoilers',
          0xf8fafc,
          0.42,
          0.08,
          false,
          false,
          0xe2e8f0
        );
        barrel.rotation.z = Math.PI / 2;
        barrel.position.set(hx, 0, 0.01);
        spPivot.add(barrel);

        const pin = registerMesh(
          new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 8), brassMat),
          'spoilers',
          0xd97706,
          0.22,
          0.9,
          false,
          false,
          0xf59e0b
        );
        pin.rotation.z = Math.PI / 2;
        pin.position.set(hx, 0, 0.01);
        spPivot.add(pin);
      });
    }
  });

  const spServoL = { armPivot: spServoRefs.L! };
  const spServoR = { armPivot: spServoRefs.R! };

  // ==========================================================
  // E. ELEVATOR SERVO, BOWDEN PUSHROD, U-WIRE JOINER & 6 HINGES (CH2)
  // ==========================================================
  const elvGroup = componentGroups['elevators'];
  const elvSparMat = makeMat(0x1f2937, 0.42, 0.35);

  // 1) Port-side Plywood / CFRP Servo Mounting Tray
  const elvTray = registerMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.88), alloyMat),
    'elevators',
    0x64748b,
    0.45,
    0.4,
    true,
    false,
    COMPOSITE_SERVO
  );
  elvTray.position.set(-0.48, 0.19, 13.6);
  elvGroup.add(elvTray);

  // 5 g Digital Elevator Micro Servo (CH2)
  const elvServo = createMicroServo('elevators', 0.95);
  elvServo.root.position.set(-0.48, 0.35, 13.6);
  elvServo.root.rotation.set(0, 0, Math.PI / 2);
  elvGroup.add(elvServo.root);

  // 2) Left & Right Control Horns + Backing Plates on elevator undersides
  const hornLocalL = new THREE.Vector3(-1.35, -0.04, 0.22);
  const hornLocalR = new THREE.Vector3(1.35, -0.04, 0.22);

  [
    { piv: elevatorLeftPivot, pos: hornLocalL },
    { piv: elevatorRightPivot, pos: hornLocalR },
  ].forEach(({ piv, pos }) => {
    const base = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.32), hornWhiteMat),
      'elevators',
      0xf8fafc,
      0.45,
      0.05,
      true,
      false,
      0xe2e8f0
    );
    base.position.set(pos.x, -0.055, pos.z);
    piv.add(base);

    const horn = createControlHorn('elevators', 0.86);
    horn.position.copy(pos);
    horn.rotation.x = Math.PI;
    piv.add(horn);
  });

  // Compute exact world clevis position on left horn tip
  // elevatorLeftPivot: pos(-0.7, 0.58, 16.95), rotY(-0.34)
  const elvClevisPt = new THREE.Vector3(-1.35, -0.26, 0.24)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.34)
    .add(new THREE.Vector3(-0.7, 0.58, 16.95));

  const elvClevisPin = registerMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.14, 8), brassMat),
    'elevators',
    0xd97706,
    0.24,
    0.88,
    false,
    false,
    0xf59e0b
  );
  elvClevisPin.rotation.z = Math.PI / 2;
  elvClevisPin.position.copy(elvClevisPt);
  elvGroup.add(elvClevisPin);

  // 3) Exact-aligned Carbon Pushrod + Bowden Guide Sleeve + 2 Mid-Span Clamps
  const elvServoTipPt = new THREE.Vector3(-0.76, 0.35, 13.64);
  elvGroup.add(createPushrod('elevators', elvServoTipPt, elvClevisPt, 0.028));

  const elvBowdenStart = new THREE.Vector3().lerpVectors(elvServoTipPt, elvClevisPt, 0.16);
  const elvBowdenEnd = new THREE.Vector3().lerpVectors(elvServoTipPt, elvClevisPt, 0.82);
  const elvBowdenLen = elvBowdenStart.distanceTo(elvBowdenEnd);
  const elvBowdenMid = new THREE.Vector3().addVectors(elvBowdenStart, elvBowdenEnd).multiplyScalar(0.5);
  const elvBowdenDir = new THREE.Vector3().subVectors(elvBowdenEnd, elvBowdenStart).normalize();

  const elvBowdenTube = registerMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, elvBowdenLen, 10), hornWhiteMat),
    'elevators',
    0xf1f5f9,
    0.42,
    0.05,
    false,
    false,
    COMPOSITE_WIRE
  );
  elvBowdenTube.position.copy(elvBowdenMid);
  elvBowdenTube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), elvBowdenDir);
  elvGroup.add(elvBowdenTube);

  [0.34, 0.66].forEach((f) => {
    const clampPt = new THREE.Vector3().lerpVectors(elvServoTipPt, elvClevisPt, f);
    const clamp = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.09, 12), darkMetalMat),
      'elevators',
      0x334155,
      0.35,
      0.8,
      false,
      false,
      COMPOSITE_SERVO
    );
    clamp.position.copy(clampPt);
    clamp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), elvBowdenDir);
    elvGroup.add(clamp);
  });

  // 4) True Bent 1.5 mm Steel U-Wire Joiner linking L & R Elevators across tail cone
  const uJoinPts = [
    new THREE.Vector3(-1.35, 0.58, 17.52),
    new THREE.Vector3(-1.35, 0.58, 17.02),
    new THREE.Vector3(1.35, 0.58, 17.02),
    new THREE.Vector3(1.35, 0.58, 17.52),
  ];
  const uCurve = new THREE.CatmullRomCurve3(uJoinPts, false, 'catmullrom', 0.08);
  const uWire = registerMesh(
    new THREE.Mesh(new THREE.TubeGeometry(uCurve, 28, 0.042, 8, false), steelRodMat),
    'elevators',
    0xcbd5e1,
    0.16,
    0.94,
    false,
    false,
    COMPOSITE_WIRE
  );
  elvGroup.add(uWire);

  // Brass retention collars holding the U-wire along the tail cone bulkhead
  [-0.55, 0.55].forEach((cx) => {
    const collar = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 12), brassMat),
      'elevators',
      0xd97706,
      0.24,
      0.88,
      false,
      false,
      0xf59e0b
    );
    collar.rotation.z = Math.PI / 2;
    collar.position.set(cx, 0.58, 17.02);
    elvGroup.add(collar);
  });

  // 5) 6 Scale Two-Leaf Pinned Elevator Hinges (3 per side) + H-Stab/Elevator Spar Strips
  [
    { side: -1, piv: elevatorLeftPivot, rotY: -0.34, origin: new THREE.Vector3(-0.7, 0.58, 16.95) },
    { side: 1, piv: elevatorRightPivot, rotY: 0.34, origin: new THREE.Vector3(0.7, 0.58, 16.95) },
  ].forEach(({ side, piv, rotY, origin }) => {
    // Stationary H-stab trailing-edge spar strip (reference hinge line)
    const hstabTe = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(5.05, 0.095, 0.09), elvSparMat),
      'elevators',
      0x1f2937,
      0.42,
      0.35,
      true,
      false,
      0x334155
    );
    const teCenter = new THREE.Vector3(side * 2.58, 0, -0.05)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY)
      .add(origin);
    hstabTe.position.copy(teCenter);
    hstabTe.rotation.y = rotY;
    elvGroup.add(hstabTe);

    // Moving elevator leading-edge V-bevel reinforcing strip
    const elvLe = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 5.1, 6), elvSparMat),
      'elevators',
      0x1f2937,
      0.42,
      0.35,
      false,
      false,
      0x334155
    );
    elvLe.rotation.z = Math.PI / 2;
    elvLe.position.set(side * 2.6, 0, 0.04);
    piv.add(elvLe);

    // 3 Pinned nylon leaf hinges per side (root, mid, tip)
    [0.85, 2.65, 4.45].forEach((absX) => {
      const lx = side * absX;
      // Rotating barrel + aft leaf glued into elevator
      const barrel = registerMesh(
        new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.24, 12), hornWhiteMat),
        'elevators',
        0xf8fafc,
        0.42,
        0.08,
        false,
        false,
        0xe2e8f0
      );
      barrel.rotation.z = Math.PI / 2;
      barrel.position.set(lx, 0, 0.01);
      piv.add(barrel);

      const aftLeaf = registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.032, 0.34), hornWhiteMat),
        'elevators',
        0xf8fafc,
        0.44,
        0.06,
        true,
        false,
        0xe2e8f0
      );
      aftLeaf.position.set(lx, 0, 0.19);
      piv.add(aftLeaf);

      // Fixed forward leaf anchored into H-stab trailing edge
      const fwdPos = new THREE.Vector3(lx, 0, -0.19)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY)
        .add(origin);
      const fwdLeaf = registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.032, 0.36), hornWhiteMat),
        'elevators',
        0xf8fafc,
        0.44,
        0.06,
        true,
        false,
        0xe2e8f0
      );
      fwdLeaf.position.copy(fwdPos);
      fwdLeaf.rotation.y = rotY;
      elvGroup.add(fwdLeaf);

      // Brass pivot pin
      const pin = registerMesh(
        new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.32, 10), brassMat),
        'elevators',
        0xd97706,
        0.22,
        0.9,
        false,
        false,
        0xf59e0b
      );
      pin.rotation.z = Math.PI / 2;
      pin.position.set(lx, 0, 0.01);
      piv.add(pin);
    });
  });

  // ==========================================================
  // F. RUDDER SERVO, BOWDEN PUSHROD, CLEVIS & HINGES (CH4)
  // ==========================================================
  const rudGroup = componentGroups['rudder'];

  // 1) Plywood / CFRP Servo Mounting Tray anchored inside aft tail cone
  const rudTray = registerMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.88), alloyMat),
    'rudder',
    0x64748b,
    0.45,
    0.4,
    true,
    false,
    COMPOSITE_SERVO
  );
  rudTray.position.set(0.48, 0.42, 13.9);
  rudGroup.add(rudTray);

  // 5 g Digital Rudder Micro Servo mounted vertically on starboard side
  const rudServo = createMicroServo('rudder', 0.95);
  rudServo.root.position.set(0.48, 0.58, 13.9);
  rudServo.root.rotation.set(0, 0, -Math.PI / 2);
  rudGroup.add(rudServo.root);

  // 2) Starboard Rudder Control Horn + Base Backing Plate on rudder root
  const hornBase = registerMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.36), hornWhiteMat),
    'rudder',
    0xf8fafc,
    0.45,
    0.05,
    true,
    false,
    0xe2e8f0
  );
  hornBase.position.set(0.085, 0.58, 0.25);
  rudderPivot.add(hornBase);

  const rudHorn = createControlHorn('rudder', 0.92);
  rudHorn.position.set(0.09, 0.58, 0.25);
  rudHorn.rotation.z = -Math.PI / 2;
  rudderPivot.add(rudHorn);

  // Compute exact world position of the rudder horn eyelet in rudderPivot local frame
  // rudderPivot: pos(0, 1.25, 17.65), rotX(-0.17)
  const localHornTip = new THREE.Vector3(0.32, 0.58, 0.25);
  const rudClevisPt = localHornTip
    .clone()
    .applyAxisAngle(new THREE.Vector3(1, 0, 0), -0.17)
    .add(new THREE.Vector3(0, 1.25, 17.65));

  // Brass clevis pin & steel fork clip right on the horn tip
  const rudClevisPin = registerMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 8), brassMat),
    'rudder',
    0xd97706,
    0.24,
    0.88,
    false,
    false,
    0xf59e0b
  );
  rudClevisPin.position.copy(rudClevisPt);
  rudGroup.add(rudClevisPin);

  const rudServoTipPt = new THREE.Vector3(0.76, 0.58, 13.94);

  // 3) 1.2 mm Steel Pushrod wire connecting servo horn tip -> rudder clevis
  rudGroup.add(createPushrod('rudder', rudServoTipPt, rudClevisPt, 0.026));

  // 4) Translucent Nylon Outer Bowden Guide Sleeve + 2 Mid-Span Bulkhead Clamps
  const bowdenStart = new THREE.Vector3().lerpVectors(rudServoTipPt, rudClevisPt, 0.14);
  const bowdenEnd = new THREE.Vector3().lerpVectors(rudServoTipPt, rudClevisPt, 0.84);
  const bowdenLen = bowdenStart.distanceTo(bowdenEnd);
  const bowdenMid = new THREE.Vector3().addVectors(bowdenStart, bowdenEnd).multiplyScalar(0.5);
  const bowdenDir = new THREE.Vector3().subVectors(bowdenEnd, bowdenStart).normalize();

  const bowdenTube = registerMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, bowdenLen, 10), hornWhiteMat),
    'rudder',
    0xf1f5f9,
    0.42,
    0.05,
    false,
    false,
    COMPOSITE_WIRE
  );
  bowdenTube.position.copy(bowdenMid);
  bowdenTube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), bowdenDir);
  rudGroup.add(bowdenTube);

  [0.32, 0.66].forEach((f) => {
    const clampPt = new THREE.Vector3().lerpVectors(rudServoTipPt, rudClevisPt, f);
    const clamp = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.09, 12), darkMetalMat),
      'rudder',
      0x334155,
      0.35,
      0.8,
      false,
      false,
      COMPOSITE_SERVO
    );
    clamp.position.copy(clampPt);
    clamp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), bowdenDir);
    rudGroup.add(clamp);
  });

  // 5) 4 Scale Two-Leaf Pinned Rudder Hinges (fixed fin leaf + rotating rudder leaf) & Spar Strips
  const finSparMat = makeMat(0x1f2937, 0.42, 0.35);
  const hingePivotWorld = new THREE.Vector3(0, 1.25, 17.65);

  // Stationary vertical fin trailing-edge reinforcing strip (shows exact hinge line)
  const finTeStrip = registerMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.145, 5.1, 0.08), finSparMat),
    'rudder',
    0x1f2937,
    0.42,
    0.35,
    true,
    false,
    0x334155
  );
  const finTeCenter = new THREE.Vector3(0, 2.58, -0.05)
    .applyAxisAngle(new THREE.Vector3(1, 0, 0), -0.17)
    .add(hingePivotWorld);
  finTeStrip.position.copy(finTeCenter);
  finTeStrip.rotation.x = -0.17;
  rudGroup.add(finTeStrip);

  // Moving rudder leading-edge V-bevel / reinforcing strip
  const rudLeStrip = registerMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 5.15, 6), finSparMat),
    'rudder',
    0x1f2937,
    0.42,
    0.35,
    false,
    false,
    0x334155
  );
  rudLeStrip.position.set(0, 2.6, 0.05);
  rudderPivot.add(rudLeStrip);

  // 4 pinned nylon barrel hinges at 12 / 51 / 90 / 129 mm scaled height
  [0.42, 1.85, 3.28, 4.72].forEach((hy) => {
    // Rotating barrel & aft hinge leaf embedded into rudder leading edge
    const hingeBarrel = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.24, 12), hornWhiteMat),
      'rudder',
      0xf8fafc,
      0.42,
      0.08,
      false,
      false,
      0xe2e8f0
    );
    hingeBarrel.position.set(0, hy, 0.01);
    rudderPivot.add(hingeBarrel);

    const aftLeaf = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.2, 0.36), hornWhiteMat),
      'rudder',
      0xf8fafc,
      0.44,
      0.06,
      true,
      false,
      0xe2e8f0
    );
    aftLeaf.position.set(0, hy, 0.2);
    rudderPivot.add(aftLeaf);

    // Fixed forward hinge leaf glued forward into vertical fin trailing-edge slot
    const fwdLeafPos = new THREE.Vector3(0, hy, -0.21)
      .applyAxisAngle(new THREE.Vector3(1, 0, 0), -0.17)
      .add(hingePivotWorld);
    const fwdLeaf = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.2, 0.38), hornWhiteMat),
      'rudder',
      0xf8fafc,
      0.44,
      0.06,
      true,
      false,
      0xe2e8f0
    );
    fwdLeaf.position.copy(fwdLeafPos);
    fwdLeaf.rotation.x = -0.17;
    rudGroup.add(fwdLeaf);

    // Stationary brass pivot pin running through both hinge knuckles
    const hingePin = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.34, 10), brassMat),
      'rudder',
      0xd97706,
      0.22,
      0.9,
      false,
      false,
      0xf59e0b
    );
    hingePin.position.set(0, hy, 0.01);
    rudderPivot.add(hingePin);
  });

  // ==========================================================
  // G. AVIONICS & ELECTRONICS BAY (RX 2.4 GHz, 3-Axis Gyro/FC, 5V UBEC, XT60)
  // ==========================================================
  const cockpitGrp = componentGroups['fuselage_fwd_cockpit'];

  // 1) 2.4 GHz 7-CH Receiver (RX) with pin headers & dual 90° antennas
  const rxGroup = new THREE.Group();
  rxGroup.position.set(-0.55, 0.08, -11.95);
  cockpitGrp.add(rxGroup);

  rxGroup.add(
    registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 1.45), rxCaseMat),
      'fuselage_fwd_cockpit',
      0x1f2937,
      0.46,
      0.15,
      true,
      false,
      COMPOSITE_ELECTRONICS
    )
  );
  // Gold pin header row
  const pins = registerMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 0.22), brassMat),
    'fuselage_fwd_cockpit',
    0xd97706,
    0.22,
    0.9,
    false,
    false,
    0xf59e0b
  );
  pins.position.set(0, 0.06, 0.78);
  rxGroup.add(pins);

  // Dual diversity coax antennas (90° apart)
  [
    { rotZ: 0.45, rotX: 0.15 },
    { rotZ: -0.95, rotX: -0.25 },
  ].forEach((a) => {
    const ant = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.55, 6), wireBlackMat),
      'fuselage_fwd_cockpit',
      0x111827,
      0.55,
      0.1,
      false,
      false,
      COMPOSITE_ELECTRONICS
    );
    ant.position.set(a.rotZ > 0 ? 0.32 : -0.32, 0.62, -0.35);
    ant.rotation.set(a.rotX, 0, a.rotZ);
    rxGroup.add(ant);
  });

  const rxLedMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const rxStatusLed = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), rxLedMat);
  rxStatusLed.position.set(0.28, 0.2, -0.42);
  rxGroup.add(rxStatusLed);

  // 2) 3-Axis Gyro / Flight Controller PCB
  const gyroGroup = new THREE.Group();
  gyroGroup.position.set(0.58, 0.02, -11.9);
  cockpitGrp.add(gyroGroup);

  gyroGroup.add(
    registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 1.2), pcbMat),
      'fuselage_fwd_cockpit',
      0x14532d,
      0.48,
      0.18,
      true,
      false,
      COMPOSITE_ELECTRONICS
    )
  );
  // Black QFN microcontroller chip + gold pin header
  const mcu = registerMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.38), icMat),
    'fuselage_fwd_cockpit',
    0x0f172a,
    0.35,
    0.22,
    false,
    false,
    0x1e293b
  );
  mcu.position.set(0, 0.1, 0);
  gyroGroup.add(mcu);

  const gyroPins = registerMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.16), brassMat),
    'fuselage_fwd_cockpit',
    0xd97706,
    0.22,
    0.9,
    false,
    false,
    0xf59e0b
  );
  gyroPins.position.set(0, 0.1, 0.48);
  gyroGroup.add(gyroPins);

  const gyroLedMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const gyroStatusLed = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), gyroLedMat);
  gyroStatusLed.position.set(-0.3, 0.1, -0.4);
  gyroGroup.add(gyroStatusLed);

  // 3) 5 V 3A UBEC Regulator (red heat-shrink block + copper coil)
  const ubecGroup = new THREE.Group();
  ubecGroup.position.set(0, 0.04, -10.4);
  componentGroups['fuselage_fwd_cabin'].add(ubecGroup);

  ubecGroup.add(
    registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.28, 1.15), ubecWrapMat),
      'cryo_bus',
      0xdc2626,
      0.36,
      0.12,
      true,
      false,
      COMPOSITE_ELECTRONICS
    )
  );
  const coil = registerMesh(
    new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.055, 8, 16), brassMat),
    'cryo_bus',
    0xd97706,
    0.24,
    0.9,
    false,
    false,
    0xf59e0b
  );
  coil.rotation.x = Math.PI / 2;
  coil.position.set(0, 0.16, -0.15);
  ubecGroup.add(coil);

  // 4) Yellow Amass XT60 Main Connector at Y-Harness Junction
  const xt60Group = new THREE.Group();
  xt60Group.position.set(0, -0.46, -8.35);
  componentGroups['cryo_bus'].add(xt60Group);

  xt60Group.add(
    registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.32, 0.86), xt60Mat),
      'cryo_bus',
      0xfacc15,
      0.35,
      0.08,
      true,
      false,
      0xfacc15
    )
  );
  [-0.14, 0.14].forEach((px) => {
    const bullet = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.28, 10), brassMat),
      'cryo_bus',
      0xd97706,
      0.22,
      0.9,
      false,
      false,
      0xf59e0b
    );
    bullet.rotation.x = Math.PI / 2;
    bullet.position.set(px, 0, 0.45);
    xt60Group.add(bullet);
  });

  // ==========================================================
  // H. DUAL 25 A BRUSHLESS ESCs + CAPACITORS + 3-PHASE MOTOR WIRES
  // ==========================================================
  [-1, 1].forEach((side) => {
    const engId = side === -1 ? 'engine_core_left' : 'engine_core_right';
    const escGrp = new THREE.Group();
    escGrp.position.set(side * 5.75, -0.15, -1.65);
    componentGroups[engId].add(escGrp);

    // Blue heat-shrink ESC body
    escGrp.add(
      registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 1.55), escWrapMat),
        engId,
        0x0284c7,
        0.32,
        0.16,
        true,
        false,
        COMPOSITE_ELECTRONICS
      )
    );
    // Aluminum cooling heatsink fins on top of ESC
    for (let f = -2; f <= 2; f++) {
      const fin = registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 1.1), alloyMat),
        engId,
        0x94a3b8,
        0.22,
        0.9,
        false,
        false,
        0xe2e8f0
      );
      fin.position.set(f * 0.11, 0.16, 0);
      escGrp.add(fin);
    }
    // Electrolytic filter capacitor
    const cap = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.36, 12), rxCaseMat),
      engId,
      0x1f2937,
      0.35,
      0.25,
      false,
      false,
      COMPOSITE_ELECTRONICS
    );
    cap.rotation.x = Math.PI / 2;
    cap.position.set(0.14, 0.04, 0.92);
    escGrp.add(cap);

    // 3-Phase Brushless Motor Leads (U/V/W) dropping from ESC down pylon into EDF motor
    [
      { dx: -0.14, mat: wireRedMat, col: 0xef4444 },
      { dx: 0, mat: wirePhaseBlueMat, col: 0x3b82f6 },
      { dx: 0.14, mat: wireBlackMat, col: 0x111827 },
    ].forEach((p) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 5.75 + p.dx, -0.15, -2.35),
        new THREE.Vector3(side * 5.75 + p.dx, -0.45, -2.55),
        new THREE.Vector3(side * 5.75 + p.dx, -0.82, -2.35),
        new THREE.Vector3(side * 5.75 + p.dx * 0.7, -1.06, -2.1),
      ]);
      const lead = registerMesh(
        new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.032, 6, false), p.mat),
        engId,
        p.col,
        0.5,
        0.1,
        false,
        false,
        COMPOSITE_WIRE
      );
      componentGroups[engId].add(lead);
    });
  });

  // ==========================================================
  // I. 3S LiPo STRAPS, KAPTON END & JST-XH 4-PIN BALANCE PLUG
  // ==========================================================
  const batGroup = componentGroups['battery_bay'];
  // Dual matte Velcro straps cinching the battery pack
  [-4.2, 1.4].forEach((sz) => {
    const strap = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.88, 0.65), velcroMat),
      'battery_bay',
      0x1e293b,
      0.92,
      0.02,
      false,
      false,
      0x0f172a
    );
    strap.position.set(0, -0.82, sz);
    batGroup.add(strap);
  });
  // Amber Kapton tape end + JST-XH 4-pin white balance plug
  const kapton = registerMesh(
    new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.66, 0.42), kaptonMat),
    'battery_bay',
    0xd97706,
    0.25,
    0.25,
    false,
    false,
    0xf59e0b
  );
  kapton.position.set(0, -0.82, -7.88);
  batGroup.add(kapton);

  const jstPlug = registerMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.24, 0.34), hornWhiteMat),
    'battery_bay',
    0xf8fafc,
    0.42,
    0.05,
    true,
    false,
    0xf8fafc
  );
  jstPlug.position.set(-0.62, -0.58, -8.35);
  batGroup.add(jstPlug);

  // ==========================================================
  // J. COLOR-CODED PWM SERVO WIRING LOOMS (RX/Gyro → Servos)
  // ==========================================================
  const busGroup = componentGroups['cryo_bus'];
  const addWire = (pts: THREE.Vector3[], mat: THREE.Material, col: number, r = 0.036) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const mesh = registerMesh(
      new THREE.Mesh(new THREE.TubeGeometry(curve, 18, r, 6, false), mat),
      'cryo_bus',
      col,
      0.52,
      0.08,
      false,
      false,
      COMPOSITE_WIRE
    );
    busGroup.add(mesh);
  };

  // Main spine PWM bundle from RX/Gyro back to elevator/rudder servos
  addWire(
    [
      new THREE.Vector3(-0.35, -0.02, -11.2),
      new THREE.Vector3(-0.3, -0.08, -6.5),
      new THREE.Vector3(-0.28, -0.05, 1.0),
      new THREE.Vector3(-0.35, 0.12, 8.5),
      new THREE.Vector3(-0.45, 0.32, 13.5),
    ],
    wireSignalMat,
    0xf97316,
    0.042
  );
  addWire(
    [
      new THREE.Vector3(0.35, -0.02, -11.2),
      new THREE.Vector3(0.28, -0.08, -6.5),
      new THREE.Vector3(0.28, -0.05, 1.0),
      new THREE.Vector3(0.35, 0.18, 8.5),
      new THREE.Vector3(0.45, 0.55, 13.75),
    ],
    wireRedMat,
    0xef4444,
    0.038
  );

  // Wing PWM harnesses (RX/UBEC → Flap, Spoiler, Aileron servos L & R)
  [-1, 1].forEach((side) => {
    addWire(
      [
        new THREE.Vector3(side * 0.4, -0.1, -10.3),
        new THREE.Vector3(side * 0.65, -0.25, -2.5),
        new THREE.Vector3(side * 2.2, -0.35, -1.2),
        new THREE.Vector3(side * 6.75, -0.45, 0.85),
        new THREE.Vector3(side * 13.0, -0.05, 1.3),
      ],
      wireSignalMat,
      0xf97316,
      0.032
    );
    // Main retract power wire
    addWire(
      [
        new THREE.Vector3(side * 0.25, -0.12, -10.3),
        new THREE.Vector3(side * 1.1, -0.4, -1.2),
        new THREE.Vector3(side * 3.8, -0.78, 0.55),
      ],
      wireBlackMat,
      0x111827,
      0.028
    );
  });

  // Nose retract & NWS servo lead forward from RX
  addWire(
    [
      new THREE.Vector3(0.15, -0.05, -11.35),
      new THREE.Vector3(0.32, -0.65, -12.45),
      new THREE.Vector3(0.45, -1.12, -13.0),
    ],
    wireSignalMat,
    0xf97316,
    0.028
  );

  return {
    flapServoArmLeft: flapServoL.armPivot,
    flapServoArmRight: flapServoR.armPivot,
    aileronServoArmLeft: ailServoL.armPivot,
    aileronServoArmRight: ailServoR.armPivot,
    spoilerServoArmLeft: spServoL.armPivot,
    spoilerServoArmRight: spServoR.armPivot,
    elevatorServoArm: elvServo.armPivot,
    rudderServoArm: rudServo.armPivot,
    nwsServoArm: nwsServo.armPivot,
    noseRetractScrew: noseRetract.leadscrew,
    mainRetractScrewLeft: mainRetractL.leadscrew,
    mainRetractScrewRight: mainRetractR.leadscrew,
    rxStatusLed,
    gyroStatusLed,
  };
}
