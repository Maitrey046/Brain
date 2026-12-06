// Procedural, anatomically inspired brain model. No external 3D assets are needed:
// every shape is generated in the browser, so nothing can 404 under a GitHub Pages project path.
//
// Axes: +x = brain's right, +y = up, +z = front (anterior). One unit is roughly 1.9 cm.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { createNoise3D } from './noise.js';
import { REGIONS, isOverlay } from './data.js';

const C = { cx: 1.25, cy: 0.3, ax: 2.65, ay: 2.75, az: 4.55, gap: 0.09, lower: 0.78 };

const sm = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const gauss = (x, w) => Math.exp(-(x * x) / (w * w));

/** Which lobe a point belongs to, from its direction on the unit sphere (dx lateral, dy up, dz front). */
function lobeOf(dx, dy, dz) {
  if (dz < -0.62) return 'occipital';
  const sylvian = -0.1 - 0.3 * dz;
  if (dy < sylvian && dz < 0.7) return 'temporal';
  return dz > 0.16 + 0.3 * (1 - dy) ? 'frontal' : 'parietal';
}

/** Functional areas painted on the cortex, from the same unit-sphere direction. */
function areaOf(dx, dy, dz, sx) {
  const yc = -0.1 - 0.3 * dz;
  const zc = 0.16 + 0.3 * (1 - dy);
  if (dz < -0.82 && dy > -0.5 && dy < 0.6) return 'visual';
  if (dy > 0.1 && dz < 0.7) {
    const k = dz - zc;
    if (k > 0.04 && k < 0.2) return 'motor';
    if (k < -0.04 && k > -0.2) return 'somatosensory';
  }
  if (dx > 0.2 && dz > -0.15 && dz < 0.3 && dy < yc - 0.02 && dy > yc - 0.22) return 'auditory';
  if (sx < 0 && dx > 0.35 && dz > 0.35 && dz < 0.62 && dy > yc + 0.03 && dy < yc + 0.3) return 'broca';
  if (sx < 0 && dx > 0.35 && dz > -0.5 && dz < -0.15 && dy > yc - 0.2 && dy < yc + 0.15) return 'wernicke';
  return null;
}


/**
 * Major gyri painted on the lateral and upper surface, from the same unit-sphere direction.
 * Bands are measured against the lateral fissure (yc) and the central sulcus (zc) so they follow the lobes.
 * The cingulate and parahippocampal gyri are inner-surface bands and are built as 3D tubes instead.
 */
function gyrusOf(dx, dy, dz) {
  if (dx < -0.4) return null;                       // inner (medial) wall
  const yc = -0.1 - 0.3 * dz;                       // lateral fissure
  const zc = 0.16 + 0.3 * (1 - dy);                 // central sulcus
  const k = dz - zc;                                // < 0 behind the central sulcus
  if (dz < -0.62) return null;                      // occipital lobe: no major gyrus drawn here
  const temporal = dy < yc && dz < 0.7;
  if (temporal) {
    if (dx < 0.12) return null;                     // underside of the temporal lobe
    const d = yc - dy;                              // distance below the fissure
    if (d > 0.05 && d < 0.27) return 'g_stg';
    if (d >= 0.27 && d < 0.5) return 'g_mtg';
    if (d >= 0.5 && d < 0.78) return 'g_itg';
    return null;
  }
  if (dy < yc + 0.05) return null;                  // fissure floor and orbital surface
  if (k > 0) {                                      // frontal lobe
    if (k > 0.03 && k < 0.22 && dy > yc + 0.08) return 'g_pre';
    if (k <= 0.22) return null;                     // central sulcus lip
    if (dz > 0.93) return null;
    // Superior, middle and inferior frontal gyri: three bands by elevation angle around the front-back axis.
    const elev = (Math.atan2(dy, Math.max(dx, 0.001)) * 180) / Math.PI;
    if (dy > 0.3 && elev >= 75) return 'g_sfg';
    if (dy > 0.1 && elev >= 38) return 'g_mfg';
    if (dx > 0.15 && dy > yc + 0.04) return 'g_ifg';
    return null;
  }
  // parietal lobe, behind the central sulcus
  if (k < -0.03 && k > -0.22 && dy > yc + 0.08) return 'g_post';
  if (k <= -0.22 && dx > 0.15) {
    if (dz > -0.32 && dy > yc + 0.05 && dy < yc + 0.5) return 'g_smg';
    if (dz <= -0.32 && dz > -0.6 && dy > yc + 0.08 && dy < yc + 0.46) return 'g_ang';
  }
  return null;
}

