// Vegetazione più credibile: chiome fatte di tanti ciuffi di foglie (carte con trasparenza), non di palle lisce.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { rng } from "./textures.js";

function canvasTexture(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ciuffo di foglie su sfondo trasparente: tante foglie piccole di verdi diversi
let _tuft;
function tuftTexture() {
  if (_tuft) return _tuft;
  _tuft = canvasTexture(256, 256, (g, w, h) => {
    const r = rng(19);
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 112;
      const x = w / 2 + Math.cos(a) * d, y = h / 2 + Math.sin(a) * d;
      const hue = 82 + r() * 34, sat = 26 + r() * 22, lig = 30 + r() * 28;
      g.save();
      g.translate(x, y);
      g.rotate(r() * 6.28);
      g.fillStyle = `hsl(${hue},${sat}%,${lig}%)`;
      g.beginPath();
      g.ellipse(0, 0, 5 + r() * 8, 2.6 + r() * 3.2, 0, 0, 6.28);
      g.fill();
      g.restore();
    }
  });
  return _tuft;
}

let _dense;
export function denseLeafTexture() {
  if (_dense) return _dense;
  _dense = canvasTexture(256, 256, (g, w, h) => {
    const r = rng(23);
    g.fillStyle = "#33492a";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      g.save();
      g.translate(r() * w, r() * h);
      g.rotate(r() * 6.28);
      g.fillStyle = `hsl(${80 + r() * 36},${24 + r() * 24}%,${16 + r() * 30}%)`;
      g.beginPath();
      g.ellipse(0, 0, 3 + r() * 5, 1.6 + r() * 2.2, 0, 0, 6.28);
      g.fill();
      g.restore();
    }
  });
  _dense.wrapS = _dense.wrapT = THREE.RepeatWrapping;
  return _dense;
}

let _canopyMat, _coreMat, _barkMat, _hedgeMat, _depthMat;
const leafDepth = () => (_depthMat ||= new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tuftTexture(), alphaTest: 0.5 }));
const canopyMat = () => (_canopyMat ||= new THREE.MeshStandardMaterial({ map: tuftTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85, vertexColors: true }));
const coreMat = () => (_coreMat ||= new THREE.MeshStandardMaterial({ color: 0x4d6a3a, roughness: 1, vertexColors: true }));
const barkMat = () => (_barkMat ||= new THREE.MeshStandardMaterial({ color: 0x5b4c3d, roughness: 1 }));
export const hedgeMaterial = () => (_hedgeMat ||= new THREE.MeshStandardMaterial({ map: denseLeafTexture(), bumpMap: denseLeafTexture(), bumpScale: 2.2, roughness: 0.95 }));

