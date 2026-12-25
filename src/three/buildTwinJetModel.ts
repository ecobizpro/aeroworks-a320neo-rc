import * as THREE from 'three';
import { CAD_COMPONENTS } from '../data/components';
import {
  buildActuatorsAndElectronics,
  RcActuatorRefs,
} from './buildActuatorsAndElectronics';
import {
  CfdContourMode,
  CompositeType,
  CutawayMode,
  RenderMode,
} from '../types/cad';

export interface TwinJetAssemblyRefs {
  root: THREE.Group;
  componentGroups: Record<string, THREE.Group>;
  basePositions: Record<string, THREE.Vector3>;
  // Articulated pivots & dynamic sub-parts
  flapLeftGroup: THREE.Group;
  flapRightGroup: THREE.Group;
  slatsGroup: THREE.Group;
  aileronLeftPivot: THREE.Group;
  aileronRightPivot: THREE.Group;
  spoilersLeftPivots: THREE.Group[];
  spoilersRightPivots: THREE.Group[];
  elevatorLeftPivot: THREE.Group;
  elevatorRightPivot: THREE.Group;
  rudderPivot: THREE.Group;
  fanRotorLeft: THREE.Group;
  fanRotorRight: THREE.Group;
  jetGlowLeft: THREE.Mesh;
  jetGlowRight: THREE.Mesh;
  landingGearGroup: THREE.Group;
  noseWheelSteerPivot: THREE.Group;
  wheelSpinGroups: THREE.Group[];
  fuselageUpperShells: THREE.Mesh[];
  nacelleLeftUpper: THREE.Mesh;
  nacelleRightUpper: THREE.Mesh;
  edgeLines: THREE.LineSegments[];
  allMeshes: {
    mesh: THREE.Mesh;
    componentId: string;
    baseColor: number;
    compositeColor?: number;
    baseRoughness: number;
    baseMetalness: number;
    hasVertexColors?: boolean;
  }[];
  wireframeOverlays: THREE.LineSegments[];
  actuatorRefs: RcActuatorRefs;
}

const COMP_COLOR_MAP: Record<CompositeType, number> = {
  AFRP: 0xfacc15, // Yellow - Aramid Fiber
  CFRP: 0xec4899, // Magenta/Pink - Carbon Fiber
  GFRP: 0x06b6d4, // Cyan/Blue - Glass Fiber
  METALLIC: 0xe2e8f0, // Satin Metallic Alloy
};

// Helper: create swept airfoil prism geometry along span
function createSweptWingGeometry(options: {
  rootChord: number;
  tipChord: number;
  span: number;
  sweepBack: number;
  dihedralY: number;
  thicknessRoot: number;
  thicknessTip: number;
  side: 1 | -1; // 1 = right (+X), -1 = left (-X)
  segmentsSpan?: number;
  segmentsChord?: number;
  invertCamber?: boolean;
}): THREE.BufferGeometry {
  const {
    rootChord,
    tipChord,
    span,
    sweepBack,
    dihedralY,
    thicknessRoot,
    thicknessTip,
    side,
    segmentsSpan = 12,
    segmentsChord = 22,
    invertCamber = false,
  } = options;

  const profileCount = segmentsChord * 2;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segmentsSpan; i++) {
    const tSpan = i / segmentsSpan;
    const x = side * tSpan * span;
    const chord = THREE.MathUtils.lerp(rootChord, tipChord, tSpan);
    const thickness = THREE.MathUtils.lerp(thicknessRoot, thicknessTip, tSpan);
    const leZ = tSpan * sweepBack;
    const baseY = tSpan * dihedralY;

    for (let j = 0; j < profileCount; j++) {
      const isTop = j < segmentsChord;
      const frac = isTop
        ? j / (segmentsChord - 1)
        : 1 - (j - segmentsChord) / (segmentsChord - 1);

      const xc = 0.5 * (1 - Math.cos(frac * Math.PI));
      const yt =
        5 *
        thickness *
        (0.2969 * Math.sqrt(xc) -
          0.126 * xc -
          0.3516 * xc * xc +
          0.2843 * xc * xc * xc -
          0.1015 * xc * xc * xc * xc);

      const camberSign = invertCamber ? -1 : 1;
      const yc = camberSign * 0.022 * Math.sin(Math.PI * xc) * chord;

      const y = baseY + yc + (isTop ? yt : -yt * 0.72) * chord;
      const z = leZ + xc * chord;

      positions.push(x, y, z);
      uvs.push(tSpan, xc);
    }
  }

  for (let i = 0; i < segmentsSpan; i++) {
    for (let j = 0; j < profileCount; j++) {
      const nextJ = (j + 1) % profileCount;
      const a = i * profileCount + j;
      const b = (i + 1) * profileCount + j;
      const c = (i + 1) * profileCount + nextJ;
      const d = i * profileCount + nextJ;

      if (side === 1) {
        indices.push(a, b, d);
        indices.push(b, c, d);
      } else {
        indices.push(a, d, b);
        indices.push(b, d, c);
      }
    }
  }

  const addCap = (ringStart: number, flip: boolean) => {
    const centerIdx = positions.length / 3;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let j = 0; j < profileCount; j++) {
      cx += positions[(ringStart + j) * 3];
      cy += positions[(ringStart + j) * 3 + 1];
      cz += positions[(ringStart + j) * 3 + 2];
    }
    positions.push(cx / profileCount, cy / profileCount, cz / profileCount);
    uvs.push(0.5, 0.5);
    for (let j = 0; j < profileCount; j++) {
      const nextJ = (j + 1) % profileCount;
      if (flip) {
        indices.push(centerIdx, ringStart + nextJ, ringStart + j);
      } else {
        indices.push(centerIdx, ringStart + j, ringStart + nextJ);
      }
    }
  };

  addCap(0, side === 1);
  addCap(segmentsSpan * profileCount, side !== 1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Helper: create a wide-chord swept titanium turbojet intake fan blade
function createFanBladeGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.04, 0.22);
  shape.bezierCurveTo(-0.12, 0.48, -0.14, 0.72, -0.05, 0.96);
  shape.lineTo(0.08, 0.96);
  shape.bezierCurveTo(0.11, 0.68, 0.08, 0.42, 0.04, 0.22);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    steps: 1,
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.012);
  geo.computeVertexNormals();
  return geo;
}

