// I dintorni: strada con marciapiedi, ville vicine dettagliate, alberi, auto, lampioni e colline lontane.
// Ogni villa viene costruita da molti pezzi e poi fusa per materiale: pochi disegni a schermo anche con tanti dettagli.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rng, noiseTexture, rep, roofTilesTexture, louvreTexture, garageTexture, facadeTexture } from "./textures.js";
import { tree, shrub, rbox, cyl, mesh } from "./furniture.js";
import { hedge } from "./nature.js";

const S = (o) => new THREE.MeshStandardMaterial(o);
const bx = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };

// Fonde tutte le mesh di un gruppo in una per materiale (stesso spazio locale del gruppo).
function bake(group) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const buckets = new Map();
  group.traverse((o) => {
    if (!o.isMesh) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const n = g.attributes.position.count;
    const ng = new THREE.BufferGeometry();
    ng.setAttribute("position", g.attributes.position);
    ng.setAttribute("normal", g.attributes.normal);
    ng.setAttribute("uv", g.attributes.uv || new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    if (!buckets.has(o.material)) buckets.set(o.material, []);
    buckets.get(o.material).push(ng);
  });
  const out = new THREE.Group();
  buckets.forEach((geos, mat) => {
    const m = new THREE.Mesh(mergeGeometries(geos), mat);
    m.castShadow = false;
    m.receiveShadow = true;
    out.add(m);
  });
  return out;
}

const wallCache = new Map();
function wallMat(hex) {
  if (!wallCache.has(hex)) wallCache.set(hex, S({ map: rep(facadeTexture(hex), 3, 2), roughness: 0.95 }));
  return wallCache.get(hex);
}


const stoneCache = {};
// Muro di recinzione lungo l'asse x, da -len/2 a len/2. v: 0 intonaco a specchiature, 1 zoccolo in pietra + ringhiera, 2 mattoni.
export function wallRun(len, v = 0) {
  const g = new THREE.Group();
  const stone = (stoneCache.s ||= S({ color: 0x9d968b, roughness: 0.95 }));
  const capM = (stoneCache.c ||= S({ color: 0xd2cdc2, roughness: 0.8 }));
  const metal = (stoneCache.m ||= S({ color: 0x2c2f31, roughness: 0.5, metalness: 0.5 }));
  const plaster = v === 2 ? wallMat("#b8694d") : wallMat("#e4dfd2");
  const dark = (stoneCache.d ||= S({ color: 0xc9c3b6, roughness: 0.95 }));
  const n = Math.max(1, Math.round(len / 2.6)), seg = len / n;
  g.add(bx(len, 0.45, 0.36, stone, 0, 0.225, 0));                                   // zoccolo in pietra
  if (v === 1) {
    g.add(bx(len, 0.06, 0.3, capM, 0, 0.48, 0));
    for (let q = 0; q <= Math.floor(len / 0.16); q++) g.add(bx(0.025, 0.78, 0.025, metal, -len / 2 + q * 0.16, 0.9, 0));
    g.add(bx(len, 0.05, 0.05, metal, 0, 1.3, 0), bx(len, 0.05, 0.05, metal, 0, 0.55, 0));
  } else {
    for (let k = 0; k < n; k++) {
      const cx = -len / 2 + seg * (k + 0.5);
      g.add(bx(seg - 0.4, 0.78, 0.26, plaster, cx, 0.84, 0));                        // specchiatura
      g.add(bx(seg - 0.7, 0.5, 0.02, dark, cx, 0.86, 0.14), bx(seg - 0.7, 0.5, 0.02, dark, cx, 0.86, -0.14));   // riquadro in rilievo
    }
    g.add(bx(len, 0.08, 0.34, capM, 0, 1.28, 0));
  }
  for (let k = 0; k <= n; k++) {
    const px = -len / 2 + seg * k;
    g.add(bx(0.4, 1.4, 0.4, plaster, px, 0.7, 0), bx(0.5, 0.08, 0.5, capM, px, 1.44, 0), bx(0.3, 0.1, 0.3, capM, px, 1.52, 0));   // pilastro con cappello
  }
  return g;
}