// chioma: nucleo scuro (per non vedere attraverso) + ciuffi orientati in tutte le direzioni
function canopyGeometries(radius, count, seed, squash = 0.85) {
  const r = rng(seed);
  const quads = [], cores = [];
  const col = (geo, k) => {
    const n = geo.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = k; a[i * 3 + 1] = k; a[i * 3 + 2] = k; }
    geo.setAttribute("color", new THREE.BufferAttribute(a, 3));
  };
  const tmp = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    // punto nell'ellissoide, più fitto verso il bordo
    const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u), rad = Math.cbrt(0.2 + r() * 0.8) * radius;
    const p = new THREE.Vector3(s * Math.cos(th) * rad, u * rad * squash, s * Math.sin(th) * rad);
    const size = radius * (0.62 + r() * 0.45);
    const geo = new THREE.PlaneGeometry(size, size);
    tmp.position.copy(p);
    tmp.rotation.set((r() - 0.5) * 3, r() * 6.28, (r() - 0.5) * 3);
    tmp.updateMatrix();
    geo.applyMatrix4(tmp.matrix);
    // foglia sempre con la faccia verso l'esterno della chioma (altrimenti la luce la scambia per retro e diventa nera)
    {
      const pa = geo.attributes.position, A = new THREE.Vector3().fromBufferAttribute(pa, 0), B = new THREE.Vector3().fromBufferAttribute(pa, 1), C = new THREE.Vector3().fromBufferAttribute(pa, 2);
      const fn = B.sub(A).cross(C.sub(A));
      if (fn.dot(p) < 0) {
        const idx = geo.index.array;
        for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
      }
    }
    // normali verso l'esterno della chioma: ombreggiatura morbida e coerente
    const nrm = p.clone().normalize();
    nrm.y += 0.25;
    nrm.normalize();
    const n = new Float32Array(geo.attributes.position.count * 3);
    for (let k = 0; k < n.length; k += 3) { n[k] = nrm.x; n[k + 1] = nrm.y; n[k + 2] = nrm.z; }
    geo.setAttribute("normal", new THREE.BufferAttribute(n, 3));
    const shade = 0.95 + 0.55 * (p.y / (radius * squash) * 0.5 + 0.5) * (0.7 + r() * 0.5);
    col(geo, Math.min(1.5, shade));
    quads.push(geo);
  }
  for (let i = 0; i < 6; i++) {
    const geo = new THREE.IcosahedronGeometry(radius * (0.3 + r() * 0.12), 2);
    geo.deleteAttribute("uv");
    geo.translate((r() - 0.5) * radius * 0.7, (r() - 0.5) * radius * 0.5 * squash, (r() - 0.5) * radius * 0.7);
    col(geo, 0.9 + r() * 0.2);
    cores.push(geo);
  }
  return { quads: mergeGeometries(quads), cores: mergeGeometries(cores) };
}

export function realTree(h = 6, seed = 1) {
  const g = new THREE.Group();
  const r = rng(seed * 7 + 3);
  const trunkH = h * 0.42;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1 + h * 0.012, 0.18 + h * 0.018, trunkH, 10), barkMat());
  trunk.position.y = trunkH / 2;
  trunk.castShadow = true;
  g.add(trunk);
  for (let i = 0; i < 4; i++) {
    const L = h * (0.26 + r() * 0.1);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.07, L, 6), barkMat());
    const a = (i / 4) * Math.PI * 2 + r();
    b.position.set(Math.cos(a) * L * 0.22, trunkH + L * 0.35, Math.sin(a) * L * 0.22);
    b.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
    g.add(b);
  }
  const R = h * 0.3;
  const { quads, cores } = canopyGeometries(R, 320, seed + 11, 0.82);
  const crown = new THREE.Group();
  const q = new THREE.Mesh(quads, canopyMat());
  const c = new THREE.Mesh(cores, coreMat());
  q.castShadow = c.castShadow = true;
  q.customDepthMaterial = leafDepth();
  crown.add(c, q);
  crown.position.y = h * 0.64;
  crown.scale.set(1, 1, 1);
  g.add(crown);
  return g;
}

export function realShrub(s = 1, seed = 3) {
  const g = new THREE.Group();
  const { quads, cores } = canopyGeometries(0.62 * s, 70, seed + 5, 0.75);
  const q = new THREE.Mesh(quads, canopyMat());
  const c = new THREE.Mesh(cores, coreMat());
  const k = new THREE.Group();
  k.add(c, q);
  k.position.y = 0.45 * s;
  g.add(k);
  return g;
}

// siepe: tanti moduli arrotondati con foglie fitte
export function hedge(len, h = 1.3, d = 0.9, axis = "x") {
  const g = new THREE.Group();
  const n = Math.max(1, Math.round(len / 1.3)), seg = len / n;
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new RoundedBoxGeometry(seg + 0.02, h, d, 3, Math.min(0.28, d / 2 - 0.01)), hedgeMaterial());
    const o = -len / 2 + seg * (i + 0.5);
    m.position.set(axis === "x" ? o : 0, h / 2, axis === "x" ? 0 : o);
    if (axis === "z") m.rotation.y = Math.PI / 2;
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  return g;
}
