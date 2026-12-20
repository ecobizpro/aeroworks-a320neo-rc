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
  A320AssemblyRefs,
  buildA320CadAssembly,
} from '../three/buildA320Model';
import { Language } from '../types/cad';

export interface Part3DPreviewHandle {
  captureDataUrl: () => string | null;
  resetCamera: () => void;
}

interface Part3DPreviewProps {
  componentId: string;
  lang: Language;
}

export const Part3DPreview = forwardRef<Part3DPreviewHandle, Part3DPreviewProps>(
  function Part3DPreview({ componentId, lang }, ref) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [contextLost, setContextLost] = useState(false);

    const ctxRef = useRef<{
      renderer: THREE.WebGLRenderer;
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      controls: OrbitControls;
      assembly: A320AssemblyRefs;
      framePart: (id: string) => void;
    } | null>(null);

    const componentIdRef = useRef(componentId);
    componentIdRef.current = componentId;

    useImperativeHandle(ref, () => ({
      captureDataUrl: () => {
        const ctx = ctxRef.current;
        if (!ctx) return null;
        ctx.renderer.render(ctx.scene, ctx.camera);
        return ctx.renderer.domElement.toDataURL('image/png');
      },
      resetCamera: () => {
        ctxRef.current?.framePart(componentIdRef.current);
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
      renderer.toneMappingExposure = 1.1;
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
      scene.background = new THREE.Color(0xf8fafc);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      scene.environment = pmremGenerator.fromScene(
        new RoomEnvironment(),
        0.04
      ).texture;
      pmremGenerator.dispose();

      const camera = new THREE.PerspectiveCamera(34, width / height, 0.05, 250);
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.08;

      const hemiLight = new THREE.HemisphereLight(0xffffff, 0x94a3b8, 0.9);
      scene.add(hemiLight);
      const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.45);
      keyLight.position.set(-18, 26, -20);
      scene.add(keyLight);
      const fillLight = new THREE.DirectionalLight(0xbfdbfe, 0.7);
      fillLight.position.set(18, 12, 22);
      scene.add(fillLight);

      const assembly = buildA320CadAssembly();
      scene.add(assembly.root);

      const framePart = (id: string) => {
        const hiddenSet = new Set<string>();
        for (const comp of CAD_COMPONENTS) {
          if (comp.id !== id) hiddenSet.add(comp.id);
        }

        applyCadVisualStyles(assembly, {
          renderMode: 'shaded_edges',
          cutawayMode: 'closed',
          contourMode: 'cad_metallic',
          selectedComponentId: null,
          hiddenComponentIds: hiddenSet,
          clippingPlane: null,
        });

        const group = assembly.componentGroups[id];
        if (!group) return;
        group.updateWorldMatrix(true, true);

        const box = new THREE.Box3().setFromObject(group);
        if (box.isEmpty()) return;

        const center = new THREE.Vector3();
        const size = new THREE.Vector3();
        box.getCenter(center);
        box.getSize(size);

        const maxDim = Math.max(size.x, size.y, size.z, 0.8);
        const fovRad = THREE.MathUtils.degToRad(camera.fov);
        const dist = (maxDim / (2 * Math.tan(fovRad / 2))) * 1.48;

        const dir =
          id.includes('wing_right') || id.includes('aileron_right') || id.includes('flap_right')
            ? new THREE.Vector3(0.75, 0.48, -0.78).normalize()
            : new THREE.Vector3(-0.75, 0.48, -0.78).normalize();

        camera.position.copy(center).addScaledVector(dir, dist);
        controls.target.copy(center);
        controls.minDistance = Math.max(0.5, maxDim * 0.4);
        controls.maxDistance = Math.max(12, maxDim * 6);
        controls.update();
      };

      ctxRef.current = {
        renderer,
        scene,
        camera,
        controls,
        assembly,
        framePart,
      };

      framePart(componentIdRef.current);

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
        const activeId = componentIdRef.current;
        if (activeId === 'fan_left') {
          assembly.fanRotorLeft.rotation.z += 0.03;
        } else if (activeId === 'fan_right') {
          assembly.fanRotorRight.rotation.z -= 0.03;
        }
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
      ctxRef.current?.framePart(componentId);
    }, [componentId]);

    return (
      <div className="relative w-full h-full bg-slate-50">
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
