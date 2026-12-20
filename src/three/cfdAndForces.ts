import * as THREE from 'three';
import { AeroResults, FlightParams, Language } from '../types/cad';

interface ForceLabelSprite {
  sprite: THREE.Sprite;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  lastText: string;
  accentHex: string;
}

export interface CfdAndForceRefs {
  streamlinesGroup: THREE.Group;
  forceVectorsGroup: THREE.Group;
  flowParticles: THREE.InstancedMesh;
  streamCurves: THREE.CatmullRomCurve3[];
  particleProgress: Float32Array;
  particleCurveIdx: Uint8Array;
  liftArrow: THREE.ArrowHelper;
  weightArrow: THREE.ArrowHelper;
  dragArrow: THREE.ArrowHelper;
  thrustCenterArrow: THREE.ArrowHelper;
  thrustLeftArrow: THREE.ArrowHelper;
  thrustRightArrow: THREE.ArrowHelper;
  speedArrowGroup: THREE.Group;
  labels: {
    lift: ForceLabelSprite;
    weight: ForceLabelSprite;
    thrust: ForceLabelSprite;
    drag: ForceLabelSprite;
    speed: ForceLabelSprite;
  };
  dispose: () => void;
}

function velocityToRainbowColor(t: number): THREE.Color {
  // Fluent Velocity Magnitude colormap: Blue -> Cyan -> Green -> Yellow -> Red
  const clamped = Math.max(0, Math.min(1, t));
  const color = new THREE.Color();
  if (clamped < 0.25) {
    color.setRGB(0, clamped * 4, 1);
  } else if (clamped < 0.5) {
    color.setRGB(0, 1, 1 - (clamped - 0.25) * 4);
  } else if (clamped < 0.75) {
    color.setRGB((clamped - 0.5) * 4, 1, 0);
  } else {
    color.setRGB(1, 1 - (clamped - 0.75) * 4, 0);
  }
  return color;
}

function createForceLabelSprite(accentHex: string): ForceLabelSprite {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 112;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;

  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(7.8, 1.82, 1);
  sprite.renderOrder = 20;
  sprite.raycast = () => {};

  return {
    sprite,
    canvas,
    ctx,
    texture,
    lastText: '',
    accentHex,
  };
}

function updateForceLabelSprite(
  item: ForceLabelSprite,
  title: string,
  valueText: string
) {
  const key = `${title}|${valueText}`;
  if (item.lastText === key) return;
  item.lastText = key;

  const { ctx, canvas } = item;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Clean crisp pill card matching technical diagram typography
  const x = 8;
  const y = 8;
  const w = canvas.width - 16;
  const h = canvas.height - 16;
  const r = 16;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = item.accentHex;
  ctx.stroke();

  // Accent bar on left
  ctx.fillStyle = item.accentHex;
  ctx.fillRect(x + 14, y + 18, 8, h - 36);

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 31px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, x + 36, y + 34);

  ctx.fillStyle = item.accentHex;
  ctx.font = '700 26px "IBM Plex Mono", monospace';
  ctx.fillText(valueText, x + 36, y + 70);
  ctx.restore();

  item.texture.needsUpdate = true;
}

