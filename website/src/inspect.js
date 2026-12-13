// Pagina di revisione (solo sviluppo): /inspect.html?p=0.33 mostra il percorso a quel punto.
// Opzioni: &cam=x,y,z&look=x,y,z per una posizione libera; &w=&h= per la dimensione; &roof=0|1
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { createHouse } from "./house.js";
import { sample, roofOpacity, insideness } from "./path.js";

const q = new URLSearchParams(location.search);
const W = parseInt(q.get("w")) || innerWidth, H = parseInt(q.get("h")) || innerHeight;
const canvas = document.getElementById("c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const h = createHouse({ renderer });
const camera = new THREE.PerspectiveCamera(parseFloat(q.get("fov")) || 52, W / H, 0.05, 200);
const p = parseFloat(q.get("p") || "0");
const pos = new THREE.Vector3(), look = new THREE.Vector3();
sample(p, pos, look);
if (q.has("cam")) pos.set(...q.get("cam").split(",").map(Number));
if (q.has("look")) look.set(...q.get("look").split(",").map(Number));
camera.position.copy(pos);
camera.lookAt(look);
const ro = q.has("roof") ? parseFloat(q.get("roof")) : roofOpacity(p);
h.fade.roofMats.forEach((m) => { m.opacity = ro; m.depthWrite = ro > 0.98; });
h.fade.roofMeshes.forEach((o) => { o.visible = ro > 0.01; o.castShadow = ro > 0.5; });
const ins = insideness(pos, h.bounds);
renderer.toneMappingExposure = 0.8 + ins * 0.1;
document.getElementById("label").textContent = `p=${p} · cam ${pos.toArray().map((v) => v.toFixed(1))} → ${look.toArray().map((v) => v.toFixed(1))} · tetto ${ro.toFixed(2)}`;
try {
  if (q.get("ao") !== "0") {
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(h.scene, camera));
    const ao = new GTAOPass(h.scene, camera, W, H);
    ao.output = GTAOPass.OUTPUT.Default;
    ao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.4, thickness: 1.2, scale: 1.1, samples: 12 });
    composer.addPass(ao);
    composer.addPass(new OutputPass());
    composer.render();
  } else renderer.render(h.scene, camera);
  document.body.dataset.ready = "1";
  if (q.has("save")) {
    fetch("/__save?name=" + q.get("save"), { method: "POST", body: canvas.toDataURL("image/jpeg", 0.9) }).then((r) => r.text()).then((t) => (document.getElementById("label").textContent += " · " + t));
  }
} catch (e) {
  document.getElementById("label").textContent = "ERRORE " + e.message;
  document.body.dataset.ready = "err";
  console.error(e);
}