function villa(o, seed) {
  const r = rng(seed);
  const { w, d, h = 6.1, wall, tile = "terra", shutter = null, garage = false, balcony = false } = o;
  const g = new THREE.Group();
  const wallM = wallMat(wall);
  const stone = S({ color: 0x9a948a, roughness: 0.9 });
  const white = S({ color: 0xeeece6, roughness: 0.6 });
  const dark = S({ color: 0x2f3234, roughness: 0.5, metalness: 0.4 });
  const glass = S({ color: 0x38434b, roughness: 0.07, metalness: 0.85 });
  const floorH = h / 2;

  g.add(bx(w, h, d, wallM, 0, h / 2, 0));
  g.add(bx(w + 0.08, 0.7, d + 0.08, stone, 0, 0.35, 0));              // zoccolo in pietra
  g.add(bx(w + 0.1, 0.16, d + 0.1, white, 0, floorH, 0));              // marcapiano

  // tetto a due falde: tegole, gronda aggettante, colmo, camino
  const rh = 2.5 + r() * 0.6, ov = 0.75, half = d / 2;
  const alpha = Math.atan2(rh, half);
  const drop = (rh * (half + ov)) / half;
  const Ls = Math.hypot(half + ov, drop);
  const tileTex = roofTilesTexture(tile === "terra" ? "#a95b3d" : "#4d5156");
  const roofM = S({ map: rep(tileTex, (w + 1.2) / 3, Ls / 3), roughness: 0.75, bumpMap: rep(tileTex, (w + 1.2) / 3, Ls / 3), bumpScale: 1.2 });
  const tri = new THREE.Shape();
  tri.moveTo(-half, 0); tri.lineTo(half, 0); tri.lineTo(0, rh); tri.closePath();
  const prism = new THREE.ExtrudeGeometry(tri, { depth: w, bevelEnabled: false });
  prism.rotateY(-Math.PI / 2);
  prism.translate(w / 2, 0, 0);
  const pm = new THREE.Mesh(prism, wallM);
  pm.position.y = h;
  g.add(pm);
  [1, -1].forEach((s) => {
    const sl = bx(w + 1.2, 0.2, Ls, roofM, 0, h + rh - drop / 2 + 0.06, s * (half + ov) / 2);
    sl.rotation.x = s * alpha;
    g.add(sl);
    g.add(bx(w + 1.2, 0.2, 0.07, white, 0, h + rh - drop - 0.02, s * (half + ov)));            // fascia
    const gut = cyl(0.045, 0.045, w + 1.0, dark, 0, h + rh - drop - 0.12, s * (half + ov + 0.04), 8);
    gut.rotation.z = Math.PI / 2;
    g.add(gut);
  });
  g.add(bx(w + 1.2, 0.16, 0.34, S({ color: 0x3a3430, roughness: 0.7 }), 0, h + rh + 0.12, 0));
  g.add(bx(0.75, 1.9, 0.75, wallM, w * 0.27, h + rh * 0.62 + 0.3, -half * 0.35), bx(0.92, 0.12, 0.92, stone, w * 0.27, h + rh * 0.62 + 1.3, -half * 0.35));
  [-1, 1].forEach((s) => g.add(cyl(0.04, 0.04, h + rh - drop, dark, s * (w / 2 - 0.12), (h + rh - drop) / 2, half + ov * 0.9, 8)));   // pluviali

  // finestre con telaio, vetro riflettente, davanzale in pietra e persiane
  const shutterM = shutter ? S({ map: louvreTexture(shutter), roughness: 0.7 }) : null;
  function win(x, y, wd, ht, side, withShutter) {
    const wg = new THREE.Group();
    const p = new THREE.Mesh(new THREE.PlaneGeometry(wd, ht), glass);
    p.position.z = 0.015;
    wg.add(p);
    const t = 0.07;
    wg.add(bx(wd + t, t, 0.1, white, 0, ht / 2, 0.03), bx(wd + t, t, 0.1, white, 0, -ht / 2, 0.03), bx(t, ht, 0.1, white, -wd / 2, 0, 0.03), bx(t, ht, 0.1, white, wd / 2, 0, 0.03));
    wg.add(bx(0.045, ht, 0.08, white, 0, 0, 0.04), bx(wd, 0.045, 0.08, white, 0, ht * 0.2, 0.04));
    wg.add(bx(wd + 0.2, 0.05, 0.24, stone, 0, -ht / 2 - 0.05, 0.1));
    if (withShutter && shutterM) {
      wg.add(bx(wd / 2 - 0.02, ht + 0.08, 0.035, shutterM, -wd / 2 - wd / 4 - 0.06, 0, 0.03), bx(wd / 2 - 0.02, ht + 0.08, 0.035, shutterM, wd / 2 + wd / 4 + 0.06, 0, 0.03));
    }
    wg.position.set(x, y, side * (d / 2));
    if (side < 0) wg.rotation.y = Math.PI;
    g.add(wg);
  }
  const cols = Math.max(2, Math.round(w / 3.4));
  const colX = (i) => -w / 2 + (w / cols) * (i + 0.5);
  const doorCol = Math.floor(cols / 2) - (cols % 2 === 0 ? 1 : 0);
  const garCol = garage ? cols - 1 : -1;
  for (let i = 0; i < cols; i++) {
    const x = colX(i);
    // piano terra, fronte
    if (i === doorCol) {
      g.add(bx(1.2, 2.3, 0.1, white, x, 1.15 + 0.0, d / 2 + 0.03));
      g.add(bx(1.0, 2.15, 0.07, S({ color: 0x4a382b, roughness: 0.55 }), x, 1.08, d / 2 + 0.08));
      g.add(bx(0.14, 1.2, 0.02, glass, x - 0.3, 1.3, d / 2 + 0.125));
      g.add(bx(1.9, 0.11, 1.1, dark, x, 2.62, d / 2 + 0.55));                      // pensilina
      g.add(bx(1.5, 0.16, 0.55, stone, x, 0.08, d / 2 + 0.35), bx(1.3, 0.16, 0.3, stone, x, 0.0, d / 2 + 0.65));
    } else if (i === garCol) {
      g.add(bx(2.8, 2.35, 0.1, white, x, 1.18, d / 2 + 0.03));
      g.add(bx(2.6, 2.2, 0.06, S({ map: garageTexture(), roughness: 0.6 }), x, 1.1, d / 2 + 0.08));
    } else {
      win(x, 1.55, 1.15, 1.55, 1, true);
    }
    // piano alto, fronte
    if (balcony && i === doorCol) {
      win(x, floorH + 1.2, 1.3, 2.2, 1, false);
      g.add(bx(2.6, 0.16, 1.15, stone, x, floorH + 0.0, d / 2 + 0.58));
      const ry = floorH + 0.95;
      g.add(bx(2.6, 0.05, 0.05, dark, x, ry + 0.05, d / 2 + 1.12), bx(0.05, 0.05, 1.1, dark, x - 1.28, ry + 0.05, d / 2 + 0.58), bx(0.05, 0.05, 1.1, dark, x + 1.28, ry + 0.05, d / 2 + 0.58));
      for (let k = 0; k <= 16; k++) g.add(bx(0.025, 0.98, 0.025, dark, x - 1.28 + k * 0.16, ry - 0.45, d / 2 + 1.12));
    } else {
      win(x, floorH + 1.55, 1.1, 1.45, 1, true);
    }
    // retro
    win(x, 1.55, 1.1, 1.5, -1, true);
    win(x, floorH + 1.55, 1.1, 1.45, -1, true);
  }
  [1, -1].forEach((s) => { win(0, floorH + 1.5, 0.9, 1.3, 0, false); void s; });
  // finestre sui fianchi (ruotate)
  [1, -1].forEach((s) => {
    const side = new THREE.Group();
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.3), glass);
    side.add(p, bx(1.1, 0.07, 0.1, white, 0, 0.65, 0.03), bx(1.1, 0.07, 0.1, white, 0, -0.65, 0.03), bx(0.07, 1.3, 0.1, white, -0.55, 0, 0.03), bx(0.07, 1.3, 0.1, white, 0.55, 0, 0.03));
    side.position.set(s * (w / 2), floorH + 1.5, 0);
    side.rotation.y = s * Math.PI / 2;
    g.add(side);
  });
  return g;
}