export function createCfdAndForceOverlays(): CfdAndForceRefs {
  const streamlinesGroup = new THREE.Group();
  streamlinesGroup.name = 'CFD_Streamlines';

  const forceVectorsGroup = new THREE.Group();
  forceVectorsGroup.name = 'Aerodynamic_Force_Vectors';

  const streamCurves: THREE.CatmullRomCurve3[] = [];

  const addRibbonCurve = (pts: THREE.Vector3[], intensity: number) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    streamCurves.push(curve);

    const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.032, 6, false);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: velocityToRainbowColor(intensity),
      transparent: true,
      opacity: 0.52,
    });
    const tube = new THREE.Mesh(tubeGeo, tubeMat);
    tube.raycast = () => {};
    streamlinesGroup.add(tube);
  };

  // Wing & Fuselage Streamlines (Nose -> Wing -> Tail)
  const wingXPositions = [-12.5, -8.8, -3.2, 3.2, 8.8, 12.5];
  wingXPositions.forEach((x, idx) => {
    const zLead = -11.5 + Math.abs(x) * 0.45;
    const yWing = -0.35 + (Math.abs(x) / 15) * 1.1;
    const intensity = idx === 2 || idx === 3 ? 0.76 : 0.6;
    addRibbonCurve(
      [
        new THREE.Vector3(x, yWing + 0.35, zLead - 9),
        new THREE.Vector3(x, yWing + 0.25, zLead - 2),
        new THREE.Vector3(x, yWing + 0.68, zLead + 2.5),
        new THREE.Vector3(x, yWing - 0.15, zLead + 8.5),
        new THREE.Vector3(x, yWing - 0.65, zLead + 17.5),
      ],
      intensity
    );
  });

  // High-Velocity Turbojet Intake Suction & Convergent Exhaust Jet Plumes (Left & Right Engines)
  [-5.75, 5.75].forEach((xEng) => {
    for (let k = 0; k < 5; k++) {
      const angle = (k * Math.PI * 2) / 5;
      const intakeR = 1.05;
      const nozzleR = k === 0 ? 0.15 : 0.46;
      const pts: THREE.Vector3[] = [
        new THREE.Vector3(
          xEng + Math.cos(angle) * (intakeR * 1.45),
          -1.12 + Math.sin(angle) * (intakeR * 1.45),
          -9.5
        ),
        new THREE.Vector3(
          xEng + Math.cos(angle) * intakeR,
          -1.12 + Math.sin(angle) * intakeR,
          -4.6
        ),
        new THREE.Vector3(
          xEng + Math.cos(angle) * (nozzleR * 1.1),
          -1.12 + Math.sin(angle) * (nozzleR * 1.1),
          -0.2
        ),
        new THREE.Vector3(
          xEng + Math.cos(angle) * nozzleR,
          -1.12 + Math.sin(angle) * nozzleR,
          7.5
        ),
        new THREE.Vector3(
          xEng + Math.cos(angle) * (nozzleR * 1.35),
          -1.12 + Math.sin(angle) * (nozzleR * 1.35),
          17.5
        ),
      ];
      addRibbonCurve(pts, 0.96);
    }
  });

  // Instanced flow particles moving along all curves
  const particleCount = streamCurves.length * 4;
  const partGeo = new THREE.SphereGeometry(0.09, 8, 8);
  const partMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const flowParticles = new THREE.InstancedMesh(partGeo, partMat, particleCount);
  flowParticles.frustumCulled = false;
  flowParticles.raycast = () => {};

  const particleProgress = new Float32Array(particleCount);
  const particleCurveIdx = new Uint8Array(particleCount);
  const tempColor = new THREE.Color();

  for (let i = 0; i < particleCount; i++) {
    const cIdx = i % streamCurves.length;
    particleCurveIdx[i] = cIdx;
    particleProgress[i] =
      (Math.floor(i / streamCurves.length) / 4 + Math.random() * 0.15) % 1;
    const isJet = cIdx >= wingXPositions.length;
    tempColor.copy(velocityToRainbowColor(isJet ? 0.97 : 0.62));
    flowParticles.setColorAt(i, tempColor);
  }
  if (flowParticles.instanceColor) {
    flowParticles.instanceColor.needsUpdate = true;
  }
  streamlinesGroup.add(flowParticles);

  // ==========================================================
  // 3D Force Vectors matching Reference Aerodynamic Diagram
  // ==========================================================
  // 1. Gaya Angkat (Lift) — Above fuselage pointing +Y
  const liftArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, 2.25, -1.0),
    6.2,
    0x2563eb,
    1.15,
    0.6
  );
  // 2. Gaya Berat (Weight) — Below fuselage pointing -Y
  const weightArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(0, -1.95, -1.0),
    6.2,
    0x1d4ed8,
    1.15,
    0.6
  );
  // 3. Gaya Hambat (Drag) — Aft of tail pointing +Z
  const dragArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(0, 0.25, 19.8),
    5.2,
    0x2563eb,
    1.1,
    0.55
  );
  // 4. Gaya Dorong (Thrust) — Forward of nose pointing -Z + twin engine pods
  const thrustCenterArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 0, -1),
    new THREE.Vector3(0, 0.0, -19.2),
    5.5,
    0x2563eb,
    1.1,
    0.55
  );
  const thrustLeftArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 0, -1),
    new THREE.Vector3(-5.75, -1.12, -5.0),
    4.5,
    0x10b981,
    1.0,
    0.5
  );
  const thrustRightArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 0, -1),
    new THREE.Vector3(5.75, -1.12, -5.0),
    4.5,
    0x10b981,
    1.0,
    0.5
  );

  [
    liftArrow,
    weightArrow,
    dragArrow,
    thrustCenterArrow,
    thrustLeftArrow,
    thrustRightArrow,
  ].forEach((a) => {
    a.traverse((c) => {
      c.raycast = () => {};
    });
    forceVectorsGroup.add(a);
  });

  // 5. Kecepatan Pesawat (Aircraft Flight Speed) — Red Dashed Arrow beneath aircraft
  const speedArrowGroup = new THREE.Group();
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
  const dashGeo = new THREE.CylinderGeometry(0.11, 0.11, 1.35, 10);
  dashGeo.rotateX(Math.PI / 2);

  // Dashed segments running from Z = +14 back toward nose Z = -16.5 at Y = -3.75
  for (let z = 13.5; z >= -15.5; z -= 2.15) {
    const seg = new THREE.Mesh(dashGeo, dashMat);
    seg.position.set(0, -3.75, z);
    seg.raycast = () => {};
    speedArrowGroup.add(seg);
  }
  const speedConeGeo = new THREE.ConeGeometry(0.45, 1.35, 14);
  speedConeGeo.rotateX(-Math.PI / 2);
  const speedCone = new THREE.Mesh(speedConeGeo, dashMat);
  speedCone.position.set(0, -3.75, -17.4);
  speedCone.raycast = () => {};
  speedArrowGroup.add(speedCone);
  forceVectorsGroup.add(speedArrowGroup);

  // Floating High-DPI Bilingual Force Labels
  const labels = {
    lift: createForceLabelSprite('#0284c7'),
    weight: createForceLabelSprite('#d97706'),
    thrust: createForceLabelSprite('#059669'),
    drag: createForceLabelSprite('#e11d48'),
    speed: createForceLabelSprite('#dc2626'),
  };

  Object.values(labels).forEach((l) => forceVectorsGroup.add(l.sprite));

  const dispose = () => {
    Object.values(labels).forEach((l) => {
      l.texture.dispose();
      (l.sprite.material as THREE.SpriteMaterial).dispose();
    });
  };

  return {
    streamlinesGroup,
    forceVectorsGroup,
    flowParticles,
    streamCurves,
    particleProgress,
    particleCurveIdx,
    liftArrow,
    weightArrow,
    dragArrow,
    thrustCenterArrow,
    thrustLeftArrow,
    thrustRightArrow,
    speedArrowGroup,
    labels,
    dispose,
  };
}

