// Arredi procedurali. Origine al centro sul pavimento, fronte verso +z. Misure in metri.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { rng, planTexture } from "./textures.js";
import { realTree, realShrub } from "./nature.js";

export function mesh(geo, mat, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}
export const box = (w, h, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
export const rbox = (w, h, d, r, mat, x, y, z) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), mat, x, y, z);
export const cyl = (rt, rb, h, mat, x, y, z, seg = 24) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
const add = (g, ...ms) => { ms.forEach((m) => g.add(m)); return g; };

// ---------- divano ----------
export function sofa(M, w = 2.4, d = 0.98, mat = M.fabricSand) {
  const g = new THREE.Group();
  add(g,
    rbox(w, 0.26, d, 0.05, mat, 0, 0.26, 0),
    rbox(w, 0.5, 0.24, 0.08, mat, 0, 0.62, -d / 2 + 0.12),
    rbox(0.22, 0.5, d, 0.08, mat, -w / 2 + 0.11, 0.5, 0),
    rbox(0.22, 0.5, d, 0.08, mat, w / 2 - 0.11, 0.5, 0));
  const n = 3, cw = (w - 0.5) / n;
  for (let i = 0; i < n; i++) {
    const x = -((n - 1) * cw) / 2 + i * cw;
    add(g, rbox(cw - 0.02, 0.17, d - 0.3, 0.07, mat, x, 0.5, 0.1));
    const b = rbox(cw - 0.04, 0.46, 0.16, 0.07, mat, x, 0.72, -d / 2 + 0.33);
    b.rotation.x = -0.2;
    add(g, b);
  }
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => add(g, cyl(0.025, 0.02, 0.1, M.charcoal, sx * (w / 2 - 0.12), 0.05, sz * (d / 2 - 0.12), 10)));
  const c1 = rbox(0.5, 0.5, 0.14, 0.06, M.fabricRust, -w / 2 + 0.55, 0.78, -0.06);
  c1.rotation.set(-0.25, 0.3, 0.1);
  const c2 = rbox(0.5, 0.45, 0.13, 0.06, M.fabricCream, w / 2 - 0.6, 0.76, -0.04);
  c2.rotation.set(-0.25, -0.25, -0.06);
  add(g, c1, c2);
  return g;
}

export function armchair(M) {
  const g = sofa(M, 0.95, 0.9, M.fabricGrey);
  g.children.forEach((c) => c.scale.set(1, 1, 1));
  return g;
}

export function coffeeTable(M) {
  const g = new THREE.Group();
  add(g, rbox(1.15, 0.04, 0.65, 0.015, M.oakFurn, 0, 0.4, 0), rbox(0.95, 0.03, 0.5, 0.01, M.oakDark, 0, 0.14, 0));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => add(g, box(0.04, 0.4, 0.04, M.charcoal, sx * 0.52, 0.2, sz * 0.27)));
  // libri e vaso
  const r = rng(4);
  const cols = [0xd8d2c4, 0x3b3b38, 0xc4601f, 0x8c8677];
  for (let i = 0; i < 3; i++) {
    const b = box(0.28 - i * 0.03, 0.035, 0.2 - i * 0.02, new THREE.MeshStandardMaterial({ color: cols[i], roughness: 0.8 }), -0.25 + (r() - 0.5) * 0.02, 0.44 + i * 0.035, -0.08);
    b.rotation.y = (r() - 0.5) * 0.3;
    add(g, b);
  }
  add(g, cyl(0.05, 0.065, 0.2, M.ceramic, 0.22, 0.52, 0.06), plantSmall(M, 0.22, 0.62, 0.06));
  return g;
}

function plantSmall(M, x, y, z) {
  const g = new THREE.Group();
  const r = rng(8);
  for (let i = 0; i < 7; i++) {
    const l = mesh(new THREE.SphereGeometry(0.08, 8, 6), M.leaf, 0, 0.1 + r() * 0.18, 0);
    l.scale.set(0.35, 1.5, 0.12);
    l.rotation.set((r() - 0.5) * 0.7, r() * 6.28, (r() - 0.5) * 0.7);
    l.position.set((r() - 0.5) * 0.06, 0.1 + r() * 0.12, (r() - 0.5) * 0.06);
    g.add(l);
  }
  g.position.set(x, y, z);
  return g;
}