function cleanSphere(detail) {
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4);
  return g;
}

/** One cerebral hemisphere, split into four lobe geometries that share vertex data. */
function buildHemisphere(sx, detail) {
  const g = cleanSphere(detail);
  const pos = g.attributes.position;
  const n = pos.count;
  const dirs = new Float32Array(pos.array);
  const A = pos.array;
  const noise = createNoise3D(sx > 0 ? 7 : 19);
  // Left and right hemispheres are never exact mirror images: each gets its own fold pattern, slightly
  // different outline (frontal and occipital "petalia") and slightly shifted main grooves.
  const warp = createNoise3D(sx > 0 ? 101 : 211);
  const off = sx > 0 ? [0, 0, 0] : [3.7, -2.9, 5.3];

  for (let i = 0; i < n; i++) {
    const dx = dirs[i * 3], dy = dirs[i * 3 + 1], dz = dirs[i * 3 + 2];

    // Overall shape: a rounded ellipsoid with a temporal bulge, narrowed poles and a flatter underside.
    const bulge = 0.3 * gauss(dy + 0.55, 0.36) * sm(0.05, 0.7, dx) * gauss(dz - 0.1, 0.6);
    const rr = 1 + bulge;
    const hx = (1 - 0.16 * sm(0.2, 1, dz)) * (1 - 0.2 * sm(0.35, 1, -dz));
    const hy = (1 - 0.2 * sm(0.55, 1, dz)) * (1 - 0.06 * sm(0.5, 1, -dz));
    const ayEff = C.ay * (C.lower + (1 - C.lower) * sm(-0.45, 0.35, dy));
    // Outline asymmetry: right frontal pole fuller and further forward, left occipital pole fuller and further back.
    const pet = sx > 0 ? 1 + 0.035 * sm(0.1, 1, dz) : 1 + 0.04 * sm(0.1, 1, -dz);
    const wob = 1 + 0.025 * warp(dx * 1.1, dy * 1.1, dz * 1.1);
    let lx = C.ax * dx * rr * hx * wob * (sx > 0 ? 1 : 0.985);
    let ly = ayEff * dy * rr * hy * wob;
    let lz = C.az * dz * rr * pet + sx * 0.1;

    // Approximate outward normal for displacing the surface.
    let nx = dx / C.ax, ny = dy / ayEff, nz = dz / C.az;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;

    // Gyri and sulci: thin creases where a low-frequency noise field crosses zero.
    // Domain-warped fold field so the two sides differ in layout, not just in noise values.
    const wx = warp(dx * 1.6 + 4, dy * 1.6, dz * 1.6) * 0.22, wy = warp(dx * 1.6, dy * 1.6 + 8, dz * 1.6) * 0.22, wz = warp(dx * 1.6, dy * 1.6, dz * 1.6 + 2) * 0.22;
    const px = dx + wx + off[0] * 0.1, py = dy + wy + off[1] * 0.1, pz = dz + wz + off[2] * 0.1;
    const f = noise(px * 2.7, py * 2.7, pz * 2.7) * 0.75 + noise(px * 5.6 + 9, py * 5.6, pz * 5.6) * 0.3;
    const crease = 1 - sm(0, 0.14, Math.abs(f));
    let disp = -0.22 * crease + 0.04 * sm(0.1, 0.45, Math.abs(f));

    // Major grooves: lateral (Sylvian) fissure, central sulcus, parieto-occipital sulcus.
    const lat = sm(0.1, 0.5, dx);
    const sh = sx * 0.025;
    const sylvian = gauss(dy - (-0.1 - 0.3 * dz + sh), 0.085 + 0.01 * sx) * lat * sm(-0.6, -0.25, dz) * (1 - sm(0.62, 0.82, dz));
    const central = gauss(dz - (0.16 + 0.3 * (1 - dy) - sh * 1.5), 0.055) * sm(0.15, 0.4, dy);
    const parietoOcc = gauss(dz + 0.62 + sh, 0.055) * sm(-0.5, 0.2, dy);
    disp -= 0.46 * sylvian + 0.28 * central + 0.22 * parietoOcc;

    lx += nx * disp; ly += ny * disp; lz += nz * disp;

    // Flat medial wall facing the longitudinal fissure, with a softened rim.
    const t = C.cx + lx - C.gap;
    const xw = C.gap + 0.5 * (t + Math.sqrt(t * t + 0.25));
    A[i * 3] = sx > 0 ? xw : -xw;
    A[i * 3 + 1] = C.cy + ly;
    A[i * 3 + 2] = lz;
  }

  const idx = g.index.array;
  if (sx < 0) {
    for (let i = 0; i < idx.length; i += 3) { const tmp = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = tmp; }
  }
  g.computeVertexNormals();

  const buckets = { frontal: [], parietal: [], temporal: [], occipital: [] };
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i], b = idx[i + 1], c = idx[i + 2];
    const ex = dirs[a * 3] + dirs[b * 3] + dirs[c * 3];
    const ey = dirs[a * 3 + 1] + dirs[b * 3 + 1] + dirs[c * 3 + 1];
    const ez = dirs[a * 3 + 2] + dirs[b * 3 + 2] + dirs[c * 3 + 2];
    const l = Math.hypot(ex, ey, ez) || 1;
    buckets[lobeOf(ex / l, ey / l, ez / l)].push(a, b, c);
  }

  // Area patches: copies of the surface nudged outward so they sit on top of the lobe meshes.
  const nrm = g.attributes.normal.array;
  const pushed = new Float32Array(A.length);
  for (let i = 0; i < A.length; i++) pushed[i] = A[i] + nrm[i] * 0.04;
  const pushedAttr = new THREE.BufferAttribute(pushed, 3);
  const areaBuckets = {};
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i], b = idx[i + 1], c = idx[i + 2];
    const ex = dirs[a * 3] + dirs[b * 3] + dirs[c * 3];
    const ey = dirs[a * 3 + 1] + dirs[b * 3 + 1] + dirs[c * 3 + 1];
    const ez = dirs[a * 3 + 2] + dirs[b * 3 + 2] + dirs[c * 3 + 2];
    const l = Math.hypot(ex, ey, ez) || 1;
    const area = areaOf(ex / l, ey / l, ez / l, sx);
    if (area) (areaBuckets[area] ||= []).push(a, b, c);
  }
  const patches = {};
  for (const [name, list] of Object.entries(areaBuckets)) {
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', pushedAttr);
    pg.setAttribute('normal', g.attributes.normal);
    pg.setIndex(new THREE.BufferAttribute(new Uint32Array(list), 1));
    pg.computeBoundingSphere();
    pg.computeBoundingBox();
    patches[name] = pg;
  }

  // Gyrus patches sit a little lower than the functional-area patches, so areas stay visible on top of them.
  const pushedG = new Float32Array(A.length);
  for (let i = 0; i < A.length; i++) pushedG[i] = A[i] + nrm[i] * 0.03;
  const pushedGAttr = new THREE.BufferAttribute(pushedG, 3);
  const gyrusBuckets = {};
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i], b = idx[i + 1], c = idx[i + 2];
    const ex = dirs[a * 3] + dirs[b * 3] + dirs[c * 3];
    const ey = dirs[a * 3 + 1] + dirs[b * 3 + 1] + dirs[c * 3 + 1];
    const ez = dirs[a * 3 + 2] + dirs[b * 3 + 2] + dirs[c * 3 + 2];
    const l = Math.hypot(ex, ey, ez) || 1;
    const gy = gyrusOf(ex / l, ey / l, ez / l);
    if (gy) (gyrusBuckets[gy] ||= []).push(a, b, c);
  }
  for (const [name, list] of Object.entries(gyrusBuckets)) {
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', pushedGAttr);
    pg.setAttribute('normal', g.attributes.normal);
    pg.setIndex(new THREE.BufferAttribute(new Uint32Array(list), 1));
    pg.computeBoundingSphere();
    pg.computeBoundingBox();
    patches[name] = pg;
  }

  const lobes = {};
  for (const [name, list] of Object.entries(buckets)) {
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', g.attributes.position);
    lg.setAttribute('normal', g.attributes.normal);
    lg.setIndex(new THREE.BufferAttribute(new Uint32Array(list), 1));
    lg.computeBoundingSphere();
    lg.computeBoundingBox();
    lobes[name] = lg;
  }
  return { lobes, patches };
}

