// La scena viva: un canvas fisso dietro la pagina. Lo scroll porta la camera lungo il percorso nella casa,
// in Esplora il tetto si apre e si può ruotare la casa trascinando.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { createHouse } from "./house.js";
import { sample, roofOpacity, insideness } from "./path.js";
import { skyTexture } from "./textures.js";

const LITE = matchMedia("(max-width: 768px), (hover: none)").matches;
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// punti di Esplora: dove la casa incontra ogni servizio
const HOTSPOTS = [
  { id: "catasto", at: [0.6, 1.1, 2.3] },
  { id: "edilizia", at: [4.4, 1.1, -2.2] },
  { id: "progetto", at: [-0.6, 4.1, 2.8] },
  { id: "ape", at: [0.4, 4.0, -3.0] },
  { id: "topografia", at: [-9.5, 0.4, 10] },
];

// luci di Esplora: nomi dalla giornata in casa
const MODES = {
  mattino:    { sun: [13, 15, 17], col: 0xffe9cf, int: 4.6, hemi: 0.18, exp: 0.85, indoor: 1.0, fog: 0xe3e4df, sky: ["#9fb7c9", "#cfd9dc", "#e6e5df"] },
  pomeriggio: { sun: [-12, 17, 13], col: 0xffdca8, int: 5.0, hemi: 0.22, exp: 0.82, indoor: 0.8, fog: 0xe8e3d8, sky: ["#8eb0cc", "#d6dde0", "#ece6d6"] },
  sera:       { sun: [-17, 4.5, -9], col: 0xff9a55, int: 3.2, hemi: 0.12, exp: 1.0, indoor: 2.6, fog: 0xc9b2a4, sky: ["#44506f", "#c9917c", "#f0c29a"] },
};