function carModel(color) {
  const g = new THREE.Group();
  const paint = S({ color, roughness: 0.22, metalness: 0.55 });
  const glass = S({ color: 0x1b2328, roughness: 0.05, metalness: 0.9 });
  const tire = S({ color: 0x1b1b1b, roughness: 0.9 });
  const rim = S({ color: 0xbfc3c6, roughness: 0.3, metalness: 1 });
  const body = new THREE.Shape();
  [[-2.15, 0.34], [-2.15, 0.76], [-1.95, 0.93], [-1.4, 1.0], [-0.95, 1.33], [-0.2, 1.46], [0.75, 1.43], [1.3, 1.02], [2.0, 0.93], [2.17, 0.76], [2.17, 0.34]].forEach(([x, y], i) => (i ? body.lineTo(x, y) : body.moveTo(x, y)));
  const bg = new THREE.ExtrudeGeometry(body, { depth: 1.62, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.09, bevelSegments: 3 });
  bg.translate(0, 0, -0.81);
  g.add(new THREE.Mesh(bg, paint));
  const win = new THREE.Shape();
  [[-0.88, 1.03], [-0.72, 1.3], [-0.2, 1.4], [0.72, 1.38], [1.18, 1.03]].forEach(([x, y], i) => (i ? win.lineTo(x, y) : win.moveTo(x, y)));
  const wg = new THREE.ExtrudeGeometry(win, { depth: 1.74, bevelEnabled: false });
  wg.translate(0, 0, -0.87);
  g.add(new THREE.Mesh(wg, glass));
  [[-1.35, 0.9], [1.35, 0.9], [-1.35, -0.9], [1.35, -0.9]].forEach(([x, z]) => {
    const t = cyl(0.34, 0.34, 0.24, tire, x, 0.34, z, 20);
    t.rotation.x = Math.PI / 2;
    const rm = cyl(0.21, 0.21, 0.255, rim, x, 0.34, z, 16);
    rm.rotation.x = Math.PI / 2;
    g.add(t, rm);
  });
  g.add(bx(0.06, 0.14, 1.2, S({ color: 0xd0302a, emissive: 0x501010 }), -2.2, 0.82, 0), bx(0.06, 0.12, 1.2, S({ color: 0xfff3d0, emissive: 0x403820 }), 2.22, 0.78, 0));
  return g;
}