function buildCerebellum(detail) {
  const g = cleanSphere(Math.max(24, Math.round(detail * 0.8)));
  const pos = g.attributes.position;
  const A = pos.array;
  const noise = createNoise3D(31);
  const R = { x: 2.2, y: 0.95, z: 1.6 };
  const center = [0, -1.7, -2.75];
  for (let i = 0; i < pos.count; i++) {
    const dx = A[i * 3], dy = A[i * 3 + 1], dz = A[i * 3 + 2];
    // Slightly flattened top and a tapered lower edge.
    const yScale = dy > 0 ? 0.85 : 1;
    let x = dx * R.x, y = dy * R.y * yScale, z = dz * R.z;
    let nx = dx / R.x, ny = dy / (R.y * yScale), nz = dz / R.z;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    // Fine horizontal folds (folia).
    const phase = y * 15 + 2.2 * noise(dx * 1.3, dy * 1.3, dz * 1.3) + x * x * 0.18;
    const c = 1 - Math.abs(Math.sin(phase));
    const disp = -0.085 * sm(0.5, 1, c) + 0.02 * noise(dx * 6, dy * 6, dz * 6);
    A[i * 3] = center[0] + x + nx * disp;
    A[i * 3 + 1] = center[1] + y + ny * disp;
    A[i * 3 + 2] = center[2] + z + nz * disp;
  }
  g.computeVertexNormals();
  return g;
}