export async function initStage({ lenis }) {
  const canvas = document.getElementById("stage");
  const fail = () => document.body.classList.add("stage-failed");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !LITE, powerPreference: "high-performance" });
  } catch { fail(); return null; }
  let dpr = Math.min(devicePixelRatio, LITE ? 1.5 : 1.75);
  renderer.setPixelRatio(dpr);
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); fail(); });

  let H;
  try {
    H = createHouse({ renderer, lite: LITE });
  } catch (err) { console.error(err); fail(); return null; }
  document.documentElement.style.setProperty("--load", "1");
  const { scene, sun, hemi } = H;
  const camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.05, 220);

  // luci interne: si ricordano le intensità di base per poterle scalare (Sera = lampade accese di più)
  const indoor = [];
  scene.traverse((o) => { if (o.isPointLight) { o.userData.base = o.intensity; indoor.push(o); } });
  const skies = Object.fromEntries(Object.entries(MODES).map(([k, m]) => [k, skyTexture(...m.sky)]));
  scene.background = skies.mattino;

  // ---- post: occlusione ambientale morbida, solo su schermi con mouse ----
  let composer = null, ao = null;
  if (!LITE) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    ao = new GTAOPass(scene, camera, innerWidth, innerHeight);
    ao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.4, thickness: 1.2, scale: 1.1, samples: 10 });
    composer.addPass(ao);
    composer.addPass(new OutputPass());
  }

  // ---- stato scroll ----
  const st = { p: 0, e: 0 };      // p: progresso nella storia (0..1), e: peso di Esplora (0..1)
  let pCur = 0, eCur = 0;
  ScrollTrigger.create({ trigger: "#story", start: "top top", end: "bottom bottom", onUpdate: (s) => { st.p = s.progress; } });
  ScrollTrigger.create({ trigger: "#explore", start: "top 75%", end: "top 25%", scrub: true, onUpdate: (s) => { st.e = s.progress; } });
  ScrollTrigger.create({ trigger: "#explore", start: "bottom 70%", end: "bottom 20%", scrub: true, onUpdate: (s) => { st.e = Math.min(st.e, 1 - s.progress); } });
  gsap.to(".stage-dim", { opacity: 0.8, ease: "none", scrollTrigger: { trigger: "#story", start: "bottom 90%", end: "bottom 40%", scrub: true } });
  let exploring = false;
  ScrollTrigger.create({ trigger: "#explore", start: "top 55%", end: "bottom 45%", onToggle: (s) => { exploring = s.isActive; document.body.classList.toggle("exploring", exploring); } });

  // ---- trascinamento: ruota la camera attorno alla casa ----
  let dragYaw = 0, dragVel = 0, dragging = false, lastX = 0;
  const dragZone = document.querySelector("#explore .explore__drag");
  dragZone?.addEventListener("pointerdown", (e) => { dragging = true; lastX = e.clientX; dragZone.setPointerCapture(e.pointerId); });
  dragZone?.addEventListener("pointermove", (e) => { if (!dragging) return; dragVel = (e.clientX - lastX) * 0.008; dragYaw -= dragVel; lastX = e.clientX; });
  const endDrag = () => { dragging = false; };
  dragZone?.addEventListener("pointerup", endDrag);
  dragZone?.addEventListener("pointercancel", endDrag);

  // ---- luci ----
  const fx = { exposure: MODES.mattino.exp, indoor: MODES.mattino.indoor };
  function setLightMode(name) {
    const m = MODES[name];
    if (!m) return;
    const c = new THREE.Color(m.col), f = new THREE.Color(m.fog);
    gsap.to(fx, { exposure: m.exp, indoor: m.indoor, duration: 0.9 });
    gsap.to(sun, { intensity: m.int, duration: 0.9 });
    gsap.to(sun.color, { r: c.r, g: c.g, b: c.b, duration: 0.9 });
    gsap.to(sun.position, { x: m.sun[0], y: m.sun[1], z: m.sun[2], duration: 0.9 });
    gsap.to(hemi, { intensity: m.hemi, duration: 0.9 });
    gsap.to(scene.fog.color, { r: f.r, g: f.g, b: f.b, duration: 0.9 });
    scene.background = skies[name];
    document.querySelectorAll("[data-light]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.light === name)));
  }
  document.querySelectorAll("[data-light]").forEach((b) => b.addEventListener("click", () => setLightMode(b.dataset.light)));

  // ---- marcatori ----
  const hs = HOTSPOTS.map((h) => ({ ...h, el: document.querySelector(`[data-hotspot="${h.id}"]`), v: new THREE.Vector3(...h.at) }));
  // una sola etichetta aperta alla volta: toccando o passando sopra un punto si chiude quella aperta prima
  const closeAll = (except) => hs.forEach((o) => { if (o !== except) o.el?.classList.remove("is-on"); });
  hs.forEach((h) => {
    if (!h.el) return;
    h.el.addEventListener("click", () => { const on = !h.el.classList.contains("is-on"); closeAll(h); h.el.classList.toggle("is-on", on); });
    h.el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { closeAll(h); h.el.classList.add("is-on"); } });
    h.el.addEventListener("focus", () => { closeAll(h); h.el.classList.add("is-on"); });
  });
  dragZone?.addEventListener("pointerdown", () => closeAll(null));
  const tmp = new THREE.Vector3();

  // ---- ridimensionamento ----
  function resize() {
    const w = innerWidth, h = innerHeight, portrait = w / h < 1;
    camera.aspect = w / h;
    camera.fov = portrait ? Math.min(88, 52 + (1 - w / h) * 62) : 52;
    // su telefono la scena scende sotto il testo: si sposta l'immagine verso il basso
    if (portrait) camera.setViewOffset(w, h, 0, -h * 0.13, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    composer?.setSize(w, h);
  }
  addEventListener("resize", resize);
  resize();

  // ---- ciclo di disegno ----
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), pos2 = new THREE.Vector3(), look2 = new THREE.Vector3(), cp = new THREE.Vector3();
  let frames = 0, acc = 0, last = performance.now(), fps = 60, aoOn = true, lastRoof = -1;
  const cover = document.querySelector(".stage-cover");
  document.addEventListener("visibilitychange", () => { last = performance.now(); });

  function tick() {
    const now = performance.now(), dt = Math.min(100, now - last);
    last = now;
    if (document.hidden || (cover && cover.getBoundingClientRect().top <= 0)) return;

    acc += dt; frames++;
    if (frames === 90) {
      fps = 1000 / (acc / frames);
      if (fps < 40) {
        if (aoOn && ao) { aoOn = false; ao.enabled = false; }
        else if (dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); resize(); }
      }
      frames = 0; acc = 0;
    }

    const k = 1 - Math.exp(-dt * 0.006);
    pCur += (st.p - pCur) * (REDUCED ? 1 : k);
    eCur += (st.e - eCur) * k;
    if (!dragging) { dragVel *= 0.94; dragYaw -= dragVel; }

    sample(pCur, pos, look);
    if (eCur > 0.001) {
      // Esplora: camera alta in orbita attorno alla casa a tetto aperto
      const az = 0.62 + dragYaw + (REDUCED ? 0 : Math.sin(now * 0.00012) * 0.08);
      const R = innerWidth / innerHeight < 1 ? 26 : 22;
      pos2.set(Math.sin(az) * R, 14.5, Math.cos(az) * R);
      look2.set(0, 2.3, 0.5);
      const ee = eCur * eCur * (3 - 2 * eCur);
      pos.lerp(pos2, ee);
      look.lerp(look2, ee);
    }
    // su telefono la camera guarda un poco più in basso, così la stanza sta sotto il testo
    if (camera.aspect < 1) look.y -= 0.5 * insideness(pos, H.bounds) * (1 - eCur);
    camera.position.copy(pos);
    camera.lookAt(look);

    // tetto: si apre dall'alto, si richiude prima della porta, si riapre in Esplora
    const ro = roofOpacity(pCur) * (1 - smooth(0, 1, eCur));
    if (Math.abs(ro - lastRoof) > 0.002) {
      lastRoof = ro;
      H.fade.roofMats.forEach((m) => { m.opacity = ro; m.depthWrite = ro > 0.98; });
      H.fade.roofMeshes.forEach((o) => { o.visible = ro > 0.01; o.castShadow = ro > 0.5; });
    }

    // esposizione: più luminosa dentro, e lampade scalate dalla modalità di luce
    const ins = insideness(pos, H.bounds) * (1 - eCur);
    renderer.toneMappingExposure = (0.8 + ins * 0.1) * (fx.exposure / MODES.mattino.exp);
    for (const l of indoor) l.intensity = l.userData.base * fx.indoor;

    // marcatori
    for (const h of hs) {
      if (!h.el) continue;
      tmp.copy(h.v).project(camera);
      const on = exploring && eCur > 0.85 && tmp.z < 1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05;
      if (on) {
        const x = (tmp.x * 0.5 + 0.5) * innerWidth, y = (-tmp.y * 0.5 + 0.5) * innerHeight;
        h.el.style.transform = `translate(${x}px, ${y}px)`;
        h.el.classList.toggle("flip", x > innerWidth * 0.6);
        
      }
      if (!on) h.el.classList.remove("is-on");
      h.el.classList.toggle("is-hidden", !on);
    }

    composer && aoOn ? composer.render() : renderer.render(scene, camera);
  }

  renderer.setAnimationLoop(tick);
  tick();
  document.body.classList.add("stage-ready");
  const api = { renderer, scene, camera, setLightMode, get fps() { return fps; }, get dpr() { return dpr; }, get dragYaw() { return dragYaw; }, get p() { return pCur; }, get e() { return eCur; }, get ao() { return aoOn; } };
  if (import.meta.env.DEV) window.__stage = api;
  return api;
}
