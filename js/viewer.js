// 3D viewer: renderer, camera controls, region highlighting, HTML labels and signal pathways.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { REGIONS, REGION_BY_ID, PROCESS_BY_ID, EXTERNALS, isDeep, isOverlay } from './data.js';
import { buildBrain } from './brainModel.js';

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const BRAIN_CENTER = new THREE.Vector3(0, -0.4, -0.3);
const HOME_DIR = new THREE.Vector3(1, 0.36, 0.7).normalize();
const FOV = 36;
const CORTEX_GHOST = 0.17;

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class BrainViewer {
  /**
   * @param {object} o
   * @param {HTMLElement} o.wrap      element that holds the canvas (sized by CSS)
   * @param {HTMLCanvasElement} o.canvas
   * @param {HTMLElement} o.labelLayer
   * @param {(id: string|null) => void} o.onPick   called when the user clicks a region (or empty space)
   */
  constructor({ wrap, canvas, labelLayer, onPick }) {
    this.wrap = wrap;
    this.canvas = canvas;
    this.labelLayer = labelLayer;
    this.onPick = onPick;
    this.ok = false;
    this.selected = null;
    this.hovered = null;
    this.proc = null;
    this.labelsOn = true;
    this.inside = false;
    this._dirty = true;
    this._tween = null;
    this._vis = {};
    this._targets = {};
    this._pathGroups = new Map();
    this._lastT = performance.now();
    this.areasOn = false;
    this.gyriOn = false;
    this.userCortex = 1;
    this.hemi = { 1: true, '-1': true };
    this.onHover = null;
  }

  /** Returns { ok, reason }. Never throws. */
  async init() {
    const coarse = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 700;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: !coarse,
        alpha: true,
        powerPreference: 'high-performance',
      });
      if (!renderer.getContext()) throw new Error('No WebGL context');
    } catch (err) {
      return { ok: false, reason: String(err && err.message ? err.message : err) };
    }
    try {
      this.renderer = renderer;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.75 : 2));
      renderer.setClearColor(0x000000, 0);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);
      this.scene.add(this.camera);
      // Lights ride on the camera so the shading stays consistent as you orbit.
      this.camera.add(new THREE.HemisphereLight(0xdfe8ff, 0x20264a, 1.05));
      const key = new THREE.DirectionalLight(0xffffff, 2.3); key.position.set(6, 9, 8);
      const fill = new THREE.DirectionalLight(0x8fb0ff, 0.9); fill.position.set(-8, 2, 4);
      const rim = new THREE.DirectionalLight(0xffe2cc, 1.1); rim.position.set(-2, -5, -9);
      for (const l of [key, fill, rim]) { l.target.position.set(0, 0, -6); this.camera.add(l, l.target); }

      this.controls = new OrbitControls(this.camera, this.canvas);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.08;
      this.controls.rotateSpeed = 0.8;
      this.controls.zoomSpeed = 0.8;
      this.controls.panSpeed = 0.8;
      this.controls.screenSpacePanning = true;
      this.controls.autoRotateSpeed = 1.1;
      this.controls.addEventListener('change', () => { this._dirty = true; });
      this.controls.addEventListener('start', () => { this._tween = null; });

      await nextFrame();
      this.brain = buildBrain({ detail: coarse ? 40 : 56 });
      this.scene.add(this.brain.root);
      this.allMeshes = Object.values(this.brain.regionMeshes).flat();
      for (const r of REGIONS) this._vis[r.id] = { o: 1, e: 0 };
      this._buildLabels();
      this._buildExternals();
      this._glow = glowTexture();

      this._onResize = () => this._resize();
      this._ro = new ResizeObserver(this._onResize);
      this._ro.observe(this.wrap);
      this._resize(true);
      this._bindPointer();
      this._bindKeys();
      this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.ok = false; this.onContextLost && this.onContextLost(); });
      this.canvas.addEventListener('webglcontextrestored', () => { this.ok = true; this._dirty = true; this.onContextRestored && this.onContextRestored(); });

      this.ok = true;
      this._recomputeTargets();
      for (const r of REGIONS) { this._vis[r.id].o = this._targets[r.id].o; this._applyMaterial(r.id, 0); }
      this._loop = this._loop.bind(this);
      requestAnimationFrame(this._loop);
      return { ok: true };
    } catch (err) {
      console.error(err);
      try { renderer.dispose(); } catch (e) { /* ignore */ }
      return { ok: false, reason: String(err && err.message ? err.message : err) };
    }
  }

  // ---------------------------------------------------------------- public API

  setLabelsVisible(on) { this.labelsOn = on; this._dirty = true; }

  setInside(on) { this.inside = on; this._recomputeTargets(); this._dirty = true; }

  setAutoRotate(on) { this.controls.autoRotate = on && !REDUCED; this._dirty = true; }

  setAreas(on) { this.areasOn = on; this._recomputeTargets(); this._dirty = true; }

  setGyri(on) { this.gyriOn = on; this._recomputeTargets(); this._dirty = true; }

  setCortexOpacity(v) { this.userCortex = v; this._recomputeTargets(); this._dirty = true; }

  setHemisphere(side, on) {
    this.hemi[side] = on;
    for (const m of this.allMeshes) if (m.userData.side === side) m.visible = on;
    this._dirty = true;
  }

  setView(name) {
    const dirs = { home: HOME_DIR.toArray(), leftHome: [-HOME_DIR.x, HOME_DIR.y, HOME_DIR.z], right: [1, 0.05, 0], left: [-1, 0.05, 0], top: [0.001, 1, 0], bottom: [0.15, -1, 0.1], front: [0, 0.08, 1], back: [0, 0.08, -1] };
    const d = dirs[name];
    if (!d) return;
    const t = BRAIN_CENTER.clone();
    this._flyTo(t.clone().addScaledVector(new THREE.Vector3(...d).normalize(), this._fit()), t, 800);
  }

  /** Resolves with a PNG blob of the current view (transparent background). */
  screenshot() {
    return new Promise((resolve) => {
      this.renderer.render(this.scene, this.camera);
      this.canvas.toBlob((b) => resolve(b), 'image/png');
    });
  }

  resetCamera(animate = true) {
    const pose = this._homePose();
    this._flyTo(pose.pos, pose.target, animate ? 800 : 0);
  }

  /** Highlight a region (or clear with null). Optionally move the camera to it. */
  setSelection(id, { focus = true } = {}) {
    // Gyri on the inner (medial) surface: hide the opposite hemisphere while selected so the surface can be seen.
    if (this._autoHid !== undefined) { this.setHemisphere(this._autoHid, true); this._autoHid = undefined; }
    const sr = id ? REGION_BY_ID[id] : null;
    if (sr && sr.medial && this.hemi[-1]) { this.setHemisphere(-1, false); this._autoHid = -1; }
    this.selected = id;
    this._recomputeTargets();
    if (id && focus) {
      const r = REGION_BY_ID[id];
      const a = this.brain.anchors[id];
      // Regions without an explicit camera pose (the gyri) are framed from their own surface point and normal.
      const target = r.focus ? new THREE.Vector3(...r.focus) : a.pos.clone();
      let vdir;
      if (r.view) vdir = new THREE.Vector3(...r.view);
      else if (a.normal) vdir = a.normal.clone().addScaledVector(HOME_DIR, 0.35);
      else vdir = new THREE.Vector3(1, 0.5, 0.5);
      const dist = this._fit() * (r.zoom ?? 0.62);
      const pos = target.clone().addScaledVector(vdir.normalize(), dist);
      this._flyTo(pos, target, 900);
    }
    this._dirty = true;
  }

  /** Show a process step (or clear with procId = null). */
  setProcess(procId, step = 0, { home = false } = {}) {
    this.proc = procId ? { id: procId, step } : null;
    for (const [id, grp] of this._pathGroups) grp.group.visible = id === procId;
    if (procId) {
      const grp = this._ensurePathGroup(procId);
      grp.group.visible = true;
      const used = new Set();
      for (const e of grp.entries) {
        const first = Math.min(...e.steps);
        e.mode = e.steps.has(step) ? 'current' : first < step ? 'past' : 'hidden';
        if (e.mode === 'current') for (const k of e.ends) used.add(k);
        e.group.visible = e.mode !== 'hidden';
        e.opacity = e.mode === 'current' ? 1 : 0.2;
        e.tube.material.opacity = e.opacity;
        e.arrow.material.opacity = e.opacity;
        for (const p of e.pulses) { p.core.visible = p.glow.visible = e.mode === 'current'; }
      }
      this._showExternals(used);
    } else {
      this._showExternals(new Set());
    }
    this._recomputeTargets();
    if (home && procId) this.setView(PROCESS_BY_ID[procId].view || 'home');
    this._dirty = true;
  }

  // ---------------------------------------------------------------- sizing & camera

  _fit() {
    const aspect = this.camera.aspect || 1;
    const vf = (FOV * Math.PI) / 180;
    const hf = 2 * Math.atan(Math.tan(vf / 2) * aspect);
    const R = 5.2;
    return R / Math.sin(Math.min(vf, hf) / 2);
  }

  _homePose() {
    const target = BRAIN_CENTER.clone();
    return { target, pos: target.clone().addScaledVector(HOME_DIR, this._fit()) };
  }

  _resize(first = false) {
    const w = Math.max(1, this.wrap.clientWidth), h = Math.max(1, this.wrap.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const fit = this._fit();
    this.controls.minDistance = fit * 0.25;
    this.controls.maxDistance = fit * 2.2;
    if (first) {
      const p = this._homePose();
      this.camera.position.copy(p.pos);
      this.controls.target.copy(p.target);
      this.controls.update();
    }
    this._dirty = true;
  }

  _flyTo(pos, target, ms) {
    if (REDUCED || ms <= 0) {
      this.camera.position.copy(pos);
      this.controls.target.copy(target);
      this.controls.update();
      this._tween = null;
      this._dirty = true;
      return;
    }
    this._tween = {
      t0: performance.now(), dur: ms,
      fromPos: this.camera.position.clone(), toPos: pos.clone(),
      fromTarget: this.controls.target.clone(), toTarget: target.clone(),
    };
    this._dirty = true;
  }

  // ---------------------------------------------------------------- visual state

  _recomputeTargets() {
    const sel = this.selected;
    const selR = sel ? REGION_BY_ID[sel] : null;
    const selDeep = !!selR && isDeep(selR);
    const selOverlay = !!selR && isOverlay(selR);
    // Inner structures that would only clutter the view unless they are the point of it.
    const innerOnly = (r) => r.group === 'pathway' || (r.group === 'gyrus' && r.deep);
    const selInner = !!selR && innerOnly(selR);
    let cur = new Set(), past = new Set();
    if (this.proc) {
      const steps = PROCESS_BY_ID[this.proc.id].steps;
      cur = new Set(steps[this.proc.step].regions);
      for (let i = 0; i < this.proc.step; i++) for (const r of steps[i].regions) past.add(r);
    }
    const curHasArea = [...cur].some((id) => isOverlay(REGION_BY_ID[id]));
    for (const r of REGIONS) {
      let o = 1, e = 0, pulse = false;
      const g = r.group;
      if (isOverlay(r)) {
        const on = g === 'area' ? this.areasOn : this.gyriOn;
        o = on ? 0.92 : 0;
        e = on ? 0.12 : 0;
        if (this.proc) {
          if (cur.has(r.id)) { o = 1; e = 0.5; pulse = true; }
          else if (past.has(r.id)) o = Math.max(o, 0.6);
        } else if (sel === r.id) { o = 1; e = 0.5; }
        else if (selR && selR.group === 'gyrus' && g === 'area') o = 0; // keep a selected gyrus clear of area patches drawn over it
        else if (sel && on) o = 0.5;
      } else if (this.proc) {
        const isCur = cur.has(r.id), isPast = past.has(r.id);
        if (g === 'cortex') {
          o = isCur ? 0.62 : isPast ? 0.3 : 0.11;
          if (curHasArea) o = Math.max(o, 0.42);
        } else {
          o = isCur ? 1 : isPast ? 0.55 : g === 'base' ? 0.3 : 0.2;
          if (innerOnly(r) && !isCur && !isPast && !this.inside) o = 0;
        }
        if (isCur) { e = 0.4; pulse = true; }
      } else if (sel) {
        if (r.id === sel) { o = 1; e = 0.42; }
        else if (g === 'cortex') o = selDeep ? 0.1 : selOverlay ? 0.6 : 0.3;
        else {
          o = selDeep ? 0.34 : 0.32;
          if (innerOnly(r)) o = selInner ? 0.16 : this.inside ? o : 0;
        }
      } else if (g === 'cortex') {
        o = Math.min(this.userCortex, this.inside ? CORTEX_GHOST : 1);
      }
      if (g === 'cortex' && this.inside && o > CORTEX_GHOST && r.id !== sel && !cur.has(r.id)) o = CORTEX_GHOST;
      if (!this.proc && !sel && this.hovered === r.id) e = Math.max(e, 0.16);
      this._targets[r.id] = { o, e, pulse };
    }
    this._insideVisible = this.inside || selDeep || !!this.proc;
    // Structures that poke outside the brain stay hidden until the cortex is see-through.
    this._innerVisible = this._insideVisible || this.userCortex < 0.7;
  }

  _applyMaterial(id, time) {
    const s = this._vis[id], t = this._targets[id], m = this.brain.materials[id];
    m.opacity = s.o;
    m.transparent = s.o < 0.995;
    m.depthWrite = s.o >= 0.995;
    m.emissiveIntensity = s.e + (t.pulse && !REDUCED ? 0.14 * Math.sin(time * 4) : 0);
    const r = REGION_BY_ID[id];
    const inner = r.group === 'pathway' || (r.group === 'gyrus' && r.deep);
    m.visible = s.o > 0.01 && (!inner || this._innerVisible);
  }

  // ---------------------------------------------------------------- pathways

  _anchorPos(id, sx) {
    if (EXTERNALS[id]) {
      const [x, y, z] = EXTERNALS[id].pos;
      return new THREE.Vector3(x * sx, y, z);
    }
    const a = this.brain.anchors[id];
    const p = (a.inner || a.pos).clone();
    p.x *= sx;
    return p;
  }

  /**
   * Curve for one pathway on one side (sx = 1 right, -1 left).
   * Plain paths arc between two anchors. With `route` (region ids) the curve follows the nerves and tracts
   * of those regions; `via` adds extra waypoints (right-side coordinates); `cross` switches to the opposite
   * side after the optic chiasma (or, with no route, ends on the opposite side); `lift` raises the curve.
   */
  _pathCurve(from, to, opts, sx) {
    const lift = opts.lift ?? 0;
    if (!opts.route && !opts.via) {
      const A = this._anchorPos(from, sx), B = this._anchorPos(to, opts.cross ? -sx : sx);
      const mid = A.clone().add(B).multiplyScalar(0.5);
      const len = A.distanceTo(B);
      const out = mid.clone().sub(new THREE.Vector3(0, 0.2, -0.3));
      out.x *= 0.25;
      if (out.lengthSq() < 1e-4) out.set(0, 1, 0);
      out.normalize();
      mid.addScaledVector(out, (opts.arc ?? 0.18) * len);
      return new THREE.CatmullRomCurve3([A, mid, B], false, 'catmullrom', 0.5);
    }
    const pts = [this._anchorPos(from, sx)];
    const push = (p) => { if (pts[pts.length - 1].distanceTo(p) > 0.08) pts.push(p); };
    for (const [x, y, z] of opts.via || []) push(new THREE.Vector3(x * sx, y, z));
    let side = sx;
    for (const id of opts.route || []) {
      const a = this.brain.anchors[id];
      if (a.track) for (const p of a.track) push(new THREE.Vector3(p.x * side, p.y, p.z));
      else push(this._anchorPos(id, side));
      if (id === 'chiasma' && opts.cross) side = -sx;
    }
    const B = this._anchorPos(to, side);
    if (pts[pts.length - 1].distanceTo(B) > 0.08) pts.push(B); else pts[pts.length - 1] = B;
    if (lift) for (const p of pts) p.y += lift;
    return new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  }

  _ensurePathGroup(procId) {
    if (this._pathGroups.has(procId)) return this._pathGroups.get(procId);
    const proc = PROCESS_BY_ID[procId];
    const color = new THREE.Color(proc.color);
    const group = new THREE.Group();
    const entries = [];
    const byKey = new Map();
    proc.steps.forEach((step, si) => {
      for (const [from, to, opts = {}] of step.paths) {
        const key = `${from}>${to}` + (opts.route ? `|${opts.route.join('+')}` : '') + (opts.via ? '|via' : '') + (opts.cross ? '|x' : '');
        if (byKey.has(key)) { for (const e of byKey.get(key)) e.steps.add(si); continue; }
        const list = [];
        const limited = [from, to].map((id) => REGION_BY_ID[id] && REGION_BY_ID[id].sides).find(Boolean);
        for (const sx of opts.single ? [1] : limited || [1, -1]) {
          const curve = this._pathCurve(from, to, opts, sx);
          const g = new THREE.Group();
          const tube = new THREE.Mesh(
            new THREE.TubeGeometry(curve, 56, 0.05, 8, false),
            new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 }),
          );
          tube.renderOrder = 5;
          g.add(tube);
          const end = curve.getPointAt(1), tan = curve.getTangentAt(1).normalize();
          const arrow = new THREE.Mesh(
            new THREE.ConeGeometry(0.15, 0.36, 14),
            new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 }),
          );
          arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
          arrow.position.copy(end).addScaledVector(tan, -0.18);
          arrow.renderOrder = 5;
          g.add(arrow);
          const pulses = [];
          for (let k = 0; k < 3; k++) {
            const core = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
            const glow = new THREE.Sprite(new THREE.SpriteMaterial({
              map: this._glow, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
            }));
            glow.scale.setScalar(0.85);
            core.renderOrder = glow.renderOrder = 6;
            g.add(core, glow);
            pulses.push({ core, glow, k });
          }
          group.add(g);
          const entry = { key, curve, group: g, tube, arrow, pulses, steps: new Set([si]), mode: 'hidden', opacity: 1, ends: [from, to].filter((x) => EXTERNALS[x]) };
          list.push(entry);
          entries.push(entry);
        }
        byKey.set(key, list);
      }
    });
    group.visible = false;
    this.scene.add(group);
    const rec = { group, entries };
    this._pathGroups.set(procId, rec);
    return rec;
  }

  _buildExternals() {
    this._ext = {};
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (const [id, e] of Object.entries(EXTERNALS)) {
      const items = (e.pos[0] === 0 ? [1] : [1, -1]).map((sx) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), mat);
        m.position.set(e.pos[0] * sx, e.pos[1], e.pos[2]);
        m.visible = false;
        this.scene.add(m);
        const el = document.createElement('div');
        el.className = 'label label--note is-hidden';
        el.setAttribute('aria-hidden', 'true');
        el.textContent = e.name;
        this.labelLayer.appendChild(el);
        return { mesh: m, el, pos: m.position.clone() };
      });
      this._ext[id] = { items, on: false };
    }
  }

  _showExternals(used) {
    for (const [id, x] of Object.entries(this._ext)) {
      x.on = used.has(id);
      for (const it of x.items) it.mesh.visible = x.on;
    }
  }

  // ---------------------------------------------------------------- labels

  _buildLabels() {
    this._labels = {};
    for (const r of REGIONS) {
      const el = document.createElement('div');
      el.className = 'label is-hidden' + (isDeep(r) ? ' label--inside' : '');
      el.style.setProperty('--c', r.color);
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<span class="label__dot"></span><span class="label__text"></span>';
      el.querySelector('.label__text').textContent = r.name;
      el.addEventListener('click', (ev) => { ev.stopPropagation(); this.onPick(r.id); });
      this.labelLayer.appendChild(el);
      this._labels[r.id] = { el, w: 0, h: 0 };
    }
  }

  _updateLabels() {
    const cam = this.camera.position;
    const w = this.wrap.clientWidth, h = this.wrap.clientHeight;
    const v = new THREE.Vector3();
    const placed = [];
    const order = [...REGIONS].sort((a, b) => (b.id === this.selected) - (a.id === this.selected));
    const proj = (p) => { v.copy(p).project(this.camera); return [(v.x * 0.5 + 0.5) * w, (-v.y * 0.5 + 0.5) * h, v.z]; };

    for (const r of order) {
      const L = this._labels[r.id];
      const a = this.brain.anchors[r.id];
      let show = this.labelsOn && this._vis[r.id].o > 0.2;
      let px = 0, py = 0;
      if (show) {
        const sides = (r.sides || [1, -1]).filter((sd) => this.hemi[sd]);
        if (!sides.length) show = false;
        else if (isDeep(r)) {
          show = this._insideVisible;
          let best = null, bd = Infinity;
          for (const sx of sides) {
            const p = new THREE.Vector3(a.pos.x * sx, a.pos.y, a.pos.z);
            const d = cam.distanceTo(p);
            if (d < bd) { bd = d; best = p; }
          }
          [px, py] = proj(best);
        } else {
          let bestScore = -Infinity, bestP = null;
          for (const sx of sides) {
            const p = new THREE.Vector3(a.pos.x * sx, a.pos.y, a.pos.z);
            const n = new THREE.Vector3(a.normal.x * sx, a.normal.y, a.normal.z);
            const score = n.dot(cam.clone().sub(p).normalize());
            if (score > bestScore) { bestScore = score; bestP = p; }
          }
          show = bestScore > (this._insideVisible ? -0.2 : 0.05);
          [px, py] = proj(bestP);
        }
      }
      if (show) {
        if (!L.w) { L.w = L.el.offsetWidth; L.h = L.el.offsetHeight; }
        const rect = [px - L.w / 2, py - L.h / 2, L.w, L.h];
        if (px < 0 || py < 0 || px > w || py > h) show = false;
        else if (r.id !== this.selected && placed.some((q) => rect[0] < q[0] + q[2] + 4 && rect[0] + rect[2] + 4 > q[0] && rect[1] < q[1] + q[3] + 2 && rect[1] + rect[3] + 2 > q[1])) show = false;
        else placed.push(rect);
      }
      L.el.classList.toggle('is-hidden', !show);
      L.el.classList.toggle('is-selected', r.id === this.selected);
      if (show) L.el.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -50%)`;
    }

    for (const x of Object.values(this._ext)) {
      for (const it of x.items) {
        let show = !!x.on;
        if (show) {
          const [px, py, z] = proj(it.pos);
          show = z < 1 && px > 0 && px < w && py > 0 && py < h;
          if (show) it.el.style.transform = `translate(${px.toFixed(1)}px, ${(py - 18).toFixed(1)}px) translate(-50%, -50%)`;
        }
        it.el.classList.toggle('is-hidden', !show);
      }
    }
  }

  // ---------------------------------------------------------------- input

  _pick(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const solid = this.allMeshes.filter((m) => m.visible && m.material.visible && this._vis[m.userData.region].o >= 0.45);
    let hit = ray.intersectObjects(solid, false)[0];
    if (!hit) {
      const rest = this.allMeshes.filter((m) => m.visible && m.material.visible && this._vis[m.userData.region].o >= 0.05 && !solid.includes(m));
      hit = ray.intersectObjects(rest, false)[0];
    }
    return hit ? hit.object.userData.region : null;
  }

  _bindPointer() {
    let down = null;
    this.canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    this.canvas.addEventListener('pointerup', (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      const dt = performance.now() - down.t;
      down = null;
      if (moved < 6 && dt < 700 && e.button === 0) this.onPick(this._pick(e.clientX, e.clientY));
    });
    this.canvas.addEventListener('pointercancel', () => { down = null; });
    let hoverTimer = 0;
    this.canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || e.buttons) return;
      clearTimeout(hoverTimer);
      const { clientX, clientY } = e;
      hoverTimer = setTimeout(() => {
        const id = this._pick(clientX, clientY);
        if (this.onHover) this.onHover(id, clientX, clientY);
        if (id !== this.hovered) {
          this.hovered = id;
          this.canvas.style.cursor = id ? 'pointer' : '';
          this._recomputeTargets();
          this._dirty = true;
        }
      }, 70);
    });
    this.canvas.addEventListener('pointerleave', () => {
      clearTimeout(hoverTimer);
      if (this.onHover) this.onHover(null, 0, 0);
      if (this.hovered) { this.hovered = null; this._recomputeTargets(); this._dirty = true; }
    });
  }

  _bindKeys() {
    this.canvas.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 0 : 0.14;
      let handled = true;
      switch (e.key) {
        case 'ArrowLeft': e.shiftKey ? this._pan(-0.5, 0) : this._orbit(-step, 0); break;
        case 'ArrowRight': e.shiftKey ? this._pan(0.5, 0) : this._orbit(step, 0); break;
        case 'ArrowUp': e.shiftKey ? this._pan(0, 0.5) : this._orbit(0, -step); break;
        case 'ArrowDown': e.shiftKey ? this._pan(0, -0.5) : this._orbit(0, step); break;
        case '+': case '=': case 'PageUp': this._zoom(0.88); break;
        case '-': case '_': case 'PageDown': this._zoom(1.14); break;
        case 'r': case 'R': this.resetCamera(true); break;
        default: handled = false;
      }
      if (handled) e.preventDefault();
    });
  }

  _orbit(dTheta, dPhi) {
    this._tween = null;
    const off = this.camera.position.clone().sub(this.controls.target);
    const s = new THREE.Spherical().setFromVector3(off);
    s.theta += dTheta;
    s.phi = Math.min(Math.PI - 0.05, Math.max(0.05, s.phi + dPhi));
    off.setFromSpherical(s);
    this.camera.position.copy(this.controls.target).add(off);
    this.controls.update();
    this._dirty = true;
  }

  _zoom(f) {
    this._tween = null;
    const off = this.camera.position.clone().sub(this.controls.target);
    const d = Math.min(this.controls.maxDistance, Math.max(this.controls.minDistance, off.length() * f));
    off.setLength(d);
    this.camera.position.copy(this.controls.target).add(off);
    this.controls.update();
    this._dirty = true;
  }

  _pan(dx, dy) {
    this._tween = null;
    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 1);
    const d = new THREE.Vector3().addScaledVector(right, dx).addScaledVector(up, dy);
    this.camera.position.add(d);
    this.controls.target.add(d);
    this.controls.update();
    this._dirty = true;
  }

  // ---------------------------------------------------------------- loop

  _loop(now) {
    requestAnimationFrame(this._loop);
    if (!this.ok) return;
    const dt = Math.min(0.6, (now - this._lastT) / 1000);
    this._lastT = now;
    const time = now / 1000;
    let animating = false;

    if (this._tween) {
      const k = Math.min(1, (now - this._tween.t0) / this._tween.dur);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      this.camera.position.lerpVectors(this._tween.fromPos, this._tween.toPos, e);
      this.controls.target.lerpVectors(this._tween.fromTarget, this._tween.toTarget, e);
      if (k >= 1) this._tween = null;
      animating = true;
    }
    if (this.controls.update()) animating = true;

    for (const r of REGIONS) {
      const s = this._vis[r.id], t = this._targets[r.id];
      const k = REDUCED ? 1 : Math.min(1, dt * 9);
      const dO = t.o - s.o, dE = t.e - s.e;
      if (Math.abs(dO) > 0.003 || Math.abs(dE) > 0.003) { s.o += dO * k; s.e += dE * k; animating = true; }
      else { s.o = t.o; s.e = t.e; }
      if (t.pulse && !REDUCED) animating = true;
      this._applyMaterial(r.id, time);
    }

    if (this.proc) {
      const rec = this._pathGroups.get(this.proc.id);
      if (rec) {
        for (const e of rec.entries) {
          if (e.mode !== 'current') continue;
          for (const p of e.pulses) {
            const t = REDUCED ? (p.k + 0.5) / 3 : (time * 0.24 + p.k / 3) % 1;
            const pt = e.curve.getPointAt(t);
            const fade = 0.35 + 0.65 * Math.sin(Math.PI * t);
            p.core.position.copy(pt);
            p.glow.position.copy(pt);
            p.core.scale.setScalar(0.6 + 0.6 * fade);
            p.glow.scale.setScalar(0.5 + 0.55 * fade);
          }
        }
        if (!REDUCED) animating = true;
      }
    }

    if (animating || this._dirty) {
      this._dirty = false;
      this.renderer.render(this.scene, this.camera);
      this._updateLabels();
    }
  }
}