export function plant(M, h = 1.5) {
  const g = new THREE.Group();
  add(g, cyl(0.2, 0.15, 0.4, M.terracotta, 0, 0.2, 0, 20), cyl(0.185, 0.185, 0.02, M.bark, 0, 0.395, 0, 20));
  const r = rng(15);
  for (let i = 0; i < 26; i++) {
    const t = r();
    const l = mesh(new THREE.SphereGeometry(0.15, 10, 8), r() > 0.5 ? M.leaf : M.leafLight, 0, 0, 0);
    l.scale.set(0.5, 1.6, 0.14);
    const a = r() * Math.PI * 2, rad = 0.05 + t * 0.32;
    l.position.set(Math.cos(a) * rad, 0.5 + t * (h - 0.7), Math.sin(a) * rad);
    l.rotation.set((r() - 0.5) * 1.2, a, Math.sin(a) * 0.6 + (r() - 0.5) * 0.5);
    g.add(l);
  }
  add(g, cyl(0.012, 0.018, h - 0.5, M.bark, 0, 0.4 + (h - 0.5) / 2, 0, 6));
  return g;
}

export function floorLamp(M) {
  const g = new THREE.Group();
  add(g, cyl(0.17, 0.19, 0.025, M.charcoal, 0, 0.012, 0), cyl(0.012, 0.012, 1.55, M.charcoal, 0, 0.8, 0, 8));
  const shade = mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.3, 24, 1, true), M.lamp, 0, 1.55, 0, false);
  shade.material = M.lamp.clone();
  shade.material.side = THREE.DoubleSide;
  g.add(shade);
  const pl = new THREE.PointLight(0xffc98a, 6, 6, 2);
  pl.position.set(0, 1.5, 0);
  g.add(pl);
  return g;
}

export function rug(M, w, d) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.015, d), M.rug);
  m.position.y = 0.0075;
  m.receiveShadow = true;
  return m;
}

// libreria con libri, vasi e TV a parete
export function bookcase(M, w = 3.2, h = 2.3, d = 0.38, tv = true) {
  const g = new THREE.Group();
  const t = 0.03;
  add(g, box(w, h, 0.02, M.white, 0, h / 2, -d / 2 + 0.01), box(t, h, d, M.white, -w / 2 + t / 2, h / 2, 0), box(t, h, d, M.white, w / 2 - t / 2, h / 2, 0), box(w, t, d, M.white, 0, h - t / 2, 0));
  const rows = 6, r = rng(12);
  const colors = [0xe8e2d4, 0x2f2f2c, 0xb86a35, 0x8d8a7d, 0xcfc9ba, 0x55564f, 0xd96d1f, 0xa09a89];
  const tvCols = tv ? [w * 0.32, w * 0.68] : [0, w];
  for (let i = 0; i <= rows; i++) {
    const y = (i / rows) * (h - t) + t / 2;
    if (i < rows || true) add(g, box(w - 2 * t, t, d, M.white, 0, y, 0));
  }
  for (let i = 0; i < rows; i++) {
    const y0 = (i / rows) * (h - t) + t;
    const sh = (h - t) / rows - t;
    let x = -w / 2 + t + 0.04;
    while (x < w / 2 - 0.2) {
      const inTV = tv && i >= 2 && i <= 4 && x > -w / 2 + tvCols[0] && x < -w / 2 + tvCols[1];
      if (inTV) { x = -w / 2 + tvCols[1]; continue; }
      if (r() < 0.14) {
        add(g, cyl(0.05, 0.07, 0.2 + r() * 0.1, M.ceramic, x + 0.07, y0 + 0.12, 0, 14));
        x += 0.2;
        continue;
      }
      const bw = 0.03 + r() * 0.035, bh = Math.min(sh - 0.04, 0.22 + r() * 0.12);
      const mat = new THREE.MeshStandardMaterial({ color: colors[Math.floor(r() * colors.length)], roughness: 0.8 });
      add(g, box(bw, bh, d * 0.72, mat, x + bw / 2, y0 + bh / 2, 0.02));
      x += bw + 0.004;
      if (r() < 0.07) x += 0.35;
    }
  }
  if (tv) {
    const wcenter = (tvCols[0] + tvCols[1]) / 2 - w / 2;
    add(g, box(1.3, 0.76, 0.04, M.tv, wcenter, 1.3, 0.08), box(1.24, 0.7, 0.01, M.tv, wcenter, 1.3, 0.1));
  }
  return g;
}

