// Texture procedurali (canvas): nessun file esterno. Tutto deterministico (seed fisso).
import * as THREE from "three";

export function rng(seed = 1) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function tex(w, h, draw, { srgb = true, repeat = [1, 1] } = {}) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function rep(t, x, y) {
  const c = t.clone();
  c.needsUpdate = true;
  c.repeat.set(x, y);
  return c;
}

const shade = (hex, k) => {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, k);
  return "#" + c.getHexString();
};

// Parquet di rovere: listoni verticali con venature e giunti sfalsati. 1 tile = 1,12 m.
export function oakTexture() {
  return tex(1024, 1024, (g, w, h) => {
    const r = rng(7);
    const n = 8, pw = w / n;
    for (let i = 0; i < n; i++) {
      let y = -r() * 300;
      while (y < h) {
        const len = 380 + r() * 420;
        const base = shade("#a8794a", (r() - 0.5) * 0.09);
        g.fillStyle = base;
        g.fillRect(i * pw, y, pw, len);
        for (let k = 0; k < 46; k++) {
          const gx = i * pw + r() * pw;
          g.strokeStyle = `rgba(${90 + r() * 40},${58 + r() * 30},${30},${0.05 + r() * 0.1})`;
          g.lineWidth = 0.6 + r() * 1.6;
          g.beginPath();
          g.moveTo(gx, y);
          g.bezierCurveTo(gx + (r() - 0.5) * 10, y + len * 0.3, gx + (r() - 0.5) * 10, y + len * 0.7, gx + (r() - 0.5) * 6, y + len);
          g.stroke();
        }
        if (r() < 0.35) {
          const kx = i * pw + 20 + r() * (pw - 40), ky = y + r() * len;
          const gr = g.createRadialGradient(kx, ky, 1, kx, ky, 11);
          gr.addColorStop(0, "rgba(70,40,20,.55)");
          gr.addColorStop(1, "rgba(70,40,20,0)");
          g.fillStyle = gr;
          g.fillRect(kx - 12, ky - 12, 24, 24);
        }
        g.fillStyle = "rgba(40,24,10,.45)";
        g.fillRect(i * pw, y, pw, 2);
        y += len;
      }
      g.fillStyle = "rgba(40,24,10,.5)";
      g.fillRect(i * pw, 0, 2, h);
    }
  });
}

// Rumore a bassa ampiezza: serve come bump dell'intonaco e come variazione di colore.
export function noiseTexture({ base = "#ffffff", amp = 0.06, size = 512, grain = 1, seed = 3 } = {}) {
  return tex(size, size, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    const img = g.getImageData(0, 0, w, h);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = (r() - 0.5) * 255 * amp;
      img.data[i] += v;
      img.data[i + 1] += v;
      img.data[i + 2] += v;
    }
    g.putImageData(img, 0, 0);
    for (let i = 0; i < 90 * grain; i++) {
      g.fillStyle = `rgba(0,0,0,${r() * 0.03})`;
      g.beginPath();
      g.arc(r() * w, r() * h, 8 + r() * 40, 0, 7);
      g.fill();
    }
  });
}

