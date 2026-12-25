import {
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
import { Language } from '../types/cad';

export type Part3DAngle = 'iso' | 'front' | 'side' | 'top' | 'bottom';
export type Part3DStyle = 'cad' | 'composite' | 'xray';
export type GearSubFocus = 'all' | 'nose' | 'retract' | 'main' | 'sp_wing' | 'sp_mech' | 'ail_mech' | 'flap_mech';

export interface Part3DPreviewHandle {
  captureDataUrl: () => string | null;
  resetCamera: () => void;
}

interface Part3DPreviewProps {
  componentId: string;
  lang: Language;
  viewStyle?: Part3DStyle;
  angle?: Part3DAngle;
  angleTrigger?: number;
  autoSpin?: boolean;
  showContext?: boolean;
  gearFocus?: GearSubFocus;
}

const ANGLE_DIRS: Record<Part3DAngle, THREE.Vector3> = {
  iso: new THREE.Vector3(-0.75, 0.48, -0.78).normalize(),
  front: new THREE.Vector3(0, 0.14, -1).normalize(),
  side: new THREE.Vector3(1, 0.08, 0).normalize(),
  top: new THREE.Vector3(0, 1, -0.06).normalize(),
  bottom: new THREE.Vector3(0, -1, -0.14).normalize(),
};

export const Part3DPreview = forwardRef<Part3DPreviewHandle, Part3DPreviewProps>(
  function Part3DPreview(
    {
      componentId,
      lang,
      viewStyle = 'cad',
      angle = 'iso',
      angleTrigger = 0,
      autoSpin = false,
      showContext = false,
      gearFocus = 'all',
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [contextLost, setContextLost] = useState(false);

    const ctxRef = useRef<{
      renderer: THREE.WebGLRenderer;
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      controls: OrbitControls;
      assembly: TwinJetAssemblyRefs;
      applyStyle: (id: string, style: Part3DStyle, context: boolean) => void;
      framePart: (id: string, ang: Part3DAngle, subFocus: GearSubFocus) => void;
    } | null>(null);

    const componentIdRef = useRef(componentId);
    componentIdRef.current = componentId;
    const styleRef = useRef(viewStyle);
    styleRef.current = viewStyle;
    const angleRef = useRef(angle);
    angleRef.current = angle;
    const autoSpinRef = useRef(autoSpin);
    autoSpinRef.current = autoSpin;
    const showContextRef = useRef(showContext);
    showContextRef.current = showContext;
    const gearFocusRef = useRef(gearFocus);
    gearFocusRef.current = gearFocus;

    useImperativeHandle(ref, () => ({
      captureDataUrl: () => {
        const ctx = ctxRef.current;
        if (!ctx) return null;
        ctx.renderer.render(ctx.scene, ctx.camera);
        return ctx.renderer.domElement.toDataURL('image/png');
      },
      resetCamera: () => {
        ctxRef.current?.framePart(
          componentIdRef.current,
          angleRef.current,
          gearFocusRef.current
        );
      },
    }));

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
      renderer.toneMappingExposure = 1.12;
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
      );

      const width = container.clientWidth || 320;
      const height = container.clientHeight || 220;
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
      scene.background = new THREE.Color(0xf1f5f9);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      scene.environment = pmremGenerator.fromScene(
        new RoomEnvironment(),
        0.04
      ).texture;
      pmremGenerator.dispose();

      const camera = new THREE.PerspectiveCamera(34, width / height, 0.04, 250);
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.08;
      controls.autoRotateSpeed = 2.1;

      const hemiLight = new THREE.HemisphereLight(0xffffff, 0x94a3b8, 0.95);
      scene.add(hemiLight);
      const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.5);
      keyLight.position.set(-18, 26, -20);
      scene.add(keyLight);
      const fillLight = new THREE.DirectionalLight(0xbfdbfe, 0.78);
      fillLight.position.set(18, 12, 22);
      scene.add(fillLight);
      const bottomLight = new THREE.DirectionalLight(0xe2e8f0, 0.55);
      bottomLight.position.set(4, -18, -8);
      scene.add(bottomLight);

      const assembly = buildTwinJetCadAssembly();
      scene.add(assembly.root);

      const applyStyle = (id: string, style: Part3DStyle, context: boolean) => {
        const hiddenSet = new Set<string>();
        if (!context) {
          for (const comp of CAD_COMPONENTS) {
            if (comp.id !== id) hiddenSet.add(comp.id);
          }
        }

        applyCadVisualStyles(assembly, {
          renderMode: style === 'xray' ? 'xray' : 'shaded_edges',
          cutawayMode: context ? 'cutaway' : 'closed',
          contourMode: style === 'composite' ? 'composite' : 'cad_metallic',
          selectedComponentId: null,
          hiddenComponentIds: hiddenSet,
          clippingPlane: null,
        });

        // Subtle translucent ghost shell when showing aircraft context
        if (context) {
          for (const item of assembly.allMeshes) {
            const isTarget = item.componentId === id;
            const mat = item.mesh.material as THREE.MeshPhysicalMaterial;
            if (!isTarget) {
              mat.transparent = true;
              mat.opacity = 0.08;
              mat.depthWrite = false;
            } else if (style !== 'xray') {
              mat.transparent = false;
              mat.opacity = 1.0;
              mat.depthWrite = true;
            } else {
              mat.transparent = true;
              mat.opacity = 0.72;
              mat.depthWrite = true;
            }
          }
        }
      };

      const framePart = (
        id: string,
        ang: Part3DAngle,
        subFocus: GearSubFocus
      ) => {
        const group = assembly.componentGroups[id];
        if (!group) return;
        group.updateWorldMatrix(true, true);

        const box = new THREE.Box3();
        if (id === 'landing_gear' && subFocus === 'nose') {
          box.set(
            new THREE.Vector3(-0.75, -3.32, -13.9),
            new THREE.Vector3(0.85, -1.05, -12.2)
          );
        } else if (id === 'landing_gear' && subFocus === 'retract') {
          box.set(
            new THREE.Vector3(-0.55, -1.55, -13.65),
            new THREE.Vector3(0.75, -0.92, -11.65)
          );
        } else if (id === 'landing_gear' && subFocus === 'main') {
          box.set(
            new THREE.Vector3(2.8, -3.35, -1.1),
            new THREE.Vector3(4.85, -0.75, 1.45)
          );
        } else if (id === 'spoilers' && subFocus === 'sp_wing') {
          box.set(
            new THREE.Vector3(-11.8, -0.9, 0.1),
            new THREE.Vector3(-4.1, 0.8, 3.35)
          );
        } else if (id === 'spoilers' && subFocus === 'sp_mech') {
          box.set(
            new THREE.Vector3(-9.1, -0.7, 0.85),
            new THREE.Vector3(-6.6, 0.55, 2.55)
          );
        } else if (id === 'aileron_left' && subFocus === 'ail_mech') {
          box.set(
            new THREE.Vector3(-14.1, -0.62, -0.35),
            new THREE.Vector3(-12.2, 0.42, 1.65)
          );
        } else if (id === 'aileron_right' && subFocus === 'ail_mech') {
          box.set(
            new THREE.Vector3(12.2, -0.62, -0.35),
            new THREE.Vector3(14.1, 0.42, 1.65)
          );
        } else if (id === 'flap_left' && subFocus === 'flap_mech') {
          box.set(
            new THREE.Vector3(-8.1, -1.05, 1.15),
            new THREE.Vector3(-5.6, 0.15, 3.65)
          );
        } else if (id === 'flap_right' && subFocus === 'flap_mech') {
          box.set(
            new THREE.Vector3(5.6, -1.05, 1.15),
            new THREE.Vector3(8.1, 0.15, 3.65)
          );
        } else {
          box.setFromObject(group);
        }
        if (box.isEmpty()) return;

        const center = new THREE.Vector3();
        const size = new THREE.Vector3();
        box.getCenter(center);
        box.getSize(size);

        const maxDim = Math.max(size.x, size.y, size.z, 0.75);
        const fovRad = THREE.MathUtils.degToRad(camera.fov);
        const dist = (maxDim / (2 * Math.tan(fovRad / 2))) * 1.38;

        let dir = ANGLE_DIRS[ang].clone();
        if (ang === 'iso') {
          if (id === 'landing_gear' && subFocus === 'retract') {
            dir.set(0.82, 0.55, -0.58).normalize();
          } else if (id === 'landing_gear' && subFocus === 'nose') {
            dir.set(0.82, 0.18, -0.76).normalize();
          } else if (id === 'aileron_left' && subFocus === 'ail_mech') {
            dir.set(-0.68, -0.35, -0.72).normalize();
          } else if (id === 'aileron_right' && subFocus === 'ail_mech') {
            dir.set(0.68, -0.35, -0.72).normalize();
          } else if (id === 'flap_left' && subFocus === 'flap_mech') {
            dir.set(-0.74, -0.28, -0.62).normalize();
          } else if (id === 'flap_right' && subFocus === 'flap_mech') {
            dir.set(0.74, -0.28, -0.62).normalize();
          } else if (
            id.includes('wing_right') ||
            id.includes('aileron_right') ||
            id.includes('flap_right') ||
            id.includes('engine_nacelle_right') ||
            id.includes('engine_core_right') ||
            id.includes('fan_right')
          ) {
            dir.set(0.75, 0.48, -0.78).normalize();
          }
        }

        camera.position.copy(center).addScaledVector(dir, dist);
        controls.target.copy(center);
        controls.minDistance = Math.max(0.28, maxDim * 0.22);
        controls.maxDistance = Math.max(18, maxDim * 8);
        controls.update();
      };

      ctxRef.current = {
        renderer,
        scene,
        camera,
        controls,
        assembly,
        applyStyle,
        framePart,
      };

      applyStyle(componentIdRef.current, styleRef.current, showContextRef.current);
      framePart(componentIdRef.current, angleRef.current, gearFocusRef.current);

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

      let frameId = 0;
      let disposed = false;
      let t = 0;

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || !gl.fenceSync) {
          frameId = window.setTimeout(cb, 90);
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
            frameId = window.setTimeout(cb, 90);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const tick = () => {
        if (disposed) return;
        t += 0.035;
        const activeId = componentIdRef.current;

        // Live mechanical motion showcase per part
        if (activeId === 'fan_left') {
          assembly.fanRotorLeft.rotation.z += 0.04;
        } else if (activeId === 'fan_right') {
          assembly.fanRotorRight.rotation.z -= 0.04;
        } else if (activeId === 'landing_gear') {
          const steer = Math.sin(t * 0.7) * 0.35;
          assembly.noseWheelSteerPivot.rotation.y = steer;
          assembly.actuatorRefs.nwsServoArm.rotation.y = steer * 0.9;
          assembly.actuatorRefs.noseRetractScrew.rotation.z += 0.06;
          assembly.actuatorRefs.mainRetractScrewLeft.rotation.z += 0.06;
          assembly.actuatorRefs.mainRetractScrewRight.rotation.z += 0.06;
        } else if (activeId === 'flap_left') {
          const fFrac = Math.sin(t * 0.78) * 0.5 + 0.5;
          assembly.flapLeftGroup.position.set(-1.75, -0.75 - fFrac * 0.24, 1.3 + fFrac * 0.46);
          assembly.flapLeftGroup.rotation.x = fFrac * 0.52;
          assembly.actuatorRefs.flapServoArmLeft.rotation.y = -fFrac * 0.65;
        } else if (activeId === 'flap_right') {
          const fFrac = Math.sin(t * 0.78) * 0.5 + 0.5;
          assembly.flapRightGroup.position.set(1.75, -0.75 - fFrac * 0.24, 1.3 + fFrac * 0.46);
          assembly.flapRightGroup.rotation.x = fFrac * 0.52;
          assembly.actuatorRefs.flapServoArmRight.rotation.y = fFrac * 0.65;
        } else if (activeId === 'aileron_left') {
          const ail = Math.sin(t * 0.9) * 0.36;
          assembly.aileronLeftPivot.rotation.x = -ail;
          assembly.actuatorRefs.aileronServoArmLeft.rotation.y = ail * 1.15;
        } else if (activeId === 'aileron_right') {
          const ail = Math.sin(t * 0.9) * 0.36;
          assembly.aileronRightPivot.rotation.x = ail;
          assembly.actuatorRefs.aileronServoArmRight.rotation.y = ail * 1.15;
        } else if (activeId === 'spoilers') {
          const sp = (Math.sin(t * 0.85) * 0.5 + 0.5) * 0.72;
          assembly.spoilersLeftPivots.forEach((p) => {
            p.rotation.x = -sp;
          });
          assembly.spoilersRightPivots.forEach((p) => {
            p.rotation.x = -sp;
          });
          assembly.actuatorRefs.spoilerServoArmLeft.rotation.x = sp * 0.8;
          assembly.actuatorRefs.spoilerServoArmRight.rotation.x = sp * 0.8;
        } else if (activeId === 'elevators') {
          const elv = Math.sin(t * 0.85) * 0.28;
          assembly.elevatorLeftPivot.rotation.x = elv;
          assembly.elevatorRightPivot.rotation.x = elv;
          assembly.actuatorRefs.elevatorServoArm.rotation.x = elv * 1.2;
        } else if (activeId === 'rudder') {
          const rud = Math.sin(t * 0.85) * 0.32;
          assembly.rudderPivot.rotation.y = rud;
          assembly.actuatorRefs.rudderServoArm.rotation.y = rud * 1.1;
        }

        controls.autoRotate = autoSpinRef.current;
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
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener(
          'webglcontextrestored',
          handleContextRestored
        );
        controls.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, []);

    useEffect(() => {
      ctxRef.current?.applyStyle(componentId, viewStyle, showContext);
    }, [componentId, viewStyle, showContext]);

    useEffect(() => {
      ctxRef.current?.framePart(componentId, angle, gearFocus);
    }, [componentId, angle, angleTrigger, gearFocus]);

    return (
      <div className="relative w-full h-full bg-slate-100">
        <div
          ref={containerRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
        />
        {contextLost && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-100/90 text-xs text-slate-700">
            {lang === 'id' ? 'Memulihkan preview 3D...' : 'Restoring 3D preview...'}
          </div>
        )}
      </div>
    );
  }
);
