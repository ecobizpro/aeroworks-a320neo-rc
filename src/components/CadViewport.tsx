import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CAD_COMPONENTS } from '../data/components';
import {
  applyCadVisualStyles,
  TwinJetAssemblyRefs,
  buildTwinJetCadAssembly,
} from '../three/buildTwinJetModel';
import {
  CfdAndForceRefs,
  createCfdAndForceOverlays,
  updateCfdAndForces,
} from '../three/cfdAndForces';
import {
  AeroResults,
  CameraPreset,
  CfdContourMode,
  CutawayMode,
  FlightParams,
  Language,
  MotionControlMode,
  RenderMode,
} from '../types/cad';

export interface CadViewportHandle {
  captureSnapshot: () => void;
}

interface CadViewportProps {
  lang: Language;
  flightParams: FlightParams;
  aero: AeroResults;
  motionMode: MotionControlMode;
  renderMode: RenderMode;
  cutawayMode: CutawayMode;
  contourMode: CfdContourMode;
  sectionView: boolean;
  explodePct: number;
  showStreamlines: boolean;
  showMeshOverlay: boolean;
  showForceVectors: boolean;
  isPropRunning: boolean;
  selectedComponentId: string | null;
  hiddenComponentIds: Set<string>;
  cameraPreset: CameraPreset;
  onSelectCameraPreset: (preset: CameraPreset) => void;
  onSelectComponent: (id: string | null) => void;
}

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  iso: { pos: [-28, 13, -29], target: [0, -0.5, 0] },
  front: { pos: [0, 2.5, -38], target: [0, -0.5, 0] },
  side: { pos: [-52, 2.2, 0], target: [0, -0.4, 0] },
  top: { pos: [0, 48, 0.1], target: [0, 0, 0] },
  wing_prop: { pos: [-14, 3.2, -13.5], target: [-5.75, -0.8, -3.2] },
  nose_gear: { pos: [2.95, -1.95, -15.65], target: [0, -2.18, -13.08] },
};