// ---------- cucina ----------
export function cabinetRun(M, len, depth = 0.62, hasSink = false, front = M.cabinet) {
  const g = new THREE.Group();
  add(g, box(len, 0.1, depth - 0.04, M.charcoalMatte, 0, 0.05, -0.02));
  const n = Math.max(1, Math.round(len / 0.6)), cw = len / n;
  for (let i = 0; i < n; i++) {
    const x = -len / 2 + cw * (i + 0.5);
    add(g, box(cw - 0.008, 0.76, 0.02, front, x, 0.48, depth / 2 - 0.01), box(cw - 0.01, 0.76, depth - 0.04, M.cabinet, x, 0.48, -0.02));
    add(g, box(0.012, 0.012, 0.012, M.steel, 0, 0, 0));
    add(g, cyl(0.007, 0.007, Math.min(0.35, cw - 0.2), M.brass, x, 0.82, depth / 2 + 0.03, 8)).children.at(-1).rotation.z = Math.PI / 2;
  }
  add(g, box(len + 0.02, 0.04, depth + 0.03, M.stone, 0, 0.9, 0.01));
  if (hasSink) {
    add(g, box(0.7, 0.012, 0.42, M.steel, 0, 0.922, 0.04), box(0.64, 0.01, 0.36, M.charcoal, 0, 0.918, 0.04));
    const tap = new THREE.Group();
    add(tap, cyl(0.013, 0.013, 0.28, M.steel, 0, 0.14, 0, 10));
    const arc = mesh(new THREE.TorusGeometry(0.09, 0.011, 8, 16, Math.PI), M.steel, 0, 0.28, 0.09);
    arc.rotation.y = Math.PI / 2;
    tap.add(arc);
    tap.position.set(0, 0.92, -0.13);
    g.add(tap);
  }
  return g;
}

export function stool(M) {
  const g = new THREE.Group();
  add(g, cyl(0.19, 0.18, 0.05, M.oakFurn, 0, 0.7, 0, 20), cyl(0.185, 0.185, 0.02, M.fabricSand, 0, 0.735, 0, 20));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const l = cyl(0.014, 0.014, 0.7, M.charcoal, Math.cos(a) * 0.14, 0.35, Math.sin(a) * 0.14, 8);
    l.rotation.set(Math.sin(a) * 0.07, 0, -Math.cos(a) * 0.07);
    g.add(l);
  }
  add(g, mesh(new THREE.TorusGeometry(0.15, 0.01, 6, 20), M.charcoal, 0, 0.28, 0).rotateX(Math.PI / 2));
  return g;
}

export function pendant(M, r = 0.2) {
  const g = new THREE.Group();
  add(g, cyl(0.004, 0.004, 1, M.charcoal, 0, 0.5, 0, 4));
  const dome = mesh(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.charcoal, 0, 0, 0);
  dome.material = M.charcoal.clone();
  dome.material.side = THREE.DoubleSide;
  const bulb = mesh(new THREE.SphereGeometry(r * 0.55, 16, 12), M.ceilLight, 0, -0.02, 0, false);
  add(g, dome, bulb);
  const pl = new THREE.PointLight(0xffd29a, 5, 6, 2);
  pl.position.set(0, -0.3, 0);
  g.add(pl);
  return g;
}

export function fridge(M) {
  const g = new THREE.Group();
  add(g, rbox(0.72, 1.9, 0.68, 0.02, M.steel, 0, 0.95, 0), box(0.012, 1.3, 0.02, M.charcoal, -0.3, 1.1, 0.35), box(0.7, 0.01, 0.01, M.charcoal, 0, 0.8, 0.345));
  return g;
}

export function hood(M) {
  const g = new THREE.Group();
  add(g, box(0.9, 0.06, 0.52, M.charcoal, 0, 0, 0), box(0.28, 1.0, 0.24, M.charcoal, 0, 0.55, -0.1));
  return g;
}

export function diningTable(M, w = 2.1, d = 0.95) {
  const g = new THREE.Group();
  add(g, rbox(w, 0.05, d, 0.02, M.oakFurn, 0, 0.74, 0));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => add(g, box(0.06, 0.72, 0.06, M.charcoal, sx * (w / 2 - 0.15), 0.36, sz * (d / 2 - 0.1))));
  add(g, box(w - 0.3, 0.03, 0.04, M.charcoal, 0, 0.7, 0));
  // ciotola con frutta
  add(g, mesh(new THREE.SphereGeometry(0.17, 20, 10, 0, 6.3, Math.PI / 2, Math.PI / 2), M.ceramic, 0, 0.84, 0));
  [[0, 0.8], [0.07, 0.82], [-0.06, 0.8]].forEach(([x, y], i) => add(g, mesh(new THREE.SphereGeometry(0.045, 12, 10), new THREE.MeshStandardMaterial({ color: i == 1 ? 0xd96d1f : 0xc9b04a, roughness: 0.5 }), x, y + 0.08, (i - 1) * 0.04)));
  return g;
}