export function buildTwinJetCadAssembly(): TwinJetAssemblyRefs {
  const root = new THREE.Group();
  root.name = 'TwinJet40_TurboJet_SLDASM';

  const componentGroups: Record<string, THREE.Group> = {};
  const basePositions: Record<string, THREE.Vector3> = {};
  const edgeLines: THREE.LineSegments[] = [];
  const wireframeOverlays: THREE.LineSegments[] = [];
  const allMeshes: TwinJetAssemblyRefs['allMeshes'] = [];
  const specById = new Map(CAD_COMPONENTS.map((c) => [c.id, c]));

  for (const spec of CAD_COMPONENTS) {
    const g = new THREE.Group();
    g.name = spec.id;
    g.userData.componentId = spec.id;
    componentGroups[spec.id] = g;
    basePositions[spec.id] = new THREE.Vector3(0, 0, 0);
    root.add(g);
  }

  const registerMesh = (
    mesh: THREE.Mesh,
    componentId: string,
    colorHex: number,
    roughness = 0.38,
    metalness = 0.35,
    addEdges = true,
    hasVertexColors = false,
    compositeColor?: number
  ) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.componentId = componentId;
    mesh.layers.enable(1); // Raycasting layer
    allMeshes.push({
      mesh,
      componentId,
      baseColor: colorHex,
      compositeColor,
      baseRoughness: roughness,
      baseMetalness: metalness,
      hasVertexColors,
    });

    if (addEdges) {
      const edges = new THREE.EdgesGeometry(mesh.geometry, 26);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x1e293b,
        transparent: true,
        opacity: 0.42,
      });
      const line = new THREE.LineSegments(edges, lineMat);
      line.raycast = () => {};
      mesh.add(line);
      edgeLines.push(line);
    }

    const wfGeo = new THREE.WireframeGeometry(mesh.geometry);
    const wfMat = new THREE.LineBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.35,
    });
    const wfLine = new THREE.LineSegments(wfGeo, wfMat);
    wfLine.visible = false;
    wfLine.raycast = () => {};
    mesh.add(wfLine);
    wireframeOverlays.push(wfLine);

    return mesh;
  };

  const makeMat = (
    color: number,
    roughness = 0.35,
    metalness = 0.35,
    extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}
  ) =>
    new THREE.MeshPhysicalMaterial({
      color,
      roughness,
      metalness,
      clearcoat: metalness < 0.5 ? 0.35 : 0.1,
      clearcoatRoughness: 0.25,
      ...extra,
    });

  // ==========================================================
  // 1. SEGMENTED FUSELAGE BARRELS (Sec 11/12, 13/14, 15, 16/17, 18/19),
  //    BELLY FAIRINGS, RADOME & VENTRAL BATTERY BAY
  // ==========================================================
  const fuselageUpperShells: THREE.Mesh[] = [];

  const applyFuselageLiveryColors = (geo: THREE.BufferGeometry) => {
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const waveZ = 10.4 + y * 1.45;
      if (z < waveZ - 0.45) {
        if (y < -1.18 && z > -10.5 && z < 8.0) {
          c.setHex(0xdbe4ee); // Light silver ventral belly
        } else {
          c.setHex(0xf8fafc); // Crisp satin white
        }
      } else if (z < waveZ + 0.55) {
        c.setHex(0x38bdf8); // Bright cyan wave ribbon
      } else if (z < waveZ + 2.55) {
        c.setHex(0x0ea5e9); // Signature sky-blue aft fuselage
      } else {
        c.setHex(0x0284c7); // Deep ocean-blue tail cone
      }
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  };

  const frameMat = makeMat(0x64748b, 0.45, 0.72);
  const floorMat = makeMat(0x475569, 0.65, 0.3);
  const winGeo = new THREE.BoxGeometry(0.05, 0.34, 0.24);
  const winMat = makeMat(0x0f172a, 0.08, 0.2, { clearcoat: 0.9 });
  const doorGeo = new THREE.BoxGeometry(0.04, 1.48, 0.68);
  const cabinDoorMat = makeMat(0x94a3b8, 0.36, 0.35);

  const addRingFrames = (
    compId: string,
    parent: THREE.Group,
    zValues: number[],
    compositeCol = COMP_COLOR_MAP.CFRP
  ) => {
    for (const z of zValues) {
      const rad = z > 7.5 ? Math.max(0.45, 1.88 - (z - 7.5) * 0.145) : z < -11.4 ? Math.max(0.9, 1.9 - (-11.4 - z) * 0.2) : 1.9;
      const ringGeo = new THREE.TorusGeometry(rad, 0.045, 8, 28);
      const ring = registerMesh(
        new THREE.Mesh(ringGeo, frameMat),
        compId,
        0x64748b,
        0.45,
        0.72,
        false,
        false,
        compositeCol
      );
      ring.position.z = z;
      parent.add(ring);
    }
  };

  // --- SEC 11/12: FORWARD COCKPIT, FLOOR PANELS & NOSE BAY (z = -16.4 to -11.0) ---
  const fwdCockpitGrp = componentGroups['fuselage_fwd_cockpit'];
  const sec11Points = [
    new THREE.Vector2(0.01, -16.4),
    new THREE.Vector2(0.95, -15.8),
    new THREE.Vector2(1.42, -14.7),
    new THREE.Vector2(1.86, -13.2),
    new THREE.Vector2(1.98, -11.4),
    new THREE.Vector2(1.98, -11.0),
  ];
  const sec11Geo = new THREE.LatheGeometry(sec11Points, 36, 0, Math.PI * 2);
  sec11Geo.rotateX(Math.PI / 2);
  applyFuselageLiveryColors(sec11Geo);
  fwdCockpitGrp.add(
    registerMesh(
      new THREE.Mesh(sec11Geo, makeMat(0xffffff, 0.28, 0.22, { vertexColors: true })),
      'fuselage_fwd_cockpit',
      0xf8fafc,
      0.28,
      0.22,
      true,
      true,
      COMP_COLOR_MAP.METALLIC
    )
  );

  // Sec 11/12 Cockpit Floor Panels (CFRP Magenta in composite view)
  const cockpitFloor = registerMesh(
    new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.08, 4.4), floorMat),
    'fuselage_fwd_cockpit',
    0x475569,
    0.65,
    0.3,
    false,
    false,
    COMP_COLOR_MAP.CFRP
  );
  cockpitFloor.position.set(0, -0.18, -13.3);
  fwdCockpitGrp.add(cockpitFloor);
  addRingFrames('fuselage_fwd_cockpit', fwdCockpitGrp, [-14.2, -12.6, -11.05]);

  // Cockpit 6-pane wrapped windshield glass & center mullion
  const windshieldGeo = new THREE.CylinderGeometry(
    1.56,
    1.82,
    1.38,
    20,
    1,
    false,
    Math.PI * 0.62,
    Math.PI * 0.76
  );
  windshieldGeo.rotateX(Math.PI / 2);
  const windshieldMesh = registerMesh(
    new THREE.Mesh(windshieldGeo, makeMat(0x0f172a, 0.06, 0.18, { clearcoat: 1.0 })),
    'fuselage_fwd_cockpit',
    0x0f172a,
    0.06,
    0.18,
    false,
    false,
    0x1e293b
  );
  windshieldMesh.position.set(0, 0.44, -14.18);
  windshieldMesh.scale.set(0.95, 0.56, 1);
  fwdCockpitGrp.add(windshieldMesh);

  const mullionMesh = registerMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 1.35), makeMat(0xf8fafc, 0.25, 0.2)),
    'fuselage_fwd_cockpit',
    0xf8fafc,
    0.25,
    0.2,
    false,
    false,
    COMP_COLOR_MAP.METALLIC
  );
  mullionMesh.position.set(0, 0.84, -14.22);
  mullionMesh.rotation.x = 0.22;
  fwdCockpitGrp.add(mullionMesh);

  // L1 / R1 Forward Doors
  [-1, 1].forEach((side) => {
    const door = registerMesh(
      new THREE.Mesh(doorGeo, cabinDoorMat),
      'fuselage_fwd_cockpit',
      0x94a3b8,
      0.36,
      0.35,
      false,
      false,
      COMP_COLOR_MAP.METALLIC
    );
    door.position.set(side * 1.94, 0.12, -12.1);
    door.rotation.z = side * -0.08;
    fwdCockpitGrp.add(door);
  });

  // Helper to build a modular fuselage cabin barrel with Cutaway Hatch, Floor Panels & Windows
  const buildCabinBarrelSection = (cfg: {
    id: string;
    points: THREE.Vector2[];
    zStart: number;
    zEnd: number;
    floorWidth: number;
    ringZs: number[];
    windowZs: number[];
    doorZs?: number[];
    extraInnerParts?: (grp: THREE.Group) => void;
  }) => {
    const grp = componentGroups[cfg.id];
    const lowerGeo = new THREE.LatheGeometry(
      cfg.points,
      40,
      Math.PI * 1.58,
      Math.PI * 1.44
    );
    lowerGeo.rotateX(Math.PI / 2);
    applyFuselageLiveryColors(lowerGeo);
    grp.add(
      registerMesh(
        new THREE.Mesh(lowerGeo, makeMat(0xffffff, 0.28, 0.22, { vertexColors: true })),
        cfg.id,
        0xf8fafc,
        0.28,
        0.22,
        true,
        true,
        COMP_COLOR_MAP.METALLIC
      )
    );

    const upperGeo = new THREE.LatheGeometry(
      cfg.points,
      40,
      Math.PI * 1.02,
      Math.PI * 0.56
    );
    upperGeo.rotateX(Math.PI / 2);
    applyFuselageLiveryColors(upperGeo);
    const upperShell = registerMesh(
      new THREE.Mesh(upperGeo, makeMat(0xffffff, 0.26, 0.2, { vertexColors: true })),
      cfg.id,
      0xf8fafc,
      0.26,
      0.2,
      true,
      true,
      COMP_COLOR_MAP.METALLIC
    );
    grp.add(upperShell);
    fuselageUpperShells.push(upperShell);

    // CFRP Floor Panels
    const zLen = cfg.zEnd - cfg.zStart - 0.1;
    const zMid = (cfg.zStart + cfg.zEnd) / 2;
    const fl = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(cfg.floorWidth, 0.08, zLen), floorMat),
      cfg.id,
      0x475569,
      0.65,
      0.3,
      false,
      false,
      COMP_COLOR_MAP.CFRP
    );
    fl.position.set(0, -0.18, zMid);
    grp.add(fl);

    addRingFrames(cfg.id, grp, cfg.ringZs);

    [-1, 1].forEach((side) => {
      const targetParent = side === -1 ? upperShell : grp;
      cfg.windowZs.forEach((wz) => {
        const rAtZ = wz > 7.8 ? 1.98 - (wz - 7.8) * 0.065 : 1.98;
        const win = registerMesh(
          new THREE.Mesh(winGeo, winMat),
          cfg.id,
          0x0f172a,
          0.08,
          0.2,
          false,
          false,
          0x0f172a
        );
        win.position.set(side * (rAtZ - 0.02), 0.36, wz);
        win.rotation.z = side * -0.18;
        targetParent.add(win);
      });

      cfg.doorZs?.forEach((dz) => {
        const rDoor = dz > 7.8 ? 1.83 : 1.94;
        const door = registerMesh(
          new THREE.Mesh(doorGeo, cabinDoorMat),
          cfg.id,
          0x94a3b8,
          0.36,
          0.35,
          false,
          false,
          COMP_COLOR_MAP.METALLIC
        );
        door.position.set(side * rDoor, 0.12, dz);
        door.rotation.z = side * -0.08;
        targetParent.add(door);
      });
    });

    cfg.extraInnerParts?.(grp);
  };

  // --- SEC 13/14: FORWARD CABIN BARREL (z = -11.0 to -4.2) ---
  const sec13Wins: number[] = [];
  for (let z = -10.8; z <= -4.4; z += 0.72) sec13Wins.push(z);
  buildCabinBarrelSection({
    id: 'fuselage_fwd_cabin',
    points: [new THREE.Vector2(1.98, -11.0), new THREE.Vector2(1.98, -4.2)],
    zStart: -11.0,
    zEnd: -4.2,
    floorWidth: 3.45,
    ringZs: [-10.85, -9.2, -7.5, -5.8, -4.25],
    windowZs: sec13Wins,
  });

  // --- SEC 15: CENTER WING BOX & MLG BAY TOP PANEL (z = -4.2 to +3.4) ---
  const sec15Wins: number[] = [];
  for (let z = -3.7; z <= 3.1; z += 0.72) {
    if (Math.abs(z - -1.1) < 0.75 || Math.abs(z - 0.1) < 0.65) continue;
    sec15Wins.push(z);
  }
  buildCabinBarrelSection({
    id: 'fuselage_center_box',
    points: [new THREE.Vector2(1.98, -4.2), new THREE.Vector2(1.98, 3.4)],
    zStart: -4.2,
    zEnd: 3.4,
    floorWidth: 3.45,
    ringZs: [-4.1, -2.4, -0.6, 1.4, 3.3],
    windowZs: sec15Wins,
    extraInnerParts: (grp) => {
      // Main Landing Gear Bay Top Panel (CFRP Pink in diagram)
      const mlgBayTopPanel = registerMesh(
        new THREE.Mesh(
          new THREE.BoxGeometry(3.2, 0.12, 3.1),
          makeMat(0x334155, 0.45, 0.35)
        ),
        'fuselage_center_box',
        0x334155,
        0.45,
        0.35,
        true,
        false,
        COMP_COLOR_MAP.CFRP
      );
      mlgBayTopPanel.position.set(0, -1.25, 0.45);
      grp.add(mlgBayTopPanel);
    },
  });

  // --- SEC 15-BLY: BELLY FAIRINGS SKINS & BOTTOM ACCESS PANELS ---
  const bellyGrp = componentGroups['belly_fairings'];
  [-1, 1].forEach((side) => {
    const skinGeo = new THREE.CylinderGeometry(0.92, 0.88, 9.8, 16);
    skinGeo.rotateX(Math.PI / 2);
    skinGeo.scale(0.95, 0.52, 1);
    const skin = registerMesh(
      new THREE.Mesh(skinGeo, makeMat(0xd5dee8, 0.32, 0.28)),
      'belly_fairings',
      0xd5dee8,
      0.32,
      0.28,
      false,
      false,
      COMP_COLOR_MAP.AFRP // Yellow AFRP Belly fairings skins
    );
    skin.position.set(side * 0.96, -1.48, -0.65);
    bellyGrp.add(skin);
  });

  // Central GFRP Keel / Bottom Access Panels & Deflectors
  const keelMesh = registerMesh(
    new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.34, 8.6),
      makeMat(0xcbd5e1, 0.36, 0.25)
    ),
    'belly_fairings',
    0xcbd5e1,
    0.36,
    0.25,
    true,
    false,
    COMP_COLOR_MAP.GFRP // Cyan GFRP Bottom Access Panel / Keel
  );
  keelMesh.position.set(0, -1.78, -0.55);
  bellyGrp.add(keelMesh);

  // --- SEC 16/17: AFT CABIN BARREL (z = +3.4 to +12.6) ---
  const sec16Wins: number[] = [];
  for (let z = 3.8; z <= 9.6; z += 0.72) sec16Wins.push(z);
  buildCabinBarrelSection({
    id: 'fuselage_aft_cabin',
    points: [
      new THREE.Vector2(1.98, 3.4),
      new THREE.Vector2(1.98, 5.2),
      new THREE.Vector2(1.98, 6.8),
      new THREE.Vector2(1.98, 7.8),
      new THREE.Vector2(1.93, 9.0),
      new THREE.Vector2(1.86, 10.2),
      new THREE.Vector2(1.78, 11.4),
      new THREE.Vector2(1.61, 12.6),
    ],
    zStart: 3.4,
    zEnd: 12.6,
    floorWidth: 3.15,
    ringZs: [3.55, 5.2, 6.9, 8.6, 10.4, 12.45],
    windowZs: sec16Wins,
    doorZs: [10.6],
  });

  // --- SEC 18/19: TAIL CONE, REAR PRESSURE BULKHEAD & APRON (z = +12.6 to +19.1) ---
  const tailConeGrp = componentGroups['fuselage_tail_cone'];
  const tailConePoints = [
    new THREE.Vector2(1.61, 12.6),
    new THREE.Vector2(1.42, 13.8),
    new THREE.Vector2(1.22, 15.0),
    new THREE.Vector2(0.9, 16.6),
    new THREE.Vector2(0.55, 18.2),
    new THREE.Vector2(0.24, 18.7),
  ];
  const tailConeGeo = new THREE.LatheGeometry(tailConePoints, 36, 0, Math.PI * 2);
  tailConeGeo.rotateX(Math.PI / 2);
  applyFuselageLiveryColors(tailConeGeo);
  tailConeGrp.add(
    registerMesh(
      new THREE.Mesh(tailConeGeo, makeMat(0xffffff, 0.28, 0.22, { vertexColors: true })),
      'fuselage_tail_cone',
      0x0ea5e9,
      0.28,
      0.22,
      true,
      true,
      COMP_COLOR_MAP.METALLIC
    )
  );

  // Rear Pressure Bulkhead Dome (CFRP)
  const bulkheadGeo = new THREE.SphereGeometry(1.56, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.48);
  bulkheadGeo.rotateX(-Math.PI / 2);
  const bulkheadMesh = registerMesh(
    new THREE.Mesh(bulkheadGeo, makeMat(0x475569, 0.45, 0.3)),
    'fuselage_tail_cone',
    0x475569,
    0.45,
    0.3,
    false,
    false,
    COMP_COLOR_MAP.CFRP
  );
  bulkheadMesh.position.set(0, 0, 12.68);
  tailConeGrp.add(bulkheadMesh);

  // APU Exhaust Apron Cone at aft tip (z = 18.7 to 19.35)
  const apronGeo = new THREE.CylinderGeometry(0.25, 0.14, 0.72, 20);
  apronGeo.rotateX(Math.PI / 2);
  const apronMesh = registerMesh(
    new THREE.Mesh(apronGeo, makeMat(0xe2e8f0, 0.24, 0.82)),
    'fuselage_tail_cone',
    0xe2e8f0,
    0.24,
    0.82,
    true,
    false,
    COMP_COLOR_MAP.METALLIC
  );
  apronMesh.position.set(0, 0, 19.04);
  tailConeGrp.add(apronMesh);

  // --- SEC 11: NOSE RADOME (AFRP) ---
  const radomeGroup = componentGroups['nose_radome'];
  const radPoints = [
    new THREE.Vector2(0.0, -18.55),
    new THREE.Vector2(0.32, -18.25),
    new THREE.Vector2(0.68, -17.65),
    new THREE.Vector2(0.95, -16.4),
  ];
  const radGeo = new THREE.LatheGeometry(radPoints, 28);
  radGeo.rotateX(Math.PI / 2);
  const radMesh = registerMesh(
    new THREE.Mesh(radGeo, makeMat(0xf1f5f9, 0.26, 0.18)),
    'nose_radome',
    0xf1f5f9,
    0.26,
    0.18,
    true,
    false,
    COMP_COLOR_MAP.AFRP // Yellow AFRP Radome
  );
  radomeGroup.add(radMesh);

  // Weather radar dish inside radome
  const dishGeo = new THREE.SphereGeometry(0.55, 16, 12, 0, Math.PI * 2, 0, 0.8);
  dishGeo.rotateX(-Math.PI / 2);
  const dishMesh = registerMesh(
    new THREE.Mesh(dishGeo, makeMat(0xd97706, 0.35, 0.8)),
    'nose_radome',
    0xd97706,
    0.35,
    0.8,
    true,
    false,
    COMP_COLOR_MAP.METALLIC
  );
  dishMesh.position.set(0, 0, -16.75);
  radomeGroup.add(dishMesh);

  // --- VENTRAL 3S 1800 mAh LiPo FLIGHT BATTERY PACK (CFRP Slider Tray) ---
  const batGroup = componentGroups['battery_bay'];
  const trayGeo = new THREE.BoxGeometry(2.55, 0.14, 10.6);
  const trayMesh = registerMesh(
    new THREE.Mesh(trayGeo, makeMat(0x1e293b, 0.55, 0.6)),
    'battery_bay',
    0x1e293b,
    0.55,
    0.6,
    true,
    false,
    COMP_COLOR_MAP.CFRP
  );
  trayMesh.position.set(0, -1.25, -2.6);
  batGroup.add(trayMesh);

  // 3 stacked LiPo pouch cells (3S1P = 11.1V nominal / 12.6V full)
  const cellGeo = new THREE.BoxGeometry(2.34, 0.2, 9.6);
  const cellMat = makeMat(0x0284c7, 0.28, 0.42);
  const spacerMat = makeMat(0x94a3b8, 0.24, 0.85);
  for (let s = 0; s < 3; s++) {
    const pouch = registerMesh(
      new THREE.Mesh(cellGeo, cellMat),
      'battery_bay',
      0x0284c7,
      0.28,
      0.42,
      true,
      false,
      COMP_COLOR_MAP.CFRP
    );
    pouch.position.set(0, -1.04 + s * 0.22, -2.85);
    batGroup.add(pouch);

    const tab = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.04, 0.28), spacerMat),
      'battery_bay',
      0x94a3b8,
      0.24,
      0.85,
      false,
      false,
      COMP_COLOR_MAP.METALLIC
    );
    tab.position.set(0, -1.04 + s * 0.22, -7.72);
    batGroup.add(tab);
  }

  // HV Power & Fuel Conduit
  const busGroup = componentGroups['cryo_bus'];
  const busMat = makeMat(0xea580c, 0.25, 0.92);
  const leftBusCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.35, -0.52, -1.8),
    new THREE.Vector3(-1.8, -0.45, -1.9),
    new THREE.Vector3(-3.8, -0.15, -1.4),
    new THREE.Vector3(-5.75, -0.45, -1.1),
    new THREE.Vector3(-5.75, -0.88, -2.5),
  ]);
  const rightBusCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.35, -0.52, -1.8),
    new THREE.Vector3(1.8, -0.45, -1.9),
    new THREE.Vector3(3.8, -0.15, -1.4),
    new THREE.Vector3(5.75, -0.45, -1.1),
    new THREE.Vector3(5.75, -0.88, -2.5),
  ]);
  [leftBusCurve, rightBusCurve].forEach((curve) => {
    const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.09, 10, false);
    const tubeMesh = registerMesh(
      new THREE.Mesh(tubeGeo, busMat),
      'cryo_bus',
      0xea580c,
      0.25,
      0.92,
      true,
      false,
      COMP_COLOR_MAP.METALLIC
    );
    busGroup.add(tubeMesh);
  });

  // ==========================================================
  // 2. MAIN WINGS, SPOILER SHROUDS, ACCESS PANELS, FLAPS, SLATS, AILERONS, SPOILERS, SHARKLETS
  // ==========================================================
  const buildWingAssembly = (side: -1 | 1) => {
    const compId = side === -1 ? 'wing_left' : 'wing_right';
    const grp = componentGroups[compId];
    const wingGeo = createSweptWingGeometry({
      rootChord: 5.4,
      tipChord: 1.55,
      span: 15.4,
      sweepBack: 5.8,
      dihedralY: 1.25,
      thicknessRoot: 0.135,
      thicknessTip: 0.105,
      side,
    });
    const wingMesh = registerMesh(
      new THREE.Mesh(wingGeo, makeMat(0xeef2f6, 0.28, 0.44)),
      compId,
      0xeef2f6,
      0.28,
      0.44,
      true,
      false,
      COMP_COLOR_MAP.METALLIC
    );
    wingMesh.position.set(side * 1.65, -0.78, -3.5);
    grp.add(wingMesh);

    // CFRP Spoiler Shroud Top Panels (behind main spar, ahead of flaps)
    const shroudGeo = new THREE.BoxGeometry(9.6, 0.06, 0.48);
    const shroudMesh = registerMesh(
      new THREE.Mesh(shroudGeo, makeMat(0xdbe4ee, 0.34, 0.32)),
      compId,
      0xdbe4ee,
      0.34,
      0.32,
      false,
      false,
      COMP_COLOR_MAP.CFRP
    );
    shroudMesh.position.set(side * 6.8, -0.35, 1.55);
    shroudMesh.rotation.y = side * 0.25;
    shroudMesh.rotation.z = side * 0.08;
    grp.add(shroudMesh);

    // Lower Bottom Access Panels & Deflectors (AFRP / GFRP strips underneath wing)
    [0, 1, 2].forEach((idx) => {
      const panelGeo = new THREE.BoxGeometry(2.6, 0.05, 0.65);
      const isGfrp = idx === 1;
      const panel = registerMesh(
        new THREE.Mesh(panelGeo, makeMat(0xcbd5e1, 0.38, 0.25)),
        compId,
        0xcbd5e1,
        0.38,
        0.25,
        false,
        false,
        isGfrp ? COMP_COLOR_MAP.GFRP : COMP_COLOR_MAP.AFRP
      );
      panel.position.set(side * (4.2 + idx * 3.1), -0.82 + idx * 0.24, -1.6 + idx * 1.15);
      panel.rotation.y = side * 0.32;
      grp.add(panel);
    });
  };
  buildWingAssembly(-1);
  buildWingAssembly(1);

  // Fowler Flaps (CFRP) + Flap Track Fairings (AFRP)
  const flapLeftGroup = new THREE.Group();
  flapLeftGroup.position.set(-1.75, -0.75, 1.3);
  componentGroups['flap_left'].add(flapLeftGroup);

  const flapLGeo = createSweptWingGeometry({
    rootChord: 1.05,
    tipChord: 0.65,
    span: 9.2,
    sweepBack: 2.35,
    dihedralY: 0.72,
    thicknessRoot: 0.08,
    thicknessTip: 0.07,
    side: -1,
    segmentsSpan: 6,
    segmentsChord: 10,
  });
  flapLeftGroup.add(
    registerMesh(
      new THREE.Mesh(flapLGeo, makeMat(0x38bdf8, 0.34, 0.45)),
      'flap_left',
      0x38bdf8,
      0.34,
      0.45,
      true,
      false,
      COMP_COLOR_MAP.CFRP
    )
  );

  const flapRightGroup = new THREE.Group();
  flapRightGroup.position.set(1.75, -0.75, 1.3);
  componentGroups['flap_right'].add(flapRightGroup);

  const flapRGeo = createSweptWingGeometry({
    rootChord: 1.05,
    tipChord: 0.65,
    span: 9.2,
    sweepBack: 2.35,
    dihedralY: 0.72,
    thicknessRoot: 0.08,
    thicknessTip: 0.07,
    side: 1,
    segmentsSpan: 6,
    segmentsChord: 10,
  });
  flapRightGroup.add(
    registerMesh(
      new THREE.Mesh(flapRGeo, makeMat(0x38bdf8, 0.34, 0.45)),
      'flap_right',
      0x38bdf8,
      0.34,
      0.45,
      true,
      false,
      COMP_COLOR_MAP.CFRP
    )
  );

  // AFRP Flap track fairings underneath wings (Yellow in composite view)
  [-1, 1].forEach((side) => {
    const fg = side === -1 ? componentGroups['flap_left'] : componentGroups['flap_right'];
    const compId = side === -1 ? 'flap_left' : 'flap_right';
    [3.8, 6.8, 9.6].forEach((xAbs, idx) => {
      const ftf = registerMesh(
        new THREE.Mesh(
          new THREE.ConeGeometry(0.14, 1.35, 10),
          makeMat(0x64748b, 0.4, 0.5)
        ),
        compId,
        0x64748b,
        0.4,
        0.5,
        false,
        false,
        COMP_COLOR_MAP.AFRP
      );
      ftf.rotation.x = Math.PI / 2;
      ftf.position.set(side * xAbs, -0.82 + idx * 0.16, 0.7 + idx * 0.75);
      fg.add(ftf);
    });
  });

  // Leading Edge Slats & Bottom Access Panels (GFRP / AFRP)
  const slatsGroup = new THREE.Group();
  componentGroups['slats'].add(slatsGroup);
  [-1, 1].forEach((side) => {
    const slatGeo = createSweptWingGeometry({
      rootChord: 0.45,
      tipChord: 0.28,
      span: 13.5,
      sweepBack: 5.05,
      dihedralY: 1.08,
      thicknessRoot: 0.11,
      thicknessTip: 0.09,
      side: side as 1 | -1,
      segmentsSpan: 6,
      segmentsChord: 10,
    });
    const slatMesh = registerMesh(
      new THREE.Mesh(slatGeo, makeMat(0x94a3b8, 0.25, 0.7)),
      'slats',
      0x94a3b8,
      0.25,
      0.7,
      true,
      false,
      COMP_COLOR_MAP.GFRP
    );
    slatMesh.position.set(side * 2.2, -0.72, -3.55);
    slatsGroup.add(slatMesh);
  });

  // Outboard Ailerons (CFRP)
  const aileronLeftPivot = new THREE.Group();
  aileronLeftPivot.position.set(-11.4, 0.05, 1.45);
  aileronLeftPivot.rotation.y = -0.26;
  componentGroups['aileron_left'].add(aileronLeftPivot);

  const ailLGeo = new THREE.BoxGeometry(4.4, 0.11, 0.62);
  ailLGeo.translate(-2.2, 0, 0.31);
  aileronLeftPivot.add(
    registerMesh(
      new THREE.Mesh(ailLGeo, makeMat(0xf59e0b, 0.32, 0.4)),
      'aileron_left',
      0xf59e0b,
      0.32,
      0.4,
      true,
      false,
      COMP_COLOR_MAP.CFRP
    )
  );

  const aileronRightPivot = new THREE.Group();
  aileronRightPivot.position.set(11.4, 0.05, 1.45);
  aileronRightPivot.rotation.y = 0.26;
  componentGroups['aileron_right'].add(aileronRightPivot);

  const ailRGeo = new THREE.BoxGeometry(4.4, 0.11, 0.62);
  ailRGeo.translate(2.2, 0, 0.31);
  aileronRightPivot.add(
    registerMesh(
      new THREE.Mesh(ailRGeo, makeMat(0xf59e0b, 0.32, 0.4)),
      'aileron_right',
      0xf59e0b,
      0.32,
      0.4,
      true,
      false,
      COMP_COLOR_MAP.CFRP
    )
  );

  // Upper Wing Spoilers (5 CFRP panels per wing)
  const spoilersLeftPivots: THREE.Group[] = [];
  const spoilersRightPivots: THREE.Group[] = [];
  const spoilerMat = makeMat(0xef4444, 0.35, 0.35);
  for (let i = 0; i < 5; i++) {
    const t = 0.22 + i * 0.115;
    const xAbs = 1.8 + t * 13.5;
    const yPos = -0.58 + t * 1.15;
    const zPos = -0.35 + t * 4.5;

    const spL = new THREE.Group();
    spL.position.set(-xAbs, yPos, zPos);
    spL.rotation.y = -0.24;
    const spGeo = new THREE.BoxGeometry(1.15, 0.05, 0.55);
    spGeo.translate(0, 0, 0.27);
    spL.add(
      registerMesh(
        new THREE.Mesh(spGeo, spoilerMat),
        'spoilers',
        0xef4444,
        0.35,
        0.35,
        true,
        false,
        COMP_COLOR_MAP.CFRP
      )
    );
    componentGroups['spoilers'].add(spL);
    spoilersLeftPivots.push(spL);

    const spR = new THREE.Group();
    spR.position.set(xAbs, yPos, zPos);
    spR.rotation.y = 0.24;
    spR.add(
      registerMesh(
        new THREE.Mesh(spGeo.clone(), spoilerMat),
        'spoilers',
        0xef4444,
        0.35,
        0.35,
        true,
        false,
        COMP_COLOR_MAP.CFRP
      )
    );
    componentGroups['spoilers'].add(spR);
    spoilersRightPivots.push(spR);
  }

  // Wingtip Sharklets (CFRP)
  [-1, 1].forEach((side) => {
    const shkShape = new THREE.Shape();
    shkShape.moveTo(0, 0);
    shkShape.lineTo(1.45, 0);
    shkShape.lineTo(1.85, 2.35);
    shkShape.lineTo(1.05, 2.35);
    shkShape.closePath();

    const shkGeo = new THREE.ExtrudeGeometry(shkShape, {
      steps: 1,
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    shkGeo.rotateY(Math.PI / 2);
    shkGeo.translate(-0.05, 0, 0);
    const shkMesh = registerMesh(
      new THREE.Mesh(shkGeo, makeMat(0x0284c7, 0.26, 0.32)),
      'sharklets',
      0x0284c7,
      0.26,
      0.32,
      true,
      false,
      COMP_COLOR_MAP.CFRP
    );
    shkMesh.position.set(side * 17.0, 0.42, 2.25);
    shkMesh.rotation.z = side * -0.18;
    componentGroups['sharklets'].add(shkMesh);
  });

  // ==========================================================
  // 3. EMPENNAGE: TAILPLANE, ELEVATORS, FIN BOX + GFRP LE & FAIRING, RUDDER
  // ==========================================================
  [-1, 1].forEach((side) => {
    const hstGeo = createSweptWingGeometry({
      rootChord: 2.75,
      tipChord: 1.05,
      span: 5.8,
      sweepBack: 2.3,
      dihedralY: 0.32,
      thicknessRoot: 0.1,
      thicknessTip: 0.08,
      side: side as 1 | -1,
      invertCamber: true,
      segmentsSpan: 6,
      segmentsChord: 14,
    });
    const hstMesh = registerMesh(
      new THREE.Mesh(hstGeo, makeMat(0xf1f5f9, 0.28, 0.36)),
      'h_stabilizer',
      0xf1f5f9,
      0.28,
      0.36,
      true,
      false,
      COMP_COLOR_MAP.CFRP
    );
    hstMesh.position.set(side * 0.55, 0.55, 14.3);
    componentGroups['h_stabilizer'].add(hstMesh);
  });

  const elevatorLeftPivot = new THREE.Group();
  elevatorLeftPivot.position.set(-0.7, 0.58, 16.95);
  elevatorLeftPivot.rotation.y = -0.34;
  componentGroups['elevators'].add(elevatorLeftPivot);
  const elvLGeo = new THREE.BoxGeometry(5.2, 0.09, 0.68);
  elvLGeo.translate(-2.6, 0, 0.34);
  elevatorLeftPivot.add(
    registerMesh(
      new THREE.Mesh(elvLGeo, makeMat(0xdbe4ee, 0.32, 0.35)),
      'elevators',
      0xdbe4ee,
      0.32,
      0.35,
      true,
      false,
      COMP_COLOR_MAP.CFRP
    )
  );

  const elevatorRightPivot = new THREE.Group();
  elevatorRightPivot.position.set(0.7, 0.58, 16.95);
  elevatorRightPivot.rotation.y = 0.34;
  componentGroups['elevators'].add(elevatorRightPivot);
  const elvRGeo = new THREE.BoxGeometry(5.2, 0.09, 0.68);
  elvRGeo.translate(2.6, 0, 0.34);
  elevatorRightPivot.add(
    registerMesh(
      new THREE.Mesh(elvRGeo, makeMat(0xdbe4ee, 0.32, 0.35)),
      'elevators',
      0xdbe4ee,
      0.32,
      0.35,
      true,
      false,
      COMP_COLOR_MAP.CFRP
    )
  );

  // Vertical Stabilizer: Fin Box (CFRP) + GFRP Leading Edge + GFRP Fin/Fuselage Fairing
  const vstShape = new THREE.Shape();
  vstShape.moveTo(0.85, 0);
  vstShape.lineTo(4.2, 0);
  vstShape.lineTo(5.2, 5.7);
  vstShape.lineTo(3.9, 5.7);
  vstShape.closePath();

  const vstGeo = new THREE.ExtrudeGeometry(vstShape, {
    steps: 2,
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  vstGeo.rotateY(-Math.PI / 2);
  vstGeo.translate(0.12, 0, 0);

  // Apply cyan-blue wave gradient to fin box matching house livery
  {
    const vPos = vstGeo.attributes.position;
    const vCol = new Float32Array(vPos.count * 3);
    const col = new THREE.Color();
    for (let i = 0; i < vPos.count; i++) {
      const y = vPos.getY(i);
      const z = vPos.getZ(i);
      const curveVal = y * 0.6 + z * 0.35;
      if (y < 1.1) {
        col.setHex(0x0284c7);
      } else if (Math.abs(curveVal - 2.95) < 0.35) {
        col.setHex(0x38bdf8);
      } else {
        col.setHex(0x0ea5e9);
      }
      vCol[i * 3] = col.r;
      vCol[i * 3 + 1] = col.g;
      vCol[i * 3 + 2] = col.b;
    }
    vstGeo.setAttribute('color', new THREE.BufferAttribute(vCol, 3));
  }

  const vstMesh = registerMesh(
    new THREE.Mesh(vstGeo, makeMat(0xffffff, 0.24, 0.24, { vertexColors: true })),
    'v_stabilizer',
    0x0ea5e9,
    0.24,
    0.24,
    true,
    true,
    COMP_COLOR_MAP.CFRP // Main Fin Box = CFRP Magenta
  );
  vstMesh.position.set(0, 1.05, 13.4);
  componentGroups['v_stabilizer'].add(vstMesh);

  // GFRP Vertical Fin Leading Edge Wedge (Cyan in composite view)
  const vstLeShape = new THREE.Shape();
  vstLeShape.moveTo(0, 0);
  vstLeShape.lineTo(0.88, 0);
  vstLeShape.lineTo(3.92, 5.7);
  vstLeShape.lineTo(3.4, 5.7);
  vstLeShape.closePath();
  const vstLeGeo = new THREE.ExtrudeGeometry(vstLeShape, {
    steps: 1,
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  vstLeGeo.rotateY(-Math.PI / 2);
  vstLeGeo.translate(0.11, 0, 0);
  const vstLeMesh = registerMesh(
    new THREE.Mesh(vstLeGeo, makeMat(0x0284c7, 0.26, 0.24)),
    'v_stabilizer',
    0x0284c7,
    0.26,
    0.24,
    true,
    false,
    COMP_COLOR_MAP.GFRP // Cyan GFRP Leading edge
  );
  vstLeMesh.position.set(0, 1.05, 13.4);
  componentGroups['v_stabilizer'].add(vstLeMesh);

  // GFRP Fin/Fuselage Fairing Collar (Cyan in composite view)
  const finFairingGeo = new THREE.BoxGeometry(0.62, 0.42, 4.4);
  const finFairing = registerMesh(
    new THREE.Mesh(finFairingGeo, makeMat(0x0284c7, 0.3, 0.25)),
    'v_stabilizer',
    0x0284c7,
    0.3,
    0.25,
    true,
    false,
    COMP_COLOR_MAP.GFRP // Cyan GFRP Fin/fuselage fairing
  );
  finFairing.position.set(0, 1.05, 15.5);
  componentGroups['v_stabilizer'].add(finFairing);

  // Rudder & Trailing Edge Panels (CFRP)
  const rudderPivot = new THREE.Group();
  rudderPivot.position.set(0, 1.25, 17.65);
  rudderPivot.rotation.x = -0.17;
  componentGroups['rudder'].add(rudderPivot);
  const rudGeo = new THREE.BoxGeometry(0.14, 5.2, 0.95);
  rudGeo.translate(0, 2.6, 0.47);
  rudderPivot.add(
    registerMesh(
      new THREE.Mesh(rudGeo, makeMat(0x0ea5e9, 0.26, 0.26)),
      'rudder',
      0x0ea5e9,
      0.26,
      0.26,
      true,
      false,
      COMP_COLOR_MAP.CFRP
    )
  );

  // ==========================================================
  // 4. DUAL TURBO JET ENGINES & AFRP PYLON FAIRINGS
  // ==========================================================
  const fanBladeGeo = createFanBladeGeometry();

  const buildTurboJetEngine = (side: -1 | 1) => {
    const xPos = side * 5.75;
    const yPos = -1.12;
    const zBase = -2.65;
    const nacId = side === -1 ? 'nacelle_left' : 'nacelle_right';
    const engId = side === -1 ? 'engine_core_left' : 'engine_core_right';
    const fanId = side === -1 ? 'fan_left' : 'fan_right';

    const nacGroup = componentGroups[nacId];
    const engGroup = componentGroups[engId];
    const fanGroup = componentGroups[fanId];

    // Swept Under-Wing AFRP Pylon Fairings (Yellow in composite view)
    const pylonGeo = new THREE.BoxGeometry(0.46, 1.05, 3.35);
    const pylonMesh = registerMesh(
      new THREE.Mesh(pylonGeo, makeMat(0x94a3b8, 0.35, 0.7)),
      nacId,
      0x94a3b8,
      0.35,
      0.7,
      true,
      false,
      COMP_COLOR_MAP.AFRP // Yellow AFRP Pylon fairing
    );
    pylonMesh.position.set(xPos, yPos + 0.78, zBase + 1.25);
    nacGroup.add(pylonMesh);

    // Engine Cowls (CFRP Carbon Magenta in composite view)
    const nacPoints = [
      new THREE.Vector2(0.96, -2.05),
      new THREE.Vector2(1.06, -1.78),
      new THREE.Vector2(1.12, -0.85),
      new THREE.Vector2(1.1, 0.45),
      new THREE.Vector2(0.96, 1.35),
      new THREE.Vector2(0.76, 1.85),
    ];
    const upperPhiStart = side === -1 ? Math.PI * 0.98 : Math.PI * 0.4;
    const upperPhiLen = Math.PI * 0.62;
    const lowerPhiStart = upperPhiStart + upperPhiLen;
    const lowerPhiLen = Math.PI * 2 - upperPhiLen;

    const nacLowerGeo = new THREE.LatheGeometry(
      nacPoints,
      32,
      lowerPhiStart,
      lowerPhiLen
    );
    nacLowerGeo.rotateX(Math.PI / 2);
    const nacLowerMesh = registerMesh(
      new THREE.Mesh(nacLowerGeo, makeMat(0xdce4ee, 0.22, 0.62)),
      nacId,
      0xdce4ee,
      0.22,
      0.62,
      true,
      false,
      COMP_COLOR_MAP.CFRP
    );
    nacLowerMesh.position.set(xPos, yPos, zBase);
    nacGroup.add(nacLowerMesh);

    const nacUpperGeo = new THREE.LatheGeometry(
      nacPoints,
      32,
      upperPhiStart,
      upperPhiLen
    );
    nacUpperGeo.rotateX(Math.PI / 2);
    const nacUpperMesh = registerMesh(
      new THREE.Mesh(nacUpperGeo, makeMat(0xe2e8f0, 0.2, 0.58)),
      nacId,
      0xe2e8f0,
      0.2,
      0.58,
      true,
      false,
      COMP_COLOR_MAP.CFRP
    );
    nacUpperMesh.position.set(xPos, yPos, zBase);
    nacGroup.add(nacUpperMesh);

    // Polished Titanium Anti-Ice Intake Lip Ring (Metallic)
    const lipGeo = new THREE.TorusGeometry(1.0, 0.085, 14, 32);
    const lipMesh = registerMesh(
      new THREE.Mesh(lipGeo, makeMat(0xe2e8f0, 0.14, 0.94)),
      nacId,
      0xe2e8f0,
      0.14,
      0.94,
      true,
      false,
      COMP_COLOR_MAP.METALLIC
    );
    lipMesh.position.set(xPos, yPos, zBase - 2.02);
    nacGroup.add(lipMesh);

    // Acoustic Dark Inner Intake Barrel
    const barrelGeo = new THREE.CylinderGeometry(0.96, 0.96, 1.35, 28, 1, true);
    barrelGeo.rotateX(Math.PI / 2);
    const barrelMesh = registerMesh(
      new THREE.Mesh(
        barrelGeo,
        makeMat(0x1e293b, 0.65, 0.25, { side: THREE.BackSide })
      ),
      nacId,
      0x1e293b,
      0.65,
      0.25,
      false,
      false,
      0x334155
    );
    barrelMesh.position.set(xPos, yPos, zBase - 1.35);
    nacGroup.add(barrelMesh);

    // Internal Gas Turbine Core (Metallic Superalloys)
    const shaftGeo = new THREE.CylinderGeometry(0.16, 0.16, 3.6, 20);
    shaftGeo.rotateX(Math.PI / 2);
    const shaftMesh = registerMesh(
      new THREE.Mesh(shaftGeo, makeMat(0xcbd5e1, 0.18, 0.94)),
      engId,
      0xcbd5e1,
      0.18,
      0.94
    );
    shaftMesh.position.set(xPos, yPos, zBase + 0.1);
    engGroup.add(shaftMesh);

    const compMat = makeMat(0x94a3b8, 0.22, 0.88);
    for (let s = 0; s < 6; s++) {
      const r = 0.62 - s * 0.032;
      const diskGeo = new THREE.CylinderGeometry(r, r, 0.12, 24);
      diskGeo.rotateX(Math.PI / 2);
      const disk = registerMesh(
        new THREE.Mesh(diskGeo, compMat),
        engId,
        0x94a3b8,
        0.22,
        0.88
      );
      disk.position.set(xPos, yPos, zBase - 0.85 + s * 0.21);
      engGroup.add(disk);
    }

    const combGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.68, 24);
    combGeo.rotateX(Math.PI / 2);
    const combMesh = registerMesh(
      new THREE.Mesh(combGeo, makeMat(0xd97706, 0.28, 0.85)),
      engId,
      0xd97706,
      0.28,
      0.85
    );
    combMesh.position.set(xPos, yPos, zBase + 0.55);
    engGroup.add(combMesh);

    const manifoldGeo = new THREE.TorusGeometry(0.56, 0.055, 10, 24);
    const manifoldMesh = registerMesh(
      new THREE.Mesh(manifoldGeo, makeMat(0xf59e0b, 0.22, 0.92)),
      engId,
      0xf59e0b,
      0.22,
      0.92,
      false
    );
    manifoldMesh.position.set(xPos, yPos, zBase + 0.35);
    engGroup.add(manifoldMesh);

    const turbMat = makeMat(0x64748b, 0.26, 0.88);
    for (let t = 0; t < 3; t++) {
      const r = 0.54 + t * 0.045;
      const tDiskGeo = new THREE.CylinderGeometry(r, r, 0.13, 24);
      tDiskGeo.rotateX(Math.PI / 2);
      const tDisk = registerMesh(
        new THREE.Mesh(tDiskGeo, turbMat),
        engId,
        0x64748b,
        0.26,
        0.88
      );
      tDisk.position.set(xPos, yPos, zBase + 1.08 + t * 0.22);
      engGroup.add(tDisk);
    }

    const nozPoints = [
      new THREE.Vector2(0.72, 1.65),
      new THREE.Vector2(0.64, 2.15),
      new THREE.Vector2(0.5, 2.52),
    ];
    const nozGeo = new THREE.LatheGeometry(nozPoints, 28);
    nozGeo.rotateX(Math.PI / 2);
    const nozMesh = registerMesh(
      new THREE.Mesh(nozGeo, makeMat(0x334155, 0.32, 0.84)),
      engId,
      0x334155,
      0.32,
      0.84
    );
    nozMesh.position.set(xPos, yPos, zBase);
    engGroup.add(nozMesh);

    const plugGeo = new THREE.ConeGeometry(0.32, 0.95, 20);
    plugGeo.rotateX(Math.PI / 2);
    const plugMesh = registerMesh(
      new THREE.Mesh(plugGeo, makeMat(0x1e293b, 0.35, 0.78)),
      engId,
      0x1e293b,
      0.35,
      0.78
    );
    plugMesh.position.set(xPos, yPos, zBase + 2.45);
    engGroup.add(plugMesh);

    const glowGeo = new THREE.CircleGeometry(0.46, 24);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
    });
    const jetGlow = new THREE.Mesh(glowGeo, glowMat);
    jetGlow.position.set(xPos, yPos, zBase + 2.48);
    jetGlow.raycast = () => {};
    engGroup.add(jetGlow);

    // 40 mm 11-Blade Balanced EDF Rotor + Open Rear Hub & Shaft Adapter Assembly
    const fanRotor = new THREE.Group();
    fanRotor.position.set(xPos, yPos, zBase - 1.52);
    fanGroup.add(fanRotor);

    const alAdapterMat = makeMat(0xe2e8f0, 0.2, 0.9);
    const colletBrassMat = makeMat(0xd97706, 0.24, 0.88);
    const steelShaftMat = makeMat(0xf1f5f9, 0.12, 0.96);
    const darkBoltMat = makeMat(0x1f2937, 0.35, 0.78);

    // 1. Hollow Removable Spinner Cone Shell (open back cavity, NOT blind flat cap!)
    const spinPoints = [
      new THREE.Vector2(0.032, -0.45), // front retaining screw seat
      new THREE.Vector2(0.16, -0.22),
      new THREE.Vector2(0.28, 0.05),
      new THREE.Vector2(0.30, 0.25),
      new THREE.Vector2(0.265, 0.25),  // rim wall thickness
      new THREE.Vector2(0.245, 0.05),  // inner hollow cavity
      new THREE.Vector2(0.125, -0.20),
      new THREE.Vector2(0.032, -0.34),
    ];
    const spinGeo = new THREE.LatheGeometry(spinPoints, 28);
    spinGeo.rotateX(Math.PI / 2);
    const spinMesh = registerMesh(
      new THREE.Mesh(spinGeo, makeMat(0x0f172a, 0.22, 0.52)),
      fanId,
      0x0f172a,
      0.22,
      0.52
    );
    fanRotor.add(spinMesh);

    // Front spinner retaining hex screw / bolt head on nose apex
    const noseScrew = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.055, 6), steelShaftMat),
      fanId,
      0xf1f5f9,
      0.16,
      0.92,
      false
    );
    noseScrew.rotation.x = Math.PI / 2;
    noseScrew.position.set(0, 0, -0.455);
    fanRotor.add(noseScrew);

    // White rotation spiral indicator on spinner
    const spiralMesh = registerMesh(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.038, 0.2, 0.03),
        makeMat(0xf8fafc, 0.3, 0.1)
      ),
      fanId,
      0xf8fafc,
      0.3,
      0.1,
      false
    );
    spiralMesh.position.set(0.06, 0.11, -0.18);
    fanRotor.add(spiralMesh);

    // 2. Internal Aluminum Impeller Boss / Shaft Sleeve inside hollow hub
    const hubBoss = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.38, 20), alAdapterMat),
      fanId,
      0xe2e8f0,
      0.2,
      0.9,
      false
    );
    hubBoss.rotation.x = Math.PI / 2;
    hubBoss.position.set(0, 0, 0.14);
    fanRotor.add(hubBoss);

    // 6 Radial Structural Webs / Ribs connecting outer impeller ring to center hub boss
    for (let r = 0; r < 6; r++) {
      const rib = registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.18, 0.08), darkBoltMat),
        fanId,
        0x1f2937,
        0.38,
        0.72,
        false
      );
      const ang = (r * Math.PI * 2) / 6;
      rib.position.set(Math.sin(ang) * 0.185, Math.cos(ang) * 0.185, 0.2);
      rib.rotation.z = -ang;
      fanRotor.add(rib);
    }

    // 3. Recessed Hex Lock Nut & Thrust Washer seated on the shaft adapter
    const lockWasher = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.028, 20), steelShaftMat),
      fanId,
      0xf1f5f9,
      0.15,
      0.94,
      false
    );
    lockWasher.rotation.x = Math.PI / 2;
    lockWasher.position.set(0, 0, 0.245);
    fanRotor.add(lockWasher);

    const lockNut = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.07, 6), colletBrassMat),
      fanId,
      0xd97706,
      0.24,
      0.88,
      false
    );
    lockNut.rotation.x = Math.PI / 2;
    lockNut.position.set(0, 0, 0.285);
    fanRotor.add(lockNut);

    // 4. Tapered Aluminum Split-Collet Adapter extending rearward to motor shaft
    const colletAdapter = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.105, 0.26, 20), alAdapterMat),
      fanId,
      0xe2e8f0,
      0.2,
      0.9,
      false
    );
    colletAdapter.rotation.x = Math.PI / 2;
    colletAdapter.position.set(0, 0, 0.42);
    fanRotor.add(colletAdapter);

    // Visual clamping slots along collet sleeve (dark grooves)
    for (let s = 0; s < 4; s++) {
      const slot = registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.024, 0.2), darkBoltMat),
        fanId,
        0x111827,
        0.55,
        0.2,
        false
      );
      const a = (s * Math.PI) / 2;
      slot.position.set(Math.sin(a) * 0.088, Math.cos(a) * 0.088, 0.44);
      slot.rotation.z = -a;
      fanRotor.add(slot);
    }

    // Radial M3 Grub Screw / Set Screw locking onto D-flat motor shaft
    const grubScrew = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.08, 6), colletBrassMat),
      fanId,
      0xd97706,
      0.24,
      0.88,
      false
    );
    grubScrew.position.set(0, 0.095, 0.43);
    fanRotor.add(grubScrew);

    // 5. Rear dark bore mouth + Protruding Stainless Motor Shaft Stub (2.3-3.0 mm scaled)
    const boreRing = registerMesh(
      new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 20), darkBoltMat),
      fanId,
      0x111827,
      0.5,
      0.35,
      false
    );
    boreRing.position.set(0, 0, 0.55);
    fanRotor.add(boreRing);

    const motorShaftStub = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.46, 16), steelShaftMat),
      fanId,
      0xf1f5f9,
      0.12,
      0.96,
      false
    );
    motorShaftStub.rotation.x = Math.PI / 2;
    motorShaftStub.position.set(0, 0, 0.72);
    fanRotor.add(motorShaftStub);

    // 11 Dynamically Balanced Swept Fan Blades (matches 40 mm 11-blade EDF spec)
    const fanBladeMat = makeMat(0x475569, 0.22, 0.82);
    for (let b = 0; b < 11; b++) {
      const holder = new THREE.Group();
      holder.rotation.z = (b * Math.PI * 2) / 11;

      const blade = registerMesh(
        new THREE.Mesh(fanBladeGeo, fanBladeMat),
        fanId,
        0x475569,
        0.22,
        0.82,
        false
      );
      blade.position.set(0, 0.04, 0.08);
      blade.rotation.y = side === -1 ? 0.55 : -0.55;
      holder.add(blade);
      fanRotor.add(holder);
    }

    return { nacUpperMesh, fanRotor, jetGlow };
  };

  const leftEng = buildTurboJetEngine(-1);
  const rightEng = buildTurboJetEngine(1);

  // ==========================================================
  // 5. LANDING GEAR, CFRP LEG FAIRINGS & NOSE/MAIN GEAR DOORS
  // ==========================================================
  const landingGearGroup = new THREE.Group();
  componentGroups['landing_gear'].add(landingGearGroup);
  const strutMat = makeMat(0xcbd5e1, 0.25, 0.85);
  const chromeMat = makeMat(0xf1f5f9, 0.12, 0.95);
  const tireMat = makeMat(0x1e293b, 0.85, 0.06);
  const rimMat = makeMat(0xdbe4ee, 0.22, 0.78);
  const brakeMat = makeMat(0x334155, 0.45, 0.65);
  const gearDoorMat = makeMat(0xdbe4ee, 0.3, 0.35);
  const wheelSpinGroups: THREE.Group[] = [];

  const createSpokedWheel = (
    radius: number,
    width: number,
    spokeCount: number
  ): THREE.Group => {
    const wg = new THREE.Group();
    const tire = registerMesh(
      new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, width, 24),
        tireMat
      ),
      'landing_gear',
      0x1e293b,
      0.85,
      0.06,
      false,
      false,
      0x1e293b
    );
    tire.rotation.z = Math.PI / 2;
    wg.add(tire);

    const rim = registerMesh(
      new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.02, 18),
        rimMat
      ),
      'landing_gear',
      0xdbe4ee,
      0.22,
      0.78,
      false,
      false,
      COMP_COLOR_MAP.METALLIC
    );
    rim.rotation.z = Math.PI / 2;
    wg.add(rim);

    const brake = registerMesh(
      new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.44, radius * 0.44, width + 0.035, 14),
        brakeMat
      ),
      'landing_gear',
      0x334155,
      0.45,
      0.65,
      false,
      false,
      0x475569
    );
    brake.rotation.z = Math.PI / 2;
    wg.add(brake);

    for (let s = 0; s < spokeCount; s++) {
      const spoke = registerMesh(
        new THREE.Mesh(
          new THREE.BoxGeometry(width + 0.045, radius * 0.92, 0.035),
          rimMat
        ),
        'landing_gear',
        0xdbe4ee,
        0.22,
        0.78,
        false,
        false,
        COMP_COLOR_MAP.METALLIC
      );
      spoke.rotation.x = (s * Math.PI) / spokeCount;
      wg.add(spoke);
    }
    return wg;
  };

  // ==========================================================
  // 5A. DETAILED NOSE LANDING GEAR SUB-ASSEMBLY (1:36 RC)
  // ==========================================================
  const brassPinMat = makeMat(0xd97706, 0.25, 0.88);
  const darkAnodizedMat = makeMat(0x1f2937, 0.35, 0.72);
  const collarBlueMat = makeMat(0x0284c7, 0.28, 0.7);
  const ledLensMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfde68a,
    emissiveIntensity: 1.85,
    roughness: 0.15,
    metalness: 0.1,
  });

  // Top gear-bay mounting bulkhead ribs framing the worm-drive retract housing
  [-0.24, 0.24].forEach((bx) => {
    const bayRib = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 1.38), darkAnodizedMat),
      'landing_gear',
      0x1f2937,
      0.35,
      0.72,
      true,
      false,
      COMP_COLOR_MAP.METALLIC
    );
    bayRib.position.set(bx, -1.28, -13.02);
    landingGearGroup.add(bayRib);
  });

  // Upper trunnion yoke block linking strut to retract leadscrew carrier
  const noseTrunnionYoke = registerMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.26), darkAnodizedMat),
    'landing_gear',
    0x1f2937,
    0.35,
    0.72,
    true,
    false,
    COMP_COLOR_MAP.METALLIC
  );
  noseTrunnionYoke.position.set(0, -1.36, -13.1);
  landingGearGroup.add(noseTrunnionYoke);

  // Upper Main Oleo Barrel (machined aluminum cylinder)
  const noseUpperStrut = registerMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.105, 0.92, 18), strutMat),
    'landing_gear',
    0xcbd5e1,
    0.25,
    0.85,
    true,
    false,
    COMP_COLOR_MAP.METALLIC
  );
  noseUpperStrut.position.set(0, -1.8, -13.1);
  landingGearGroup.add(noseUpperStrut);

  // Upper & Lower anodized gland collars / retaining rings
  [
    { y: -1.48, r: 0.132, h: 0.08, mat: collarBlueMat, col: 0x0284c7 },
    { y: -1.82, r: 0.128, h: 0.05, mat: darkAnodizedMat, col: 0x1f2937 },
    { y: -2.23, r: 0.13, h: 0.075, mat: darkAnodizedMat, col: 0x1f2937 },
  ].forEach((c) => {
    const ring = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(c.r, c.r, c.h, 18), c.mat),
      'landing_gear',
      c.col,
      0.3,
      0.7,
      false,
      false,
      COMP_COLOR_MAP.METALLIC
    );
    ring.position.set(0, c.y, -13.1);
    landingGearGroup.add(ring);
  });

  // Braided wire/cable clip along aft face of upper oleo barrel
  const cableGuide = registerMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.82, 8), darkAnodizedMat),
    'landing_gear',
    0x1f2937,
    0.45,
    0.4,
    false,
    false,
    0x334155
  );
  cableGuide.position.set(-0.085, -1.8, -12.98);
  landingGearGroup.add(cableGuide);

  // Articulated 2-piece Drag Brace + Over-Center Downlock Knee Pin
  const braceKneePos = new THREE.Vector3(0, -1.69, -12.66);
  const noseBraceUpper = registerMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.56, 12), strutMat),
    'landing_gear',
    0xcbd5e1,
    0.25,
    0.85,
    false,
    false,
    COMP_COLOR_MAP.METALLIC
  );
  noseBraceUpper.position.set(0, -1.49, -12.5);
  noseBraceUpper.rotation.x = 0.68;
  landingGearGroup.add(noseBraceUpper);

  const noseBrace = registerMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.62, 12), strutMat),
    'landing_gear',
    0xcbd5e1,
    0.25,
    0.85,
    false,
    false,
    COMP_COLOR_MAP.METALLIC
  );
  noseBrace.position.set(0, -1.9, -12.88);
  noseBrace.rotation.x = 0.78;
  landingGearGroup.add(noseBrace);

  const kneePin = registerMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 12), brassPinMat),
    'landing_gear',
    0xd97706,
    0.25,
    0.88,
    false,
    false,
    0xf59e0b
  );
  kneePin.rotation.z = Math.PI / 2;
  kneePin.position.copy(braceKneePos);
  landingGearGroup.add(kneePin);

  // Forward strut lug gripping lower drag brace
  const dragLug = registerMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.16), strutMat),
    'landing_gear',
    0xcbd5e1,
    0.25,
    0.85,
    false,
    false,
    COMP_COLOR_MAP.METALLIC
  );
  dragLug.position.set(0, -2.08, -13.02);
  landingGearGroup.add(dragLug);

  // Dual Hinged Nose Landing Gear Doors with ribs, piano hinges & actuator rods
  [-0.38, 0.38].forEach((dx) => {
    const sign = dx < 0 ? -1 : 1;
    const door = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.56, 1.32), gearDoorMat),
      'landing_gear',
      0xdbe4ee,
      0.3,
      0.35,
      true,
      false,
      COMP_COLOR_MAP.CFRP
    );
    door.position.set(dx, -1.56, -13.08);
    door.rotation.z = sign * -0.14;
    landingGearGroup.add(door);

    // Internal stiffening ribs
    [-0.34, 0, 0.34].forEach((rz) => {
      const rib = registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.44, 0.04), darkAnodizedMat),
        'landing_gear',
        0x1f2937,
        0.4,
        0.55,
        false,
        false,
        COMP_COLOR_MAP.CFRP
      );
      rib.position.set(dx - sign * 0.02, -1.56, -13.08 + rz);
      rib.rotation.z = sign * -0.14;
      landingGearGroup.add(rib);
    });

    // Brass hinge barrels along upper bay edge
    [-0.45, 0.35].forEach((hz) => {
      const hinge = registerMesh(
        new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.14, 10), brassPinMat),
        'landing_gear',
        0xd97706,
        0.25,
        0.88,
        false,
        false,
        0xf59e0b
      );
      hinge.rotation.x = Math.PI / 2;
      hinge.position.set(dx - sign * 0.03, -1.29, -13.08 + hz);
      landingGearGroup.add(hinge);
    });

    // Slender door linkage rod
    const doorRod = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 8), chromeMat),
      'landing_gear',
      0xf1f5f9,
      0.15,
      0.95,
      false,
      false,
      COMP_COLOR_MAP.METALLIC
    );
    doorRod.position.set(dx - sign * 0.11, -1.48, -12.78);
    doorRod.rotation.z = sign * 0.58;
    landingGearGroup.add(doorRod);
  });

  // Helper: realistic rounded-shoulder nose tire with tread grooves & deep-dish rim
  const createDetailedNoseWheel = (radius: number, width: number): THREE.Group => {
    const wg = new THREE.Group();

    // Rounded rubber tire core
    const tireCore = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.96, radius * 0.96, width * 0.72, 28), tireMat),
      'landing_gear',
      0x1e293b,
      0.86,
      0.06,
      true,
      false,
      0x1e293b
    );
    tireCore.rotation.z = Math.PI / 2;
    wg.add(tireCore);

    // Dual toroidal sidewalls creating smooth crown & rounded profile
    const shoulder = registerMesh(
      new THREE.Mesh(new THREE.TorusGeometry(radius * 0.78, radius * 0.22, 12, 28), tireMat),
      'landing_gear',
      0x1e293b,
      0.86,
      0.06,
      false,
      false,
      0x1e293b
    );
    shoulder.rotation.y = Math.PI / 2;
    shoulder.scale.set(1, 1, 0.88);
    wg.add(shoulder);

    // Subtle circumferential tread grooves
    [-width * 0.18, width * 0.18].forEach((gx) => {
      const groove = registerMesh(
        new THREE.Mesh(new THREE.TorusGeometry(radius * 0.992, 0.008, 6, 28), makeMat(0x0f172a, 0.95, 0.02)),
        'landing_gear',
        0x0f172a,
        0.95,
        0.02,
        false,
        false,
        0x0f172a
      );
      groove.rotation.y = Math.PI / 2;
      groove.position.x = gx;
      wg.add(groove);
    });

    // Deep-dish machined silver rim barrel
    const rim = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.015, 22), rimMat),
      'landing_gear',
      0xdbe4ee,
      0.22,
      0.82,
      false,
      false,
      COMP_COLOR_MAP.METALLIC
    );
    rim.rotation.z = Math.PI / 2;
    wg.add(rim);

    // Recessed rim lip rings
    [-width * 0.52, width * 0.52].forEach((lx) => {
      const lip = registerMesh(
        new THREE.Mesh(new THREE.TorusGeometry(radius * 0.52, 0.018, 8, 22), chromeMat),
        'landing_gear',
        0xf1f5f9,
        0.14,
        0.92,
        false,
        false,
        COMP_COLOR_MAP.METALLIC
      );
      lip.rotation.y = Math.PI / 2;
      lip.position.x = lx;
      wg.add(lip);
    });

    // Inner hub & 4 sculpted spokes
    const hub = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, width + 0.036, 16), brakeMat),
      'landing_gear',
      0x334155,
      0.38,
      0.72,
      false,
      false,
      0x475569
    );
    hub.rotation.z = Math.PI / 2;
    wg.add(hub);

    for (let s = 0; s < 4; s++) {
      const spoke = registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(width + 0.032, radius * 0.94, 0.028), rimMat),
        'landing_gear',
        0xdbe4ee,
        0.22,
        0.8,
        false,
        false,
        COMP_COLOR_MAP.METALLIC
      );
      spoke.rotation.x = (s * Math.PI) / 4;
      wg.add(spoke);
    }

    // Center axle nut / dust cap
    const nut = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, width + 0.068, 6), brassPinMat),
      'landing_gear',
      0xd97706,
      0.24,
      0.88,
      false,
      false,
      0xf59e0b
    );
    nut.rotation.z = Math.PI / 2;
    wg.add(nut);

    return wg;
  };

  // Nose Wheel Steering Pivot (±45 deg, centered at axle y = -2.9)
  const noseWheelSteerPivot = new THREE.Group();
  noseWheelSteerPivot.position.set(0, -2.9, -13.1);
  landingGearGroup.add(noseWheelSteerPivot);

  // Chrome Oleo Shock Piston + lower black wiper seal
  const nosePiston = registerMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.72, 18), chromeMat),
    'landing_gear',
    0xf1f5f9,
    0.1,
    0.96,
    true,
    false,
    COMP_COLOR_MAP.METALLIC
  );
  nosePiston.position.set(0, 0.36, 0);
  noseWheelSteerPivot.add(nosePiston);

  const wiperSeal = registerMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.045, 16), makeMat(0x0f172a, 0.75, 0.15)),
    'landing_gear',
    0x0f172a,
    0.75,
    0.15,
    false,
    false,
    0x1e293b
  );
  wiperSeal.position.set(0, 0.56, 0);
  noseWheelSteerPivot.add(wiperSeal);

  // Anodized Blue Steering Collar (links to NWS horn & servo pushrod at y = 0.68)
  const steerCollar = registerMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.148, 0.22, 18), collarBlueMat),
    'landing_gear',
    0x0284c7,
    0.28,
    0.7,
    true,
    false,
    COMP_COLOR_MAP.METALLIC
  );
  steerCollar.position.set(0, 0.68, 0);
  noseWheelSteerPivot.add(steerCollar);

  // Clamping bolt bosses on steering collar
  [-0.06, 0.06].forEach((by) => {
    const bolt = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 8), brassPinMat),
      'landing_gear',
      0xd97706,
      0.24,
      0.88,
      false,
      false,
      0xf59e0b
    );
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(-0.11, 0.68 + by, 0.02);
    noseWheelSteerPivot.add(bolt);
  });

  // Scissor Torque Links (Apex Forward at -z)
  const torqueUpper = registerMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.048, 0.34), strutMat),
    'landing_gear',
    0xcbd5e1,
    0.22,
    0.85,
    false,
    false,
    COMP_COLOR_MAP.METALLIC
  );
  torqueUpper.position.set(0, 0.5, -0.17);
  torqueUpper.rotation.x = -0.66;
  noseWheelSteerPivot.add(torqueUpper);

  const torqueLower = registerMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.048, 0.34), strutMat),
    'landing_gear',
    0xcbd5e1,
    0.22,
    0.85,
    false,
    false,
    COMP_COLOR_MAP.METALLIC
  );
  torqueLower.position.set(0, 0.28, -0.17);
  torqueLower.rotation.x = 0.66;
  noseWheelSteerPivot.add(torqueLower);

  const torquePivotPin = registerMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.11, 12), brassPinMat),
    'landing_gear',
    0xd97706,
    0.24,
    0.88,
    false,
    false,
    0xf59e0b
  );
  torquePivotPin.rotation.z = Math.PI / 2;
  torquePivotPin.position.set(0, 0.39, -0.3);
  noseWheelSteerPivot.add(torquePivotPin);

  // Dual LED Taxi & Takeoff Lights mounted on front bracket of steering collar
  const lightBar = registerMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.09), darkAnodizedMat),
    'landing_gear',
    0x1f2937,
    0.35,
    0.72,
    false,
    false,
    COMP_COLOR_MAP.METALLIC
  );
  lightBar.position.set(0, 0.62, -0.17);
  noseWheelSteerPivot.add(lightBar);

  [-0.085, 0.085].forEach((lx) => {
    const bezel = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.09, 14), darkAnodizedMat),
      'landing_gear',
      0x1f2937,
      0.3,
      0.8,
      false,
      false,
      COMP_COLOR_MAP.METALLIC
    );
    bezel.rotation.x = Math.PI / 2;
    bezel.position.set(lx, 0.62, -0.22);
    noseWheelSteerPivot.add(bezel);

    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.02, 14), ledLensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(lx, 0.62, -0.262);
    noseWheelSteerPivot.add(lens);
  });

  // Lower Axle Yoke / Machined Aluminum Fork
  const forkCrown = registerMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.18), strutMat),
    'landing_gear',
    0xcbd5e1,
    0.22,
    0.85,
    true,
    false,
    COMP_COLOR_MAP.METALLIC
  );
  forkCrown.position.set(0, 0.14, 0);
  noseWheelSteerPivot.add(forkCrown);

  // Subtle trailing wheel-spray / stone deflector plate behind dual tires
  const fender = registerMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, 0.24), darkAnodizedMat),
    'landing_gear',
    0x1f2937,
    0.6,
    0.3,
    false,
    false,
    COMP_COLOR_MAP.CFRP
  );
  fender.position.set(0, 0.24, 0.31);
  fender.rotation.x = 0.62;
  noseWheelSteerPivot.add(fender);

  // Nose Axle + End Retainer Caps
  const noseAxle = registerMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.66, 14), strutMat),
    'landing_gear',
    0xcbd5e1,
    0.22,
    0.86,
    false,
    false,
    COMP_COLOR_MAP.METALLIC
  );
  noseAxle.rotation.z = Math.PI / 2;
  noseWheelSteerPivot.add(noseAxle);

  [-0.22, 0.22].forEach((dx) => {
    const nw = createDetailedNoseWheel(0.38, 0.18);
    nw.position.set(dx, 0, 0);
    noseWheelSteerPivot.add(nw);
    wheelSpinGroups.push(nw);
  });

  // Main Left & Right Gear Bogies + CFRP Leg Fairings & Doors
  [-3.8, 3.8].forEach((xPos) => {
    const sideSign = xPos < 0 ? -1 : 1;
    const mainStrut = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 1.55, 14), strutMat),
      'landing_gear',
      0xcbd5e1,
      0.25,
      0.85,
      true,
      false,
      COMP_COLOR_MAP.METALLIC
    );
    mainStrut.position.set(xPos, -1.62, 0.15);
    landingGearGroup.add(mainStrut);

    // Main Landing Gear Leg Fairing (CFRP Magenta in composite view)
    const legFairing = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.25, 0.56), gearDoorMat),
      'landing_gear',
      0xdbe4ee,
      0.3,
      0.35,
      true,
      false,
      COMP_COLOR_MAP.CFRP
    );
    legFairing.position.set(xPos + sideSign * 0.22, -1.68, 0.15);
    landingGearGroup.add(legFairing);

    const mainPiston = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.78, 14), chromeMat),
      'landing_gear',
      0xf1f5f9,
      0.12,
      0.95,
      true,
      false,
      COMP_COLOR_MAP.METALLIC
    );
    mainPiston.position.set(xPos, -2.35, 0.15);
    landingGearGroup.add(mainPiston);

    const sideStay = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.65, 10), strutMat),
      'landing_gear',
      0xcbd5e1,
      0.25,
      0.85,
      false,
      false,
      COMP_COLOR_MAP.METALLIC
    );
    sideStay.position.set(xPos - sideSign * 0.65, -1.55, 0.15);
    sideStay.rotation.z = sideSign * 0.68;
    landingGearGroup.add(sideStay);

    // Main Gear Bay Door (CFRP Magenta in composite view)
    const mainDoor = registerMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.85, 1.45), gearDoorMat),
      'landing_gear',
      0xdbe4ee,
      0.3,
      0.35,
      true,
      false,
      COMP_COLOR_MAP.CFRP
    );
    mainDoor.position.set(xPos + sideSign * 0.52, -1.45, 0.15);
    landingGearGroup.add(mainDoor);

    const mainAxle = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.96, 12), strutMat),
      'landing_gear',
      0xcbd5e1,
      0.25,
      0.85,
      false,
      false,
      COMP_COLOR_MAP.METALLIC
    );
    mainAxle.rotation.z = Math.PI / 2;
    mainAxle.position.set(xPos, -2.72, 0.15);
    landingGearGroup.add(mainAxle);

    [-0.34, 0.34].forEach((dx) => {
      const mw = createSpokedWheel(0.56, 0.27, 4);
      mw.position.set(xPos + dx, -2.72, 0.15);
      landingGearGroup.add(mw);
      wheelSpinGroups.push(mw);
    });
  });

  // Build detailed RC 1:36 servo actuators, horns, pushrods, retract motorizers, RX, gyro, UBEC, ESCs & wiring looms
  const actuatorRefs = buildActuatorsAndElectronics({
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
  });

  // Store fallback composite colors based on spec if mesh didn't override
  for (const item of allMeshes) {
    if (item.compositeColor === undefined) {
      const spec = specById.get(item.componentId);
      item.compositeColor = spec ? COMP_COLOR_MAP[spec.compositeType] : 0xe2e8f0;
    }
  }

  return {
    root,
    componentGroups,
    basePositions,
    flapLeftGroup,
    flapRightGroup,
    slatsGroup,
    aileronLeftPivot,
    aileronRightPivot,
    spoilersLeftPivots,
    spoilersRightPivots,
    elevatorLeftPivot,
    elevatorRightPivot,
    rudderPivot,
    fanRotorLeft: leftEng.fanRotor,
    fanRotorRight: rightEng.fanRotor,
    jetGlowLeft: leftEng.jetGlow,
    jetGlowRight: rightEng.jetGlow,
    landingGearGroup,
    noseWheelSteerPivot,
    wheelSpinGroups,
    fuselageUpperShells,
    nacelleLeftUpper: leftEng.nacUpperMesh,
    nacelleRightUpper: rightEng.nacUpperMesh,
    edgeLines,
    allMeshes,
    wireframeOverlays,
    actuatorRefs,
  };
}