/** Tube with a varying radius along a curve, closed at both ends. */
function taperedTube(curve, radiusAt, segs = 72, radial = 28, widthAt = () => 1) {
  const frames = curve.computeFrenetFrames(segs, false);
  const P = [];
  const I = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPointAt(t);
    const N = frames.normals[i], B = frames.binormals[i];
    const r = radiusAt(t);
    const w = widthAt(t);
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const c = Math.cos(a), s = Math.sin(a) * w;
      P.push(p.x + r * (c * N.x + s * B.x), p.y + r * (c * N.y + s * B.y), p.z + r * (c * N.z + s * B.z));
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * radial + j, b = i * radial + ((j + 1) % radial);
      const c = (i + 1) * radial + j, d = (i + 1) * radial + ((j + 1) % radial);
      I.push(a, b, d, a, d, c);
    }
  }
  const addCap = (t, flip) => {
    const p = curve.getPointAt(t);
    const ci = P.length / 3;
    P.push(p.x, p.y, p.z);
    const base = t === 0 ? 0 : segs * radial;
    for (let j = 0; j < radial; j++) {
      const a = base + j, b = base + ((j + 1) % radial);
      if (flip) I.push(ci, b, a); else I.push(ci, a, b);
    }
  };
  addCap(1, false);
  addCap(0, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

function makeMaterial(color) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.56,
    metalness: 0,
    clearcoat: 0.22,
    clearcoatRoughness: 0.55,
    emissive: color,
    emissiveIntensity: 0,
  });
}

/**
 * Builds the whole model.
 * Returns { root, regionMeshes, materials, anchors } where anchors[id] = { pos, normal } for the right side
 * (mirror x for the left side).
 */
