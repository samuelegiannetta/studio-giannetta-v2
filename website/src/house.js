// La casa: muri con spessore e aperture vere, solai, scala, tetto a due falde, arredi, giardino, luce.
// Assi: x est, z sud (facciata con la porta, z=+4), y su. Pianta 12 x 8 m, piano alto sopra x -6..2.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { makeMaterials } from "./materials.js";
import { skyTexture, planTexture, rep } from "./textures.js";
import * as F from "./furniture.js";
import { buildSurroundings, wallRun } from "./surroundings.js";
import { hedge } from "./nature.js";

const { box, rbox, cyl, mesh } = F;
const T = 0.26;                       // spessore muri esterni
const H1 = 2.8, SL = 0.25, FLOOR2 = H1 + SL, H2 = 2.5;   // altezze: piano terra, solaio, piano alto
const TOP = FLOOR2 + H2;              // 5.55 (gronda)
const RIDGE = TOP + 1.65;

export function createHouse({ renderer, lite = false }) {
  const M = makeMaterials();
  const scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.fog = new THREE.FogExp2(0xe3e4df, 0.0105);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.32;

  const house = new THREE.Group();
  scene.add(house);
  const fade = { roof: [], roofMeshes: [] };       // pezzi che si dissolvono quando la camera entra
  const lights = [];

  const addTo = (parent, ...ms) => { ms.forEach((m) => parent.add(m)); return ms[0]; };
  const place = (obj, x, y, z, ry = 0, parent = house) => { obj.position.set(x, y, z); obj.rotation.y = ry; parent.add(obj); return obj; };

  // ---------- muri con aperture ----------
  // axis "x": il muro corre lungo x a z fisso; axis "z": lungo z a x fisso. c = centro dell'apertura lungo il muro (coordinata mondo).
  function wall({ axis, at, from, to, y0, h, t = T, mat = M.plaster, matIn = null, openings = [], parent = house, ext = 0 }) {
    const g = new THREE.Group();
    const a = from - ext, b = to + ext;
    const segs = [];
    let cur = a;
    const ops = [...openings].sort((p, q) => p.c - q.c);
    const push = (s, e, ys, ye) => { if (e - s > 0.001 && ye - ys > 0.001) segs.push([s, e, ys, ye]); };
    ops.forEach((o) => {
      const s = o.c - o.w / 2, e = o.c + o.w / 2;
      push(cur, s, 0, h);
      push(s, e, 0, o.sill);
      push(s, e, o.sill + o.h, h);
      cur = e;
    });
    push(cur, b, 0, h);
    segs.forEach(([s, e, ys, ye]) => {
      const len = e - s, hh = ye - ys, mid = (s + e) / 2;
      const m = new THREE.Mesh(new THREE.BoxGeometry(axis === "x" ? len : t, hh, axis === "x" ? t : len), mat);
      m.castShadow = m.receiveShadow = true;
      m.position.set(axis === "x" ? mid : at, y0 + ys + hh / 2, axis === "x" ? at : mid);
      g.add(m);
    });
    parent.add(g);
    return g;
  }

  // telaio + vetro per un'apertura. normal: direzione verso cui "guarda" la facciata.
  function windowFill({ axis, at, c, y0, w, h, sill, frame = 0.06, mullion = 0, mat = M.charcoal, parent = house }) {
    const g = new THREE.Group();
    const cy = y0 + sill + h / 2;
    const dx = axis === "x";
    const mk = (ww, hh, dd, x, y, z, m = mat) => { const b = box(dx ? ww : dd, hh, dx ? dd : ww, m, dx ? x : z, y, dx ? z : x); b.castShadow = true; return b; };
    // telaio (lungo x/z locale = "u")
    g.add(mk(w, frame, 0.09, 0, h / 2 - frame / 2, 0), mk(w, frame, 0.09, 0, -h / 2 + frame / 2, 0), mk(frame, h, 0.09, -w / 2 + frame / 2, 0, 0), mk(frame, h, 0.09, w / 2 - frame / 2, 0, 0));
    for (let i = 1; i <= mullion; i++) g.add(mk(0.04, h, 0.07, -w / 2 + (w * i) / (mullion + 1), 0, 0));
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(w - frame, h - frame), M.glass);
    if (!dx) gl.rotation.y = Math.PI / 2;
    gl.renderOrder = 2;
    g.add(gl);
    g.position.set(dx ? c : at, cy, dx ? at : c);
    parent.add(g);
    // davanzale interno
    const sillM = box(dx ? w + 0.1 : 0.12, 0.035, dx ? 0.12 : w + 0.1, M.stone, 0, 0, 0);
    sillM.position.set(dx ? c : at, y0 + sill - 0.01, dx ? at : c);
    parent.add(sillM);
    return g;
  }

  // ---------- fondazioni e solai ----------
  const plinth = box(12.8, 0.5, 8.8, M.slab, 0, -0.25, 0);
  house.add(plinth);

  // pavimenti piano terra
  const fl = (w, d, x, z, mat, y = 0.005) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    house.add(m);
    return m;
  };
  const oakL = M.oakFloor.clone();
  oakL.map = rep(M.oakFloor.map, 8.5 / 1.12, 8 / 1.12);
  oakL.bumpMap = oakL.map;
  fl(8.75, 7.75, 1.5, 0, oakL);                       // soggiorno-cucina x -2.875..6
  const tileMat = M.tileFloor.clone();
  tileMat.map = rep(M.tileFloor.map.clone(), 3, 8);
  fl(2.75, 7.75, -4.5, 0, tileMat);                   // ingresso

  // solaio tra i piani: sotto è soffitto del piano terra, sopra è pavimento del piano alto. Foro per la scala.
  const stairHole = { x0: -5.95, x1: -4.95, z0: -0.85, z1: 3.3 };
  const slab = new THREE.Group();
  house.add(slab);
  const slabBox = (x0, x1, z0, z1) => {
    const m = box(x1 - x0, SL, z1 - z0, M.slab, (x0 + x1) / 2, H1 + SL / 2, (z0 + z1) / 2);
    slab.add(m);
  };
  slabBox(-6.13, 2.13, -4.13, stairHole.z0);
  slabBox(-6.13, 2.13, stairHole.z1, 4.13);
  slabBox(stairHole.x1, 2.13, stairHole.z0, stairHole.z1);
  slabBox(-6.13, stairHole.x0, stairHole.z0, stairHole.z1);

  // pavimento piano alto
  const oak2 = M.oakFloor.clone();
  oak2.map = rep(M.oakFloor.map, 5 / 1.12, 8 / 1.12);
  oak2.bumpMap = oak2.map;
  const f2 = (w, d, x, z, mat) => fl(w, d, x, z, mat, FLOOR2 + 0.005);
  f2(5, 7.74, -0.5, 0, oak2);                         // studio + bagno (x -3..2)
  const tile2 = M.tileFloor.clone();
  tile2.map = rep(M.tileFloor.map.clone(), 4, 3.5);
  const bathFloor = f2(5, 3.87, -0.5, -1.95, tile2);
  bathFloor.position.y += 0.002;
  const hall2 = M.microcement;
  const f2h = (w, d, x, z) => fl(w, d, x, z, hall2, FLOOR2 + 0.005);
  f2h(2.75, 7.74, -4.5, 0);
  // il foro: non coprire con il pavimento
  // (il pavimento del pianerottolo è una lastra unica; il foro è coperto dal solaio aperto — lo si vede dalle assi)

  // tetto piano sopra la zona est (si dissolve)
  const roofGround = new THREE.Group();
  house.add(roofGround);
  const rg = box(4.5, SL, 8.7, M.slab, 4.25, H1 + SL / 2, 0);
  roofGround.add(rg);
  const parapetMat = M.plaster;
  const pb = [
    box(4.6, 0.32, 0.14, parapetMat, 4.2, H1 + SL + 0.16, 4.3),
    box(4.6, 0.32, 0.14, parapetMat, 4.2, H1 + SL + 0.16, -4.3),
    box(0.14, 0.32, 8.74, parapetMat, 6.37, H1 + SL + 0.16, 0),
  ];
  pb.forEach((p) => house.add(p));
  const roofSurface = box(4.4, 0.04, 8.4, M.gravel, 4.25, H1 + SL + 0.02, 0);
  roofGround.add(roofSurface);
  fade.roof.push(rg, roofSurface);

  // ---------- muri piano terra ----------
  const SOUTH = 4, NORTH = -4, EAST = 6, WEST = -6;
  const south1 = wall({ axis: "x", at: SOUTH, from: WEST, to: EAST, y0: 0, h: H1, ext: T / 2,
    openings: [
      { c: -4.1, w: 1.1, sill: 0, h: 2.2 },       // porta d'ingresso
      { c: 0, w: 4.0, sill: 0.04, h: 2.4 },       // portafinestra soggiorno
      { c: 4.2, w: 1.7, sill: 0.9, h: 1.3 },      // finestra cucina/pranzo
    ] });
  const north1 = wall({ axis: "x", at: NORTH, from: WEST, to: EAST, y0: 0, h: H1, ext: T / 2,
    openings: [
      { c: -4.5, w: 0.8, sill: 1.1, h: 1.0 },
      { c: 0, w: 2.6, sill: 0.9, h: 1.5 },
    ] });
  const west1 = wall({ axis: "z", at: WEST, from: NORTH, to: SOUTH, y0: 0, h: H1, openings: [{ c: -2.6, w: 0.9, sill: 1.1, h: 1.0 }] });
  const east1 = wall({ axis: "z", at: EAST, from: NORTH, to: SOUTH, y0: 0, h: H1, openings: [{ c: 1.9, w: 2.0, sill: 0.04, h: 2.4 }, { c: -1.6, w: 1.4, sill: 0.9, h: 1.3 }] });
  // divisorio ingresso / soggiorno con apertura ampia
  const part1 = wall({ axis: "z", at: -3, from: NORTH, to: SOUTH, y0: 0, h: H1, t: 0.16, mat: M.plasterIn, openings: [{ c: 1.0, w: 1.9, sill: 0, h: 2.35 }] });

  windowFill({ axis: "x", at: SOUTH, c: 0, y0: 0, w: 4.0, h: 2.4, sill: 0.04, mullion: 2 });
  windowFill({ axis: "x", at: SOUTH, c: 4.2, y0: 0, w: 1.7, h: 1.3, sill: 0.9, mullion: 1 });
  windowFill({ axis: "x", at: NORTH, c: -4.5, y0: 0, w: 0.8, h: 1.0, sill: 1.1 });
  windowFill({ axis: "x", at: NORTH, c: 0, y0: 0, w: 2.6, h: 1.5, sill: 0.9, mullion: 1 });
  windowFill({ axis: "z", at: WEST, c: -2.6, y0: 0, w: 0.9, h: 1.0, sill: 1.1 });
  windowFill({ axis: "z", at: EAST, c: 1.9, y0: 0, w: 2.0, h: 2.4, sill: 0.04, mullion: 1 });
  windowFill({ axis: "z", at: EAST, c: -1.6, y0: 0, w: 1.4, h: 1.3, sill: 0.9 });

  // porta d'ingresso aperta (anta ruotata a 90° verso l'interno) + maniglia
  const door = new THREE.Group();
  const leaf = box(1.05, 2.15, 0.05, M.oakDark, 0.525, 1.075, 0);
  door.add(leaf, cyl(0.012, 0.012, 0.16, M.steel, 0.9, 1.05, 0.06, 8).rotateZ(Math.PI / 2));
  door.position.set(-4.65, 0, 3.95);
  door.rotation.y = -Math.PI / 2 + 0.25;
  house.add(door);
  // soglia
  house.add(box(1.2, 0.03, 0.3, M.stone, -4.1, 0.0, 4.0));
  // frangisole sopra la portafinestra
  house.add(box(5.0, 0.1, 0.9, M.charcoalMatte, 0, 2.65, 4.55));
  // pensilina d'ingresso
  house.add(box(2.2, 0.1, 1.5, M.charcoalMatte, -4.1, 2.58, 4.75));
  [-5.1, -3.1].forEach((x) => house.add(box(0.06, 2.55, 0.06, M.charcoal, x, 1.27, 5.45)));

  // ---------- piano alto ----------
  const SOUTH2 = 4, NORTH2 = -4, EAST2 = 2, WEST2 = -6;
  const gableT = 0.26;
  wall({ axis: "x", at: SOUTH2, from: WEST2, to: EAST2, y0: FLOOR2, h: H2, ext: T / 2,
    openings: [{ c: -4.5, w: 0.9, sill: 0.45, h: 1.8 }, { c: -0.5, w: 3.2, sill: 0.8, h: 1.55 }] });
  wall({ axis: "x", at: NORTH2, from: WEST2, to: EAST2, y0: FLOOR2, h: H2, ext: T / 2,
    openings: [{ c: -4.5, w: 0.8, sill: 0.9, h: 1.2 }, { c: -0.5, w: 1.0, sill: 1.3, h: 0.9 }] });
  wall({ axis: "z", at: WEST2, from: NORTH2, to: SOUTH2, y0: FLOOR2, h: H2, openings: [{ c: 0.3, w: 1.0, sill: 0.45, h: 1.8 }] });
  wall({ axis: "z", at: EAST2, from: NORTH2, to: SOUTH2, y0: FLOOR2, h: H2, openings: [{ c: -2.0, w: 1.7, sill: 0.8, h: 1.35 }, { c: 2.0, w: 1.7, sill: 0.8, h: 1.35 }] });
  windowFill({ axis: "x", at: SOUTH2, c: -4.5, y0: FLOOR2, w: 0.9, h: 1.8, sill: 0.45 });
  windowFill({ axis: "x", at: SOUTH2, c: -0.5, y0: FLOOR2, w: 3.2, h: 1.55, sill: 0.8, mullion: 2 });
  windowFill({ axis: "x", at: NORTH2, c: -4.5, y0: FLOOR2, w: 0.8, h: 1.2, sill: 0.9 });
  windowFill({ axis: "x", at: NORTH2, c: -0.5, y0: FLOOR2, w: 1.0, h: 0.9, sill: 1.3 });
  windowFill({ axis: "z", at: WEST2, c: 0.3, y0: FLOOR2, w: 1.0, h: 1.8, sill: 0.45 });
  windowFill({ axis: "z", at: EAST2, c: -2.0, y0: FLOOR2, w: 1.7, h: 1.35, sill: 0.8, mullion: 1 });
  windowFill({ axis: "z", at: EAST2, c: 2.0, y0: FLOOR2, w: 1.7, h: 1.35, sill: 0.8, mullion: 1 });
  // divisori interni del piano alto
  wall({ axis: "z", at: -3, from: NORTH2, to: SOUTH2, y0: FLOOR2, h: H2, t: 0.14, mat: M.plasterIn, openings: [{ c: 2.2, w: 0.95, sill: 0, h: 2.15 }, { c: -2.5, w: 0.95, sill: 0, h: 2.15 }] });
  wall({ axis: "x", at: 0, from: -3, to: EAST2, y0: FLOOR2, h: H2, t: 0.14, mat: M.plasterIn });
  // rivestimento in doghe di legno sulla facciata sud del piano alto (dettaglio caldo)
  const cladding = box(2.2, 2.4, 0.06, M.slats, -4.5 + 0, FLOOR2 + 1.25, SOUTH2 + T / 2 + 0.03);
  cladding.visible = false;
  house.add(cladding);
  // cornice scura attorno alla finestra grande
  house.add(box(3.6, 0.1, 0.16, M.charcoalMatte, -0.5, FLOOR2 + 2.45, SOUTH2 + 0.14));

  // timpani (triangoli delle testate)
  const tri = new THREE.Shape();
  tri.moveTo(-4.0 - 0.13, 0); tri.lineTo(4.0 + 0.13, 0); tri.lineTo(0, RIDGE - TOP); tri.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(tri, { depth: gableT, bevelEnabled: false });
  gableGeo.rotateY(-Math.PI / 2);
  [-6 + 0.13, 2 + 0.13].forEach((x) => {
    const g = new THREE.Mesh(gableGeo, M.plaster);
    g.position.set(x, TOP, 0);
    g.castShadow = g.receiveShadow = true;
    house.add(g);
  });

  // soffitto piano alto (si dissolve col tetto)
  const ceil2 = box(8.3, 0.12, 8.3, M.plasterIn, -2, TOP - 0.06, 0);
  house.add(ceil2);
  fade.roof.push(ceil2);

  // tetto a due falde in zinco
  const slope = Math.atan2(RIDGE - TOP, 4.55);
  const rl = Math.hypot(4.55 + 0.15, RIDGE - TOP);
  const roofGroup = new THREE.Group();
  house.add(roofGroup);
  const zincMat = M.zinc.clone();
  zincMat.map = rep(M.zinc.map, 14, 3);
  [1, -1].forEach((s) => {
    const rp = new THREE.Mesh(new THREE.BoxGeometry(9.3, 0.16, rl), zincMat);
    rp.position.set(-2, (TOP + RIDGE) / 2 + 0.06, s * 2.3);
    rp.rotation.x = s * slope;
    rp.castShadow = rp.receiveShadow = true;
    roofGroup.add(rp);
    fade.roof.push(rp);
    const fascia = box(9.3, 0.22, 0.06, M.charcoalMatte, -2, TOP - 0.05, s * 4.57);
    roofGroup.add(fascia);
    fade.roof.push(fascia);
  });
  const ridgeCap = box(9.3, 0.1, 0.26, M.charcoal, -2, RIDGE + 0.1, 0);
  roofGroup.add(ridgeCap);
  fade.roof.push(ridgeCap);
  fade.roofMeshes = [];
  [rg, roofSurface, ceil2, ...roofGroup.children].forEach((o) => { fade.roofMeshes.push(o); o.material = o.material.clone(); o.material.transparent = true; });
  fade.roofMats = fade.roofMeshes.map((m) => m.material);

  // ---------- scala (dritta lungo la parete ovest, sale verso nord) ----------
  const steps = 17, rise = FLOOR2 / steps, run = 0.245;
  const stairs = new THREE.Group();
  for (let i = 0; i < steps; i++) {
    const z = 3.2 - i * run;
    stairs.add(box(0.98, 0.045, run + 0.03, M.oakFurn, -5.46, (i + 1) * rise - 0.022, z - run / 2));
    if (i < steps - 1) stairs.add(box(0.98, rise - 0.045, 0.02, M.white, -5.46, (i + 1) * rise - 0.045 - (rise - 0.045) / 2 + 0.0, z - run + 0.01));
  }
  // cosciale in acciaio
  const strLen = Math.hypot(steps * run, FLOOR2), ang = Math.atan2(FLOOR2, steps * run);
  const stringer = box(0.05, 0.28, strLen, M.charcoal, -4.95, FLOOR2 / 2 - 0.14, 3.2 - (steps * run) / 2);
  stringer.rotation.x = ang;
  stairs.add(stringer);
  // corrimano
  const rail = box(0.04, 0.04, strLen, M.charcoal, -4.93, FLOOR2 / 2 + 0.9, 3.2 - (steps * run) / 2);
  rail.rotation.x = ang;
  stairs.add(rail);
  for (let i = 0; i < steps; i += 2) stairs.add(box(0.015, 0.9, 0.015, M.charcoal, -4.93, (i + 1) * rise + 0.45, 3.2 - i * run - run / 2));
  house.add(stairs);
  // parapetto del foro al piano alto
  const gp = (x, z, w, d) => house.add(box(w, 0.04, d, M.charcoal, x, FLOOR2 + 1.0, z));
  gp(-4.93, 1.2, 0.04, 4.15 + 0.0);
  // vetro lungo il lato est del foro e sul lato sud; il lato nord resta libero: lì la scala sbarca sul pianerottolo
  house.add(mesh(new THREE.BoxGeometry(0.012, 0.9, 4.1), M.glassTint, -4.93, FLOOR2 + 0.52, 1.2, false));
  house.add(mesh(new THREE.BoxGeometry(1.0, 0.9, 0.012), M.glassTint, -5.45, FLOOR2 + 0.52, 3.28, false));
  house.add(box(1.0, 0.04, 0.04, M.charcoal, -5.45, FLOOR2 + 1.0, 3.28));
  [-0.8, 1.2, 3.25].forEach((z) => house.add(box(0.05, 1.0, 0.05, M.charcoal, -4.93, FLOOR2 + 0.5, z)));

  // ---------- arredi: ingresso ----------
  place(F.console_(M), -3.2, 0, 2.2, -Math.PI / 2);        // console sul divisorio... (lato ingresso)
  place(F.coatRack(M), -3.08, 0, 3.15, -Math.PI / 2);
  place(F.plant(M, 1.7), -5.4, 0, -2.2);
  place(F.frame(M, 0.9, 0.65, planTexture()), -2.9, 1.5, -2.3, Math.PI / 2);
  // luce d'ingresso
  const hallLight = new THREE.PointLight(0xffe2b8, 9, 8, 2);
  hallLight.position.set(-4.4, 2.4, 1.4);
  house.add(hallLight);
  lights.push(hallLight);

  // ---------- arredi: soggiorno ----------
  const living = new THREE.Group();
  house.add(living);
  place(F.rug(M, 3.4, 2.4), -0.2, 0, 0.4, 0, living);
  place(F.sofa(M, 2.5, 1.0), -0.2, 0, 2.15, Math.PI, living);          // dà le spalle alla portafinestra, guarda a nord
  place(F.coffeeTable(M), -0.2, 0, 0.55, 0, living);
  place(F.armchair(M), -2.0, 0, 0.4, Math.PI / 2 + 0.25, living);
  place(F.bookcase(M, 3.4, 2.3, 0.38, true), -0.9, 0, -3.8, 0, living);
  place(F.floorLamp(M), -2.35, 0, 2.2, 0, living);
  place(F.plant(M, 1.9), 2.1, 0, 3.4, 0, living);
  place(F.plant(M, 1.4), -2.45, 0, -3.35, 0, living);
  // faretti a soffitto
  const spotGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.012, 16);
  [[-1.5, 0], [1, 0], [-1.5, 2.2], [1.2, 2.2], [-1.3, -2.3], [1.3, -2.3], [3.2, -2.5], [4.8, -2.5], [3.2, 1], [4.8, 1], [3.2, 3.0], [4.8, 3.0]].forEach(([x, z]) => {
    house.add(mesh(spotGeo, M.ceilLight, x, H1 - 0.005, z, false));
  });
  // lampade del soggiorno
  [[-0.2, 2.35, 1.0], [-0.2, 2.35, -2.4], [3, 2.35, 2.0]].forEach(([x, y, z], i) => {
    const l = new THREE.PointLight(0xffe0b0, i === 2 ? 10 : 12, 9, 2);
    l.position.set(x, y, z);
    house.add(l);
    lights.push(l);
  });

  // ---------- arredi: cucina e pranzo ----------
  const kit = new THREE.Group();
  house.add(kit);
  place(F.cabinetRun(M, 3.3, 0.62, true), 3.65, 0, -3.57, 0, kit);        // lungo la parete nord
  place(F.fridge(M), 5.55, 0, -3.5, 0, kit);
  place(F.hood(M), 3.65, 1.82, -3.5, 0, kit);
  // pensili
  const uppers = new THREE.Group();
  [2.35, 2.95, 4.35, 4.95].forEach((x, i) => uppers.add(box(0.58, 0.7, 0.35, M.cabinet, x, 1.95, -3.78 + 0.0)));
  uppers.children.forEach((m) => { m.position.z = -3.8; });
  kit.add(uppers);
  // paraschizzi a parete
  const splash = box(3.3, 0.55, 0.02, M.stone, 3.65, 1.18, -3.87);
  kit.add(splash);
  // isola
  const island = new THREE.Group();
  island.add(F.cabinetRun(M, 2.5, 0.95, false, M.oakFurn));
  place(island, 3.9, 0, -0.9, 0, kit);
  island.children[0].children.forEach((c) => { if (c.geometry && c.geometry.type === "BoxGeometry" && Math.abs(c.position.y - 0.9) < 0.001) c.material = M.stone; });
  [3.0, 3.9, 4.8].forEach((x) => place(F.stool(M), x, 0, 0.0, 0.0, kit));
  [3.2, 4.0, 4.8].forEach((x) => place(F.pendant(M, 0.19), x, H1 - 0.95, -0.9, 0, kit).children[0].scale.set(1, 1, 1));
  // pranzo
  place(F.diningTable(M, 2.2, 0.98), 1.3, 0, -1.5, Math.PI / 2, kit);
  [-0.55, 0.55].forEach((dz) => {
    place(F.chair(M), 0.55, 0, -1.5 + dz, Math.PI / 2, kit);
    place(F.chair(M), 2.05, 0, -1.5 + dz, -Math.PI / 2, kit);
  });
  place(F.chair(M), 1.3, 0, -0.3 - 0.05 + -0.0, Math.PI, kit);
  place(F.chair(M), 1.3, 0, -2.7, 0, kit);
  place(F.pendant(M, 0.26), 1.3, H1 - 1.0, -1.5, 0, kit);
  // pavimento esterno terrazza

  // ---------- arredi: studio (piano alto, x -3..2, z 0..4) ----------
  const FY = FLOOR2;
  place(F.desk(M, 1.9, 0.8), -0.5, FY, 3.45, Math.PI, house);      // sotto la finestra sud, la sedia guarda sud... scrivania di fronte alla parete
  place(F.officeChair(M), -0.6, FY, 2.65, Math.PI + 0.35, house);
  place(F.draftingTable(M), 1.0, FY, 0.9, -Math.PI / 2, house);
  place(F.shelfLow(M, 1.7, 1.8), -1.6, FY, 0.2, 0, house);
  place(F.plant(M, 1.7), 1.5, FY, 3.45, 0, house);
  // quadri: mai davanti alla porta (z 1,73..2,68 sul divisorio), sempre su muro pieno
  place(F.frame(M, 1.0, 0.72, planTexture()), -2.93, FY + 1.55, 0.9, Math.PI / 2, house);
  place(F.frame(M, 0.7, 0.5, planTexture({ bg: "#efece3" })), 0.9, FY + 1.5, 0.09, 0, house);
  place(F.rug(M, 2.4, 1.7), -0.4, FY, 2.4, 0, house);
  const studioLight = new THREE.PointLight(0xffe2b8, 10, 8, 2);
  studioLight.position.set(-0.3, FY + 2.2, 1.8);
  house.add(studioLight);
  lights.push(studioLight);

  // ---------- arredi: bagno (x -3..2, z -4..0) ----------
  place(F.bathtub(M), 0.55, FY, -3.2, 0, house);
  place(F.vanity(M), 0.55, FY, -0.34, Math.PI, house);
  place(F.toilet(M), 1.55, FY, -1.3, -Math.PI / 2, house);
  place(F.showerGlass(M, 1.1, 2.1), -1.95, FY, -3.35, Math.PI / 2, house);
  place(F.showerGlass(M, 1.05, 2.1), -2.5, FY, -2.8, 0, house);
  house.add(box(1.05, 0.05, 1.1, M.stone, -2.47, FY + 0.03, -3.35));
  house.add(cyl(0.12, 0.12, 0.02, M.steel, -2.7, FY + 2.1, -3.8, 20), cyl(0.012, 0.012, 0.3, M.steel, -2.7, FY + 1.95, -3.86, 8));
  place(F.towelRack(M), 1.9, FY + 1.5, -2.0, -Math.PI / 2, house);
  place(F.plant(M, 1.2), 1.6, FY, -3.5, 0, house);
  const bathLight = new THREE.PointLight(0xfff0d8, 9, 7, 2);
  bathLight.position.set(-0.5, FY + 2.2, -2.0);
  house.add(bathLight);
  lights.push(bathLight);
  // pianerottolo: panca e quadro
  place(F.plant(M, 1.6), -5.5, FY, -3.4, 0, house);
  place(F.frame(M, 1.2, 0.85, planTexture()), -5.88, FY + 1.5, -2.0, Math.PI / 2, house);
  const landLight = new THREE.PointLight(0xffe2b8, 7, 7, 2);
  landLight.position.set(-4.5, FY + 2.2, -1.6);
  house.add(landLight);
  lights.push(landLight);


  // ---------- zoccolini ----------
  function baseboards(x0, x1, z0, z1, y, skip = {}) {
    const mk = (xa, xb, za, zb) => {
      const alongX = Math.abs(xb - xa) > Math.abs(zb - za);
      const len = alongX ? Math.abs(xb - xa) : Math.abs(zb - za);
      if (len < 0.05) return;
      house.add(box(alongX ? len : 0.025, 0.1, alongX ? 0.025 : len, M.white, (xa + xb) / 2, y + 0.05, (za + zb) / 2));
    };
    const side = (name, fixed, a, b, isX) => {
      const cuts = (skip[name] || []).slice().sort((p, q) => p[0] - q[0]);
      let cur = a;
      cuts.concat([[b, b]]).forEach(([s0, s1]) => { if (s0 > cur) (isX ? mk(cur, s0, fixed, fixed) : mk(fixed, fixed, cur, s0)); cur = Math.max(cur, s1); });
    };
    side("S", z1 - 0.012, x0, x1, true);
    side("N", z0 + 0.012, x0, x1, true);
    side("E", x1 - 0.012, z0, z1, false);
    side("W", x0 + 0.012, z0, z1, false);
  }
  baseboards(-5.87, -3.08, -3.87, 3.87, 0, { S: [[-4.65, -3.55]], E: [[0.05, 1.95]] });
  baseboards(-2.92, 5.87, -3.87, 3.87, 0, { S: [[-2.0, 2.0]], E: [[0.9, 2.9]], W: [[0.05, 1.95]] });
  baseboards(-2.93, 1.87, 0.07, 3.87, FLOOR2, { W: [[1.72, 2.68]] });
  baseboards(-2.93, 1.87, -3.87, -0.07, FLOOR2, { W: [[-2.97, -2.03]] });
  baseboards(-5.87, -3.07, -3.87, 3.87, FLOOR2, {});

  // ---------- giardino ----------
  const garden = new THREE.Group();
  scene.add(garden);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), M.grass);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = -0.02;
  lawn.receiveShadow = true;
  garden.add(lawn);
  // vialetto in pietra dal cancello alla porta
  const path = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 12.6), M.pavers);
  path.rotation.x = -Math.PI / 2;
  path.position.set(-4.1, 0.004, 11.2);
  path.receiveShadow = true;
  garden.add(path);
  garden.add(box(3.4, 0.04, 2.0, M.stone, -4.1, 0.01, 5.0));
  // terrazza in legno davanti al soggiorno
  const deck = box(6.4, 0.12, 3.4, M.deck, 1.0, 0.04, 5.9);
  deck.material = M.deck.clone();
  deck.material.map = rep(M.deck.map, 3, 2);
  garden.add(deck);
  place(F.outdoorSet(M), 2.8, 0.1, 6.4, 0, garden);
  place(F.plant(M, 1.5), -1.9, 0.1, 7.2, 0, garden);
  // muretto e siepe di recinzione
  const lot = { x0: -17, x1: 17, z0: -13, z1: 19 };
  const hg = (x, z, len, axis) => { const o = wallRun(len, 0); o.position.set(x, 0, z); if (axis === "z") o.rotation.y = Math.PI / 2; o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); garden.add(o); };
  hg(0, lot.z0, lot.x1 - lot.x0, "x");
  hg(lot.x0, 3, lot.z1 - lot.z0, "z");
  hg(lot.x1, 3, lot.z1 - lot.z0, "z");
  hg(-11.8, lot.z1, 10.4, "x");          // lato sud, a sinistra del cancello
  hg(6.8, lot.z1, 20.4, "x");            // lato sud, a destra del cancello
  garden.add(box(0.15, 1.4, 0.15, M.charcoal, -6.6, 0.7, lot.z1), box(0.15, 1.4, 0.15, M.charcoal, -3.4, 0.7, lot.z1));
  // alberi e cespugli
  [[-12, -6, 7.5, 1], [11, -7, 6.5, 2], [-13, 11, 5.5, 3], [13.5, 12, 6.8, 4], [15.5, 3, 4.2, 5]].forEach(([x, z, h, s]) => place(F.tree(M, h, s), x, 0, z, 0, garden));
  [[-7.2, 5.2, 0.8, 1], [-6.4, 6.3, 1.0, 2], [7.4, 4.8, 0.9, 3], [-9, -2, 1.2, 4], [9.5, -3.5, 1.1, 5], [6.8, -5.5, 1, 6]].forEach(([x, z, s, sd]) => place(F.shrub(M, s * 1.1, sd), x, 0, z, 0, garden));
  // fioriera lungo la facciata sud
  garden.add(box(2.0, 0.35, 0.5, M.charcoalMatte, -1.0, 0.18, 4.7));

  scene.add(buildSurroundings(M));

  // ---------- luce: sole, cielo ----------
  const sun = new THREE.DirectionalLight(0xffe9cf, 4.6);
  sun.position.set(13, 15, 17);
  sun.target.position.set(0, 1, 0);
  scene.add(sun, sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(lite ? 2048 : 4096, lite ? 2048 : 4096);
  const sc = sun.shadow.camera;
  sc.left = -17; sc.right = 17; sc.top = 17; sc.bottom = -17; sc.near = 1; sc.far = 60;
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  const hemi = new THREE.HemisphereLight(0xdfe9f2, 0x8a8a78, 0.18);
  scene.add(hemi);

  return { scene, house, M, fade, sun, hemi, lights, bounds: { x0: -6, x1: 6, z0: -4, z1: 4 } };
}