export const CadViewport = forwardRef<CadViewportHandle, CadViewportProps>(
  function CadViewport(props, ref) {
    const {
      lang,
      flightParams,
      aero,
      motionMode,
      renderMode,
      cutawayMode,
      contourMode,
      sectionView,
      explodePct,
      showStreamlines,
      showMeshOverlay,
      showForceVectors,
      isPropRunning,
      selectedComponentId,
      hiddenComponentIds,
      cameraPreset,
      onSelectCameraPreset,
      onSelectComponent,
    } = props;

    const containerRef = useRef<HTMLDivElement>(null);
    const [contextLost, setContextLost] = useState(false);
    const [mobileHudOpen, setMobileHudOpen] = useState(false);

    // Refs synced with latest props without re-mounting WebGL
    const stateRef = useRef(props);
    stateRef.current = props;

    const sceneRefs = useRef<{
      renderer: THREE.WebGLRenderer;
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      controls: OrbitControls;
      assembly: TwinJetAssemblyRefs;
      cfd: CfdAndForceRefs;
      gridHelper: THREE.GridHelper;
      clippingPlane: THREE.Plane;
      cameraTransition: {
        active: boolean;
        pos: THREE.Vector3;
        target: THREE.Vector3;
      };
    } | null>(null);

    useImperativeHandle(ref, () => ({
      captureSnapshot: () => {
        const ctx = sceneRefs.current;
        if (!ctx) return;
        ctx.renderer.render(ctx.scene, ctx.camera);
        const url = ctx.renderer.domElement.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = url;
        a.download = `TwinJet40_RC_1_36_EDF_${Date.now()}.png`;
        a.click();
      },
    }));

    // Initialize WebGL Scene once
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const isSoftwareGl = (() => {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      })();

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
      );
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.localClippingEnabled = true;

      const width = container.clientWidth || 800;
      const height = container.clientHeight || 600;
      renderer.setSize(width, height);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      container.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const handleContextRestored = () => {
        setContextLost(false);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener(
        'webglcontextrestored',
        handleContextRestored
      );

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xdde6f0);
      scene.fog = new THREE.Fog(0xdde6f0, 75, 190);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      scene.environment = pmremGenerator.fromScene(
        new RoomEnvironment(),
        0.04
      ).texture;
      pmremGenerator.dispose();

      const camera = new THREE.PerspectiveCamera(38, width / height, 0.25, 350);
      camera.position.set(-28, 13, -29);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.minDistance = 2.2;
      controls.maxDistance = 95;
      controls.target.set(0, -0.5, 0);

      const cameraTransition = {
        active: false,
        pos: new THREE.Vector3(-28, 13, -29),
        target: new THREE.Vector3(0, -0.5, 0),
      };

      controls.addEventListener('start', () => {
        cameraTransition.active = false;
      });

      // 3-point CAD studio lighting
      const hemiLight = new THREE.HemisphereLight(0xf0f7ff, 0x94a3b8, 0.85);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.55);
      keyLight.position.set(-22, 34, -24);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.left = -26;
      keyLight.shadow.camera.right = 26;
      keyLight.shadow.camera.top = 26;
      keyLight.shadow.camera.bottom = -26;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xbfdbfe, 0.65);
      rimLight.position.set(26, 14, 28);
      scene.add(rimLight);

      // Studio CAD Floor Grid & Ground Contact Shadow Plane
      const gridHelper = new THREE.GridHelper(90, 45, 0x94a3b8, 0xcbd5e1);
      gridHelper.position.y = -4.2;
      (gridHelper.material as THREE.Material).transparent = true;
      (gridHelper.material as THREE.Material).opacity = 0.55;
      scene.add(gridHelper);

      const shadowPlaneGeo = new THREE.PlaneGeometry(90, 90);
      shadowPlaneGeo.rotateX(-Math.PI / 2);
      const shadowPlaneMat = new THREE.ShadowMaterial({ opacity: 0.16 });
      const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
      shadowPlane.position.y = -4.18;
      shadowPlane.receiveShadow = true;
      scene.add(shadowPlane);

      // Airport Runway & Parking Apron Strip (sits flush beneath tires at y = -3.30)
      const runwayGroup = new THREE.Group();
      runwayGroup.position.y = -3.31;
      const tarmacGeo = new THREE.PlaneGeometry(24, 128);
      tarmacGeo.rotateX(-Math.PI / 2);
      const tarmacMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.88,
        metalness: 0.05,
      });
      const tarmacMesh = new THREE.Mesh(tarmacGeo, tarmacMat);
      tarmacMesh.receiveShadow = true;
      runwayGroup.add(tarmacMesh);

      const whiteStripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
      const yellowLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

      // Runway Left & Right Edge Lines
      [-10.8, 10.8].forEach((xEdge) => {
        const edgeGeo = new THREE.PlaneGeometry(0.35, 126);
        edgeGeo.rotateX(-Math.PI / 2);
        const edge = new THREE.Mesh(edgeGeo, whiteStripeMat);
        edge.position.set(xEdge, 0.012, 0);
        runwayGroup.add(edge);
      });

      // Scrolling Runway Centerline Dashes
      const runwayDashes: THREE.Mesh[] = [];
      const dashSegGeo = new THREE.PlaneGeometry(0.45, 4.2);
      dashSegGeo.rotateX(-Math.PI / 2);
      for (let z = -56; z <= 56; z += 8) {
        const dash = new THREE.Mesh(dashSegGeo, whiteStripeMat);
        dash.position.set(0, 0.015, z);
        runwayGroup.add(dash);
        runwayDashes.push(dash);
      }

      // Parking Apron Nose-Wheel Stop Bar (shown during Parkir)
      const parkingStopBar = new THREE.Mesh(
        new THREE.PlaneGeometry(4.6, 0.28).rotateX(-Math.PI / 2),
        yellowLineMat
      );
      parkingStopBar.position.set(0, 0.02, -13.1);
      runwayGroup.add(parkingStopBar);

      scene.add(runwayGroup);

      // Storm / Severe Weather Rain & Crosswind Shear Streaks
      const stormGroup = new THREE.Group();
      const stormStreakGeo = new THREE.BoxGeometry(0.035, 0.035, 2.2);
      const stormStreakMat = new THREE.MeshBasicMaterial({
        color: 0xcbd5e1,
        transparent: true,
        opacity: 0.58,
      });
      const stormStreaks: THREE.Mesh[] = [];
      for (let i = 0; i < 65; i++) {
        const s = new THREE.Mesh(stormStreakGeo, stormStreakMat);
        s.position.set(
          ((i * 19) % 44) - 22,
          ((i * 13) % 18) - 6,
          ((i * 23) % 52) - 26
        );
        s.raycast = () => {};
        stormGroup.add(s);
        stormStreaks.push(s);
      }
      stormGroup.visible = false;
      scene.add(stormGroup);

      // Build TwinJet-40 SolidWorks Assembly + CFD Overlays
      const assembly = buildTwinJetCadAssembly();
      scene.add(assembly.root);

      const cfd = createCfdAndForceOverlays();
      assembly.root.add(cfd.streamlinesGroup);
      assembly.root.add(cfd.forceVectorsGroup);

      const clippingPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);

      sceneRefs.current = {
        renderer,
        scene,
        camera,
        controls,
        assembly,
        cfd,
        gridHelper,
        clippingPlane,
        cameraTransition,
      };

      // Initial style sync
      applyCadVisualStyles(assembly, {
        renderMode: stateRef.current.renderMode,
        cutawayMode: stateRef.current.cutawayMode,
        contourMode: stateRef.current.contourMode,
        selectedComponentId: stateRef.current.selectedComponentId,
        hiddenComponentIds: stateRef.current.hiddenComponentIds,
        clippingPlane: stateRef.current.sectionView ? clippingPlane : null,
      });

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // Raycasting for component click selection
      const raycaster = new THREE.Raycaster();
      raycaster.layers.set(1);
      const pointer = new THREE.Vector2();
      let downPos = { x: 0, y: 0 };

      const onPointerDown = (e: PointerEvent) => {
        downPos = { x: e.clientX, y: e.clientY };
      };
      const onPointerUp = (e: PointerEvent) => {
        const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
        if (dist > 5) return; // Ignore orbit drags

        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(assembly.root.children, true);
        if (hits.length > 0) {
          let obj: THREE.Object3D | null = hits[0].object;
          while (obj && !obj.userData.componentId) {
            obj = obj.parent;
          }
          if (obj?.userData.componentId) {
            stateRef.current.onSelectComponent(obj.userData.componentId);
          }
        }
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      // Resize observer
      const resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const w = entry.contentRect.width;
          const h = entry.contentRect.height;
          if (w > 0 && h > 0) {
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
          }
        }
      });
      resizeObserver.observe(container);

      // Animation loop with Software WebGL pacing
      let frameId = 0;
      let disposed = false;
      let lastTime = performance.now();
      let currentExplode = 0;
      let currentFlap = 0;
      let currentSlat = 0;
      let currentAileron = 0;
      let currentElevator = 0;
      let currentRudder = 0;
      let currentNoseSteer = 0;
      let currentSpoiler = 0;
      let currentGear = 1;
      let currentAoA = 0;
      let currentBank = 0;
      let currentYaw = 0;
      let currentHeave = 0;
      const clearSkyColor = new THREE.Color(0xdde6f0);
      const stormSkyColor = new THREE.Color(0x9fb1c7);
      let elapsedVis = 0;

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || !gl.fenceSync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const tick = () => {
        if (disposed) return;
        const now = performance.now();
        const dt = Math.min(0.1, (now - lastTime) / 1000);
        lastTime = now;

        const st = stateRef.current;
        const fp = st.flightParams;

        // Smooth camera preset damping
        if (cameraTransition.active) {
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            cameraTransition.pos.x,
            6.5,
            dt
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            cameraTransition.pos.y,
            6.5,
            dt
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            cameraTransition.pos.z,
            6.5,
            dt
          );
          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            cameraTransition.target.x,
            6.5,
            dt
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            cameraTransition.target.y,
            6.5,
            dt
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            cameraTransition.target.z,
            6.5,
            dt
          );
          if (
            camera.position.distanceTo(cameraTransition.pos) < 0.05 &&
            controls.target.distanceTo(cameraTransition.target) < 0.05
          ) {
            cameraTransition.active = false;
          }
        }

        // Smoothly damp Explode factor
        const targetExplode = st.explodePct / 100;
        currentExplode = THREE.MathUtils.damp(currentExplode, targetExplode, 7, dt);
        for (const spec of CAD_COMPONENTS) {
          const grp = assembly.componentGroups[spec.id];
          if (grp) {
            grp.position.set(
              spec.explodeVec[0] * currentExplode,
              spec.explodeVec[1] * currentExplode,
              spec.explodeVec[2] * currentExplode
            );
          }
        }

        // Smoothly damp control surfaces & kinematics
        currentFlap = THREE.MathUtils.damp(currentFlap, fp.flapDeg, 8, dt);
        currentSlat = THREE.MathUtils.damp(currentSlat, fp.slatDeg, 8, dt);
        currentAileron = THREE.MathUtils.damp(currentAileron, fp.aileronDeg, 10, dt);
        currentElevator = THREE.MathUtils.damp(currentElevator, fp.elevatorDeg, 10, dt);
        currentRudder = THREE.MathUtils.damp(currentRudder, fp.rudderDeg, 10, dt);
        currentNoseSteer = THREE.MathUtils.damp(currentNoseSteer, fp.noseSteerDeg, 10, dt);
        currentSpoiler = THREE.MathUtils.damp(currentSpoiler, fp.spoilerDeg, 10, dt);
        currentGear = THREE.MathUtils.damp(
          currentGear,
          fp.gearDown ? 1 : 0,
          6,
          dt
        );
        elapsedVis += dt;
        const isStorm = fp.weatherCondition === 'turbulence_storm';
        const onGround =
          fp.flightPhase !== 'cruise' && fp.flightPhase !== 'cruise_storm';

        // Smoothly transition sky/fog tint for clear vs severe storm weather
        const bgCol = scene.background as THREE.Color;
        bgCol.lerp(isStorm ? stormSkyColor : clearSkyColor, Math.min(1, dt * 3));
        if (scene.fog) {
          scene.fog.color.copy(bgCol);
        }

        const gustPitchVis = isStorm ? fp.gustAoADeltaDeg * 0.65 : 0;
        const targetVisualAoA =
          (fp.flightPhase === 'parked'
            ? 0
            : fp.flightPhase === 'takeoff'
            ? fp.angleOfAttackDeg * 0.55
            : fp.flightPhase === 'landing'
            ? fp.angleOfAttackDeg * 0.45
            : fp.angleOfAttackDeg * 0.65) + gustPitchVis;
        currentAoA = THREE.MathUtils.damp(currentAoA, targetVisualAoA, 6, dt);

        const gustBank = isStorm
          ? Math.sin(elapsedVis * 2.4) * 5.2 - fp.aileronDeg * 0.3
          : onGround
          ? 0
          : -fp.aileronDeg * 0.35;
        currentBank = THREE.MathUtils.damp(currentBank, gustBank, 5.5, dt);

        const targetYaw = isStorm
          ? (fp.crosswindGustMs * 0.14) - fp.rudderDeg * 0.18
          : 0;
        currentYaw = THREE.MathUtils.damp(currentYaw, targetYaw, 5, dt);

        const targetHeave = isStorm
          ? fp.gustAoADeltaDeg * 0.14 + Math.sin(elapsedVis * 5.2) * 0.08
          : fp.flightPhase === 'takeoff'
          ? Math.max(0, (currentAoA - 2) * 0.14)
          : 0;
        currentHeave = THREE.MathUtils.damp(currentHeave, targetHeave, 6, dt);

        // Aircraft attitude pitch, yaw, roll & vertical gust heave
        assembly.root.rotation.x = THREE.MathUtils.degToRad(currentAoA);
        assembly.root.rotation.y = THREE.MathUtils.degToRad(currentYaw);
        assembly.root.rotation.z = THREE.MathUtils.degToRad(currentBank);
        assembly.root.position.y = currentHeave;

        // Storm wind-shear & rain streaks
        stormGroup.visible = isStorm;
        if (isStorm) {
          const crossRate = fp.crosswindGustMs * 0.75;
          for (const stMesh of stormStreaks) {
            stMesh.position.z += (38 + fp.airspeedMs * 0.12) * dt;
            stMesh.position.x += crossRate * dt;
            stMesh.position.y -= 11 * dt;
            stMesh.rotation.y = Math.atan2(crossRate, 45);
            if (stMesh.position.z > 26) stMesh.position.z = -26;
            if (stMesh.position.x > 22) stMesh.position.x = -22;
            if (stMesh.position.x < -22) stMesh.position.x = 22;
            if (stMesh.position.y < -6) stMesh.position.y = 12;
          }
        }

        // Runway & Parking Apron visibility + groundspeed scroll
        runwayGroup.visible = onGround;
        gridHelper.visible = !onGround;
        parkingStopBar.visible = fp.flightPhase === 'parked';

        if (onGround && fp.airspeedMs > 0.5) {
          const groundSpeedVisual = Math.min(45, fp.airspeedMs * 0.48);
          for (const dash of runwayDashes) {
            dash.position.z += groundSpeedVisual * dt;
            if (dash.position.z > 60) {
              dash.position.z -= 120;
            }
          }
          // Spin all 6 spoked wheels proportional to ground speed
          const wheelOmega = fp.airspeedMs * 0.22;
          for (const wg of assembly.wheelSpinGroups) {
            wg.rotation.x -= wheelOmega * dt;
          }
        }

        // Nose Wheel Steering (NWS ±45 deg)
        assembly.noseWheelSteerPivot.rotation.y = -THREE.MathUtils.degToRad(
          currentNoseSteer
        );

        // Fowler flaps translate aft (+Z) & droop down (-Y) & pitch down
        const flapFrac = currentFlap / 40;
        const flapRad = THREE.MathUtils.degToRad(currentFlap);
        assembly.flapLeftGroup.position.set(-1.75, -0.75 - flapFrac * 0.45, 1.3 + flapFrac * 0.72);
        assembly.flapRightGroup.position.set(1.75, -0.75 - flapFrac * 0.45, 1.3 + flapFrac * 0.72);
        assembly.flapLeftGroup.rotation.x = -flapRad * 0.85;
        assembly.flapRightGroup.rotation.x = -flapRad * 0.85;

        // Slats translate forward (-Z) & droop (-Y)
        const slatFrac = currentSlat / 27;
        assembly.slatsGroup.position.set(0, -slatFrac * 0.28, -slatFrac * 0.48);

        // Differential Ailerons (+deg = right roll => left down, right up)
        const ailRad = THREE.MathUtils.degToRad(currentAileron);
        assembly.aileronLeftPivot.rotation.x = -ailRad;
        assembly.aileronRightPivot.rotation.x = ailRad;

        // Elevators (+deg = nose up => trailing edge up)
        const elvRad = THREE.MathUtils.degToRad(currentElevator);
        assembly.elevatorLeftPivot.rotation.x = elvRad;
        assembly.elevatorRightPivot.rotation.x = elvRad;

        // Rudder (+deg = yaw right)
        assembly.rudderPivot.rotation.y = -THREE.MathUtils.degToRad(currentRudder);

        // Spoilers hinge upward + differential roll-spoiler mixing
        const spRad = THREE.MathUtils.degToRad(currentSpoiler);
        const rollMixLeft = isStorm || Math.abs(currentAileron) > 4
          ? Math.max(0, -ailRad * 0.45)
          : 0;
        const rollMixRight = isStorm || Math.abs(currentAileron) > 4
          ? Math.max(0, ailRad * 0.45)
          : 0;
        assembly.spoilersLeftPivots.forEach((p, idx) => {
          p.rotation.x = spRad + (idx >= 2 ? rollMixLeft : 0);
        });
        assembly.spoilersRightPivots.forEach((p, idx) => {
          p.rotation.x = spRad + (idx >= 2 ? rollMixRight : 0);
        });

        // Landing Gear deploy/retract
        assembly.landingGearGroup.scale.y = Math.max(0.01, currentGear);
        assembly.landingGearGroup.position.y = (1 - currentGear) * 1.45;
        assembly.landingGearGroup.visible = currentGear > 0.04;

        // Live micro-servo arm & retract motorizer leadscrew articulation
        const act = assembly.actuatorRefs;
        act.flapServoArmLeft.rotation.y = flapRad * 1.1;
        act.flapServoArmRight.rotation.y = -flapRad * 1.1;
        act.aileronServoArmLeft.rotation.y = -ailRad * 1.15;
        act.aileronServoArmRight.rotation.y = ailRad * 1.15;
        act.spoilerServoArmLeft.rotation.y = spRad * 1.1;
        act.spoilerServoArmRight.rotation.y = -spRad * 1.1;
        act.elevatorServoArm.rotation.y = elvRad * 1.25;
        act.rudderServoArm.rotation.y = -THREE.MathUtils.degToRad(currentRudder) * 1.2;
        act.nwsServoArm.rotation.y = -THREE.MathUtils.degToRad(currentNoseSteer) * 0.9;
        const retractSpin = currentGear * Math.PI * 12;
        act.noseRetractScrew.rotation.z = retractSpin;
        act.mainRetractScrewLeft.rotation.z = retractSpin;
        act.mainRetractScrewRight.rotation.z = retractSpin;

        // Spin Dual 18-Blade Titanium Turbojet Intake Fans (N1%) & Exhaust Glow
        if (st.isPropRunning) {
          const leftSpeed = (st.aero.n1PctLeft / 100) * 14.0;
          const rightSpeed = (st.aero.n1PctRight / 100) * 14.0;
          assembly.fanRotorLeft.rotation.z += leftSpeed * dt;
          assembly.fanRotorRight.rotation.z -= rightSpeed * dt;
        }

        const glowLMat = assembly.jetGlowLeft.material as THREE.MeshBasicMaterial;
        const glowRMat = assembly.jetGlowRight.material as THREE.MeshBasicMaterial;
        glowLMat.opacity = st.isPropRunning
          ? Math.min(0.92, (fp.throttleLeftPct / 100) * 0.9)
          : 0.08;
        glowRMat.opacity = st.isPropRunning
          ? Math.min(0.92, (fp.throttleRightPct / 100) * 0.9)
          : 0.08;

        // Update CFD streamlines & 3D force vectors
        cfd.streamlinesGroup.visible = st.showStreamlines;
        cfd.forceVectorsGroup.visible = st.showForceVectors;
        updateCfdAndForces(cfd, dt, fp, st.aero, st.isPropRunning, st.lang);

        controls.update();
        renderer.render(scene, camera);

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        resizeObserver.disconnect();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener(
          'webglcontextrestored',
          handleContextRestored
        );
        controls.dispose();
        cfd.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, []);

    // Sync CAD visual styles whenever state changes
    useEffect(() => {
      const ctx = sceneRefs.current;
      if (!ctx) return;

      applyCadVisualStyles(ctx.assembly, {
        renderMode,
        cutawayMode,
        contourMode,
        selectedComponentId,
        hiddenComponentIds,
        clippingPlane: sectionView ? ctx.clippingPlane : null,
      });

      // Mesh overlay toggle shows structural CFD surface triangulation
      for (const wf of ctx.assembly.wireframeOverlays) {
        wf.visible = showMeshOverlay || renderMode === 'wireframe';
      }
    }, [
      renderMode,
      cutawayMode,
      contourMode,
      sectionView,
      showMeshOverlay,
      selectedComponentId,
      hiddenComponentIds,
    ]);

    // Trigger smooth camera preset transition
    useEffect(() => {
      const ctx = sceneRefs.current;
      if (!ctx) return;
      const preset = CAMERA_PRESETS[cameraPreset];
      ctx.cameraTransition.pos.set(...preset.pos);
      ctx.cameraTransition.target.set(...preset.target);
      ctx.cameraTransition.active = true;
    }, [cameraPreset]);

    const presetButtons: { id: CameraPreset; labelEn: string; labelId: string }[] = [
      { id: 'iso', labelEn: 'Isometric', labelId: 'Isometrik' },
      { id: 'front', labelEn: 'Front', labelId: 'Depan' },
      { id: 'side', labelEn: 'Side', labelId: 'Samping' },
      { id: 'top', labelEn: 'Top', labelId: 'Atas' },
      { id: 'wing_prop', labelEn: 'Wing & Jet Focus', labelId: 'Fokus Sayap & Jet' },
      { id: 'nose_gear', labelEn: 'Nose Gear', labelId: 'Roda Depan' },
    ];

    const vMax = Math.max(aero.jetVelocityMs, flightParams.airspeedMs * 1.45, 5).toFixed(1);
    const vMin = Math.max(0.5, flightParams.airspeedMs * 0.2).toFixed(1);

    return (
      <div className="relative w-full h-full overflow-hidden select-none bg-[#dde6f0]">
        {/* Dedicated Three.js Canvas Mount */}
        <div
          ref={containerRef}
          className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
        />

        {contextLost && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-100/90 z-30 p-4">
            <div className="px-5 py-3.5 bg-white border border-slate-300 rounded-lg shadow-sm text-xs sm:text-sm text-slate-800 text-center">
              {lang === 'id'
                ? 'Konteks WebGL terputus. Memulihkan tampilan CAD 3D...'
                : 'WebGL context lost. Restoring 3D CAD viewport...'}
            </div>
          </div>
        )}

        {/* Top-center Camera Preset Selector (horizontally scrollable on phones) */}
        <div className="absolute top-2.5 sm:top-3 left-1/2 -translate-x-1/2 z-10 max-w-[calc(100%-1rem)] flex items-center gap-0.5 bg-white/95 border border-slate-200 rounded-lg px-1 py-1 shadow-sm overflow-x-auto no-scrollbar">
          {presetButtons.map((b) => {
            const active = cameraPreset === b.id;
            return (
              <button
                key={b.id}
                onClick={() => onSelectCameraPreset(b.id)}
                className={`px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {lang === 'id' ? b.labelId : b.labelEn}
              </button>
            );
          })}
        </div>

        {/* Mobile HUD Legend Toggle Button (keeps 3D plane unobstructed on phones) */}
        <button
          onClick={() => setMobileHudOpen((o) => !o)}
          className={`sm:hidden absolute top-14 left-2.5 z-20 px-2 py-1 rounded-md text-[10px] font-bold border shadow-sm cursor-pointer ${
            mobileHudOpen
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white/95 text-slate-700 border-slate-200'
          }`}
        >
          {mobileHudOpen
            ? lang === 'id'
              ? 'Tutup HUD'
              : 'Hide HUD'
            : 'HUD'}
        </button>

        {/* RC Airframe Material Legend */}
        {contourMode === 'composite' && (
          <div
            className={`${
              mobileHudOpen ? 'block' : 'hidden sm:block'
            } absolute top-22 sm:top-14 right-2.5 sm:right-4 z-10 w-48 sm:w-56 bg-white/95 border border-slate-200 rounded-lg p-2.5 sm:p-3 shadow-sm space-y-1.5 sm:space-y-2`}
          >
            <div className="text-[11px] font-bold text-slate-900 leading-tight">
              {lang === 'id'
                ? 'Material Rangka RC 1:36'
                : 'RC 1:36 Airframe Materials'}
            </div>
            <div className="space-y-1.5 text-[10px]">
              <div className="flex items-start gap-2">
                <span className="w-3.5 h-3.5 rounded-sm bg-[#facc15] border border-amber-500 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-900">EPO / AFRP Tape</div>
                  <div className="text-slate-500 leading-tight">
                    Radome, Belly Skid, Flap Track &amp; Pylon Fairings
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="w-3.5 h-3.5 rounded-sm bg-[#ec4899] border border-pink-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-900">CFRP (Carbon Spar)</div>
                  <div className="text-slate-500 leading-tight">
                    Spars, Flaps, Spoilers, Aileron, LiPo Tray, Empennage
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="w-3.5 h-3.5 rounded-sm bg-[#06b6d4] border border-cyan-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-900">GFRP (Glass Tape)</div>
                  <div className="text-slate-500 leading-tight">
                    Leading Edge Slats, Fin Root Fairing
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2 pt-1 border-t border-slate-100">
                <span className="w-3.5 h-3.5 rounded-sm bg-[#e2e8f0] border border-slate-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-900">EPO / Al / Steel</div>
                  <div className="text-slate-500 leading-tight">
                    Fuselage, Wing Shell, 40 mm EDF Motor, Retract Struts
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CFD Colorbar Legend (shown when CFD contour or streamlines active) */}
        {contourMode !== 'composite' &&
          (contourMode !== 'cad_metallic' || showStreamlines) && (
          <div
            className={`${
              mobileHudOpen ? 'block' : 'hidden sm:block'
            } absolute top-22 sm:top-14 right-2.5 sm:right-4 z-10 w-32 sm:w-36 bg-white/95 border border-slate-200 rounded-lg p-2 sm:p-3 shadow-sm`}
          >
            <div className="text-[11px] font-semibold text-slate-800 leading-tight">
              {contourMode === 'pressure'
                ? lang === 'id'
                  ? 'Koef. Tekanan Cp'
                  : 'Pressure Coeff Cp'
                : contourMode === 'lift_dist'
                ? lang === 'id'
                  ? 'Distribusi Angkat'
                  : 'Lift Distribution'
                : lang === 'id'
                ? 'Kecepatan Aliran'
                : 'Velocity Magnitude'}
            </div>
            <div className="text-[10px] font-mono-tabular text-slate-500 mb-2">
              {contourMode === 'pressure'
                ? '[-]'
                : contourMode === 'lift_dist'
                ? '[N/m]'
                : '[m/s]'}
            </div>
            <div className="flex items-stretch gap-2.5 h-36">
              <div
                className="w-3 rounded-sm border border-slate-300"
                style={{
                  background:
                    'linear-gradient(to bottom, #ef4444 0%, #f59e0b 25%, #22c55e 50%, #06b6d4 75%, #2563eb 100%)',
                }}
              />
              <div className="flex flex-col justify-between text-[11px] font-mono-tabular text-slate-700 py-0.5">
                <span>{contourMode === 'pressure' ? '+1.00' : vMax}</span>
                <span>
                  {contourMode === 'pressure'
                    ? '+0.40'
                    : (Number(vMax) * 0.78).toFixed(1)}
                </span>
                <span>
                  {contourMode === 'pressure'
                    ? '-0.20'
                    : (Number(vMax) * 0.56).toFixed(1)}
                </span>
                <span>
                  {contourMode === 'pressure'
                    ? '-0.85'
                    : (Number(vMax) * 0.36).toFixed(1)}
                </span>
                <span>{contourMode === 'pressure' ? '-1.50' : vMin}</span>
              </div>
            </div>
          </div>
        )}

        {/* Force Vectors Legend (top-left of canvas when vectors visible) */}
        {showForceVectors && (
          <div
            className={`${
              mobileHudOpen ? 'block' : 'hidden sm:block'
            } absolute top-22 sm:top-14 left-2.5 sm:left-4 z-10 bg-white/95 border border-slate-200 rounded-lg px-2.5 sm:px-3 py-2 sm:py-2.5 shadow-sm text-[10px] sm:text-[11px] space-y-1 sm:space-y-1.5`}
          >
            <div className="font-semibold text-slate-800 text-xs">
              {lang === 'id' ? 'Vektor Gaya RC 1:36' : 'RC 1:36 Force Vectors'}
            </div>
            <div className="flex items-center justify-between gap-4 font-mono-tabular">
              <span className="text-sky-600 font-medium">
                ↑ {lang === 'id' ? 'Gaya Angkat (L)' : 'Lift (L)'}
              </span>
              <span className="text-slate-900">{aero.liftN.toFixed(2)} N</span>
            </div>
            <div className="flex items-center justify-between gap-4 font-mono-tabular">
              <span className="text-amber-600 font-medium">
                ↓ {lang === 'id' ? 'Gaya Berat (W)' : 'Weight (W)'}
              </span>
              <span className="text-slate-900">{aero.weightN.toFixed(2)} N</span>
            </div>
            <div className="flex items-center justify-between gap-4 font-mono-tabular">
              <span className="text-emerald-600 font-medium">
                ← {lang === 'id' ? 'Dorong EDF (T)' : 'EDF Thrust (T)'}
              </span>
              <span className="text-slate-900">{aero.thrustTotalN.toFixed(2)} N</span>
            </div>
            <div className="flex items-center justify-between gap-4 font-mono-tabular">
              <span className="text-rose-600 font-medium">
                → {lang === 'id' ? 'Gaya Hambat (D)' : 'Drag (D)'}
              </span>
              <span className="text-slate-900">{aero.dragN.toFixed(2)} N</span>
            </div>
            <div className="flex items-center justify-between gap-4 font-mono-tabular pt-1 border-t border-slate-100">
              <span className="text-red-600 font-medium">
                ⇠ {lang === 'id' ? 'Kecepatan (V)' : 'Velocity (V)'}
              </span>
              <span className="text-slate-900">
                {flightParams.airspeedMs.toFixed(1)} m/s
              </span>
            </div>
          </div>
        )}

        {/* RC Wind Gust / Gyro Advisory Card */}
        {flightParams.weatherCondition === 'turbulence_storm' && (
          <div className="absolute bottom-11 sm:bottom-14 right-2.5 sm:right-4 z-10 w-[220px] sm:w-64 max-w-[calc(100%-1.25rem)] bg-slate-900/92 text-slate-100 border border-amber-400/70 rounded-lg p-2 sm:p-2.5 shadow-md text-[9.5px] sm:text-[10px] space-y-1">
            <div className="flex items-center justify-between font-bold text-amber-300">
              <span>
                {lang === 'id'
                  ? 'HEMBUSAN ANGIN & KOREKSI GYRO'
                  : 'WIND GUST & GYRO CORRECTION'}
              </span>
              <span className="font-mono-tabular">
                {aero.loadFactorG.toFixed(2)} g
              </span>
            </div>
            <div className="flex justify-between font-mono-tabular text-slate-300">
              <span>Gust Δα / Crosswind:</span>
              <span>
                {flightParams.gustAoADeltaDeg > 0 ? '+' : ''}
                {flightParams.gustAoADeltaDeg.toFixed(1)}° ·{' '}
                {flightParams.crosswindGustMs > 0 ? '+' : ''}
                {flightParams.crosswindGustMs.toFixed(1)} m/s
              </span>
            </div>
            <div className="flex justify-between font-mono-tabular text-slate-300">
              <span>Gyro Spoiler / Ail / Rud:</span>
              <span className="text-sky-300">
                {flightParams.spoilerDeg}° / {flightParams.aileronDeg}° / {flightParams.rudderDeg}°
              </span>
            </div>
          </div>
        )}

        {/* Bottom-Left SolidWorks Coordinate Triad + Caption */}
        <div className="absolute bottom-2.5 sm:bottom-3 left-2.5 sm:left-3 z-10 pointer-events-none flex flex-col gap-1 max-w-[calc(100%-1.25rem)]">
          <svg
            width="56"
            height="56"
            viewBox="0 0 60 60"
            className="hidden sm:block overflow-visible"
          >
            <line x1="22" y1="38" x2="22" y2="10" stroke="#16a34a" strokeWidth="2.2" />
            <text x="19" y="7" fill="#16a34a" fontSize="10" fontWeight="700">
              Y
            </text>
            <line x1="22" y1="38" x2="48" y2="42" stroke="#dc2626" strokeWidth="2.2" />
            <text x="51" y="45" fill="#dc2626" fontSize="10" fontWeight="700">
              X
            </text>
            <line x1="22" y1="38" x2="8" y2="52" stroke="#2563eb" strokeWidth="2.2" />
            <text x="2" y="57" fill="#2563eb" fontSize="10" fontWeight="700">
              Z
            </text>
          </svg>
          <div className="text-[10px] sm:text-[11px] font-medium text-slate-700 bg-white/90 px-2 py-0.5 rounded border border-slate-200/80 truncate">
            *{motionMode === 'auto' ? 'AUTO FBW' : 'MANUAL'} ·{' '}
            {flightParams.flightPhase === 'parked'
              ? lang === 'id'
                ? 'Parkir'
                : 'Parked'
              : flightParams.flightPhase === 'takeoff'
              ? 'Take Off'
              : flightParams.flightPhase === 'cruise'
              ? 'Cruise'
              : flightParams.flightPhase === 'cruise_storm'
              ? lang === 'id'
                ? 'Cruise Badai'
                : 'Storm Cruise'
              : 'Landing'}{' '}
            · Flap {flightParams.flapDeg}° · Spl {flightParams.spoilerDeg}° · Elv{' '}
            {flightParams.elevatorDeg}° · Rud {flightParams.rudderDeg}°
          </div>
        </div>
      </div>
    );
  }
);