export function applyCadVisualStyles(
  refs: TwinJetAssemblyRefs,
  options: {
    renderMode: RenderMode;
    cutawayMode: CutawayMode;
    contourMode: CfdContourMode;
    selectedComponentId: string | null;
    hiddenComponentIds: Set<string>;
    clippingPlane: THREE.Plane | null;
  }
) {
  const {
    renderMode,
    cutawayMode,
    contourMode,
    selectedComponentId,
    hiddenComponentIds,
    clippingPlane,
  } = options;

  // Component visibility
  for (const [id, group] of Object.entries(refs.componentGroups)) {
    group.visible = !hiddenComponentIds.has(id);
  }

  // Cutaway mode for fuselage upper hatches & engine cowlings
  const showUpperShell = cutawayMode === 'closed';
  const showGhostShell = cutawayMode === 'off';
  for (const shell of refs.fuselageUpperShells) {
    shell.visible = cutawayMode !== 'cutaway';
  }
  refs.nacelleLeftUpper.visible = cutawayMode !== 'cutaway';
  refs.nacelleRightUpper.visible = cutawayMode !== 'cutaway';

  // Edge lines & wireframes
  const showEdges = renderMode === 'shaded_edges';
  const showWireframe = renderMode === 'wireframe';
  for (const line of refs.edgeLines) {
    line.visible = showEdges;
  }
  for (const wf of refs.wireframeOverlays) {
    wf.visible = showWireframe;
  }

  // Contour color palette helper (Fluent Jet/Turbo mapping & Composite AFRP/CFRP/GFRP)
  const getContourColor = (
    componentId: string,
    meshCompositeColor?: number
  ): number | null => {
    if (contourMode === 'cad_metallic') return null;
    if (contourMode === 'composite') {
      return meshCompositeColor ?? 0xe2e8f0;
    }
    if (contourMode === 'velocity') {
      if (componentId.includes('fan')) return 0xf97316;
      if (componentId.includes('engine_core')) return 0xef4444;
      if (componentId.includes('nacelle')) return 0xf59e0b;
      if (componentId.includes('wing') || componentId.includes('slat')) return 0x22c55e;
      if (componentId.includes('flap') || componentId.includes('aileron')) return 0x06b6d4;
      if (componentId.includes('radome')) return 0x2563eb;
      return 0x3b82f6;
    }
    if (contourMode === 'pressure') {
      if (componentId.includes('radome') || componentId.includes('slat')) return 0xef4444;
      if (componentId.includes('wing')) return 0x3b82f6;
      if (componentId.includes('flap')) return 0xf59e0b;
      if (componentId.includes('fan') || componentId.includes('engine_core')) return 0xf97316;
      return 0x10b981;
    }
    if (contourMode === 'lift_dist') {
      if (componentId.includes('wing')) return 0xef4444;
      if (componentId.includes('flap')) return 0xf97316;
      if (componentId.includes('sharklet')) return 0x22c55e;
      if (componentId.includes('h_stabilizer') || componentId.includes('elevator')) return 0x3b82f6;
      return 0x64748b;
    }
    return null;
  };

  for (const item of refs.allMeshes) {
    const mat = item.mesh.material as THREE.MeshPhysicalMaterial;
    const isSelected = selectedComponentId === item.componentId;
    const contourColor = getContourColor(item.componentId, item.compositeColor);

    mat.clippingPlanes = clippingPlane ? [clippingPlane] : [];
    mat.clipShadows = Boolean(clippingPlane);
    mat.side = clippingPlane || cutawayMode === 'cutaway' ? THREE.DoubleSide : THREE.FrontSide;

    if (renderMode === 'wireframe') {
      mat.transparent = true;
      mat.opacity = 0.14;
      mat.depthWrite = false;
    } else if (renderMode === 'xray') {
      mat.transparent = true;
      mat.opacity = isSelected ? 0.88 : 0.32;
      mat.depthWrite = isSelected;
    } else if (
      showGhostShell &&
      (refs.fuselageUpperShells.includes(item.mesh) ||
        item.mesh === refs.nacelleLeftUpper ||
        item.mesh === refs.nacelleRightUpper)
    ) {
      mat.transparent = true;
      mat.opacity = 0.25;
      mat.depthWrite = false;
    } else if (showUpperShell || cutawayMode === 'cutaway') {
      mat.transparent = false;
      mat.opacity = 1.0;
      mat.depthWrite = true;
    } else {
      mat.transparent = false;
      mat.opacity = 1.0;
      mat.depthWrite = true;
    }

    const useVertColors =
      Boolean(item.hasVertexColors) &&
      contourMode === 'cad_metallic' &&
      !isSelected;
    if (mat.vertexColors !== useVertColors) {
      mat.vertexColors = useVertColors;
      mat.needsUpdate = true;
    }

    if (isSelected) {
      mat.color.setHex(0xfbbf24);
      mat.emissive.setHex(0x78350f);
      mat.emissiveIntensity = 0.38;
    } else if (contourColor !== null) {
      mat.color.setHex(contourColor);
      mat.emissive.setHex(0x000000);
      mat.emissiveIntensity = 0;
    } else if (useVertColors) {
      mat.color.setHex(0xffffff);
      mat.emissive.setHex(0x000000);
      mat.emissiveIntensity = 0;
    } else {
      mat.color.setHex(item.baseColor);
      mat.emissive.setHex(0x000000);
      mat.emissiveIntensity = 0;
    }
  }
}
