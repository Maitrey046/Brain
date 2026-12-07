// Procedural, anatomically inspired brain model. No external 3D assets are needed:
// every shape is generated in the browser, so nothing can 404 under a GitHub Pages project path.
//
// Axes: +x = brain's right, +y = up, +z = front (anterior). One unit is roughly 1.9 cm.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { createNoise3D } from './noise.js';
import { REGIONS, REGION_BY_ID, isOverlay } from './data.js';
import { CORTEX } from './cortexData.js';

const C = { cx: 1.25, cy: 0.3, ax: 2.65, ay: 2.75, az: 4.55, gap: 0.09, lower: 0.78 };
// Millimetres of the real cortex per model unit, per axis (x: left-right, y: up-down, z: front-back).
const MM = { x: 0.0585, y: 0.0418, z: 0.0529 };
/** Real MNI-space millimetres (right hemisphere, x > 0) -> model units, with the same mapping as the cortex. */
const mni = (x, y, z) => new THREE.Vector3(x * MM.x - 0.008, (z + 46) * MM.y - 2.1, (y + 17) * MM.z);

const sm = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const gauss = (x, w) => Math.exp(-(x * x) / (w * w));

function cleanSphere(detail) {
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4);
  return g;
}

const b64 = (str, Type) => {
  const bin = atob(str);
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new Type(u8.buffer);
};
const REAL = {};   // decoded once

/**
 * One cerebral hemisphere built from a real cortical surface (group-average human brain, 32k vertices a side).
 * Left and right are separate real surfaces, so they are not mirror images. Returned as four lobe geometries
 * plus thin overlay patches for the major gyri and functional areas, all sharing the same vertex data.
 */
