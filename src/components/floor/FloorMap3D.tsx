'use client';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ArrowClockwise, ArrowCounterClockwise, CornersOut, HandGrabbing, Minus, Plus, SquaresFour } from '@phosphor-icons/react';
import type { DiningTable } from '@/types/domain';
import { buildFloor, type FloorBuild } from './buildFloor';
import { disposeTree, mergeByMaterial } from './mergeByMaterial';
import { TableTag } from './TableTag';

type Props = {
  level: 0 | 1 | 2;
  tables: DiningTable[];
  selected: number | null;
  onSelect: (n: number) => void;
  className?: string;
  /** The staff dashboard draws its own labels (order status). The website uses TableTag. */
  renderTag?: (table: DiningTable, selected: boolean, compact: boolean) => React.ReactNode;
};

const TARGET = new THREE.Vector3(0.15, 0, 0.25);
const FOV = 24;
const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));

/** Camera that shows the whole building straight on (landscape) or turned 90° (portrait screens). */
function homeView(aspect: number) {
  const portrait = aspect < 1;
  const halfW = portrait ? 9.8 : 15;
  const halfH = portrait ? 13 : 8.4;
  const dist = Math.max(halfW / (tan * aspect), halfH / tan);
  return { az: portrait ? -Math.PI / 2 : 0, polar: Math.PI / 2 - 1.02, dist };
}

type Three = { scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer; controls: OrbitControls; floor?: THREE.Object3D; lamps: THREE.Group; ring: THREE.Mesh; build?: FloorBuild; frame?: number; dirty: boolean };