function streetLamp() {
  const dark = S({ color: 0x2c2f31, roughness: 0.5, metalness: 0.5 });
  const g = new THREE.Group();
  g.add(cyl(0.05, 0.09, 6, dark, 0, 3, 0, 10));
  const arm = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.04, 6, 14, Math.PI / 2), dark);
  arm.position.set(0.7, 5.9, 0);
  g.add(arm);
  g.add(bx(0.7, 0.1, 0.28, S({ color: 0xfff1d6, emissive: 0xffd9a0, emissiveIntensity: 0.8 }), 1.35, 6.55, 0));
  return g;
}

export function buildSurroundings(M) {
  const g = new THREE.Group();
  const bump = noiseTexture({ base: "#808080", amp: 0.5, size: 256, seed: 6 });
  const asphalt = S({ color: 0x4b4b4d, roughness: 0.95, bumpMap: rep(bump, 90, 4), bumpScale: 0.5 });
  const curb = S({ color: 0xcfccc3, roughness: 0.85 });
  const walk = S({ map: rep(M.pavers.map, 150, 1), roughness: 0.9 });
  const paint = S({ color: 0xe6e4dc, roughness: 0.8 });

  const road = mesh(new THREE.PlaneGeometry(700, 8.6), asphalt, 0, 0.012, 26.5, false);
  road.rotation.x = -Math.PI / 2;
  road.receiveShadow = true;
  g.add(road);
  g.add(bx(700, 0.14, 2.3, walk, 0, 0.07, 21.05), bx(700, 0.14, 2.3, walk, 0, 0.07, 31.95));
  g.add(bx(700, 0.16, 0.18, curb, 0, 0.08, 22.3), bx(700, 0.16, 0.18, curb, 0, 0.08, 30.7));
  for (let x = -150; x < 150; x += 6) g.add(bx(2.4, 0.01, 0.14, paint, x, 0.02, 26.5));
  const link = mesh(new THREE.PlaneGeometry(1.6, 2.8), M.pavers, -4.1, 0.006, 18.9, false);
  link.rotation.x = -Math.PI / 2;
  g.add(link);

  // ville: la nostra fila guarda la strada, quella di fronte guarda noi, dietro la fila che ci dà le spalle
  const defs = [
    { x: -27, z: -1, w: 11.2, d: 9.2, wall: "#e4dccb", tile: "terra", shutter: "#4f6149", garage: true, rot: 0 },
    { x: 27, z: 0, w: 10.4, d: 9.6, wall: "#d8c3a4", tile: "terra", shutter: "#5a4535", balcony: true, rot: 0 },
    { x: -51, z: -2, w: 12.2, d: 9.2, wall: "#e9e5db", tile: "slate", shutter: "#6a7884", garage: true, balcony: true, rot: 0 },
    { x: 52, z: -1, w: 10.8, d: 9.2, wall: "#cdb89c", tile: "terra", shutter: "#4f6149", rot: 0 },
    { x: -75, z: 0, w: 10.4, d: 9, wall: "#dcd3c0", tile: "terra", shutter: "#5a4535", balcony: true, rot: 0 },
    { x: 76, z: -1, w: 11, d: 9.6, wall: "#e6e1d6", tile: "slate", shutter: null, garage: true, rot: 0 },
    { x: -34, z: 47, w: 11.2, d: 9, wall: "#d9c8aa", tile: "terra", shutter: "#4f6149", garage: true, rot: Math.PI },
    { x: -10, z: 46, w: 10.2, d: 9, wall: "#e7e2d6", tile: "terra", shutter: "#6a7884", balcony: true, rot: Math.PI },
    { x: 14, z: 47, w: 12, d: 9.6, wall: "#cfd3cf", tile: "slate", shutter: null, balcony: true, garage: true, rot: Math.PI },
    { x: 40, z: 46, w: 10.4, d: 9, wall: "#e0cfb3", tile: "terra", shutter: "#5a4535", rot: Math.PI },
    { x: -60, z: 47, w: 11, d: 9, wall: "#e4dfd2", tile: "terra", shutter: "#4f6149", rot: Math.PI },
    { x: 66, z: 47, w: 11, d: 9.2, wall: "#d6c1a0", tile: "terra", shutter: "#6a7884", garage: true, rot: Math.PI },
    { x: -20, z: -36, w: 11, d: 9, wall: "#e8e3d8", tile: "terra", shutter: "#4f6149", rot: 0 },
    { x: 12, z: -38, w: 12, d: 9.6, wall: "#d9c8aa", tile: "slate", shutter: null, balcony: true, rot: 0 },
    { x: 44, z: -36, w: 10.2, d: 9, wall: "#e2dccd", tile: "terra", shutter: "#5a4535", rot: 0 },
    { x: -48, z: -37, w: 11, d: 9, wall: "#cfc5b2", tile: "terra", shutter: "#4f6149", rot: 0 },
  ];
  const drive = S({ color: 0x8e8b84, roughness: 0.92, bumpMap: rep(bump, 30, 4), bumpScale: 0.4 });
  const metal = S({ color: 0x2c2f31, roughness: 0.5, metalness: 0.5 });
  defs.forEach((o, i) => {
    const kind = o.rot ? "across" : o.z > -10 ? "same" : "back";
    const front = kind === "across" ? 34.2 : kind === "same" ? 19 : -26;
    const zc = kind === "across" ? front + 9 + o.d / 2 : front - 9 - o.d / 2;
    const v = bake(villa(o, 60 + i));
    v.position.set(o.x, 0, zc);
    v.rotation.y = o.rot;
    g.add(v);
    const gx = o.x + (o.garage ? o.w / 2 - 1.5 : -o.w * 0.25);          // asse del passo carraio
    const L = o.w + 9, half = L / 2, gap = 3.6, fx = gx - o.x;
    const variant = i % 3;
    const place = (grp, x, z, ry) => { const bk = bake(grp); bk.position.set(x, 0, z); bk.rotation.y = ry; g.add(bk); };
    // fronte: due tratti con apertura per il passo carraio, pilastri, cancello scorrevole e cassetta della posta
    const f = new THREE.Group();
    [[-half, fx - gap / 2], [fx + gap / 2, half]].forEach(([x0, x1]) => {
      const len = x1 - x0;
      if (len < 0.8) return;
      const w = wallRun(len, variant);
      w.position.x = (x0 + x1) / 2;
      f.add(w);
    });
    [fx - gap / 2, fx + gap / 2].forEach((px) => f.add(bx(0.45, 1.6, 0.45, wallMat("#e4dfd2"), px, 0.8, 0), bx(0.56, 0.08, 0.56, S({ color: 0xd2cdc2 }), px, 1.64, 0)));
    f.add(bx(1.6, 1.15, 0.05, metal, fx + gap / 2 + 0.9, 0.62, 0.45), bx(0.3, 0.22, 0.14, metal, fx - gap / 2 - 0.35, 1.05, 0.18));
    place(f, o.x, front, o.rot ? Math.PI : 0);
    // lati e retro: il lotto è chiuso su tutti e quattro i lati
    const back = kind === "across" ? front + 9 + o.d + 6 : front - 9 - o.d - 6;
    const depth = Math.abs(back - front);
    const mid = (front + back) / 2;
    place(wallRun(L, variant), o.x, back, 0);
    [-1, 1].forEach((sx) => place(wallRun(depth, variant), o.x + sx * half, mid, Math.PI / 2));
    // passo carraio in cemento dal marciapiede alla casa, più un vialetto pedonale
    const sidewalkNear = kind === "across" ? 33.1 : kind === "same" ? 19.9 : -21.8;
    const frontFace = kind === "across" ? zc - o.d / 2 : zc + o.d / 2;
    const z0 = Math.min(sidewalkNear, frontFace), z1 = Math.max(sidewalkNear, frontFace);
    const dr = mesh(new THREE.PlaneGeometry(gap - 0.2, z1 - z0), drive, gx, 0.008, (z0 + z1) / 2, false);
    dr.rotation.x = -Math.PI / 2;
    g.add(dr);
    const pw = mesh(new THREE.PlaneGeometry(1.3, z1 - z0), M.pavers, o.garage ? o.x - o.w * 0.1 : o.x - o.w * 0.25 + 2.6, 0.009, (z0 + z1) / 2, false);
    pw.rotation.x = -Math.PI / 2;
    g.add(pw);
  });

  // strada sul retro, con marciapiedi
  const road2 = mesh(new THREE.PlaneGeometry(700, 5.6), asphalt, 0, 0.012, -21, false);
  road2.rotation.x = -Math.PI / 2;
  road2.receiveShadow = true;
  g.add(road2);
  g.add(bx(700, 0.14, 1.9, walk, 0, 0.07, -17.25), bx(700, 0.14, 1.9, walk, 0, 0.07, -24.75));
  g.add(bx(700, 0.16, 0.18, curb, 0, 0.08, -18.3), bx(700, 0.16, 0.18, curb, 0, 0.08, -23.7));
  for (let x = -150; x < 150; x += 6) g.add(bx(2.2, 0.01, 0.12, paint, x, 0.02, -21));
  // strade laterali che chiudono l'isolato
  [-92, 92].forEach((x) => {
    const sr = mesh(new THREE.PlaneGeometry(5.6, 100), asphalt, x, 0.012, 5, false);
    sr.rotation.x = -Math.PI / 2;
    g.add(sr, bx(1.9, 0.14, 100, walk, x - 3.75, 0.07, 5), bx(1.9, 0.14, 100, walk, x + 3.75, 0.07, 5));
  });

  // alberi lungo i marciapiedi e nei giardini
  const rr = rng(77);
  for (let x = -70; x <= 70; x += 14) {
    if (Math.abs(x + 4) < 7) continue;
    const t = tree(M, 5.2 + rr() * 2, 10 + Math.round(x));
    t.position.set(x + rr() * 3, 0, 20.6);
    g.add(t);
  }
  for (let x = -60; x <= 60; x += 18) {
    const t = tree(M, 5.2 + rr() * 2.4, 100 + Math.round(x));
    t.position.set(x, 0, 32.6);
    g.add(t);
  }
  [[-40, -10], [-62, 10], [60, 12], [38, -12], [-30, -24], [28, -26], [-70, -24], [70, -22], [-12, 38], [34, 38], [-46, 38]].forEach(([x, z], i) => {
    const t = tree(M, 6.4 + rr() * 3, 200 + i);
    t.position.set(x, 0, z);
    g.add(t);
  });

  // lampioni e auto
  for (let x = -66; x <= 66; x += 22) {
    const l = streetLamp();
    l.position.set(x + 4, 0, 22.8);
    l.rotation.y = Math.PI;
    g.add(l);
  }
  [[-22, 28.5, 0, 0xc8c6bf], [-48, 24.6, Math.PI, 0x34404a], [20, 28.5, 0, 0x7d2f26], [46, 24.6, Math.PI, 0xdedcd4]].forEach(([x, z, ry, c]) => {
    const a = carModel(c);
    a.position.set(x, 0, z);
    a.rotation.y = ry;
    g.add(a);
  });

  // colline lontane
  const hillM = S({ color: 0x95a089, roughness: 1 });
  const rh = rng(5);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + rh() * 0.2;
    const R = 150 + rh() * 40;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), hillM);
    hill.scale.set(50 + rh() * 40, 10 + rh() * 14, 38 + rh() * 24);
    hill.position.set(Math.sin(a) * R, -2, Math.cos(a) * R);
    g.add(hill);
  }
  return g;
}