export function chair(M) {
  const g = new THREE.Group();
  add(g, rbox(0.45, 0.04, 0.45, 0.015, M.fabricSand, 0, 0.45, 0), rbox(0.44, 0.38, 0.03, 0.015, M.oakFurn, 0, 0.72, -0.21));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const l = cyl(0.016, 0.012, 0.44, M.charcoal, sx * 0.19, 0.22, sz * 0.19, 8);
    l.rotation.x = sz * 0.05;
    g.add(l);
  });
  add(g, box(0.02, 0.4, 0.02, M.charcoal, -0.2, 0.67, -0.21), box(0.02, 0.4, 0.02, M.charcoal, 0.2, 0.67, -0.21));
  return g;
}

// ---------- studio ----------
export function desk(M, w = 1.9, d = 0.8) {
  const g = new THREE.Group();
  add(g, rbox(w, 0.04, d, 0.015, M.oakFurn, 0, 0.74, 0), box(0.04, 0.72, d - 0.1, M.charcoal, -w / 2 + 0.1, 0.36, 0), box(0.04, 0.72, d - 0.1, M.charcoal, w / 2 - 0.1, 0.36, 0), box(w - 0.3, 0.3, 0.02, M.charcoal, 0, 0.55, -d / 2 + 0.06));
  // portatile
  add(g, rbox(0.34, 0.015, 0.23, 0.005, M.steel, -0.1, 0.77, 0.05));
  const scr = new THREE.Group();
  add(scr, rbox(0.34, 0.22, 0.01, 0.004, M.steel, 0, 0.11, 0), box(0.31, 0.19, 0.002, M.screen, 0, 0.115, 0.007));
  scr.position.set(-0.1, 0.775, -0.06);
  scr.rotation.x = -0.28;
  g.add(scr);
  // monitor
  add(g, box(0.62, 0.36, 0.02, M.tv, 0.45, 1.05, -0.2), box(0.58, 0.32, 0.005, M.screen, 0.45, 1.05, -0.188), box(0.03, 0.3, 0.03, M.charcoal, 0.45, 0.9, -0.22), box(0.2, 0.01, 0.15, M.charcoal, 0.45, 0.77, -0.22));
  // lampada da tavolo
  const lamp = new THREE.Group();
  add(lamp, cyl(0.07, 0.08, 0.02, M.charcoal, 0, 0.01, 0), cyl(0.008, 0.008, 0.4, M.charcoal, 0, 0.2, 0, 6));
  const arm = cyl(0.007, 0.007, 0.32, M.charcoal, 0.1, 0.5, 0, 6);
  arm.rotation.z = -1.0;
  add(lamp, arm, mesh(new THREE.ConeGeometry(0.07, 0.1, 16, 1, true), M.lamp.clone(), 0.24, 0.62, 0, false));
  lamp.position.set(-0.75, 0.76, -0.15);
  g.add(lamp);
  const pl = new THREE.PointLight(0xffc98a, 3, 3, 2);
  pl.position.set(-0.5, 1.35, -0.1);
  g.add(pl);
  // tazza
  add(g, cyl(0.04, 0.035, 0.09, M.ceramic, 0.8, 0.8, 0.15, 14));
  return g;
}

export function officeChair(M) {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = box(0.3, 0.025, 0.04, M.charcoal, Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15);
    arm.rotation.y = -a;
    g.add(arm);
    add(g, cyl(0.02, 0.02, 0.03, M.charcoal, Math.cos(a) * 0.3, 0.025, Math.sin(a) * 0.3, 8));
  }
  add(g, cyl(0.03, 0.03, 0.35, M.charcoal, 0, 0.25, 0, 10), rbox(0.5, 0.08, 0.5, 0.03, M.fabricGrey, 0, 0.45, 0), rbox(0.46, 0.5, 0.08, 0.04, M.fabricGrey, 0, 0.78, -0.24));
  return g;
}