export function grassTexture() {
  return tex(1024, 1024, (g, w, h) => {
    const r = rng(11);
    g.fillStyle = "#6f7c55";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const x = r() * w, y = r() * h, l = 5 + r() * 12;
      g.strokeStyle = `hsla(${78 + r() * 24},${24 + r() * 18}%,${34 + r() * 20}%,.55)`;
      g.lineWidth = 1 + r();
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (r() - 0.5) * 6, y - l);
      g.stroke();
    }
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(60,70,40,${r() * 0.1})`;
      g.beginPath();
      g.arc(r() * w, r() * h, 30 + r() * 80, 0, 7);
      g.fill();
    }
  });
}

export function tileTexture(n = 4, base = "#e5e3dd", grout = "#b9b6ae") {
  return tex(512, 512, (g, w, h) => {
    const r = rng(5), s = w / n;
    g.fillStyle = grout;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        g.fillStyle = shade(base, (r() - 0.5) * 0.03);
        g.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
      }
  });
}

export function paversTexture() {
  return tex(1024, 1024, (g, w, h) => {
    const r = rng(9);
    g.fillStyle = "#9d9a92";
    g.fillRect(0, 0, w, h);
    const cols = 4, rows = 8, cw = w / cols, ch = h / rows;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const off = (j % 2) * cw * 0.5;
        g.fillStyle = shade("#c9c5bb", (r() - 0.5) * 0.08);
        g.fillRect(((i * cw + off) % w) + 3, j * ch + 3, cw - 6, ch - 6);
      }
  });
}

// Tessuto: trama fine in scala di grigi, si moltiplica per il colore del materiale.
export function fabricTexture() {
  return tex(256, 256, (g, w, h) => {
    const r = rng(2);
    g.fillStyle = "#e8e8e8";
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      g.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.06})`;
      g.fillRect(0, y, w, 1);
    }
    for (let x = 0; x < w; x += 2) {
      g.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.07})`;
      g.fillRect(x, 0, 1, h);
    }
  });
}

export function zincTexture() {
  return tex(256, 256, (g, w, h) => {
    g.fillStyle = "#3a3b3a";
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) {
      g.fillStyle = "#2a2b2a";
      g.fillRect(x, 0, 3, h);
      g.fillStyle = "#4a4b4a";
      g.fillRect(x + 3, 0, 2, h);
    }
  });
}

export function woodSlatsTexture() {
  return tex(512, 512, (g, w, h) => {
    const r = rng(21), n = 12, sw = w / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = shade("#8a6a47", (r() - 0.5) * 0.06);
      g.fillRect(i * sw, 0, sw, h);
      g.fillStyle = "rgba(20,12,4,.55)";
      g.fillRect(i * sw, 0, 3, h);
      for (let k = 0; k < 14; k++) {
        g.strokeStyle = `rgba(40,24,10,${0.06 + r() * 0.1})`;
        g.beginPath();
        const x = i * sw + r() * sw;
        g.moveTo(x, 0);
        g.lineTo(x + (r() - 0.5) * 4, h);
        g.stroke();
      }
    }
  });
}

// Tavola di progetto disegnata: pianta con quote. Serve per fogli, quadri e tavolo da disegno.
export function planTexture({ bg = "#f6f5f1", ink = "#26261f", accent = "#d96d1f" } = {}) {
  return tex(1024, 768, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(40,60,90,.12)";
    g.lineWidth = 1;
    for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = ink;
    g.lineWidth = 7;
    g.strokeRect(120, 110, 520, 440);
    g.strokeRect(640, 110, 260, 250);
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(120, 330); g.lineTo(330, 330);
    g.moveTo(330, 110); g.lineTo(330, 250);
    g.moveTo(450, 550); g.lineTo(450, 400); g.lineTo(640, 400);
    g.moveTo(640, 360); g.lineTo(640, 400);
    g.stroke();
    g.lineWidth = 3;
    g.beginPath();
    g.arc(330, 300, 38, 0, Math.PI / 2);
    g.moveTo(450, 470); g.arc(450, 440, 30, 0, Math.PI / 2);
    g.stroke();
    g.strokeStyle = accent;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(120, 600); g.lineTo(640, 600);
    g.moveTo(120, 585); g.lineTo(120, 615);
    g.moveTo(640, 585); g.lineTo(640, 615);
    g.stroke();
    g.fillStyle = accent;
    g.font = "bold 26px sans-serif";
    g.fillText("8,00", 340, 640);
    g.fillStyle = ink;
    g.fillRect(660, 600, 240, 110);
    g.fillStyle = bg;
    g.fillRect(668, 608, 224, 94);
    g.fillStyle = ink;
    g.fillRect(680, 626, 140, 8);
    g.fillRect(680, 650, 190, 8);
    g.fillRect(680, 674, 100, 8);
  });
}

export function skyTexture(top = "#9fb7c9", mid = "#cfd9dc", bot = "#e6e5df") {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 512;
  const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, top);
  gr.addColorStop(0.55, mid);
  gr.addColorStop(1, bot);
  g.fillStyle = gr;
  g.fillRect(0, 0, 4, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Tegole: file sfalsate, ogni tegola con il suo tono e un'ombra sul bordo basso. base = colore medio.
export function roofTilesTexture(base = "#a85a3c") {
  return tex(512, 512, (g, w, h) => {
    const r = rng(33);
    g.fillStyle = shade(base, -0.18);
    g.fillRect(0, 0, w, h);
    const rows = 16, tw = 32, th = h / rows;
    for (let j = 0; j < rows; j++) {
      const off = (j % 2) * tw * 0.5;
      for (let i = -1; i <= w / tw; i++) {
        const x = i * tw + off, y = j * th;
        g.fillStyle = shade(base, (r() - 0.5) * 0.12 + (r() < 0.06 ? -0.1 : 0));
        g.fillRect(x + 1, y, tw - 2, th);
        const gr = g.createLinearGradient(0, y, 0, y + th);
        gr.addColorStop(0, "rgba(255,255,255,.10)");
        gr.addColorStop(0.7, "rgba(0,0,0,0)");
        gr.addColorStop(1, "rgba(0,0,0,.38)");
        g.fillStyle = gr;
        g.fillRect(x + 1, y, tw - 2, th);
        g.fillStyle = "rgba(0,0,0,.18)";
        g.fillRect(x + tw / 2 - 1, y, 2, th);
      }
    }
  });
}

// Persiana: lamelle orizzontali.
export function louvreTexture(base = "#5a6b52") {
  return tex(128, 256, (g, w, h) => {
    g.fillStyle = shade(base, -0.06);
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) {
      g.fillStyle = shade(base, 0.05);
      g.fillRect(4, y, w - 8, 4);
      g.fillStyle = "rgba(0,0,0,.35)";
      g.fillRect(4, y + 4, w - 8, 2);
    }
    g.fillStyle = shade(base, -0.1);
    g.fillRect(0, 0, 4, h); g.fillRect(w - 4, 0, 4, h);
  });
}

// Portone sezionale da garage.
export function garageTexture() {
  return tex(256, 256, (g, w, h) => {
    g.fillStyle = "#cfcbc2";
    g.fillRect(0, 0, w, h);
    const n = 5, ph = h / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = i === 1 ? "#a9b3b8" : "#d6d2c9";
      g.fillRect(4, i * ph + 3, w - 8, ph - 6);
      g.fillStyle = "rgba(0,0,0,.28)";
      g.fillRect(0, (i + 1) * ph - 3, w, 3);
      if (i === 1) {
        g.fillStyle = "#4a5860";
        for (let k = 0; k < 4; k++) g.fillRect(16 + k * 58, i * ph + 12, 44, ph - 24);
      }
    }
  });
}

// Intonaco di facciata: tono variato a chiazze, con segni di colatura.
export function facadeTexture(base = "#e3dccb") {
  return tex(512, 512, (g, w, h) => {
    const r = rng(41);
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? "90,80,60" : "255,255,255"},${0.02 + r() * 0.035})`;
      g.beginPath();
      g.ellipse(r() * w, r() * h, 20 + r() * 80, 20 + r() * 60, r() * 3, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 26; i++) {
      const x = r() * w;
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, "rgba(60,50,40,0)");
      gr.addColorStop(1, `rgba(60,50,40,${0.03 + r() * 0.04})`);
      g.fillStyle = gr;
      g.fillRect(x, 0, 2 + r() * 5, h);
    }
    const img = g.getImageData(0, 0, w, h);
    for (let i = 0; i < img.data.length; i += 4) { const v = (r() - 0.5) * 14; img.data[i] += v; img.data[i + 1] += v; img.data[i + 2] += v; }
    g.putImageData(img, 0, 0);
  });
}