const _dummyObj = new THREE.Object3D();
const _tmpPt = new THREE.Vector3();

export function updateCfdAndForces(
  refs: CfdAndForceRefs,
  deltaSec: number,
  params: FlightParams,
  aero: AeroResults,
  isRunning: boolean,
  lang: Language = 'id'
) {
  if (refs.streamlinesGroup.visible && isRunning) {
    const baseSpeed = Math.max(0.22, params.airspeedMs / 18);
    for (let i = 0; i < refs.particleProgress.length; i++) {
      const curveIdx = refs.particleCurveIdx[i];
      const isJetStream = curveIdx >= 6;
      const throttleAvg =
        (params.throttleLeftPct + params.throttleRightPct) / 200;
      const speedMult = isJetStream
        ? baseSpeed + throttleAvg * 1.15
        : baseSpeed;

      refs.particleProgress[i] =
        (refs.particleProgress[i] + deltaSec * speedMult * 0.8) % 1;
      refs.streamCurves[curveIdx].getPointAt(refs.particleProgress[i], _tmpPt);
      _dummyObj.position.copy(_tmpPt);
      _dummyObj.updateMatrix();
      refs.flowParticles.setMatrixAt(i, _dummyObj.matrix);
    }
    refs.flowParticles.instanceMatrix.needsUpdate = true;
  }

  // Scale arrow lengths to 1:36 RC force magnitudes (~6.4 N weight/lift, ~6.2 N max thrust)
  const toLenVertical = (newton: number) =>
    THREE.MathUtils.clamp((Math.abs(newton) / 6.5) * 6.2, 2.2, 10.5);
  const toLenHorizontal = (newton: number) =>
    THREE.MathUtils.clamp((Math.abs(newton) / 3.2) * 4.8, 2.0, 10.5);

  const lLen = toLenVertical(aero.liftN);
  const wLen = toLenVertical(aero.weightN);
  const dLen = toLenHorizontal(aero.dragN);
  const tTotLen = toLenHorizontal(aero.thrustTotalN);
  const tlLen = toLenHorizontal(aero.thrustLeftN);
  const trLen = toLenHorizontal(aero.thrustRightN);

  refs.liftArrow.setLength(lLen, Math.min(1.3, lLen * 0.25), 0.6);
  refs.weightArrow.setLength(wLen, Math.min(1.3, wLen * 0.25), 0.6);
  refs.dragArrow.setLength(dLen, Math.min(1.2, dLen * 0.26), 0.55);
  refs.thrustCenterArrow.setLength(tTotLen, Math.min(1.2, tTotLen * 0.26), 0.55);
  refs.thrustLeftArrow.setLength(tlLen, Math.min(1.0, tlLen * 0.28), 0.5);
  refs.thrustRightArrow.setLength(trLen, Math.min(1.0, trLen * 0.28), 0.5);

  const anyThrust = params.throttleLeftPct > 1 || params.throttleRightPct > 1;
  refs.thrustCenterArrow.visible = anyThrust;
  refs.thrustLeftArrow.visible = params.throttleLeftPct > 1;
  refs.thrustRightArrow.visible = params.throttleRightPct > 1;
  refs.labels.thrust.sprite.visible = anyThrust;

  // Position & update floating force diagram labels matching reference layout
  refs.labels.lift.sprite.position.set(0, 2.25 + lLen + 1.15, -1.0);
  refs.labels.weight.sprite.position.set(0, -1.95 - wLen - 1.15, -1.0);
  refs.labels.thrust.sprite.position.set(0, 1.35, -19.2 - tTotLen - 1.6);
  refs.labels.drag.sprite.position.set(0, 1.45, 19.8 + dLen + 1.6);
  refs.labels.speed.sprite.position.set(0, -5.25, -2.0);

  updateForceLabelSprite(
    refs.labels.lift,
    lang === 'id' ? 'Gaya Angkat (L)' : 'Lift Force (L)',
    `${aero.liftN.toFixed(2)} N`
  );
  updateForceLabelSprite(
    refs.labels.weight,
    lang === 'id' ? 'Gaya Berat (W)' : 'Weight Force (W)',
    `${aero.weightN.toFixed(2)} N (${Math.round(aero.totalMassKg * 1000)} g)`
  );
  updateForceLabelSprite(
    refs.labels.thrust,
    lang === 'id' ? 'Gaya Dorong EDF (T)' : 'EDF Thrust (T)',
    `${aero.thrustTotalN.toFixed(2)} N`
  );
  updateForceLabelSprite(
    refs.labels.drag,
    lang === 'id' ? 'Gaya Hambat (D)' : 'Drag Force (D)',
    `${aero.dragN.toFixed(2)} N`
  );
  updateForceLabelSprite(
    refs.labels.speed,
    lang === 'id' ? 'Kecepatan RC 1:36' : 'RC 1:36 Airspeed',
    `${flightLabelSpeed(params.airspeedMs)}`
  );
}

function flightLabelSpeed(airspeedMs: number): string {
  return `${airspeedMs.toFixed(1)} m/s · ${Math.round(airspeedMs * 3.6)} km/h`;
}