export function draftingTable(M) {
  const g = new THREE.Group();
  const top = new THREE.Group();
  add(top, box(1.3, 0.04, 0.9, M.oakFurn, 0, 0, 0));
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.78), new THREE.MeshStandardMaterial({ map: planTexture(), roughness: 0.9 }));
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.y = 0.023;
  top.add(sheet);
  top.position.set(0, 1.0, 0);
  top.rotation.x = -0.25;
  g.add(top);
  [[-1], [1]].forEach(([s]) => add(g, box(0.05, 1.0, 0.05, M.charcoal, s * 0.6, 0.5, 0.3), box(0.05, 0.85, 0.05, M.charcoal, s * 0.6, 0.45, -0.38)));
  add(g, box(1.2, 0.02, 0.02, M.charcoal, 0, 0.3, 0.3));
  return g;
}

export function shelfLow(M, w = 1.6, h = 1.7) {
  const g = new THREE.Group();
  const r = rng(31);
  add(g, box(0.03, h, 0.34, M.charcoal, -w / 2, h / 2, 0), box(0.03, h, 0.34, M.charcoal, w / 2, h / 2, 0));
  for (let i = 0; i < 5; i++) {
    const y = (i / 4) * (h - 0.03) + 0.015;
    add(g, box(w, 0.03, 0.34, M.oakFurn, 0, y, 0));
    if (i < 4) {
      let x = -w / 2 + 0.06;
      while (x < w / 2 - 0.12) {
        const typ = r();
        if (typ < 0.35) { // rotolo di disegni
          const m = cyl(0.04, 0.04, 0.45, new THREE.MeshStandardMaterial({ color: 0xece8dc, roughness: 0.9 }), x, y + 0.05, 0, 10);
          m.rotation.z = 0; m.scale.y = 0.6;
          g.add(m);
          x += 0.1;
        } else {
          const bw = 0.07 + r() * 0.06;
          const mat = new THREE.MeshStandardMaterial({ color: [0x2f2f2c, 0xe8e2d4, 0xd96d1f, 0x8d8a7d][Math.floor(r() * 4)], roughness: 0.8 });
          add(g, box(bw, 0.26 + r() * 0.04, 0.27, mat, x + bw / 2, y + 0.15, 0));
          x += bw + 0.005;
        }
      }
    }
  }
  return g;
}

// ---------- bagno ----------
export function bathtub(M) {
  const g = new THREE.Group();
  const pill = (w, h) => {
    const r = h / 2, s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(-w / 2 + r, h / 2); s.absarc(-w / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5, false);
    return s;
  };
  const outer = mesh(new THREE.ExtrudeGeometry(pill(1.7, 0.8), { depth: 0.46, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 5, curveSegments: 28 }), M.ceramic, 0, 0, 0);
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = 0.0;
  const inner = mesh(new THREE.ExtrudeGeometry(pill(1.42, 0.54), { depth: 0.03, bevelEnabled: false, curveSegments: 28 }), M.water, 0, 0.545, 0, false);
  inner.rotation.x = -Math.PI / 2;
  add(g, outer, inner);
  add(g, cyl(0.012, 0.012, 0.9, M.steel, 0.72, 0.5, -0.05, 8), box(0.08, 0.02, 0.08, M.steel, 0.72, 0.95, -0.05));
  return g;
}

export function vanity(M) {
  const g = new THREE.Group();
  add(g, box(1.2, 0.5, 0.5, M.oakFurn, 0, 0.62, 0), box(1.22, 0.03, 0.52, M.stone, 0, 0.885, 0), rbox(0.5, 0.12, 0.4, 0.05, M.ceramic, 0, 0.93, 0.02));
  add(g, cyl(0.012, 0.012, 0.2, M.steel, 0, 1.0, -0.14, 8), cyl(0.012, 0.012, 0.08, M.steel, 0, 1.08, -0.1, 8).rotateX(Math.PI / 2));
  const mir = new THREE.Group();
  add(mir, mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.02, 40), M.charcoal, 0, 0, 0).rotateX(Math.PI / 2), mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.01, 40), M.mirror, 0, 0, 0.012, false).rotateX(Math.PI / 2));
  mir.position.set(0, 1.6, -0.24);
  g.add(mir);
  return g;
}

export function toilet(M) {
  const g = new THREE.Group();
  add(g, rbox(0.38, 0.4, 0.55, 0.14, M.ceramic, 0, 0.2, 0.05), rbox(0.36, 0.38, 0.16, 0.04, M.ceramic, 0, 0.58, -0.22), cyl(0.02, 0.02, 0.01, M.steel, 0, 0.78, -0.22, 10));
  return g;
}

