// Materiali PBR della casa. Tavolozza: gesso, carbone, rovere, pietra chiara; l'arancio solo come dettaglio.
import * as THREE from "three";
import { oakTexture, noiseTexture, fabricTexture, tileTexture, paversTexture, grassTexture, zincTexture, woodSlatsTexture, rep } from "./textures.js";

const S = (o) => new THREE.MeshStandardMaterial(o);

export function makeMaterials() {
  const plasterBump = noiseTexture({ base: "#808080", amp: 0.5, size: 512, seed: 4 });
  plasterBump.repeat.set(3, 3);
  const fabric = fabricTexture();
  const oak = oakTexture();
  const oakFurn = rep(oak, 1.2, 1.2);

  const M = {
    plaster: S({ color: 0xe2dfd7, roughness: 0.95, bumpMap: plasterBump, bumpScale: 0.35 }),
    plasterIn: S({ color: 0xe8e5dd, roughness: 0.96, bumpMap: plasterBump, bumpScale: 0.25 }),
    plasterWarm: S({ color: 0xe6dfd3, roughness: 0.95, bumpMap: plasterBump, bumpScale: 0.25 }),
    slab: S({ color: 0xd9d6cf, roughness: 0.9, bumpMap: plasterBump, bumpScale: 0.3 }),
    charcoal: S({ color: 0x2b2b29, roughness: 0.55, metalness: 0.35 }),
    charcoalMatte: S({ color: 0x30302d, roughness: 0.85 }),
    steel: S({ color: 0xb9bcbe, roughness: 0.28, metalness: 1 }),
    brass: S({ color: 0xb98a4a, roughness: 0.32, metalness: 1 }),
    oakFloor: S({ map: oak, roughness: 0.52, bumpMap: oak, bumpScale: 0.6 }),
    oakFurn: S({ map: oakFurn, roughness: 0.5 }),
    oakDark: S({ color: 0x6b4d35, roughness: 0.5 }),
    microcement: S({ color: 0xc7c3bb, roughness: 0.6, bumpMap: plasterBump, bumpScale: 0.2 }),
    stone: S({ color: 0xdcd8d0, roughness: 0.35 }),
    white: S({ color: 0xe9e7e1, roughness: 0.55 }),
    whiteGloss: S({ color: 0xf1f0ec, roughness: 0.12 }),
    cabinet: S({ color: 0xe4e1da, roughness: 0.6 }),
    fabricSand: S({ color: 0xb9b0a0, map: fabric, roughness: 0.95 }),
    fabricGrey: S({ color: 0x8e8e88, map: fabric, roughness: 0.95 }),
    fabricCream: S({ color: 0xe8e1d3, map: fabric, roughness: 0.95 }),
    fabricRust: S({ color: 0x9c4d1e, map: fabric, roughness: 0.95 }),
    rug: S({ color: 0xd8d2c4, map: rep(fabric, 10, 7), roughness: 1 }),
    leather: S({ color: 0x4a3a2d, roughness: 0.55 }),
    leaf: S({ color: 0x4f6a3e, roughness: 0.65 }),
    leafLight: S({ color: 0x6d8650, roughness: 0.65 }),
    terracotta: S({ color: 0xb9694a, roughness: 0.85 }),
    ceramic: S({ color: 0xf2f0ea, roughness: 0.15 }),
    mirror: S({ color: 0xffffff, roughness: 0.03, metalness: 1 }),
    tv: S({ color: 0x111211, roughness: 0.25, metalness: 0.4 }),
    screen: S({ color: 0x1a1d22, emissive: 0xaebbd0, emissiveIntensity: 0.28, roughness: 0.3 }),
    lamp: S({ color: 0xfff3dd, emissive: 0xffc98a, emissiveIntensity: 1.1, roughness: 0.6 }),
    ceilLight: S({ color: 0xffffff, emissive: 0xffe2b8, emissiveIntensity: 2.2 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xdfeaf0, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 1.4, side: THREE.DoubleSide }),
    glassTint: new THREE.MeshPhysicalMaterial({ color: 0xcfdde2, roughness: 0.05, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }),
    water: S({ color: 0xdde3e1, roughness: 0.25, metalness: 0 }),
    tile: S({ map: tileTexture(4), roughness: 0.28 }),
    tileFloor: S({ map: rep(tileTexture(2, "#d5d2ca", "#aaa79f"), 4, 4), roughness: 0.4 }),
    pavers: S({ map: rep(paversTexture(), 2, 6), roughness: 0.9 }),
    deck: S({ map: rep(woodSlatsTexture(), 1, 1), roughness: 0.7 }),
    grass: S({ map: rep(grassTexture(), 175, 175), roughness: 1 }),
    zinc: S({ map: zincTexture(), roughness: 0.45, metalness: 0.6 }),
    slats: S({ map: rep(woodSlatsTexture(), 2, 2), roughness: 0.65 }),
    bark: S({ color: 0x5a4a3a, roughness: 1 }),
    foliage: S({ color: 0x5d7448, roughness: 0.9 }),
    foliage2: S({ color: 0x74875a, roughness: 0.9 }),
    gravel: S({ color: 0xb7b3a8, roughness: 1 }),
  };
  M.fabric = fabric;
  return M;
}