export function FloorMap3D({ level, tables, selected, onSelect, className = '', renderTag }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvasHost = useRef<HTMLDivElement>(null);
  const tagRefs = useRef(new Map<number, HTMLDivElement>());
  const zoneRefs = useRef(new Map<string, HTMLDivElement>());
  const api = useRef<{ zoom: (k: number) => void; turn: (a: number) => void; reset: () => void; top: () => void; setRing: (n: number | null) => void } | null>(null);
  const [build, setBuild] = useState<FloorBuild | null>(null);
  const [touch, setTouch] = useState(false);
  const [active, setActive] = useState(false);
  const [hint, setHint] = useState(false);
  const [compact, setCompact] = useState(false);
  const activeRef = useRef(false);
  activeRef.current = active;

  // ---------- one renderer per map, created once
  const three = useRef<Three | null>(null);

  useEffect(() => {
    const host = canvasHost.current!;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    setTouch(coarse);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, coarse ? 1.5 : 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 400);
    scene.add(new THREE.HemisphereLight('#ffd7ae', '#3a0a10', 1.15));
    const key = new THREE.DirectionalLight('#ffe2c2', 1.5);
    key.position.set(-14, 30, 16);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -17, right: 17, top: 13, bottom: -13, near: 1, far: 90 });
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.03;
    scene.add(key, key.target);
    const lamps = new THREE.Group();
    scene.add(lamps);

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64), new THREE.MeshBasicMaterial({ color: '#D4AF37', transparent: true, opacity: 0.95, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.visible = false;
    scene.add(ring);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(TARGET);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enableZoom = false; // own wheel handler below, so the page still scrolls
    controls.minPolarAngle = 0.02;
    controls.maxPolarAngle = 1.2;
    controls.rotateSpeed = 0.6;
    controls.panSpeed = 0.8;
    controls.screenSpacePanning = false;
    controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    controls.enabled = !coarse;

    const t: Three = { scene, camera, renderer, controls, lamps, ring, dirty: true };
    three.current = t;

    const place = (v: { az: number; polar: number; dist: number }, target = TARGET) => {
      const s = new THREE.Spherical(v.dist, v.polar, v.az);
      camera.position.copy(target).add(new THREE.Vector3().setFromSpherical(s));
      controls.target.copy(target);
      camera.lookAt(target);
      t.dirty = true;
    };
    let limits = homeView(1.7);
    const resize = () => {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = w + 'px';
      renderer.domElement.style.height = h + 'px';
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      limits = homeView(camera.aspect);
      controls.minDistance = limits.dist * 0.35;
      controls.maxDistance = limits.dist * 1.35;
      setCompact(w < 760);
      t.dirty = true;
    };
    resize();
    place(limits);

    // smooth camera moves for the buttons
    let anim: { from: THREE.Spherical; to: THREE.Spherical; target: THREE.Vector3; t0: number } | null = null;
    const animateTo = (to: { az?: number; polar?: number; dist?: number }, target?: THREE.Vector3) => {
      const from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      const end = new THREE.Spherical(to.dist ?? from.radius, to.polar ?? from.phi, to.az ?? from.theta);
      end.radius = THREE.MathUtils.clamp(end.radius, controls.minDistance, controls.maxDistance);
      end.phi = THREE.MathUtils.clamp(end.phi, controls.minPolarAngle, controls.maxPolarAngle);
      anim = { from, to: end, target: (target ?? controls.target).clone(), t0: performance.now() };
    };
    api.current = {
      zoom: (k) => { const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)); animateTo({ dist: s.radius * k }); },
      turn: (a) => { const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)); animateTo({ az: s.theta + a }); },
      reset: () => animateTo(limits, TARGET),
      top: () => animateTo({ polar: 0.02, dist: limits.dist * 1.05 }, TARGET),
      setRing: (n) => {
        const b = t.build;
        if (!b || n == null || !b.tables[n]) { ring.visible = false; t.dirty = true; return; }
        const [x, z, ry, seats, booth] = b.tables[n];
        const half = booth ? [1.6, 1.6] : seats <= 2 ? [1.25, 1] : seats <= 4 ? [1.45, 1.4] : seats <= 6 ? [1.9, 1.4] : [2.3, 1.4];
        ring.position.set(x, 0.06, z);
        ring.scale.set(half[0], half[1], 1);
        ring.rotation.z = ry;
        ring.visible = true;
        t.dirty = true;
      },
    };

    // ctrl + wheel (or wheel after the map is active) zooms; plain wheel scrolls the page
    let hintTimer: ReturnType<typeof setTimeout> | undefined;
    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey || activeRef.current)) {
        setHint(true);
        clearTimeout(hintTimer);
        hintTimer = setTimeout(() => setHint(false), 1600);
        return;
      }
      e.preventDefault();
      anim = null;
      const off = camera.position.clone().sub(controls.target);
      const len = THREE.MathUtils.clamp(off.length() * Math.exp(e.deltaY * 0.0015), controls.minDistance, controls.maxDistance);
      camera.position.copy(controls.target).add(off.setLength(len));
      t.dirty = true;
    };
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    controls.addEventListener('change', () => {
      // keep panning inside the building
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -12, 12);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, -8, 8);
      controls.target.y = 0;
      t.dirty = true;
    });
    controls.addEventListener('start', () => { anim = null; });

    const v = new THREE.Vector3();
    const loop = () => {
      t.frame = requestAnimationFrame(loop);
      if (anim) {
        const k = Math.min(1, (performance.now() - anim.t0) / 600), e = 1 - Math.pow(1 - k, 3);
        const s = new THREE.Spherical(
          THREE.MathUtils.lerp(anim.from.radius, anim.to.radius, e),
          THREE.MathUtils.lerp(anim.from.phi, anim.to.phi, e),
          THREE.MathUtils.lerp(anim.from.theta, anim.to.theta, e));
        controls.target.lerp(anim.target, e);
        camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(s));
        camera.lookAt(controls.target);
        if (k >= 1) anim = null;
        t.dirty = true;
      }
      controls.update();
      if (!t.dirty) return;
      t.dirty = false;
      renderer.render(scene, camera);
      // move the HTML labels to where their tables are on screen
      const b = t.build, w = host.clientWidth, h = host.clientHeight;
      if (!b) return;
      for (const [n, el] of tagRefs.current) {
        const a = b.anchors[n];
        if (!a) continue;
        v.set(a[0], a[1], a[2]).project(camera);
        const off = v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05;
        el.style.visibility = off ? 'hidden' : 'visible';
        el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -100%)`;
        el.style.zIndex = String(1000 - Math.round(v.z * 500));
      }
      for (const z of b.zones) {
        const el = zoneRefs.current.get(z[0]);
        if (!el) continue;
        v.set(z[1], z[2], z[3]).project(camera);
        el.style.visibility = v.z > 1 ? 'hidden' : 'visible';
        el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -120%)`;
      }
    };
    loop();

    const ro = new ResizeObserver(resize);
    ro.observe(host);
    return () => {
      cancelAnimationFrame(t.frame!);
      ro.disconnect();
      renderer.domElement.removeEventListener('wheel', onWheel);
      controls.dispose();
      if (t.floor) disposeTree(t.floor);
      renderer.dispose();
      renderer.domElement.remove();
      three.current = null;
    };
  }, []);

  // ---------- rebuild the floor when the level or the seated tables change
  const busyKey = tables.filter((x) => x.status === 'seated' || x.status === 'soon').map((x) => x.number).join(',');
  useEffect(() => {
    const t = three.current;
    if (!t) return;
    const busy = new Set(busyKey ? busyKey.split(',').map(Number) : []);
    const b = buildFloor(level, (n) => busy.has(n));
    const merged = mergeByMaterial(b.group);
    disposeTree(b.group);
    if (t.floor) { t.scene.remove(t.floor); disposeTree(t.floor); }
    t.floor = merged;
    t.build = b;
    t.scene.add(merged);
    // warm light over each table (no shadows, so it stays fast)
    t.lamps.clear();
    for (const [x, y, z, k] of b.lamps) {
      const l = new THREE.PointLight('#ffb978', 7 * k, 5.5, 2);
      l.position.set(x, y, z);
      t.lamps.add(l);
    }
    t.dirty = true;
    setBuild(b);
  }, [level, busyKey]);

  useEffect(() => { api.current?.setRing(selected); }, [selected, build]);

  const onFloor = tables;
  return (
    <div ref={wrap} className={`relative isolate overflow-hidden ${className}`}>
      <div ref={canvasHost} className={`absolute inset-0 ${touch && !active ? 'pointer-events-none' : ''}`} />

      {/* table labels */}
      <div className="pointer-events-none absolute inset-0">
        {build ? onFloor.map((t) => (
          <div key={t.number} ref={(el) => { if (el) tagRefs.current.set(t.number, el); else tagRefs.current.delete(t.number); }}
            className="pointer-events-auto absolute left-0 top-0 will-change-transform" style={{ visibility: 'hidden' }}>
            {renderTag ? renderTag(t, selected === t.number, compact) : <TableTag table={t} selected={selected === t.number} compact={compact} onSelect={onSelect} />}
          </div>
        )) : null}
        {build && !compact ? build.zones.map((z) => (
          <div key={z[0]} ref={(el) => { if (el) zoneRefs.current.set(z[0], el); else zoneRefs.current.delete(z[0]); }}
            className="absolute left-0 top-0 whitespace-nowrap text-xs text-blush" style={{ visibility: 'hidden' }}>{z[0]}</div>
        )) : null}
      </div>

      {/* view buttons */}
      <div className="absolute bottom-3 right-3 z-[1100] flex flex-col gap-1.5" role="group" aria-label="Map view">
        {[
          { label: 'Zoom in', icon: Plus, run: () => api.current?.zoom(0.75) },
          { label: 'Zoom out', icon: Minus, run: () => api.current?.zoom(1.33) },
          { label: 'Turn left', icon: ArrowCounterClockwise, run: () => api.current?.turn(-Math.PI / 4) },
          { label: 'Turn right', icon: ArrowClockwise, run: () => api.current?.turn(Math.PI / 4) },
          { label: 'View from the top', icon: SquaresFour, run: () => api.current?.top() },
          { label: 'Reset the view', icon: CornersOut, run: () => api.current?.reset() },
        ].map(({ label, icon: I, run }) => (
          <button key={label} type="button" onClick={run} aria-label={label} title={label}
            className="grid size-10 place-items-center rounded-[4px] border border-line bg-rail/90 text-cream backdrop-blur hover:border-gold hover:text-gold-light">
            <I className="size-[18px]" />
          </button>
        ))}
      </div>

      {/* touch screens: the map only takes gestures after a tap, so the page can still scroll */}
      {touch ? (
        <button type="button" onClick={() => { setActive((a) => { const n = !a; if (three.current) three.current.controls.enabled = n; return n; }); }}
          className={`absolute bottom-3 left-3 z-[1100] inline-flex h-10 items-center gap-2 rounded-[4px] px-3.5 text-[0.75rem] font-semibold uppercase tracking-[0.08em] ${active ? 'bg-gold text-ink' : 'border border-gold bg-rail/90 text-cream'}`}>
          <HandGrabbing className="size-[18px]" />{active ? 'Done' : 'Explore the map'}
        </button>
      ) : (
        <p className="pointer-events-none absolute bottom-4 left-4 z-[1100] text-xs text-mute">Drag to turn. Right drag to move. Ctrl and scroll to zoom.</p>
      )}

      <div aria-live="polite" className={`pointer-events-none absolute inset-x-0 top-1/2 z-[1100] mx-auto w-fit -translate-y-1/2 rounded-[4px] bg-night/85 px-4 py-2 text-sm text-cream transition-opacity ${hint ? 'opacity-100' : 'opacity-0'}`}>
        Hold Ctrl and scroll to zoom the map
      </div>
    </div>
  );
}