export function showerGlass(M, w = 1.0, h = 2.1) {
  const g = new THREE.Group();
  add(g, mesh(new THREE.BoxGeometry(w, h, 0.008), M.glassTint, 0, h / 2, 0, false), box(w, 0.02, 0.025, M.steel, 0, h, 0), box(0.02, h, 0.025, M.steel, -w / 2, h / 2, 0));
  return g;
}

export function towelRack(M) {
  const g = new THREE.Group();
  add(g, box(0.6, 0.015, 0.05, M.steel, 0, 0, 0), rbox(0.5, 0.35, 0.03, 0.02, M.fabricRust, 0, -0.17, 0.04), rbox(0.45, 0.3, 0.03, 0.02, M.fabricCream, 0.02, -0.15, 0.07));
  return g;
}

// ---------- ingresso ----------
export function console_(M) {
  const g = new THREE.Group();
  add(g, box(1.1, 0.04, 0.32, M.oakFurn, 0, 0.82, 0), box(0.03, 0.8, 0.3, M.charcoal, -0.5, 0.4, 0), box(0.03, 0.8, 0.3, M.charcoal, 0.5, 0.4, 0), box(1.0, 0.025, 0.28, M.oakFurn, 0, 0.3, 0));
  add(g, cyl(0.06, 0.08, 0.22, M.ceramic, -0.3, 0.95, 0, 14), plantSmall(M, -0.3, 1.06, 0));
  const mir = new THREE.Group();
  add(mir, mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.02, 40), M.brass, 0, 0, 0).rotateX(Math.PI / 2), mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.01, 40), M.mirror, 0, 0, 0.012, false).rotateX(Math.PI / 2));
  mir.position.set(0, 1.65, -0.14);
  g.add(mir);
  // lampada tonda
  add(g, mesh(new THREE.SphereGeometry(0.1, 16, 12), M.lamp.clone(), 0.3, 0.97, 0, false));
  return g;
}

export function coatRack(M) {
  const g = new THREE.Group();
  add(g, box(0.9, 0.08, 0.03, M.oakFurn, 0, 1.7, 0));
  for (let i = 0; i < 4; i++) add(g, cyl(0.01, 0.01, 0.07, M.brass, -0.33 + i * 0.22, 1.7, 0.05, 8).rotateX(Math.PI / 2));
  add(g, rbox(0.45, 0.9, 0.08, 0.04, M.fabricGrey, -0.11, 1.2, 0.07));
  return g;
}

export function frame(M, w, h, tex) {
  const g = new THREE.Group();
  add(g, box(w, h, 0.03, M.charcoal, 0, 0, 0));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, h - 0.06), new THREE.MeshStandardMaterial({ map: tex || planTexture(), roughness: 0.9 }));
  p.position.z = 0.017;
  g.add(p);
  return g;
}

export function bed(M) {
  const g = new THREE.Group();
  add(g, rbox(1.7, 0.3, 2.1, 0.03, M.oakFurn, 0, 0.2, 0), rbox(1.6, 0.22, 2.0, 0.08, M.fabricCream, 0, 0.45, 0.02), rbox(1.7, 0.9, 0.08, 0.03, M.fabricGrey, 0, 0.75, -1.04));
  add(g, rbox(0.7, 0.14, 0.4, 0.06, M.fabricCream, -0.4, 0.62, -0.78), rbox(0.7, 0.14, 0.4, 0.06, M.fabricCream, 0.4, 0.62, -0.78), rbox(1.62, 0.07, 0.75, 0.03, M.fabricRust, 0, 0.58, 0.55));
  return g;
}

// ---------- giardino ----------
export function tree(M, h = 6, seed = 1) { return realTree(h, seed); }
export function shrub(M, s = 1, seed = 3) { return realShrub(s, seed); }

export function outdoorSet(M) {
  const g = new THREE.Group();
  add(g, cyl(0.45, 0.45, 0.04, M.charcoal, 0, 0.72, 0, 28), cyl(0.03, 0.03, 0.7, M.charcoal, 0, 0.35, 0, 10), cyl(0.28, 0.3, 0.03, M.charcoal, 0, 0.015, 0, 20));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const c = chair(M);
    c.position.set(Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85);
    c.rotation.y = -a - Math.PI / 2;
    g.add(c);
  }
  return g;
}