function buildHemisphere(sx) {
  const key = sx > 0 ? 'R' : 'L';
  const nv = CORTEX.nv;
  const mm = b64(CORTEX['pos' + key], Int16Array);
  const faces = Uint32Array.from(b64(CORTEX['faces' + key], Uint16Array));
  for (let i = 0; i < faces.length; i += 3) { const t = faces[i + 1]; faces[i + 1] = faces[i + 2]; faces[i + 2] = t; }  // outward-facing winding
  const lobeId = b64(CORTEX['lobe' + key], Uint8Array);
  const gyrId = b64(CORTEX['gyr' + key], Uint8Array);
  const areaId = b64(CORTEX['area' + key], Uint8Array);
  REAL[key] = { mm };

  // Real millimetres -> model units. Axes are scaled separately so the real cortex fills the same envelope the
  // deep structures, brainstem and cerebellum were built for.
  const K = CORTEX.scale;
  const pos = new Float32Array(nv * 3);
  for (let i = 0; i < nv; i++) {
    const x = mm[i * 3] / K, y = mm[i * 3 + 1] / K, z = mm[i * 3 + 2] / K;
    pos[i * 3] = sx * (Math.max(sx * x - 1.0, 0) * MM.x + 0.05);   // medial wall sits just off the midline
    pos[i * 3 + 1] = (z + 46) * MM.y - 2.1;
    pos[i * 3 + 2] = (y + 17) * MM.z;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(faces, 1));
  g.computeVertexNormals();
  // The group-average surface is smooth, so sharpen its folds: push sulcal vertices inward and gyral crowns
  // outward along the normal in proportion to sulcal depth, then recompute the normals.
  const sulc = b64(CORTEX['sulc' + key], Uint8Array);
  {
    const n0 = g.attributes.normal.array;
    for (let i = 0; i < nv; i++) {
      const dep = Math.max(sulc[i] / 20 - 2, -1.0);   // mm; > 0 in sulci
      const lat = sm(6, 22, sx * mm[i * 3] / K);   // keep the medial wall calm
      const d = -0.07 * dep * lat;
      pos[i * 3] += n0[i * 3] * d; pos[i * 3 + 1] += n0[i * 3 + 1] * d; pos[i * 3 + 2] += n0[i * 3 + 2] * d;
    }
    g.attributes.position.needsUpdate = true;
    g.computeVertexNormals();
  }
  const nrm = g.attributes.normal.array;

  // Shade the folds: darken vertices lying deep in sulci so the gyri read clearly under flat lobe colours.
  const shade = new Float32Array(nv * 3);
  for (let i = 0; i < nv; i++) {
    const t = Math.min(1, Math.max(0, (sulc[i] / 20 - 2 + 0.8) / 2.4));
    const v = 1.1 - 0.62 * t * t * (3 - 2 * t);
    shade[i * 3] = shade[i * 3 + 1] = shade[i * 3 + 2] = v;
  }
  const shadeAttr = new THREE.BufferAttribute(shade, 3);
  g.setAttribute('color', shadeAttr);

  const triLabel = (arr, a, b, c) => (arr[a] === arr[b] || arr[a] === arr[c] ? arr[a] : arr[b] === arr[c] ? arr[b] : 0);
  const lobeNames = CORTEX.lobeOrder;
  const buckets = { frontal: [], parietal: [], temporal: [], occipital: [] };
  const gyrBuckets = {}, areaBuckets = {};
  const allowed = (id) => { const r = REGION_BY_ID[id]; return !r.sides || r.sides.includes(sx); };
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i], b = faces[i + 1], c = faces[i + 2];
    const lb = lobeId[a] === lobeId[b] || lobeId[a] === lobeId[c] ? lobeId[a] : lobeId[b];
    buckets[lobeNames[lb]].push(a, b, c);
    const gy = triLabel(gyrId, a, b, c);
    if (gy) (gyrBuckets[CORTEX.gyrOrder[gy - 1]] ||= []).push(a, b, c);
    const ar = triLabel(areaId, a, b, c);
    if (ar && allowed(CORTEX.areaOrder[ar - 1])) (areaBuckets[CORTEX.areaOrder[ar - 1]] ||= []).push(a, b, c);
  }

  // Overlay patches reuse the surface, nudged slightly outward so they sit on top of the lobe meshes.
  const pushedTo = (d) => {
    const arr = new Float32Array(pos.length);
    for (let i = 0; i < pos.length; i++) arr[i] = pos[i] + nrm[i] * d;
    return new THREE.BufferAttribute(arr, 3);
  };
  const pushedA = pushedTo(0.02), pushedG = pushedTo(0.012);
  const patches = {};
  const mk = (list, attr) => {
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', attr);
    pg.setAttribute('normal', g.attributes.normal);
    pg.setAttribute('color', shadeAttr);
    pg.setIndex(new THREE.BufferAttribute(new Uint32Array(list), 1));
    pg.computeBoundingSphere();
    pg.computeBoundingBox();
    return pg;
  };
  for (const [name, list] of Object.entries(areaBuckets)) patches[name] = mk(list, pushedA);
  for (const [name, list] of Object.entries(gyrBuckets)) patches[name] = mk(list, pushedG);

  const lobes = {};
  for (const [name, list] of Object.entries(buckets)) lobes[name] = mk(list, g.attributes.position);
  return { lobes, patches };
}

