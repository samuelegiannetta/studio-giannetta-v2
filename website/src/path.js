// Il percorso della camera: una sola linea continua dall'alto fino al giardino.
// Ogni chiave: [p, posizione, punto guardato]. p va da 0 a 1 lungo tutta la storia (7 tappe, una ogni 1/6).
import * as THREE from "three";

export const KEYS = [
  [0.0, [8, 20, 24], [-2.5, 1, 3]],                   // 1 dall'alto
  [0.07, [-1, 12, 17.5], [-3.6, 1.8, 4.5]],
  [0.112, [-4.1, 2.3, 10.0], [-4.1, 1.5, 3]],         // fuori, in asse con la porta (x -4,1)
  [0.136, [-4.1, 1.65, 6.0], [-4.1, 1.5, 1]],
  [0.152, [-4.1, 1.65, 4.5], [-4.1, 1.5, 1]],         // sulla soglia
  [0.1667, [-3.45, 1.55, 3.0], [-4.6, 1.35, -0.5]],  // 2 ingresso
  [0.2, [-3.75, 1.6, 1.4], [-1.0, 1.3, 1.0]],
  [0.222, [-3.55, 1.6, 1.0], [0.5, 1.2, 1.0]],       // allinea all'apertura (z 1,0)
  [0.248, [-2.7, 1.6, 1.0], [1.0, 1.1, 1.0]],
  [0.285, [-2.4, 1.6, 0.4], [1.0, 1.0, 1.4]],
  [0.3333, [-2.5, 1.55, -2.0], [0.8, 0.9, 1.6]],     // 3 soggiorno
  [0.42, [-0.6, 1.6, -0.4], [3.2, 1.1, -1.2]],
  [0.5, [0.5, 1.65, 1.6], [4.6, 1.15, -2.3]],        // 4 cucina
  [0.54, [-1.8, 1.6, 1.0], [-4.6, 1.6, 1.0]],
  [0.565, [-3.5, 1.6, 1.0], [-5.4, 1.7, 1.0]],       // di nuovo dall'apertura
  [0.592, [-4.2, 1.65, 2.6], [-5.45, 1.9, 0.4]],     // ai piedi della scala
  [0.612, [-5.4, 2.6, 1.9], [-5.4, 2.9, -1.6]],
  [0.628, [-5.4, 4.2, -0.2], [-4.4, 4.5, -3.0]],
  [0.642, [-4.5, 4.65, 0.7], [-3.0, 4.5, 2.2]],
  [0.653, [-3.7, 4.65, 2.2], [-1.5, 4.4, 2.2]],      // porta dello studio (z 2,2)
  [0.66, [-2.8, 4.65, 2.2], [-0.5, 4.2, 2.3]],
  [0.667, [-2.4, 4.65, 1.0], [0.6, 3.9, 3.4]],       // 5 studio
  [0.695, [-2.7, 4.65, 2.2], [-4.5, 4.6, 1.8]],
  [0.715, [-3.8, 4.65, 2.1], [-4.2, 4.5, -0.6]],
  [0.745, [-4.1, 4.65, -0.6], [-3.4, 4.5, -2.35]],
  [0.77, [-3.8, 4.65, -2.35], [-1.5, 4.3, -2.35]],   // porta del bagno (z -2,35)
  [0.795, [-2.7, 4.65, -2.35], [0, 4.2, -2.6]],
  [0.8333, [-2.5, 4.65, -0.3], [1.0, 3.7, -3.4]],    // 6 bagno
  [0.885, [0.8, 4.55, -2.0], [4.5, 4.6, -2.0]],
  [0.91, [1.4, 4.55, -2.0], [5, 4.6, -2.0]],         // verso la finestra est (z -2)
  [0.925, [2.9, 4.65, -2.0], [5, 4.4, 0]],
  [0.945, [4.8, 5.3, -1.2], [2.5, 3.4, 4.0]],
  [0.972, [9.0, 4.6, 6.0], [0.5, 3.0, 1.5]],
  [1.0, [10.5, 3.2, 13.5], [-0.2, 2.6, 0.5]],        // 7 consegna: la casa dal giardino
];

const pos = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[1])), false, "centripetal");
const look = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[2])), false, "centripetal");
const n = KEYS.length;

function toU(p) {
  p = Math.min(1, Math.max(0, p));
  for (let k = 0; k < n - 1; k++) {
    const a = KEYS[k][0], b = KEYS[k + 1][0];
    if (p <= b) {
      const f = (p - a) / (b - a);
      return (k + f) / (n - 1);
    }
  }
  return 1;
}

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function sample(p, outPos, outLook) {
  const u = toU(p);
  pos.getPoint(u, outPos);
  look.getPoint(u, outLook);
}

// Opacità del tetto: chiuso all'inizio, si apre mentre la camera scende, si richiude uscendo.
export const roofOpacity = (p) => 1 - smooth(0.012, 0.06, p) + smooth(0.085, 0.125, p);

// Quanto la camera è dentro la casa (0 fuori, 1 dentro): serve all'esposizione.
export function insideness(c, b) {
  const dx = Math.max(b.x0 - c.x, 0, c.x - (b.x1 + 0.5));
  const dz = Math.max(b.z0 - c.z, 0, c.z - b.z1);
  const dy = c.y > 6 ? c.y - 6 : 0;
  const d = Math.hypot(dx, dz, dy);
  return 1 - smooth(0, 2.2, d);
}