export function buildBrain({ detail = 56 } = {}) {
  const root = new THREE.Group();
  const regionMeshes = {};
  const materials = {};
  for (const r of REGIONS) {
    materials[r.id] = makeMaterial(r.color);
    if (isOverlay(r)) {
      const f = r.group === 'area' ? -2 : -1;
      materials[r.id].polygonOffset = true;
      materials[r.id].polygonOffsetFactor = f;
      materials[r.id].polygonOffsetUnits = f;
    }
    regionMeshes[r.id] = [];
  }
  const add = (id, mesh, side) => {
    mesh.userData.region = id;
    mesh.userData.side = side;
    root.add(mesh);
    regionMeshes[id].push(mesh);
    return mesh;
  };

  // Cerebral cortex
  for (const sx of [1, -1]) {
    const { lobes, patches } = buildHemisphere(sx, detail);
    for (const [id, geo] of Object.entries(lobes)) add(id, new THREE.Mesh(geo, materials[id]), sx);
    for (const [id, geo] of Object.entries(patches)) add(id, new THREE.Mesh(geo, materials[id]), sx);
  }

  // Cerebellum
  add('cerebellum', new THREE.Mesh(buildCerebellum(detail), materials.cerebellum), 0);

  // Brainstem with a pons bulge, tapering into the spinal cord.
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.1, -0.1),
    new THREE.Vector3(0, -0.9, -0.3),
    new THREE.Vector3(0, -1.8, -0.55),
    new THREE.Vector3(0, -2.8, -0.8),
    new THREE.Vector3(0, -3.9, -1.05),
  ]);
  const stemKeys = [[0, 0.58], [0.12, 0.62], [0.3, 0.84], [0.45, 0.76], [0.62, 0.52], [0.8, 0.38], [1, 0.3]];
  const stemRadius = (t) => {
    for (let i = 1; i < stemKeys.length; i++) {
      if (t <= stemKeys[i][0]) {
        const [t0, r0] = stemKeys[i - 1], [t1, r1] = stemKeys[i];
        const u = sm(0, 1, (t - t0) / (t1 - t0));
        return r0 + (r1 - r0) * u;
      }
    }
    return 0.3;
  };
  add('brainstem', new THREE.Mesh(taperedTube(stemCurve, stemRadius, 80, 32), materials.brainstem), 0);

  // Paired deep structures (right-hand geometry, mirrored with a negative x scale).
  const hippoCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.85, -1.18, 0.75),
    new THREE.Vector3(1.95, -1.12, 0.15),
    new THREE.Vector3(1.9, -0.95, -0.55),
    new THREE.Vector3(1.7, -0.55, -1.2),
    new THREE.Vector3(1.35, 0.0, -1.75),
    new THREE.Vector3(0.95, 0.55, -2.0),
  ], false, 'centripetal');
  const hippoGeo = taperedTube(hippoCurve, (t) => (0.27 - 0.12 * t) * (1 + 0.1 * Math.sin(t * 34) * (1 - 0.5 * t)), 90, 24);
  const thalGeo = new THREE.SphereGeometry(1, 44, 30);
  const amyGeo = new THREE.SphereGeometry(1, 36, 24);
  for (const sx of [1, -1]) {
    const h = add('hippocampus', new THREE.Mesh(hippoGeo, materials.hippocampus), sx);
    h.scale.x = sx;
    const t = add('thalamus', new THREE.Mesh(thalGeo, materials.thalamus), sx);
    t.position.set(sx * 0.62, 0.32, -0.3);
    t.scale.set(0.52 * sx, 0.5, 0.85);
    t.rotation.y = sx * -0.18;
    const a = add('amygdala', new THREE.Mesh(amyGeo, materials.amygdala), sx);
    a.position.set(sx * 1.8, -1.08, 1.2);
    a.scale.set(0.32 * sx, 0.3, 0.34);
  }

  // Hypothalamus (paired), basal ganglia (putamen + caudate, paired) and corpus callosum (midline arch).
  const caudateCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.0, 0.95, 1.1), new THREE.Vector3(1.25, 1.3, 0.5), new THREE.Vector3(1.35, 1.2, -0.4),
    new THREE.Vector3(1.2, 0.8, -1.2), new THREE.Vector3(0.95, 0.2, -1.7),
  ], false, 'centripetal');
  const caudateGeo = taperedTube(caudateCurve, (t) => 0.3 - 0.21 * t, 60, 20);
  for (const sx of [1, -1]) {
    const hy = add('hypothalamus', new THREE.Mesh(amyGeo, materials.hypothalamus), sx);
    hy.position.set(sx * 0.28, -0.58, 0.4);
    hy.scale.set(0.28 * sx, 0.24, 0.36);
    const pu = add('basal', new THREE.Mesh(thalGeo, materials.basal), sx);
    pu.position.set(sx * 1.95, 0.1, 0.35);
    pu.scale.set(0.42 * sx, 0.68, 1.0);
    const ca = add('basal', new THREE.Mesh(caudateGeo, materials.basal), sx);
    ca.scale.x = sx;
  }
  const callosumCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.95, 2.1), new THREE.Vector3(0, 1.55, 1.5), new THREE.Vector3(0, 1.95, 0.4),
    new THREE.Vector3(0, 1.9, -0.8), new THREE.Vector3(0, 1.5, -1.8), new THREE.Vector3(0, 0.95, -2.3),
  ]);
  const callosumGeo = taperedTube(
    callosumCurve,
    (t) => 0.15 + 0.1 * Math.pow(Math.abs(2 * t - 1), 4),
    70, 24,
    (t) => 5 + 4 * Math.sqrt(Math.sin(Math.PI * t)),
  );
  add('callosum', new THREE.Mesh(callosumGeo, materials.callosum), 0);

  // ---- Pineal gland: a small pine-cone on the midline, behind the thalami, tip pointing back and down.
  const pinealCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.3, -1.08), new THREE.Vector3(0, 0.05, -1.55)]);
  const pinealGeo = taperedTube(pinealCurve, (t) => 0.02 + 0.2 * Math.pow(Math.max(0, 1 - t * t * 0.9 - t * 0.3), 0.6), 30, 22);
  add('pineal', new THREE.Mesh(pinealGeo, materials.pineal), 0);

  // ---- Inner-surface gyri as 3D bands (paired, right-hand geometry mirrored).
  const tracks = {};
  const cingCtrl = [[0.45, 0.95, 2.25], [0.45, 1.75, 1.75], [0.45, 2.3, 0.55], [0.45, 2.3, -0.8], [0.45, 1.95, -1.85], [0.45, 1.35, -2.45]];
  const cingGeo = taperedTube(new THREE.CatmullRomCurve3(cingCtrl.map((p) => new THREE.Vector3(...p))), (t) => 0.16 + 0.04 * Math.sin(Math.PI * t), 70, 22, () => 1.5);
  const paraCtrl = [[1.55, -1.45, 1.0], [1.62, -1.38, 0.3], [1.6, -1.22, -0.45], [1.45, -0.95, -1.15], [1.2, -0.55, -1.7]];
  const paraGeo = taperedTube(new THREE.CatmullRomCurve3(paraCtrl.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), (t) => 0.2 - 0.06 * t, 60, 20);
  for (const sx of [1, -1]) {
    add('g_cing', new THREE.Mesh(cingGeo, materials.g_cing), sx).scale.x = sx;
    add('g_para', new THREE.Mesh(paraGeo, materials.g_para), sx).scale.x = sx;
  }

  // ---- Sensory pathway structures (right-hand geometry mirrored with a negative x scale).
  const V3 = (p) => new THREE.Vector3(...p);
  const curveOf = (ctrl, type = 'centripetal') => new THREE.CatmullRomCurve3(ctrl.map(V3), false, type);
  const blob = (id, pos, scl, rot = [0, 0, 0], midline = false) => {
    const geo = new THREE.SphereGeometry(1, 28, 20);
    for (const sx of midline ? [0] : [1, -1]) {
      const m = add(id, new THREE.Mesh(geo, materials[id]), sx);
      m.position.set(midline ? pos[0] : sx * pos[0], pos[1], pos[2]);
      m.scale.set(midline ? scl[0] : sx * scl[0], scl[1], scl[2]);
      m.rotation.set(rot[0], sx * rot[1], sx * rot[2]);
    }
  };

  // Optic nerve: eye -> chiasma. Optic tract: chiasma -> lateral geniculate nucleus.
  tracks.opticnerve = [[1.5, -0.6, 5.3], [1.4, -1.0, 4.6], [1.2, -1.3, 3.7], [0.85, -1.35, 2.8], [0.45, -1.25, 1.9], [0.15, -1.06, 1.18]];
  tracks.optictract = [[0.2, -1.07, 0.98], [0.75, -1.15, 0.4], [1.05, -0.8, -0.2], [1.08, -0.3, -0.65], [1.0, -0.02, -0.8]];
  tracks.olfactory = [[0.5, -1.0, 3.5], [0.58, -1.05, 3.0], [0.85, -1.12, 2.4], [1.1, -1.18, 2.0], [1.3, -1.22, 1.8]];
  const nerveGeo = taperedTube(curveOf(tracks.opticnerve), () => 0.11, 90, 18);
  const tractGeo = taperedTube(curveOf(tracks.optictract), (t) => 0.14 - 0.03 * t, 60, 18);
  const olfGeo = taperedTube(curveOf(tracks.olfactory), (t) => 0.095 + 0.125 * (1 - sm(0.06, 0.24, t)), 60, 20, (t) => 1 + 0.4 * sm(0.3, 0.8, t));
  for (const sx of [1, -1]) {
    add('opticnerve', new THREE.Mesh(nerveGeo, materials.opticnerve), sx).scale.x = sx;
    add('optictract', new THREE.Mesh(tractGeo, materials.optictract), sx).scale.x = sx;
    add('olfactory', new THREE.Mesh(olfGeo, materials.olfactory), sx).scale.x = sx;
  }
  blob('chiasma', [0, -1.05, 1.1], [0.42, 0.09, 0.22], [0, 0, 0], true);
  blob('lgn', [1.0, 0.0, -0.82], [0.24, 0.17, 0.27], [0, 0.35, 0]);
  blob('mgn', [0.62, -0.12, -1.1], [0.17, 0.15, 0.2], [0, 0.2, 0]);
  blob('piriform', [1.38, -1.28, 1.75], [0.3, 0.17, 0.28], [0, 0.3, 0]);
  blob('cochlear', [0.55, -2.1, -0.85], [0.22, 0.18, 0.22]);
  blob('olive', [0.35, -1.8, -0.35], [0.17, 0.15, 0.17]);
  blob('ic', [0.3, -0.6, -0.9], [0.22, 0.2, 0.2]);

  root.updateMatrixWorld(true);

  // Anchors: points on (or in) each region used for labels and signal pathways.
  const ray = new THREE.Raycaster();
  // Casts a ray through `origin` along `dirWorld` at one region's meshes. Left-side results are
  // mirrored to +x so every anchor is stored for the right side.
  const surfaceAnchor = (id, origin, dirWorld, side = 1) => {
    const d = dirWorld.clone().normalize();
    ray.set(origin.clone().addScaledVector(d, 25), d.clone().negate());
    const targets = regionMeshes[id].filter((m) => m.userData.side === side || m.userData.side === 0);
    const hit = ray.intersectObjects(targets, false)[0];
    let pos, nrm;
    if (!hit) { pos = origin.clone(); nrm = d.clone(); }
    else { nrm = hit.face.normal.clone().normalize(); pos = hit.point.clone().addScaledVector(nrm, 0.05); }
    if (side < 0) { pos.x *= -1; nrm.x *= -1; }
    return { pos, normal: nrm };
  };
  const patchCentroid = (mesh) => {
    const g = mesh.geometry, p = g.attributes.position, ix = g.index.array;
    const c = new THREE.Vector3();
    for (let i = 0; i < ix.length; i++) c.add(new THREE.Vector3().fromBufferAttribute(p, ix[i]));
    return c.divideScalar(ix.length);
  };

  const anchors = {};
  for (const r of REGIONS) {
    if (r.group === 'cortex') {
      const [dx, dy, dz] = r.dir;
      const ayEff = C.ay * (dy < 0 ? C.lower : 1);
      anchors[r.id] = surfaceAnchor(
        r.id,
        new THREE.Vector3(C.cx, C.cy, 0),
        new THREE.Vector3(C.ax * dx, ayEff * dy, C.az * dz),
      );
    }
  }
  anchors.cerebellum = surfaceAnchor('cerebellum', new THREE.Vector3(0, -1.7, -2.75), new THREE.Vector3(1, -0.15, -0.55));
  anchors.brainstem = surfaceAnchor('brainstem', new THREE.Vector3(0, -2.2, -0.65), new THREE.Vector3(1, 0, 0.15));
  for (const r of REGIONS) {
    if (!isOverlay(r)) continue;
    const side = r.sides ? r.sides[0] : 1;
    const mesh = regionMeshes[r.id].find((m) => m.userData.side === side);
    // Use the patch vertex nearest the patch centroid, so strips that curve over the top still get a surface point.
    const cen = patchCentroid(mesh);
    const pa = mesh.geometry.attributes.position, na = mesh.geometry.attributes.normal, ix = mesh.geometry.index.array;
    let best = ix[0], bd = Infinity;
    for (let i = 0; i < ix.length; i++) {
      const d = new THREE.Vector3().fromBufferAttribute(pa, ix[i]).distanceToSquared(cen);
      if (d < bd) { bd = d; best = ix[i]; }
    }
    const pos = new THREE.Vector3().fromBufferAttribute(pa, best);
    const nrm = new THREE.Vector3().fromBufferAttribute(na, best).normalize();
    pos.addScaledVector(nrm, 0.04);
    if (side < 0) { pos.x *= -1; nrm.x *= -1; }
    anchors[r.id] = { pos, normal: nrm };
  }
  // Deep structures: centre points.
  anchors.hypothalamus = { pos: new THREE.Vector3(0.28, -0.58, 0.4), normal: null };
  anchors.basal = { pos: new THREE.Vector3(1.95, 0.1, 0.35), normal: null };
  anchors.callosum = { pos: new THREE.Vector3(0.5, 1.95, 0.0), normal: null };
  anchors.hippocampus = { pos: new THREE.Vector3(1.9, -0.95, -0.55), normal: null };
  anchors.amygdala = { pos: new THREE.Vector3(1.8, -1.08, 1.2), normal: null };
  anchors.thalamus = { pos: new THREE.Vector3(0.62, 0.32, -0.3), normal: null };
  // New deep structures and inner-surface gyri: centre points (right side), plus 'track' control points for nerves and tracts.
  const mid = (ctrl, t) => curveOf(ctrl).getPointAt(t);
  anchors.pineal = { pos: new THREE.Vector3(0, 0.2, -1.3), normal: null };
  anchors.chiasma = { pos: new THREE.Vector3(0, -1.05, 1.1), normal: null };
  anchors.lgn = { pos: new THREE.Vector3(1.0, 0.0, -0.82), normal: null };
  anchors.mgn = { pos: new THREE.Vector3(0.62, -0.12, -1.1), normal: null };
  anchors.piriform = { pos: new THREE.Vector3(1.38, -1.28, 1.75), normal: null };
  anchors.cochlear = { pos: new THREE.Vector3(0.55, -2.1, -0.85), normal: null };
  anchors.olive = { pos: new THREE.Vector3(0.35, -1.8, -0.35), normal: null };
  anchors.ic = { pos: new THREE.Vector3(0.3, -0.6, -0.9), normal: null };
  anchors.opticnerve = { pos: mid(tracks.opticnerve, 0.55), normal: null };
  anchors.optictract = { pos: mid(tracks.optictract, 0.5), normal: null };
  anchors.olfactory = { pos: mid(tracks.olfactory, 0.06), normal: null };
  anchors.g_cing = { pos: new THREE.Vector3(0.45, 2.3, 0.0), normal: null };
  anchors.g_para = { pos: new THREE.Vector3(1.6, -1.25, -0.4), normal: null };
  // Tracks: nerve and tract paths follow these right-side points (mirror x for the left).
  anchors.opticnerve.track = tracks.opticnerve.map(V3);
  anchors.optictract.track = tracks.optictract.map(V3);
  anchors.olfactory.track = tracks.olfactory.map(V3);
  // Pathway ends for midline structures sit inside the structure rather than on its skin.
  anchors.brainstem.inner = new THREE.Vector3(0, -1.3, -0.45);
  anchors.cerebellum.inner = new THREE.Vector3(0.9, -1.7, -2.75);
  for (const r of REGIONS) if (r.group === 'cortex' || isOverlay(r)) anchors[r.id].inner = anchors[r.id].pos.clone();

  return { root, regionMeshes, materials, anchors };
}