function buildCerebellum(detail) {
  const g = cleanSphere(Math.max(24, Math.round(detail * 0.8)));
  const pos = g.attributes.position;
  const A = pos.array;
  const noise = createNoise3D(31);
  const R = { x: 2.45, y: 0.95, z: 1.5 };
  const center = [0, -1.6, -2.4];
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
    if (r.group === 'cortex' || isOverlay(r)) materials[r.id].vertexColors = true;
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
    const { lobes, patches } = buildHemisphere(sx);
    for (const [id, geo] of Object.entries(lobes)) add(id, new THREE.Mesh(geo, materials[id]), sx);
    for (const [id, geo] of Object.entries(patches)) add(id, new THREE.Mesh(geo, materials[id]), sx);
  }

  // Cerebellum
  add('cerebellum', new THREE.Mesh(buildCerebellum(detail), materials.cerebellum), 0);

  // Brainstem with a pons bulge, tapering into the spinal cord.
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.3, -0.55),
    new THREE.Vector3(0, -1.0, -0.7),
    new THREE.Vector3(0, -1.9, -0.9),
    new THREE.Vector3(0, -2.8, -1.1),
    new THREE.Vector3(0, -3.8, -1.3),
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
    mni(26, -10, -20), mni(29, -20, -14), mni(29, -30, -6), mni(25, -38, 2), mni(20, -42, 10),
  ], false, 'centripetal');
  const hippoGeo = taperedTube(hippoCurve, (t) => (0.27 - 0.12 * t) * (1 + 0.1 * Math.sin(t * 34) * (1 - 0.5 * t)), 90, 24);
  const thalGeo = new THREE.SphereGeometry(1, 44, 30);
  const amyGeo = new THREE.SphereGeometry(1, 36, 24);
  for (const sx of [1, -1]) {
    const h = add('hippocampus', new THREE.Mesh(hippoGeo, materials.hippocampus), sx);
    h.scale.x = sx;
    const t = add('thalamus', new THREE.Mesh(thalGeo, materials.thalamus), sx);
    t.position.set(sx * 0.75, 0.16, -0.05);
    t.scale.set(0.45 * sx, 0.4, 0.8);
    t.rotation.y = sx * -0.15;
    const a = add('amygdala', new THREE.Mesh(amyGeo, materials.amygdala), sx);
    a.position.set(sx * 1.45, -0.93, 0.69);
    a.scale.set(0.4 * sx, 0.3, 0.38);
  }

  // Hypothalamus (paired), basal ganglia (putamen + caudate, paired) and corpus callosum (midline arch).
  const caudateCurve = new THREE.CatmullRomCurve3([
    mni(10, 18, 2), mni(13, 13, 14), mni(15, 2, 20), mni(15, -12, 19), mni(18, -26, 12), mni(24, -34, 2),
  ], false, 'centripetal');
  const caudateGeo = taperedTube(caudateCurve, (t) => 0.3 - 0.21 * t, 60, 20);
  for (const sx of [1, -1]) {
    const hy = add('hypothalamus', new THREE.Mesh(amyGeo, materials.hypothalamus), sx);
    hy.position.set(sx * 0.34, -0.6, 0.9);
    hy.scale.set(0.25 * sx, 0.22, 0.35);
    const pu = add('basal', new THREE.Mesh(thalGeo, materials.basal), sx);
    pu.position.set(sx * 1.57, -0.2, 0.9);
    pu.scale.set(0.33 * sx, 0.55, 1.15);
    const ca = add('basal', new THREE.Mesh(caudateGeo, materials.basal), sx);
    ca.scale.x = sx;
  }
  const callosumCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.0, 2.2), new THREE.Vector3(0, 0.45, 2.55), new THREE.Vector3(0, 0.85, 1.9), new THREE.Vector3(0, 1.05, 0.9),
    new THREE.Vector3(0, 0.95, -0.2), new THREE.Vector3(0, 0.6, -0.95), new THREE.Vector3(0, 0.2, -1.2),
  ]);
  const callosumGeo = taperedTube(
    callosumCurve,
    (t) => 0.15 + 0.1 * Math.pow(Math.abs(2 * t - 1), 4),
    70, 24,
    (t) => 5 + 4 * Math.sqrt(Math.sin(Math.PI * t)),
  );
  add('callosum', new THREE.Mesh(callosumGeo, materials.callosum), 0);

  // ---- Pineal gland: a small pine-cone on the midline, behind the thalami, tip pointing back and down.
  const pinealCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.12, -0.9), new THREE.Vector3(0, -0.12, -1.32)]);
  const pinealGeo = taperedTube(pinealCurve, (t) => 0.02 + 0.2 * Math.pow(Math.max(0, 1 - t * t * 0.9 - t * 0.3), 0.6), 30, 22);
  add('pineal', new THREE.Mesh(pinealGeo, materials.pineal), 0);

  const tracks = {};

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
  tracks.opticnerve = [[1.5, -0.9, 5.3], [1.4, -1.1, 4.6], [1.15, -1.15, 3.6], [0.85, -1.1, 2.6], [0.5, -1.0, 1.9], [0.15, -0.86, 1.42]];
  tracks.optictract = [[0.2, -0.88, 1.2], [0.75, -0.95, 0.7], [1.1, -0.75, 0.1], [1.3, -0.5, -0.3], [1.4, -0.36, -0.48]];
  tracks.olfactory = [[0.5, -1.1, 3.9], [0.55, -1.1, 3.3], [0.75, -1.1, 2.7], [1.0, -1.1, 2.2], [1.25, -1.05, 1.75]];
  const nerveGeo = taperedTube(curveOf(tracks.opticnerve), () => 0.11, 90, 18);
  const tractGeo = taperedTube(curveOf(tracks.optictract), (t) => 0.14 - 0.03 * t, 60, 18);
  const olfGeo = taperedTube(curveOf(tracks.olfactory), (t) => 0.095 + 0.125 * (1 - sm(0.06, 0.24, t)), 60, 20, (t) => 1 + 0.4 * sm(0.3, 0.8, t));
  for (const sx of [1, -1]) {
    add('opticnerve', new THREE.Mesh(nerveGeo, materials.opticnerve), sx).scale.x = sx;
    add('optictract', new THREE.Mesh(tractGeo, materials.optictract), sx).scale.x = sx;
    add('olfactory', new THREE.Mesh(olfGeo, materials.olfactory), sx).scale.x = sx;
  }
  blob('chiasma', [0, -0.85, 1.35], [0.42, 0.09, 0.22], [0, 0, 0], true);
  blob('lgn', [1.4, -0.34, -0.48], [0.24, 0.17, 0.27], [0, 0.35, 0]);
  blob('mgn', [0.93, -0.26, -0.6], [0.17, 0.15, 0.2], [0, 0.2, 0]);
  blob('piriform', [1.35, -1.0, 1.5], [0.3, 0.16, 0.28], [0, 0.3, 0]);
  blob('cochlear', [0.55, -2.0, -1.3], [0.22, 0.18, 0.22]);
  blob('olive', [0.3, -1.75, -0.8], [0.17, 0.15, 0.17]);
  blob('ic', [0.3, -0.6, -1.05], [0.22, 0.2, 0.2]);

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
  anchors.cerebellum = surfaceAnchor('cerebellum', new THREE.Vector3(0, -1.6, -2.4), new THREE.Vector3(1, -0.15, -0.55));
  anchors.brainstem = surfaceAnchor('brainstem', new THREE.Vector3(0, -2.2, -1.0), new THREE.Vector3(1, 0, 0.15));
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
  anchors.hypothalamus = { pos: new THREE.Vector3(0.34, -0.6, 0.9), normal: null };
  anchors.basal = { pos: new THREE.Vector3(1.57, -0.2, 0.9), normal: null };
  anchors.callosum = { pos: new THREE.Vector3(0.5, 1.05, 0.3), normal: null };
  anchors.hippocampus = { pos: new THREE.Vector3(1.8, -0.55, -0.45), normal: null };
  anchors.amygdala = { pos: new THREE.Vector3(1.45, -0.93, 0.69), normal: null };
  anchors.thalamus = { pos: new THREE.Vector3(0.75, 0.16, -0.05), normal: null };
  // New deep structures and inner-surface gyri: centre points (right side), plus 'track' control points for nerves and tracts.
  const mid = (ctrl, t) => curveOf(ctrl).getPointAt(t);
  anchors.pineal = { pos: new THREE.Vector3(0, 0.0, -1.1), normal: null };
  anchors.chiasma = { pos: new THREE.Vector3(0, -0.85, 1.35), normal: null };
  anchors.lgn = { pos: new THREE.Vector3(1.4, -0.34, -0.48), normal: null };
  anchors.mgn = { pos: new THREE.Vector3(0.93, -0.26, -0.6), normal: null };
  anchors.piriform = { pos: new THREE.Vector3(1.35, -1.0, 1.5), normal: null };
  anchors.cochlear = { pos: new THREE.Vector3(0.55, -2.0, -1.3), normal: null };
  anchors.olive = { pos: new THREE.Vector3(0.3, -1.75, -0.8), normal: null };
  anchors.ic = { pos: new THREE.Vector3(0.3, -0.6, -1.05), normal: null };
  anchors.opticnerve = { pos: mid(tracks.opticnerve, 0.55), normal: null };
  anchors.optictract = { pos: mid(tracks.optictract, 0.5), normal: null };
  anchors.olfactory = { pos: mid(tracks.olfactory, 0.06), normal: null };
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
