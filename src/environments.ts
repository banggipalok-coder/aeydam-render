import {Mesh, hex, shade, Light} from './engine/mesh';
import {V3, Cam, project, clamp, mix, ease, rnd} from './engine/math';
import {Actor, drawActor} from './characters';

export interface CamKey {eye0: V3; eye1: V3; look0: V3; look1: V3; fov0: number; fov1: number; roll?: number}
export interface Swarm {center: V3; count: number; radius: number; lenM: number; belly: number; attract?: number; seedBase?: number}
export interface Hero {pos: V3; lenM: number; heading: number; belly: number; proboscis: number; legSpread: number; seed: number}
export interface SceneDef {
  sky: [number, string][];
  light: Light;
  build: (t: number, u: number, shotId: string) => Mesh;
  actors: (t: number, u: number, shotId: string) => Actor[];
  swarm?: (t: number, u: number, shotId: string) => Swarm | null;
  heroes?: (t: number, u: number, shotId: string) => Hero[];
  fg?: (ctx: CanvasRenderingContext2D, cam: Cam, t: number, u: number, shotId: string) => void | Promise<void>;
}
const H = hex;
// Zona aman teks dunia: di bawah gradien HUD (y<430) dan di atas subtitle.
const TEXT_TOP = 448, TEXT_BOT = 1660;

// Label penunjuk (mikroskopis): kotak digeser agar selalu utuh di dalam frame.
const label = (ctx: CanvasRenderingContext2D, cam: Cam, p: V3, text: string, dx = 0, dy = -70, col = '#fff7e6') => {
  const [x, y, d] = project(cam, p); if (d < 0.2) return;
  ctx.save();
  ctx.font = '700 34px DejaVuSans, sans-serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 36;
  const bx = clamp(x + dx, w / 2 + 24, 1080 - w / 2 - 24);
  // Batas bawah 1380: kotak label (by-46..by+12) selalu di atas panel
  // subtitle, tidak pernah tertutup panel (kasus label OTOT ronde 2).
  const by = clamp(y + dy, TEXT_TOP + 52, 1380);
  ctx.strokeStyle = 'rgba(255,247,230,0.85)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(bx, by); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fillStyle = '#f4d398'; ctx.fill();
  ctx.beginPath(); ctx.roundRect(bx - w / 2, by - 46, w, 58, 16);
  ctx.fillStyle = 'rgba(16,32,52,0.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(244,211,152,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = col; ctx.fillText(text, bx, by - 6);
  ctx.restore();
};
// Teks papan dalam dunia: font auto-fit ke lebar papan, pusat digeser masuk
// frame, dan tidak digambar bila jangkarnya jauh di luar frame / zona HUD.
// Teks tidak pernah terpotong tepi frame.
const signText = (ctx: CanvasRenderingContext2D, cam: Cam, p: V3, lines: string[],
  size: number, maxW: number, col = '#f7e3ae', lineH = 1.18, strict = false) => {
  const [x, y, d] = project(cam, p);
  if (d < 0.2 || x < -120 || x > 1200 || y < TEXT_TOP || y > TEXT_BOT) return;
  if (strict && (x < 120 || x > 960)) return; // poster: jangan melayang lepas papan
  ctx.save(); ctx.textAlign = 'center';
  let s = size;
  const setF = () => { ctx.font = `800 ${s}px DejaVuSans, sans-serif`; };
  setF();
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  if (widest > maxW) { s = Math.max(26, Math.floor(s * maxW / widest)); setF(); }
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const cx = clamp(x, w / 2 + 28, 1080 - w / 2 - 28);
  const totalH = s * lineH * (lines.length - 1);
  ctx.fillStyle = col;
  lines.forEach((l, i) => ctx.fillText(l, cx, y - totalH / 2 + i * s * lineH + s * 0.36));
  ctx.restore();
};

// Panel papan TEGAK LAYAR (v5, defect Adam: teks papan miring). Akar masalah
// lama: papan mesh di dinding kena perspektif kamera orbit (trapesium miring)
// sementara teks canvas tegak layar -> teks tak sejajar papan, terbaca miring.
// Perbaikan di akar: papan + teks digambar bersama sebagai panel persegi
// tegak lurus horizon frame, berjangkar titik dunia (posisi/skala mengikuti
// kamera), tanpa rotasi/skew. Panel tidak pernah terpotong: digeser utuh
// masuk frame, atau tidak digambar bila jangkarnya jauh di luar frame.
interface SignOpts {wM: number; hM: number; bg: string; trim?: string; col?: string;
  size?: number; motif?: 'target' | 'dumbbell'; frame?: string}
const signPanel = (ctx: CanvasRenderingContext2D, cam: Cam, p: V3, lines: string[], o: SignOpts) => {
  const [x, y, d] = project(cam, p);
  if (d < 0.2) return;
  // Fade di ambang visibilitas: papan tidak pop-in 1 frame (spike klinik v1/v2).
  const fade = clamp(Math.min((x + 260) / 180, (1340 - x) / 180,
    (y - (TEXT_TOP - 140)) / 140, ((TEXT_BOT + 140) - y) / 140));
  if (fade <= 0) return;
  const ppm = cam.focal / d;
  let w = o.wM * ppm, h = o.hM * ppm;
  const maxW = 1010, maxH = 620;
  if (w > maxW) { h *= maxW / w; w = maxW; }
  if (h > maxH) { w *= maxH / h; h = maxH; }
  if (w < 70 || h < 26) return; // terlalu jauh: jangan teks mungil melayang
  const cx = clamp(x, w / 2 + 24, 1080 - w / 2 - 24);
  const cy = clamp(y, TEXT_TOP + h / 2, 1440 - h / 2);
  ctx.save(); ctx.globalAlpha = fade * clamp((w - 70) / 50);
  ctx.shadowColor = 'rgba(10,16,26,0.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 7;
  ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - h / 2, w, h, Math.min(20, h * 0.14));
  ctx.fillStyle = o.bg; ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = o.frame ?? 'rgba(58,42,28,0.85)';
  ctx.lineWidth = Math.max(4, h * 0.045); ctx.stroke();
  if (o.trim) { // garis aksen atas+bawah sejajar tepi panel (tegak, bukan miring)
    ctx.fillStyle = o.trim;
    ctx.fillRect(cx - w / 2 + 10, cy - h / 2 + 8, w - 20, Math.max(5, h * 0.07));
    ctx.fillRect(cx - w / 2 + 10, cy + h / 2 - 8 - Math.max(5, h * 0.07), w - 20, Math.max(5, h * 0.07));
  }
  const motifH = o.motif ? h * 0.52 : 0;
  if (o.motif === 'target') {
    const r = Math.min(w, h) * 0.21, my = cy - h / 2 + motifH * 0.54;
    for (const [rr, cc] of [[1, '#c94a3a'], [0.62, '#fdf6e3'], [0.3, '#c94a3a']] as const) {
      ctx.beginPath(); ctx.arc(cx, my, r * rr, 0, Math.PI * 2); ctx.fillStyle = cc; ctx.fill();
    }
  } else if (o.motif === 'dumbbell') {
    const my = cy - h / 2 + motifH * 0.54, bw = w * 0.62;
    ctx.fillStyle = o.col ?? '#33424e';
    ctx.fillRect(cx - bw / 2, my - h * 0.025, bw, h * 0.05);
    for (const sd of [-1, 1]) {
      ctx.fillRect(cx + sd * bw * 0.36 - w * 0.035, my - h * 0.17, w * 0.07, h * 0.34);
      ctx.fillRect(cx + sd * bw * 0.47 - w * 0.03, my - h * 0.12, w * 0.06, h * 0.24);
    }
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let fs = o.size ?? 54;
  const textH = h - motifH;
  fs = Math.min(fs, (textH * 0.86) / (lines.length * 1.18));
  const setF = () => { ctx.font = `800 ${fs}px DejaVuSans, sans-serif`; };
  setF();
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  if (widest > w - 44) { fs = Math.max(20, fs * (w - 44) / widest); setF(); }
  ctx.fillStyle = o.col ?? '#f7e3ae';
  const startY = cy - h / 2 + motifH + textH / 2 - ((lines.length - 1) * fs * 1.18) / 2;
  lines.forEach((l, i) => ctx.fillText(l, cx, startY + i * fs * 1.18));
  ctx.restore();
};
// Label harga dua baris di depan pod: pil TIDAK di-clip kotak aktor lagi
// (ronde 2: teks jadi setengah "PRE..."/"★★★ 150rb"). Pil digeser utuh ke
// posisi bebas aktor terdekat (sisi pod / lebih tinggi di atas kepala) dari
// kandidat grid; skor = luas tumpang-tindih kotak aktor + jarak geser, jadi
// posisi tanpa tumpang-tindih selalu menang. Garis penunjuk ke papan fisik.
const priceTag = (ctx: CanvasRenderingContext2D, cam: Cam, p: V3, title: string, price: string, accent: string,
  avoid: [number, number, number, number][] = []): [number, number, number, number] | null => {
  const [x, y, d] = project(cam, p);
  if (d < 0.2 || x < -90 || x > 1170 || y < TEXT_TOP || y > TEXT_BOT) return null;
  ctx.save(); ctx.textAlign = 'center';
  ctx.font = '800 33px DejaVuSans, sans-serif';
  const w = Math.max(ctx.measureText(title).width, ctx.measureText(price).width) + 38;
  const baseX = clamp(x, w / 2 + 22, 1080 - w / 2 - 22);
  const baseY = clamp(y, TEXT_TOP + 60, 1400);
  let cx = baseX, cy = baseY, best = Infinity;
  for (const dy of [0, -120, 120, -240, 240, -360, 360, -480])
    for (const dx of [0, -55, 55, -110, 110, -165, 165, -220, 220, -275, 275, -330, 330]) {
      const px = clamp(baseX + dx, w / 2 + 22, 1080 - w / 2 - 22);
      const py = clamp(baseY + dy, TEXT_TOP + 60, 1400);
      let overlap = 0;
      for (const [rx, ry, rw, rh] of avoid) {
        const ox = Math.min(px + w / 2, rx + rw + 6) - Math.max(px - w / 2, rx - 6);
        const oy = Math.min(py + 50, ry + rh + 6) - Math.max(py - 52, ry - 6);
        if (ox > 0 && oy > 0) overlap += ox * oy;
      }
      // Penalti ekstra geser ke bawah: lebih baik naik di atas kepala aktor
      // daripada turun mendekati panel subtitle.
      const score = overlap * 6 + Math.hypot(px - baseX, py - baseY) * 1.5
        + Math.max(0, py - baseY) * 2;
      if (score < best) { best = score; cx = px; cy = py; }
    }
  ctx.strokeStyle = 'rgba(20,40,50,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - 52, w, 100, 18);
  ctx.fillStyle = 'rgba(253,250,240,0.96)'; ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = '#173a3a'; ctx.fillText(title, cx, cy - 6);
  ctx.font = '800 31px DejaVuSans, sans-serif'; ctx.fillStyle = accent;
  ctx.fillText(price, cx, cy + 34);
  ctx.restore();
  return [cx - w / 2, cy - 52, w, 100]; // pil berikutnya menghindari pil ini
};
const glow = (ctx: CanvasRenderingContext2D, cam: Cam, p: V3, rM: number, rgba: string) => {
  const [x, y, d] = project(cam, p); if (d < 0.2) return;
  const r = (cam.focal * rM) / d;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
};
// Jam dinding terbaca (jarum), hanya bila seluruh muka jam di dalam frame.
const clockFace = (ctx: CanvasRenderingContext2D, cam: Cam, p: V3, rM: number, hour: number, min: number) => {
  const [x, y, d] = project(cam, p); if (d < 0.2) return;
  const r = (cam.focal * rM) / d;
  if (x - r < 16 || x + r > 1064 || y - r < TEXT_TOP - 30 || y + r > TEXT_BOT) return;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = '#fdfaf0'; ctx.fill();
  ctx.lineWidth = Math.max(3, r * 0.09); ctx.strokeStyle = '#33424e'; ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.sin(a) * r * 0.8, y - Math.cos(a) * r * 0.8);
    ctx.lineTo(x + Math.sin(a) * r * 0.92, y - Math.cos(a) * r * 0.92);
    ctx.lineWidth = Math.max(2, r * (i % 3 ? 0.04 : 0.08)); ctx.stroke();
  }
  const hand = (a: number, len: number, wdt: number, col: string) => {
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(a) * r * len, y - Math.cos(a) * r * len);
    ctx.lineWidth = wdt; ctx.lineCap = 'round'; ctx.strokeStyle = col; ctx.stroke();
  };
  hand(((hour % 12) + min / 60) / 12 * Math.PI * 2, 0.52, Math.max(3, r * 0.1), '#22303e');
  hand(min / 60 * Math.PI * 2, 0.78, Math.max(2, r * 0.07), '#22303e');
  ctx.beginPath(); ctx.arc(x, y, r * 0.09, 0, Math.PI * 2); ctx.fillStyle = '#d64541'; ctx.fill();
  ctx.restore();
};

// ---- Helper mesh bersama: bayangan kontak, kolam cahaya, panel, lantai ----
type RGB = [number, number, number];
// Bentuk lantai alpha (belah ketupat + persegi = oktagon kasar) untuk
// bayangan kontak lembut dan kolam cahaya lampu; urutan painter mesh
// membuat aktor (digambar sesudah mesh) tetap di atas bayangan ini.
const floorBlob = (m: Mesh, x: number, z: number, rx: number, rz: number, col: RGB, alpha: number, y = 0.016) => {
  m.quad([x - rx, y, z], [x, y, z - rz], [x + rx, y, z], [x, y, z + rz], col, 0, alpha);
  m.quad([x - rx * 0.72, y + 0.002, z - rz * 0.72], [x + rx * 0.72, y + 0.002, z - rz * 0.72],
    [x + rx * 0.72, y + 0.002, z + rz * 0.72], [x - rx * 0.72, y + 0.002, z + rz * 0.72], col, 0, alpha * 0.85);
};
const contact = (m: Mesh, x: number, z: number, rx: number, rz: number, a = 0.2) => {
  floorBlob(m, x + rx * 0.16, z + rz * 0.12, rx * 1.12, rz * 1.12, H('#0a1018'), a * 0.4);
  floorBlob(m, x + rx * 0.14, z + rz * 0.1, rx, rz, H('#0a1018'), a * 0.6);
  floorBlob(m, x, z, rx * 0.7, rz * 0.7, H('#060a12'), a * 1.15);
  // Rim pantulan lantai di sisi cahaya (kiri-atas): memisahkan objek dari lantai.
  floorBlob(m, x - rx * 0.55, z - rz * 0.4, rx * 0.5, rz * 0.42, H('#ffe9c4'), a * 0.32, 0.024);
};
const lightPool = (m: Mesh, x: number, z: number, rx: number, rz: number, col: string, a = 0.16) =>
  floorBlob(m, x, z, rx, rz, H(col), a, 0.02);
// Oktahedron murah untuk bohlam/buah/titik nyamuk (8 tri vs 70 poly sphere).
const gem = (m: Mesh, x: number, y: number, z: number, r: number, col: RGB, e = 0, sy = 1) => {
  const T: V3 = [x, y + r * sy, z], B: V3 = [x, y - r * sy, z];
  const P: V3[] = [[x + r, y, z], [x, y, z + r], [x - r, y, z], [x, y, z - r]];
  for (let i = 0; i < 4; i++) {
    m.tri(T, P[i], P[(i + 1) % 4], shade(col, 1.08), e);
    m.tri(B, P[(i + 1) % 4], P[i], shade(col, 0.8), e);
  }
};
// Cakram sumbu-Z (jam dinding, target poster) dan sumbu-X (piringan barbel).
const discZ = (m: Mesh, x: number, y: number, z: number, r: number, col: RGB, e = 0) => {
  const seg = 16;
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
    m.tri([x, y, z], [x + Math.cos(a0) * r, y + Math.sin(a0) * r, z],
      [x + Math.cos(a1) * r, y + Math.sin(a1) * r, z], shade(col, 0.92 + 0.1 * Math.cos(a0 - 0.7)), e);
  }
};
const discX = (m: Mesh, x: number, y: number, z: number, r: number, thick: number, col: RGB, e = 0) => {
  const seg = 15, x0 = x - thick / 2, x1 = x + thick / 2;
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
    const p = (xx: number, a: number): V3 => [xx, y + Math.cos(a) * r, z + Math.sin(a) * r];
    m.quad(p(x0, a0), p(x0, a1), p(x1, a1), p(x1, a0), shade(col, 0.8 + 0.25 * Math.max(0, Math.cos(a0 - 0.7))), e);
    m.tri([x1, y, z], p(x1, a0), p(x1, a1), shade(col, 1.05), e);
    m.tri([x0, y, z], p(x0, a1), p(x0, a0), shade(col, 0.85), e);
  }
};
// Dinding tidak flat: strip vertikal bergantian shade + wainscot + lis + skirting.
const wallPanels = (m: Mesh, z: number, w: number, h: number, base: string, trim: string, wainscot = 1.05) => {
  const n = Math.max(4, Math.round(w / 1.15));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * (w / n);
    m.wall(x, 0, z, w / n + 0.02, h, shade(H(base), i % 2 ? 0.94 : 1.05));
  }
  m.box(0, 0, z + 0.03, w, wainscot, 0.06, shade(H(base), 0.78));           // wainscot
  m.box(0, wainscot, z + 0.05, w, 0.07, 0.09, H(trim));                    // lis tengah
  m.box(0, 0, z + 0.04, w, 0.14, 0.08, shade(H(trim), 0.8));               // skirting
  m.box(0, h - 0.32, z + 0.04, w, 0.1, 0.08, shade(H(trim), 0.9));         // lis atas
  for (let i = 1; i < n; i++) // pilaster tipis antar panel (ritme + bayangan tepi)
    m.box(-w / 2 + i * (w / n), wainscot + 0.07, z + 0.035, 0.055, h - wainscot - 0.45, 0.05, shade(H(base), 0.82));
  // AO lembut di kaki dinding + pita cahaya miring dari lis (dinding tak flat).
  m.quad([-w / 2, 0, z + 0.09], [w / 2, 0, z + 0.09], [w / 2, 0.55, z + 0.09], [-w / 2, 0.55, z + 0.09], H('#0a1018'), 0, 0.16);
  m.quad([-w / 2, wainscot + 0.07, z + 0.09], [w / 2, wainscot + 0.07, z + 0.09],
    [w / 2, wainscot + 0.5, z + 0.09], [-w / 2, wainscot + 0.5, z + 0.09], H('#ffffff'), 0, 0.07);
};
// Lantai papan: strip memanjang bergantian warna + celah gelap antar papan.
const plankFloor = (m: Mesh, zc: number, w: number, d: number, cols: [string, string], gap = '#000000') => {
  const n = Math.round(w / 0.62);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * (w / n);
    m.plane(x, 0, zc, w / n + 0.02, d, shade(H(cols[i % 2]), 0.94 + rnd(i * 7) * 0.12));
    if (gap !== '#000000') m.plane(x + w / n / 2, 0.008, zc, 0.025, d, H(gap));
    m.plane(x, 0.009, zc - d / 2 + ((i * 1.37) % d), w / n, 0.03, shade(H(cols[i % 2]), 0.72)); // sambungan papan
    // Serat kayu memanjang (gelap + terang) & simpul: lantai terbaca material.
    for (let gI = 0; gI < 2; gI++) {
      const gx = x + (rnd(i * 13 + gI * 7) - 0.5) * (w / n) * 0.62;
      const gz = zc - d / 2 + rnd(i * 17 + gI * 3) * d * 0.55;
      m.plane(gx, 0.011, gz + d * 0.2, 0.022, d * (0.32 + rnd(i + gI) * 0.2), shade(H(cols[i % 2]), gI ? 1.22 : 0.7));
    }
    if (rnd(i * 23) > 0.55) m.plane(x + (rnd(i * 29) - 0.5) * 0.3, 0.012, zc - d / 2 + rnd(i * 31) * d, 0.09, 0.13, shade(H(cols[i % 2]), 0.62));
  }
};
// Karpet bermotif penuh: bidang, bingkai ganda, deret belah ketupat tepi,
// medalion tengah berlapis, rumbai ujung. Mengisi lantai foreground bermakna.
const rugPattern = (m: Mesh, x: number, z: number, w: number, d: number,
  base: string, inner: string, accent: string) => {
  m.plane(x, 0.013, z, w, d, H(base));
  m.plane(x, 0.019, z, w - 0.22, d - 0.22, H(accent));
  m.plane(x, 0.025, z, w - 0.42, d - 0.42, H(inner));
  const dia = (cx: number, cz: number, r: number, col: string, y = 0.031) =>
    m.quad([cx - r, y, cz], [cx, y, cz - r * 0.72], [cx + r, y, cz], [cx, y, cz + r * 0.72], H(col), 0, 0.92);
  const nx = Math.max(3, Math.floor(w / 0.52)), nz = Math.max(3, Math.floor(d / 0.52));
  for (let i = 0; i < nx; i++) {
    const cx = x - w / 2 + 0.32 + i * ((w - 0.64) / Math.max(1, nx - 1));
    dia(cx, z - d / 2 + 0.31, 0.11, accent); dia(cx, z + d / 2 - 0.31, 0.11, accent);
  }
  for (let i = 1; i < nz - 1; i++) {
    const cz = z - d / 2 + 0.32 + i * ((d - 0.64) / Math.max(1, nz - 1));
    dia(x - w / 2 + 0.31, cz, 0.11, accent); dia(x + w / 2 - 0.31, cz, 0.11, accent);
  }
  dia(x, z, Math.min(w, d) * 0.3, accent, 0.03);
  dia(x, z, Math.min(w, d) * 0.21, base, 0.033);
  dia(x, z, Math.min(w, d) * 0.12, accent, 0.036);
  for (const qx of [-0.3, 0.3]) for (const qz of [-0.3, 0.3])
    dia(x + qx * w, z + qz * d, 0.13, accent);
  for (let i = 0; i < Math.floor(w / 0.16); i++) // rumbai ujung depan
    m.plane(x - w / 2 + 0.1 + i * 0.16, 0.012, z + d / 2 + 0.09, 0.05, 0.18, shade(H(accent), 0.85));
};
// Lantai ubin kecil + nat + kilau refleksi memanjang ke kamera.
const tileFloor = (m: Mesh, zc: number, w: number, d: number, cols: [string, string], tile = 0.55) => {
  m.plane(0, -0.012, zc, w, d, shade(H(cols[1]), 0.78)); // nat dasar
  const nx = Math.round(w / tile), nz = Math.round(d / tile);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = -w / 2 + (i + 0.5) * (w / nx), z = zc - d / 2 + (j + 0.5) * (d / nz);
    m.plane(x, 0.004, z, w / nx - 0.035, d / nz - 0.035,
      shade(H(cols[(i + j) % 2]), 0.95 + rnd(i * 7 + j * 13) * 0.09));
  }
  for (let i = 0; i < 6; i++) // streak refleksi lampu/jendela di ubin licin
    m.quad([-2.6 + i * 1.05, 0.014, zc - d * 0.34], [-2.28 + i * 1.05, 0.014, zc - d * 0.34],
      [-1.9 + i * 1.05, 0.014, zc + d * 0.42], [-2.45 + i * 1.05, 0.014, zc + d * 0.42], H('#ffffff'), 0, 0.13);
};
// Siluet foreground tepi frame (parallax/bokeh): daun + orbs lembut HANYA di
// tepi kiri/kanan & sudut bawah, di bawah zona HUD (y>=470) dan menjauhi
// panel subtitle tengah; tidak menutupi aksi/teks dunia.
const fgEdges = (ctx: CanvasRenderingContext2D, col: string, seed = 0, leaves = true) => {
  ctx.save();
  for (let i = 0; i < 9; i++) { // bokeh lembut tepi
    const side = i % 2 ? 1 : -1;
    const x = side < 0 ? 18 + rnd(seed + i * 7) * 85 : 1062 - rnd(seed + i * 7) * 85;
    const y = 520 + rnd(seed + i * 11) * 1080, r = 26 + rnd(seed + i * 13) * 62;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  if (leaves) for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
    const bx = side < 0 ? -26 : 1106, by = 560 + i * 205 + rnd(seed + i * 3 + side) * 70;
    const sway = Math.sin(seed + i * 1.7) * 14;
    ctx.save(); ctx.translate(bx, by); ctx.rotate(side * (0.65 + (i % 3) * 0.24));
    ctx.beginPath(); ctx.ellipse(side * 58, sway * 0.2, 86, 27, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(16,30,26,0.34)'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(side * 44, sway * 0.2 - 9, 58, 17, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(28,48,38,0.3)'; ctx.fill();
    ctx.restore();
  }
  ctx.restore();
};
// Poster berbingkai dengan motif sederhana (matahari/bola/garis).
const poster = (m: Mesh, x: number, y: number, z: number, w: number, h: number, bg: string, accent: string, motif = 0) => {
  m.box(x, y, z, w + 0.09, h + 0.09, 0.05, H('#4a3828'));
  m.box(x, y + 0.045, z + 0.03, w, h, 0.04, H(bg), 0, 0.08);
  if (motif === 0) {
    m.sphere(x, y + h * 0.66, z + 0.07, w * 0.24, H(accent), 0.3, 1);
    m.box(x, y + h * 0.16, z + 0.06, w * 0.72, 0.07, 0.03, shade(H(accent), 0.8));
    m.box(x, y + h * 0.3, z + 0.06, w * 0.52, 0.07, 0.03, shade(H(accent), 0.65));
  } else if (motif === 1) { // siluet barbel
    m.box(x, y + h * 0.52, z + 0.06, w * 0.78, 0.08, 0.03, H(accent));
    for (const s of [-1, 1]) {
      m.box(x + s * w * 0.34, y + h * 0.38, z + 0.06, 0.11, h * 0.36, 0.03, H(accent));
      m.box(x + s * w * 0.45, y + h * 0.44, z + 0.06, 0.09, h * 0.24, 0.03, shade(H(accent), 0.8));
    }
    m.box(x, y + h * 0.16, z + 0.06, w * 0.6, 0.07, 0.03, shade(H(accent), 0.7));
  } else { // lingkaran target / tanda silang diet
    discZ(m, x, y + h * 0.68, z + 0.07, w * 0.26, H(accent), 0.15);
    discZ(m, x, y + h * 0.68, z + 0.09, w * 0.15, H(bg), 0.1);
    discZ(m, x, y + h * 0.68, z + 0.11, w * 0.07, H(accent), 0.2);
    m.box(x, y + h * 0.14, z + 0.06, w * 0.66, 0.07, 0.03, shade(H(accent), 0.75));
  }
};
// Tanaman pot: batang + 3 gumpalan daun bergoyang halus.
const plant = (m: Mesh, x: number, z: number, s: number, t: number, seed: number, pot = '#b4653f') => {
  contact(m, x, z, 0.34 * s, 0.34 * s, 0.22);
  m.cyl(x, 0, z, 0.3 * s, 0.5 * s, H(pot), 11, 0, 0.36 * s);
  m.cyl(x, 0.46 * s, z, 0.34 * s, 0.09 * s, shade(H(pot), 0.82), 11);
  m.cyl(x, 0.5 * s, z, 0.045 * s, 0.75 * s, H('#5d4632'), 6);
  const sway = Math.sin(t * 1.1 + seed) * 0.04 * s;
  m.sphere(x + sway, 1.55 * s, z, 0.52 * s, H('#3e7d46'), 0, 1.1);
  m.sphere(x - 0.36 * s + sway, 1.24 * s, z + 0.12 * s, 0.38 * s, H('#4c8f52'));
  m.sphere(x + 0.38 * s + sway, 1.3 * s, z - 0.1 * s, 0.4 * s, H('#356e3e'));
};
// Kursi sederhana (dudukan, sandaran, 4 kaki) menghadap +z.
const chair = (m: Mesh, x: number, z: number, col: string, ry = 0) => {
  contact(m, x, z, 0.34, 0.34, 0.18);
  m.box(x, 0.44, z, 0.52, 0.09, 0.5, H(col), ry);
  const bx = x - Math.sin(ry) * 0.24, bz = z - Math.cos(ry) * 0.24;
  m.box(bx, 0.53, bz, 0.52, 0.55, 0.08, shade(H(col), 0.9), ry);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const lx = x + sx * 0.21 * Math.cos(ry) + sz * 0.2 * Math.sin(ry);
    const lz = z - sx * 0.21 * Math.sin(ry) + sz * 0.2 * Math.cos(ry);
    m.box(lx, 0, lz, 0.055, 0.44, 0.055, H('#33424e'));
  }
};
const tree = (m: Mesh, x: number, z: number, s: number, t: number, seed: number) => {
  contact(m, x, z, 0.85 * s, 0.7 * s, 0.24);
  m.cyl(x, 0, z, 0.15 * s, 1.75 * s, H('#6b4a33'), 8, 0, 0.1 * s);
  m.cyl(x + 0.28 * s, 1.25 * s, z, 0.07 * s, 0.85 * s, H('#6b4a33'), 6, 0, 0.045 * s);
  m.cyl(x - 0.3 * s, 1.4 * s, z + 0.08 * s, 0.06 * s, 0.75 * s, H('#5d4030'), 6, 0, 0.04 * s);
  const sway = Math.sin(t * 0.9 + seed) * 0.05 * s;
  m.sphere(x + sway, 2.62 * s, z, 1.08 * s, H('#3e7d46'), 0, 1.12);
  m.sphere(x - 0.66 * s + sway, 2.08 * s, z + 0.22 * s, 0.74 * s, H('#4c8f52'));
  m.sphere(x + 0.7 * s + sway, 2.24 * s, z - 0.16 * s, 0.8 * s, H('#356e3e'));
  for (let i = 0; i < 5; i++) // buah/aksen daun terang
    gem(m, x + (rnd(seed * 13 + i * 7) - 0.5) * 1.7 * s + sway, (2 + rnd(seed + i * 3) * 1.1) * s,
      z + 0.75 * s, 0.07 * s, H(i % 2 ? '#e86a5a' : '#a8d98a'), 0.25);
};
// Gedung kota senja: badan bertingkat, atap, tangki air/antena, jendela menyala
// bervariasi (hangat/dingin, sebagian gelap), etalase + awning di dasar.
const building = (m: Mesh, x: number, z: number, w: number, h: number, col: string, seed: number, detail = true) => {
  m.box(x, 0, z, w, h, w * 0.82, H(col));
  m.box(x, h, z, w * 1.06, 0.22, w * 0.88, shade(H(col), 0.72));                 // parapet atap
  if (rnd(seed * 3) > 0.45) m.cyl(x + w * 0.24, h + 0.2, z, 0.42, 0.85, H('#7d6a58'), 10); // tangki air
  if (rnd(seed * 5) > 0.4) {
    m.cyl(x - w * 0.3, h + 0.2, z, 0.035, 1.7, H('#3a3f4a'), 5);
    gem(m, x - w * 0.3, h + 1.95, z, 0.09, H('#ff5a4e'), 0.95);                  // lampu antena
  }
  const cols = Math.max(2, Math.floor(w / 0.66)), rows = Math.floor((h - 1.5) / 0.88);
  for (let r = 0; r < rows; r += detail ? 1 : 2) for (let c = 0; c < cols; c += detail ? 1 : 2) {
    const q = rnd(seed * 91 + r * 13 + c * 7);
    if (q < 0.34) { // sebagian jendela gelap digambar agar fasad tidak bolong
      if (q > 0.17) m.box(x - w / 2 + 0.42 + c * 0.66, 1.55 + r * 0.88, z + w * 0.41 + 0.02, 0.36, 0.5, 0.04, shade(H(col), 0.55));
      continue;
    }
    const warm = q > 0.52;
    m.box(x - w / 2 + 0.42 + c * 0.66, 1.55 + r * 0.88, z + w * 0.41 + 0.02, 0.36, 0.5, 0.04,
      H(warm ? '#ffd98a' : '#bfe0f2'), 0, warm ? 0.85 : 0.55);
  }
  if (!detail) return;
  // Etalase lantai dasar + awning bergaris.
  m.box(x, 0.12, z + w * 0.41 + 0.03, w * 0.78, 1.15, 0.06, H('#ffe3ae'), 0, 0.5);
  for (let i = 0; i < 5; i++)
    m.box(x - w * 0.4 + i * w * 0.2, 1.3, z + w * 0.47, w * 0.2, 0.09, 0.55, H(i % 2 ? '#e8e2d4' : '#c95a4a'));
};

// ---------------- 1 HOOK: macro nyamuk di kulit + Adam kaget ----------------
const hook: SceneDef = {
  sky: [[0, '#141c33'], [0.55, '#26355c'], [1, '#4a3a55']],
  light: {dir: [0.5, 0.8, 0.6], amb: 0.46, fog: H('#26355c'), fogNear: 9, fogFar: 26},
  build: (t) => {
    const m = new Mesh();
    plankFloor(m, -0.6, 16, 13, ['#64486b', '#553e5e'], '#382a44');
    wallPanels(m, -4.2, 15, 6.6, '#3d4a7d', '#d8c9a8', 1.0);
    // Jendela malam kiri: kusen, palang, bulan, tirai separuh.
    m.wall(-2.35, 1.35, -4.16, 1.9, 2.5, H('#14244c'), 0.3);
    m.sphere(-1.85, 3.42, -4.1, 0.27, H('#f8edd2'), 0.95);
    m.sphere(-1.98, 3.5, -4.06, 0.2, H('#14244c'), 0.2); // sabit
    for (let i = 0; i < 14; i++)
      gem(m, -3.15 + rnd(i * 3) * 1.7, 1.6 + rnd(i * 7) * 2.1, -4.12, 0.028, H('#eef4ff'), 0.9);
    m.box(-3.34, 1.3, -4.1, 0.13, 2.62, 0.15, H('#d8c9a8')).box(-1.36, 1.3, -4.1, 0.13, 2.62, 0.15, H('#d8c9a8'));
    m.box(-2.35, 3.86, -4.1, 2.1, 0.13, 0.15, H('#d8c9a8')).box(-2.35, 1.24, -4.08, 2.16, 0.12, 0.22, H('#c9b48d'));
    m.box(-2.35, 1.35, -4.12, 0.07, 2.5, 0.09, H('#d8c9a8')).box(-2.35, 2.56, -4.12, 1.9, 0.07, 0.09, H('#d8c9a8'));
    for (let i = 0; i < 4; i++)
      m.box(-3.52 - i * 0.02, 1.05, -3.95 + Math.sin(t * 1.6 + i) * 0.04, 0.16, 3.05 - i * 0.14, 0.09, H(i % 2 ? '#7d4a63' : '#8f5872'));
    m.box(-2.35, 3.98, -3.95, 2.5, 0.06, 0.06, H('#c9a86a')); // rel gorden
    // Ranjang kiri-depan: rangka, kasur, selimut bergaris, dua bantal, sandaran.
    contact(m, -2.15, -1.55, 1.35, 1.5, 0.3);
    m.box(-2.15, 0.08, -1.55, 1.75, 0.34, 2.6, H('#5d4632'));
    m.box(-2.15, 0.42, -1.55, 1.68, 0.24, 2.52, H('#e8e2d4'));
    m.box(-2.15, 0.6, -1.08, 1.72, 0.17, 1.72, H('#4f7fa8'));
    for (let i = 0; i < 4; i++) m.box(-2.15, 0.78, -1.72 + i * 0.44, 1.72, 0.035, 0.16, H(i % 2 ? '#6d9cc4' : '#3f6d96'));
    m.box(-2.52, 0.68, -2.5, 0.62, 0.18, 0.5, H('#fbf7ec')).box(-1.82, 0.68, -2.5, 0.62, 0.18, 0.5, H('#f3ead8'));
    m.box(-2.15, 0, -2.92, 1.85, 1.35, 0.14, H('#4a3828'));
    for (let i = 0; i < 5; i++) m.box(-2.78 + i * 0.32, 0.72, -2.9, 0.09, 0.58, 0.06, H('#6d5138'));
    // Meja nakas + lampu hangat + jam weker + botol semprot anti-nyamuk + buku.
    contact(m, -0.72, -2.85, 0.55, 0.5, 0.26);
    m.box(-0.72, 0, -2.85, 0.85, 0.62, 0.62, H('#6d5138'));
    m.box(-0.72, 0.34, -2.52, 0.68, 0.2, 0.04, H('#5d4632')); // laci
    gem(m, -0.72, 0.44, -2.48, 0.035, H('#e8b34b'), 0.4);
    m.cyl(-0.95, 0.62, -2.95, 0.16, 0.05, H('#2c2c38'), 10);
    m.cyl(-0.95, 0.67, -2.95, 0.04, 0.42, H('#2c2c38'), 6)
      .cone(-0.95, 1.06, -2.95, 0.3, 0.4, H('#ffc06a'), 11, 0.85);
    lightPool(m, -0.85, -2.45, 1.15, 1.0, '#ffb45e', 0.2);
    m.box(-0.42, 0.62, -2.78, 0.3, 0.2, 0.12, H('#22303e')); // jam weker digital
    m.box(-0.42, 0.68, -2.71, 0.24, 0.1, 0.02, H('#7fd4e8'), 0, 0.8);
    m.cyl(-0.55, 0.62, -3.08, 0.07, 0.3, H('#e86a5a'), 9);   // botol semprot
    m.box(-0.55, 0.92, -3.08, 0.16, 0.07, 0.07, H('#33424e'));
    m.box(-0.98, 0.62, -2.62, 0.34, 0.06, 0.26, H('#7d4a63'));
    m.box(-0.96, 0.68, -2.62, 0.3, 0.055, 0.23, H('#4f7fa8'));
    // Lemari pakaian kanan: dua pintu, gagang, kotak di atas.
    contact(m, 2.55, -3.35, 1.0, 0.62, 0.28);
    m.box(2.55, 0, -3.45, 1.75, 2.85, 0.72, H('#4d3d5c'));
    m.box(2.13, 0.14, -3.07, 0.78, 2.55, 0.05, H('#5a4870')).box(2.97, 0.14, -3.07, 0.78, 2.55, 0.05, H('#54436a'));
    m.cyl(2.44, 1.25, -3.02, 0.028, 0.34, H('#e8b34b'), 6).cyl(2.66, 1.25, -3.02, 0.028, 0.34, H('#e8b34b'), 6);
    m.box(2.2, 2.85, -3.45, 0.8, 0.42, 0.6, H('#8a5a38')).box(3.05, 2.85, -3.45, 0.62, 0.34, 0.55, H('#6d8b66'));
    poster(m, 0.95, 2.15, -4.14, 0.92, 1.25, '#e9dcc0', '#e8a34c', 0);
    poster(m, -0.35, 2.5, -4.14, 0.66, 0.86, '#dfe9f2', '#4f7fa8', 2);
    // Karpet bermotif besar menjulur ke foreground + kolam cahaya lampu/bulan
    // menyilang di atasnya: bidang lantai tengah tidak lagi kosong gelap.
    rugPattern(m, 0.45, -0.15, 4.5, 4.1, '#6d4a63', '#7d5872', '#e8b34b');
    lightPool(m, 0.2, 0.55, 1.9, 1.7, '#ffb45e', 0.15);
    m.quad([-2.9, 0.04, -3.4], [-1.4, 0.04, -3.4], [0.1, 0.04, 0.9], [-1.7, 0.04, 0.9], H('#a9c6f2'), 0, 0.14);
    // Properti lantai foreground: toples kaca penangkap nyamuk, buku terbuka,
    // bantal jatuh, kabel charger melengkung (segmen kotak kecil).
    contact(m, 1.95, 0.85, 0.42, 0.42, 0.26);
    m.cyl(1.95, 0, 0.85, 0.27, 0.62, H('#bfe2ee'), 13, 0.22);
    m.cyl(1.95, 0.62, 0.85, 0.29, 0.09, H('#e8b34b'), 13, 0.35);
    gem(m, 1.88, 0.34, 0.98, 0.055, H('#3a2e24')); gem(m, 2.04, 0.46, 0.8, 0.045, H('#3a2e24'));
    m.box(1.35, 0.03, 1.35, 0.62, 0.05, 0.44, H('#fdf6e3'), 0.5);
    m.box(1.35, 0.06, 1.35, 0.05, 0.03, 0.4, H('#c9b48d'), 0.5);
    m.box(-0.15, 0.02, 1.15, 0.72, 0.2, 0.55, H('#8f5872'), -0.35);
    for (let i = 0; i < 9; i++)
      m.box(-0.9 + i * 0.24, 0.035, 1.62 + Math.sin(i * 1.15) * 0.17, 0.26, 0.035, 0.06, H('#2c2c38'), Math.cos(i * 1.15) * 0.7);
    for (const s of [-1, 1]) {
      m.box(-1.05 + s * 0.17, 0.02, -0.28, 0.15, 0.05, 0.36, H('#e8a34c'), s * 0.18);
      m.box(-1.05 + s * 0.17, 0.07, -0.36, 0.15, 0.05, 0.1, H('#c97e2e'), s * 0.18);
    }
    plant(m, 3.65, -2.1, 0.85, t, 3);
    // Gundukan kulit macro foreground kiri-bawah (lengan/perut close-up).
    m.sphere(-1.25, -1.15, 2.1, 1.65, H('#f2bd94'), 0, 0.78);
    m.sphere(-0.55, -1.5, 2.5, 1.25, H('#eeb088'), 0, 0.72);
    m.sphere(-1.7, -1.35, 2.45, 1.05, H('#f6c79e'), 0, 0.7);
    return m;
  },
  actors: (_t, _u, id) => [{character: 'Adam', point: id === 'hook-adam' ? [0.15, 0, -0.35] : [0.78, 0, -0.55], heightM: 1.7,
    expression: 'surprised', action: id === 'hook-adam' ? 'slap' : 'reveal'}],
  heroes: (t, _u, id) => id === 'hook-adam'
    ? [{pos: [-1.08 + Math.sin(t * 1.7) * 0.15, 1.58 + Math.cos(t * 2.3) * 0.1, 1.85], lenM: 0.44, heading: 0.5, belly: 0.22, proboscis: 0.15, legSpread: 0.25, seed: 3}]
    : [{pos: [0.02, 0.7, 2.3], lenM: 0.54, heading: 0.38, belly: 0.16 + 0.26 * ease(_u), proboscis: 0.92, legSpread: 1, seed: 1}],
  fg: (ctx, cam, t, _u, id) => {
    glow(ctx, cam, [-0.95, 1.3, -2.95], 1.6, 'rgba(255,180,94,0.34)');
    glow(ctx, cam, [-2.35, 2.7, -4.0], 2.0, 'rgba(150,185,255,0.16)');
    signText(ctx, cam, [-0.42, 0.73, -2.68], ['23:47'], 30, 120, '#aee6f5');
    fgEdges(ctx, 'rgba(255,192,106,0.13)', 5); // daun/bokeh tepi: parallax macro
    if (id === 'hook-macro') { // pori + rambut halus di kulit macro
      const [cx, cy, d] = project(cam, [-0.95, 0.32, 2.4]);
      const R = (cam.focal * 1.35) / d;
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy + R * 0.35, R, 0, Math.PI * 2); ctx.clip();
      for (let i = 0; i < 130; i++) {
        const a = rnd(i * 3) * Math.PI * 2, r = Math.sqrt(rnd(i * 7)) * R;
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r, cy + R * 0.35 + Math.sin(a) * r * 0.72, 2 + rnd(i) * 4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(196,130,92,0.35)'; ctx.fill();
      }
      ctx.strokeStyle = 'rgba(90,58,40,0.5)'; ctx.lineWidth = 2;
      for (let i = 0; i < 26; i++) {
        const x = cx + (rnd(i * 11) - 0.5) * R * 1.7, y = cy + R * 0.35 + (rnd(i * 13) - 0.5) * R;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 14, y - 26, x + 30 + Math.sin(t + i) * 4, y - 44); ctx.stroke();
      }
      ctx.restore();
    }
  },
};

// ---------------- 2 KAMAR TIDUR MALAM ----------------
const bedroom: SceneDef = {
  sky: [[0, '#101830'], [1, '#2a3358']],
  light: {dir: [0.6, 0.7, 0.5], amb: 0.44, fog: H('#1c2748'), fogNear: 10, fogFar: 30},
  build: (t, u, shotId) => {
    const m = new Mesh();
    plankFloor(m, -0.4, 15, 13, ['#6b5173', '#5d4566'], '#40304c');
    wallPanels(m, -3.65, 14, 6.2, '#46538a', '#d8c9a8', 0.95);
    // Dinding samping kiri (kedalaman ruang) dengan panel.
    for (let i = 0; i < 5; i++)
      m.box(-3.55, 0, -3.2 + i * 1.45, 0.1, 6.2, 1.42, shade(H('#3b4780'), i % 2 ? 0.92 : 1.04));
    m.box(-3.48, 0, 0.2, 0.08, 0.95, 7.4, H('#323d6e'));
    // Jendela: kaca malam, bulan, kusen, daun terbuka berputar, ambang + pot kecil.
    m.wall(0.55, 1.05, -3.6, 2.05, 2.32, H('#16264f'), 0.28);
    m.sphere(1.12, 2.95, -3.52, 0.27, H('#f8edd2'), 0.95);
    m.sphere(1.0, 3.03, -3.48, 0.2, H('#16264f'), 0.2);
    const open = shotId === 'kamar-wide' ? ease(clamp(u * 1.4)) : 1; // jendela tetap terbuka antar-shot
    m.box(-0.52, 1.0, -3.52, 0.14, 2.44, 0.16, H('#d8c9a8')).box(1.62, 1.0, -3.52, 0.14, 2.44, 0.16, H('#d8c9a8'));
    m.box(0.55, 3.4, -3.52, 2.28, 0.14, 0.16, H('#d8c9a8')).box(0.55, 0.96, -3.5, 2.34, 0.13, 0.26, H('#c9b48d'));
    m.box(0.55, 1.05, -3.54, 0.08, 2.32, 0.1, H('#d8c9a8')).box(0.55, 2.2, -3.54, 2.05, 0.08, 0.1, H('#d8c9a8'));
    const ang = open * 1.85;
    m.box(-0.48 + Math.sin(ang) * 0.48, 1.1, -3.48 + Math.cos(ang) * 0.48 - 0.48, 0.96, 2.2, 0.05, H('#9fc4d8'), ang, 0.14);
    m.box(1.58 - Math.sin(ang) * 0.48, 1.1, -3.48 + Math.cos(ang) * 0.48 - 0.48, 0.96, 2.2, 0.05, H('#a9cbdd'), -ang, 0.14);
    plant(m, 1.38, -3.38, 0.34, t, 7, '#7d9b76');
    // Rel + gorden bergoyang angin malam, terikat di tengah.
    m.box(0.55, 3.58, -3.34, 3.1, 0.06, 0.06, H('#c9a86a'));
    gem(m, -1.02, 3.6, -3.34, 0.09, H('#e8b34b'), 0.4); gem(m, 2.12, 3.6, -3.34, 0.09, H('#e8b34b'), 0.4);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++)
      m.box(0.55 + s * (1.22 + i * 0.1), 0.72, -3.3 + Math.sin(t * 1.1 + i + s) * 0.022,
        0.15, 2.88 - i * 0.1, 0.09, H(i % 2 ? '#7d4a63' : '#8f5872'));
    for (const s of [-1, 1]) m.box(0.55 + s * 1.32, 1.62, -3.26, 0.42, 0.1, 0.12, H('#e8b34b')); // ikat gorden
    // Kolam cahaya bulan miring dari jendela ke lantai.
    m.quad([-0.35, 0.022, -3.3], [1.45, 0.022, -3.3], [2.05, 0.022, -0.55], [0.05, 0.022, -0.55], H('#a9c6f2'), 0, 0.17);
    m.quad([0.05, 0.026, -3.25], [1.1, 0.026, -3.25], [1.55, 0.026, -0.85], [0.42, 0.026, -0.85], H('#c4d9f7'), 0, 0.13);
    // Ranjang kiri: rangka, kasur, selimut bergaris terlipat, dua bantal, sandaran berjeruji.
    contact(m, -1.78, -1.78, 1.05, 1.55, 0.32);
    m.box(-1.78, 0.07, -1.78, 1.42, 0.36, 2.5, H('#5d4632'));
    m.box(-1.78, 0.43, -1.78, 1.36, 0.24, 2.42, H('#e8e2d4'));
    m.box(-1.78, 0.62, -1.28, 1.4, 0.18, 1.62, H('#4f7fa8'));
    for (let i = 0; i < 4; i++) m.box(-1.78, 0.81, -1.86 + i * 0.42, 1.4, 0.035, 0.15, H(i % 2 ? '#6d9cc4' : '#3f6d96'));
    m.box(-1.78, 0.8, -2.06, 1.4, 0.09, 0.34, H('#e9dcc0')); // lipatan selimut
    m.box(-2.08, 0.7, -2.62, 0.56, 0.19, 0.48, H('#fbf7ec')).box(-1.5, 0.7, -2.62, 0.56, 0.19, 0.48, H('#f3ead8'));
    m.box(-1.78, 0, -3.08, 1.52, 1.42, 0.14, H('#4a3828'));
    for (let i = 0; i < 5; i++) m.box(-2.32 + i * 0.27, 0.78, -3.06, 0.08, 0.6, 0.06, H('#6d5138'));
    // Meja nakas di antara ranjang dan jendela: lampu, weker, semprotan, gelas, buku.
    contact(m, -0.78, -2.95, 0.52, 0.48, 0.28);
    m.box(-0.78, 0, -2.95, 0.8, 0.64, 0.6, H('#6d5138'));
    m.box(-0.78, 0.36, -2.64, 0.64, 0.2, 0.04, H('#5d4632'));
    gem(m, -0.78, 0.46, -2.6, 0.035, H('#e8b34b'), 0.4);
    m.cyl(-0.98, 0.64, -3.05, 0.15, 0.05, H('#2c2c38'), 10);
    m.cyl(-0.98, 0.69, -3.05, 0.04, 0.44, H('#2c2c38'), 6)
      .cone(-0.98, 1.1, -3.05, 0.3, 0.42, H('#ffc06a'), 11, 0.85);
    lightPool(m, -0.85, -2.5, 1.1, 0.95, '#ffb45e', 0.2);
    m.box(-0.5, 0.64, -2.82, 0.3, 0.2, 0.12, H('#22303e'));
    m.box(-0.5, 0.7, -2.75, 0.24, 0.1, 0.02, H('#7fd4e8'), 0, 0.8);
    m.cyl(-0.62, 0.64, -3.14, 0.07, 0.3, H('#e86a5a'), 9);
    m.box(-0.62, 0.94, -3.14, 0.16, 0.07, 0.07, H('#33424e'));
    m.cyl(-0.42, 0.64, -3.12, 0.06, 0.16, H('#bfe2ee'), 9, 0.2); // gelas air
    m.box(-1.0, 0.64, -2.7, 0.32, 0.06, 0.24, H('#7d4a63'));
    // Lemari kanan + poster + jam dinding + rak buku kecil.
    contact(m, 2.42, -3.25, 0.85, 0.55, 0.28);
    m.box(2.42, 0, -3.35, 1.42, 2.8, 0.66, H('#4d3d5c'));
    m.box(2.08, 0.14, -3.0, 0.64, 2.5, 0.05, H('#5a4870')).box(2.76, 0.14, -3.0, 0.64, 2.5, 0.05, H('#54436a'));
    m.cyl(2.34, 1.22, -2.96, 0.028, 0.34, H('#e8b34b'), 6).cyl(2.5, 1.22, -2.96, 0.028, 0.34, H('#e8b34b'), 6);
    m.box(2.42, 2.8, -3.35, 0.9, 0.4, 0.55, H('#8a5a38'));
    poster(m, -2.35, 2.3, -3.6, 0.78, 1.02, '#e9dcc0', '#e8a34c', 0);
    discZ(m, -1.25, 2.78, -3.58, 0.36, H('#33424e')); // badan jam (muka di fg)
    m.box(1.95, 1.72, -3.58, 0.95, 0.07, 0.24, H('#6d5138')); // rak dinding
    const bookCols = ['#c95a4a', '#4f7fa8', '#6d9c5f', '#e8a34c', '#7d4a63', '#5aa79b'];
    for (let i = 0; i < 6; i++)
      m.box(1.62 + i * 0.13, 1.79, -3.58, 0.1, 0.34 + (i % 3) * 0.05, 0.18, H(bookCols[i]));
    plant(m, 2.32, -3.58, 0.3, t, 9);
    // Karpet berlapis bermotif tepi + sandal + bantal lantai + keranjang cucian.
    rugPattern(m, 0.35, -0.15, 4.4, 4.0, '#6d4a63', '#7d5872', '#e8b34b');
    lightPool(m, 0.55, 0.75, 1.8, 1.6, '#a9c6f2', 0.14);
    // Foreground bermakna: toples + jaring kupu-kupu bersandar, buku & mug.
    contact(m, 2.15, 0.95, 0.4, 0.4, 0.24);
    m.cyl(2.15, 0, 0.95, 0.25, 0.58, H('#bfe2ee'), 13, 0.22);
    m.cyl(2.15, 0.58, 0.95, 0.27, 0.08, H('#5aa79b'), 13, 0.3);
    m.box(-1.65, 0.03, 1.05, 0.6, 0.05, 0.44, H('#4f7fa8'), -0.4);
    m.cyl(-1.15, 0, 1.25, 0.11, 0.2, H('#e86a5a'), 10);
    for (const s of [-1, 1]) {
      m.box(-0.85 + s * 0.17, 0.02, -0.15, 0.15, 0.05, 0.36, H('#e8a34c'), s * 0.2);
      m.box(-0.85 + s * 0.17, 0.07, -0.23, 0.15, 0.05, 0.1, H('#c97e2e'), s * 0.2);
    }
    m.box(1.85, 0.02, -1.15, 0.62, 0.2, 0.62, H('#8f5872'), 0.4); // bantal lantai
    contact(m, 2.55, -1.7, 0.45, 0.45, 0.22);
    m.cyl(2.55, 0, -1.7, 0.36, 0.62, H('#7d9b76'), 11, 0, 0.42);
    m.sphere(2.45, 0.66, -1.72, 0.26, H('#dfe9f2'), 0, 0.75);
    m.sphere(2.68, 0.62, -1.6, 0.22, H('#e8a8c8'), 0, 0.75);
    // Lampu gantung plafon (redup) + pool cahaya di tengah ruang.
    m.cyl(0.3, 3.85, -1.6, 0.025, 0.75, H('#2c2c38'), 6);
    m.cone(0.3, 3.42, -1.6, 0.42, 0.45, H('#8f5872'), 12, 0.35);
    gem(m, 0.3, 3.44, -1.6, 0.11, H('#ffd98a'), 0.9);
    lightPool(m, 0.3, -1.4, 1.7, 1.5, '#ffd98a', 0.1);
    return m;
  },
  actors: (_t, _u, id) => id === 'kamar-window'
    ? [{character: 'Adam', point: [0.72, 0, 0.72], heightM: 1.7, expression: 'neutral', action: 'window', view: 'back'}]
    : [{character: 'Adam', point: [0.35, 0, -1.7], heightM: 1.7, expression: 'worried', action: 'window'}],
  // Kawanan masuk jendela, tetap di atas kepala Adam (tidak menutupi wajah).
  swarm: (_t, u, id) => ({center: id === 'kamar-wide' ? [0.15, 2.7 - u * 0.3, -3.0 + u * 1.05] : [0.15, 2.4 - u * 0.15, -1.95 + u * 0.4], count: 17, radius: 0.85, lenM: 0.12, belly: 0.15, attract: 0.2}),
  fg: (ctx, cam, t, _u, id) => {
    glow(ctx, cam, [-0.98, 1.34, -3.05], 1.7, 'rgba(255,192,106,0.34)');
    glow(ctx, cam, [0.55, 2.35, -3.45], 2.2, 'rgba(150,185,255,0.2)');
    glow(ctx, cam, [0.3, 3.44, -1.6], 1.5, 'rgba(255,217,138,0.2)');
    if (id !== 'kamar-window') signText(ctx, cam, [-0.5, 0.75, -2.72], ['23:47'], 30, 120, '#aee6f5');
    clockFace(ctx, cam, [-1.25, 2.78, -3.52], 0.33, 23, 47);
    fgEdges(ctx, 'rgba(169,198,242,0.12)', 9);
    for (let i = 0; i < 36; i++) { // bintang di jendela
      const [x, y, d] = project(cam, [-0.35 + rnd(i * 3) * 1.85, 1.25 + rnd(i * 7) * 2.0, -3.56]);
      if (d < 0.2) continue;
      ctx.beginPath(); ctx.arc(x, y, 1.5 + rnd(i) * 2.1, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(240,246,255,${0.45 + 0.4 * Math.sin(t * 3 + i)})`; ctx.fill();
    }
  },
};
const pov: SceneDef = {
  ...bedroom,
  actors: () => [{character: 'Adam', point: [0.1, 0, -1.35], heightM: 1.7, expression: 'surprised', action: 'reveal'}],
  swarm: () => null,
  fg: (ctx, cam, t, u) => {
    bedroom.fg?.(ctx, cam, t, u, 'mosquito-pov');
    // Sayap POV di sudut bawah + proboscis tengah: kamera = mata nyamuk.
    const flap = Math.sin(t * Math.PI * 2 * 9);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      ctx.save(); ctx.translate(540 + s * 430, 1780); ctx.rotate(s * (0.5 + flap * 0.3 + k * 0.16));
      ctx.beginPath(); ctx.ellipse(s * 190, -40, 260, 62, s * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(215,235,245,${0.34 - k * 0.1})`; ctx.fill(); ctx.restore();
    }
    ctx.strokeStyle = 'rgba(30,22,16,0.9)'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(540, 1960); ctx.lineTo(540, 1620 + Math.sin(t * 2.4) * 10); ctx.stroke();
    const vg = ctx.createRadialGradient(540, 960, 420, 540, 960, 1250);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,6,4,0.62)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, 1080, 1920);
  },
};

// ---------------- 3 KLINIK / PETERNAKAN NYAMUK ----------------
// Layout dikompresi ke frame portrait: 3 pod x=-1,38/0/1,38, papan nama
// dua baris di kanan-tengah dinding (utuh di kedua shot, di bawah HUD).
const PODS: {x: number; col: string; s: number; name: string; price: string; accent: string}[] = [
  {x: -1.38, col: '#8fb8a8', s: 0.8, name: 'EKONOMIS', price: 'Rp10rb', accent: '#5d8a7a'},
  {x: 0, col: '#5aa79b', s: 0.95, name: 'PREMIUM', price: 'Rp50rb', accent: '#1f7a6e'},
  {x: 1.38, col: '#c99a3f', s: 1.12, name: 'VIP ★★★', price: 'Rp150rb', accent: '#b8860b'},
];
const clinic: SceneDef = {
  sky: [[0, '#cfe8e2'], [1, '#eef6ee']],
  light: {dir: [0.4, 0.9, 0.5], amb: 0.64, fog: H('#d8ece6'), fogNear: 12, fogFar: 34},
  build: (t) => {
    const m = new Mesh();
    // Lantai ubin kecil dua warna + nat + streak refleksi ke kamera.
    tileFloor(m, -0.4, 15, 13, ['#e6f0ec', '#b9d2c9'], 0.55);
    wallPanels(m, -4.45, 15, 6.8, '#a8d4c8', '#14524e', 1.12);
    // Papan nama: panel tegak layar di fg (v5, anti-miring).
    // Poster + jam + rak brosur di dinding kiri, poster kanan.
    poster(m, -2.15, 2.3, -4.4, 0.82, 1.1, '#fdf6e3', '#1f7a6e', 2);
    poster(m, 2.35, 2.25, -4.4, 0.82, 1.1, '#fdf6e3', '#e8a34c', 0);
    discZ(m, -1.15, 3.35, -4.4, 0.32, H('#33424e'));
    // Lampu plafon gantung 3 + pool cahaya di lantai.
    for (const x of [-1.7, 0, 1.7]) {
      m.cyl(x, 4.15, -2.1, 0.025, 0.85, H('#33424e'), 6);
      m.cone(x, 3.72, -2.1, 0.4, 0.46, H('#14524e'), 12, 0.2);
      gem(m, x, 3.74, -2.1, 0.12, H('#fff3d0'), 0.95);
      lightPool(m, x, -2.0, 1.25, 1.1, '#fff3d0', 0.17);
    }
    // Tiga pod kaca: alas, kursi pasien rebahan, ranting, nyamuk beterbangan
    // di dalam kubah (titik berorbit), cincin trim, papan harga fisik di depan.
    for (let pi = 0; pi < PODS.length; pi++) {
      const {x, col, s} = PODS[pi], z = -3.0;
      contact(m, x, z, 0.85 * s, 0.8 * s, 0.26);
      m.cyl(x, 0, z, 0.72 * s, 0.46, H('#33424e'), 16);
      m.cyl(x, 0.46, z, 0.76 * s, 0.1, H(col), 16, 0.3);
      m.cyl(x, 0.56, z, 0.66 * s, 0.07, H('#eef4f1'), 16);
      // Kursi pasien: dudukan, sandaran miring, sandaran kaki, bantal kepala.
      m.box(x - 0.08 * s, 0.63, z + 0.05, 0.58 * s, 0.13, 0.72 * s, H(col));
      m.box(x - 0.08 * s, 0.72, z - 0.34 * s, 0.58 * s, 0.78 * s, 0.13, shade(H(col), 0.88));
      m.box(x - 0.08 * s, 0.6, z + 0.48 * s, 0.54 * s, 0.1, 0.4 * s, shade(H(col), 1.08));
      m.box(x - 0.08 * s, 1.32 * s, z - 0.36 * s, 0.4 * s, 0.2 * s, 0.12, H('#fdfaf0'));
      m.box(x + 0.34 * s, 0.82, z, 0.09, 0.09, 0.6 * s, H('#33424e')); // sandaran lengan
      // Ranting + daun mini di sudut pod.
      m.cyl(x + 0.42 * s, 0.6, z - 0.34 * s, 0.045, 0.62 * s, H('#7a5a38'), 6);
      m.sphere(x + 0.42 * s, 1.32 * s, z - 0.34 * s, 0.27 * s, H('#5d9c5f'));
      m.sphere(x + 0.24 * s, 1.12 * s, z - 0.2 * s, 0.19 * s, H('#4c8f52'));
      // Nyamuk di dalam pod: badan gelap + perut kuning, orbit deterministik.
      const nMos = 9 + pi * 5;
      for (let i = 0; i < nMos; i++) {
        const a = t * (0.9 + rnd(pi * 31 + i * 7) * 0.9) + i * 2.4;
        const rr = (0.22 + rnd(i * 13 + pi) * 0.3) * s;
        const mx = x + Math.cos(a) * rr, mz = z + Math.sin(a) * rr * 0.8;
        const my = (1.05 + rnd(i * 17 + pi * 3) * 0.62 + Math.sin(t * 2.6 + i * 1.7) * 0.07) * s;
        gem(m, mx, my, mz, 0.045, H('#3a2e24'));
        gem(m, mx - 0.055, my - 0.015, mz, 0.04, H('#e8b34b'), 0.3);
      }
      // Kubah kaca alpha + cincin atas + pegangan.
      const dome = new Mesh(); dome.sphere(x, 0.62 + 0.66 * s, z, 0.7 * s, H('#bfe2ee'), 0.12, 1.08);
      dome.polys.forEach((p) => { p.a = 0.27; }); m.polys.push(...dome.polys);
      m.cyl(x, 0.62 + 1.34 * s, z, 0.13 * s, 0.1, H(col), 10, 0.35);
      gem(m, x, 0.78 + 1.34 * s, z, 0.07 * s, H('#e8b34b'), 0.6);
      // Papan harga fisik (A-frame) di depan pod; teksnya pil fg di atasnya.
      contact(m, x, -1.98, 0.42, 0.3, 0.2);
      m.box(x, 0, -1.98, 0.74, 0.66, 0.07, H('#fdfaf0'));
      m.box(x, 0.6, -1.98, 0.74, 0.09, 0.09, H(col), 0, 0.3);
      m.box(x, 0, -2.14, 0.74, 0.6, 0.05, shade(H(col), 0.85));
    }
    // Karpet merah VIP bermotif memanjang ke foreground + tiang tali antrean.
    rugPattern(m, 1.38, -0.55, 1.25, 3.6, '#a83232', '#c94a4a', '#e8b34b');
    rugPattern(m, -0.85, 0.75, 2.6, 1.9, '#14524e', '#1f7a6e', '#e8b34b'); // keset antrean
    lightPool(m, 0.3, 0.9, 2.1, 1.7, '#fff3d0', 0.14);
    for (const sx of [-1, 1]) for (const zz of [-0.35, -1.75]) {
      m.cyl(1.38 + sx * 0.62, 0, zz, 0.16, 0.05, H('#8a6a2e'), 10);
      m.cyl(1.38 + sx * 0.62, 0.05, zz, 0.035, 0.78, H('#c9a86a'), 7, 0.3);
      gem(m, 1.38 + sx * 0.62, 0.88, zz, 0.07, H('#e8b34b'), 0.55);
    }
    for (const sx of [-1, 1])
      m.box(1.38 + sx * 0.62, 0.72, -1.05, 0.05, 0.07, 1.4, H('#8a2e3a'));
    // Meja resepsionis kiri: badan, panel depan, monitor, bel, brosur, kursi petugas.
    contact(m, -1.95, -1.15, 0.85, 0.55, 0.26);
    m.box(-1.95, 0, -1.15, 1.5, 1.0, 0.72, H('#eef4f1'));
    m.box(-1.95, 1.0, -1.15, 1.6, 0.08, 0.82, H('#14524e'));
    m.box(-1.95, 0.18, -0.78, 1.3, 0.62, 0.04, H('#cfe4de'));
    m.box(-1.95, 0.42, -0.76, 0.5, 0.16, 0.03, H('#e8b34b'), 0, 0.4); // logo strip
    m.box(-2.3, 1.08, -1.3, 0.52, 0.36, 0.05, H('#22303e'));
    m.box(-2.3, 1.13, -1.27, 0.46, 0.27, 0.02, H('#7fd4e8'), 0, 0.65);
    m.box(-2.3, 1.08, -1.18, 0.44, 0.03, 0.16, H('#33424e')); // keyboard
    gem(m, -1.55, 1.13, -1.05, 0.07, H('#e8b34b'), 0.7);      // bel meja
    for (let i = 0; i < 3; i++)
      m.box(-1.72 + i * 0.16, 1.08, -1.38, 0.13, 0.2, 0.02, H(['#e86a5a', '#4f7fa8', '#6d9c5f'][i]), 0.2 * i);
    chair(m, -1.95, -1.95, '#5aa79b');
    // Area tunggu kanan: 2 kursi + meja kecil + majalah + dispenser.
    chair(m, 2.5, -1.75, '#8fb8a8', -0.35);
    chair(m, 2.55, -0.95, '#5aa79b', -0.5);
    contact(m, 2.35, -1.35, 0.4, 0.4, 0.2);
    m.cyl(2.35, 0, -1.35, 0.3, 0.55, H('#eef4f1'), 12);
    m.box(2.3, 0.57, -1.32, 0.34, 0.04, 0.26, H('#e86a5a'), 0.4);
    m.box(2.42, 0.6, -1.4, 0.3, 0.04, 0.22, H('#4f7fa8'), -0.3);
    contact(m, -2.85, -2.6, 0.4, 0.4, 0.2);
    m.box(-2.85, 0, -2.6, 0.44, 1.05, 0.44, H('#dfe9e4'));
    m.cyl(-2.85, 1.05, -2.6, 0.17, 0.42, H('#7fc4e8'), 11, 0.25); // galon dispenser
    plant(m, 3.05, -2.9, 1.05, t, 4);
    plant(m, -3.1, -0.5, 0.8, t, 11);
    return m;
  },
  actors: (_t, u, id) => id === 'klinik-vip'
    ? [{character: 'Adam', point: [0.62, 0, -0.3], heightM: 1.7, expression: 'excited', action: 'point'},
       {character: 'Nara', point: [2.28, 0, -1.55], heightM: 1.58, expression: 'happy', action: 'wave', phase: 1.4}]
    : [{character: 'Raka', point: [-1.62, 0, -1.78], heightM: 1.72, expression: 'happy', action: 'present', cap: true, phase: 1.2},
       {character: 'Adam', point: [0.55, 0, -0.05], heightM: 1.7, expression: 'thinking', action: 'point'}],
  swarm: (_t, _u, id) => ({center: id === 'klinik-vip' ? [1.38, 1.5, -3.0] : [0, 1.42, -3.0],
    count: id === 'klinik-vip' ? 14 : 12, radius: 0.58, lenM: 0.1, belly: 0.3, attract: 0.12}),
  fg: (ctx, cam, _t, _u, id) => {
    glow(ctx, cam, [-1.7, 3.74, -2.1], 1.5, 'rgba(255,243,208,0.3)');
    glow(ctx, cam, [0, 3.74, -2.1], 1.5, 'rgba(255,243,208,0.3)');
    glow(ctx, cam, [1.7, 3.74, -2.1], 1.5, 'rgba(255,243,208,0.3)');
    signPanel(ctx, cam, [0.45, 2.93, -4.3], ['SEDOT LEMAK', 'NYAMUK'], {wM: 2.0, hM: 1.02, bg: '#14524e', trim: '#e8b34b', size: 62});
    clockFace(ctx, cam, [-1.15, 3.35, -4.34], 0.28, 10, 10);
    const actorPts: [V3, number][] = id === 'klinik-vip'
      ? [[[0.62, 0, -0.3], 1.7], [[2.28, 0, -1.55], 1.58]]
      : [[[mix(-1.82, -1.48, ease(_u)), 0, -1.78], 1.72], [[0.55, 0, -0.05], 1.7]];
    const avoid = actorPts.map(([pt, hM]): [number, number, number, number] => {
      const [fx, fy, fd] = project(cam, pt);
      const hh = (cam.focal * hM) / fd, ww = hh * (410 / 810);
      return [fx - ww * 0.6, fy - hh * 1.02, ww * 1.2, hh * 1.04];
    });
    const placed: [number, number, number, number][] = [];
    for (const p of PODS) {
      const r = priceTag(ctx, cam, [p.x, 0.64, -1.95], p.name, p.price, p.accent, [...avoid, ...placed]);
      if (r) placed.push(r);
    }
    if (id === 'klinik-vip') glow(ctx, cam, [1.38, 1.55, -3.0], 1.45, 'rgba(255,205,100,0.3)');
    fgEdges(ctx, 'rgba(255,243,208,0.16)', 13);
  },
};

// ---------------- 4 PASUKAN PERUT ----------------
const belly: SceneDef = {
  sky: [[0, '#f3dfc2'], [1, '#e8c9a0']],
  light: {dir: [0.55, 0.85, 0.5], amb: 0.6, fog: H('#eed9b8'), fogNear: 12, fogFar: 34},
  build: (t) => {
    const m = new Mesh();
    plankFloor(m, -0.4, 15, 13, ['#c99a6b', '#bd8f60'], '#a87a4e');
    wallPanels(m, -4.25, 15, 6.6, '#f0d9b5', '#a87a4e', 1.0);
    // Jendela siang kanan: kaca terang, kusen, tirai, tanaman ambang.
    m.wall(2.0, 1.25, -4.2, 1.7, 2.3, H('#ffe9bd'), 0.55);
    m.sphere(2.45, 3.05, -4.14, 0.3, H('#ffd98a'), 0.9);
    m.box(1.12, 1.2, -4.14, 0.13, 2.42, 0.15, H('#d8c9a8')).box(2.88, 1.2, -4.14, 0.13, 2.42, 0.15, H('#d8c9a8'));
    m.box(2.0, 3.56, -4.14, 1.9, 0.13, 0.15, H('#d8c9a8')).box(2.0, 1.16, -4.12, 1.96, 0.12, 0.24, H('#c9b48d'));
    m.box(2.0, 1.25, -4.16, 0.07, 2.3, 0.09, H('#d8c9a8')).box(2.0, 2.4, -4.16, 1.7, 0.07, 0.09, H('#d8c9a8'));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++)
      m.box(2.0 + s * (1.02 + i * 0.09), 0.95, -4.02 + Math.sin(t * 1.3 + i) * 0.03, 0.14, 2.75 - i * 0.1, 0.08, H(i % 2 ? '#c97e63' : '#d98f72'));
    plant(m, 1.45, -4.02, 0.32, t, 6, '#7d9b76');
    m.quad([1.25, 0.022, -4.0], [2.8, 0.022, -4.0], [2.2, 0.022, -1.3], [0.55, 0.022, -1.3], H('#ffdf9e'), 0, 0.2);
    // Sofa kiri: badan, sandaran, lengan, bantal warna, kaki.
    contact(m, -1.95, -2.85, 1.45, 0.85, 0.3);
    m.box(-1.95, 0.18, -2.85, 2.5, 0.52, 1.1, H('#7d9b76'));
    m.box(-1.95, 0.7, -3.28, 2.5, 0.85, 0.34, H('#6d8b66'));
    m.box(-3.12, 0.18, -2.85, 0.34, 0.95, 1.1, H('#6d8b66')).box(-0.78, 0.18, -2.85, 0.34, 0.95, 1.1, H('#6d8b66'));
    m.box(-2.55, 0.72, -2.78, 1.05, 0.16, 0.95, H('#8cab84')).box(-1.38, 0.72, -2.78, 1.05, 0.16, 0.95, H('#84a37e'));
    m.box(-2.75, 0.88, -3.05, 0.5, 0.5, 0.18, H('#e8a34c'), 0.15);
    m.box(-1.2, 0.88, -3.05, 0.5, 0.5, 0.18, H('#c95a4a'), -0.12);
    m.box(-1.95, 0.86, -2.55, 0.85, 0.1, 0.5, H('#e9dcc0')); // selimut lipat di sofa
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      m.box(-1.95 + sx * 1.12, 0, -2.85 + sz * 0.44, 0.09, 0.18, 0.09, H('#4a3828'));
    // Meja kopi + mangkuk buah + botol air + majalah.
    contact(m, -1.55, -1.55, 0.95, 0.6, 0.26);
    m.box(-1.55, 0.4, -1.55, 1.5, 0.09, 0.8, H('#8a5a38'));
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      m.box(-1.55 + sx * 0.66, 0, -1.55 + sz * 0.32, 0.08, 0.4, 0.08, H('#6d4630'));
    m.cyl(-1.85, 0.49, -1.6, 0.3, 0.14, H('#eef4f1'), 13, 0, 0.36);
    gem(m, -1.98, 0.68, -1.66, 0.11, H('#e86a5a'), 0.2); gem(m, -1.76, 0.7, -1.55, 0.11, H('#f2a34c'), 0.2);
    gem(m, -1.86, 0.78, -1.6, 0.1, H('#a8d98a'), 0.2);
    m.cyl(-1.18, 0.49, -1.42, 0.07, 0.34, H('#7fc4e8'), 9, 0.2);
    m.cyl(-1.18, 0.83, -1.42, 0.045, 0.09, H('#33424e'), 8);
    m.box(-1.35, 0.49, -1.78, 0.42, 0.035, 0.3, H('#fdf6e3'), 0.35);
    // Rak dinding + buku + poster diet + jam.
    m.box(-2.3, 2.05, -4.18, 1.5, 0.07, 0.26, H('#8a5a38'));
    const bc = ['#c95a4a', '#4f7fa8', '#6d9c5f', '#e8a34c', '#7d4a63', '#5aa79b', '#d98f72'];
    for (let i = 0; i < 7; i++) m.box(-2.9 + i * 0.15, 2.12, -4.18, 0.12, 0.38 + (i % 3) * 0.06, 0.2, H(bc[i]));
    plant(m, -1.72, -4.18, 0.34, t, 12);
    // Poster DIET!: panel tegak layar di fg (v5).
    poster(m, -0.95, 2.55, -4.2, 0.66, 0.88, '#dfe9f2', '#4f7fa8', 0);
    discZ(m, 1.0, 3.3, -4.2, 0.32, H('#33424e'));
    // Lampu lantai kanan + pool cahaya.
    contact(m, 3.15, -3.1, 0.42, 0.42, 0.22);
    m.cyl(3.15, 0, -3.1, 0.26, 0.06, H('#33424e'), 11);
    m.cyl(3.15, 0.06, -3.1, 0.04, 1.5, H('#33424e'), 6).cone(3.15, 1.52, -3.1, 0.36, 0.46, H('#ffc06a'), 11, 0.7);
    lightPool(m, 3.0, -2.7, 1.15, 1.05, '#ffb45e', 0.17);
    plant(m, 3.45, -1.55, 0.95, t, 8);
    // Karpet bermotif + matras yoga tergulung + dumbbell kecil (niat diet).
    rugPattern(m, -0.2, -0.1, 4.7, 4.2, '#a85f4a', '#b86d54', '#f2c14e');
    lightPool(m, 0.6, 0.85, 2.0, 1.75, '#ffdf9e', 0.16);
    // Properti foreground: keranjang buah, majalah, sepatu lari berpasangan.
    contact(m, -2.35, 1.15, 0.5, 0.5, 0.24);
    m.cyl(-2.35, 0, 1.15, 0.4, 0.42, H('#a87a4e'), 12, 0, 0.48);
    gem(m, -2.5, 0.52, 1.08, 0.13, H('#e86a5a'), 0.2); gem(m, -2.22, 0.55, 1.2, 0.13, H('#f2a34c'), 0.2);
    gem(m, -2.36, 0.64, 1.14, 0.12, H('#a8d98a'), 0.2);
    for (const s of [-1, 1]) {
      m.box(1.15 + s * 0.22, 0.02, 1.3, 0.19, 0.11, 0.48, H('#4f7fa8'), s * 0.16);
      m.box(1.15 + s * 0.22, 0.13, 1.18, 0.17, 0.07, 0.2, H('#ffffff'), s * 0.16);
    }
    contact(m, -2.75, -0.55, 0.4, 0.4, 0.2);
    m.cyl(-2.75, 0, -0.55, 0.17, 1.15, H('#5aa79b'), 11);
    m.cyl(-2.75, 0.42, -0.55, 0.185, 0.09, H('#33424e'), 11);
    m.box(-2.15, 0.09, 0.15, 0.62, 0.06, 0.06, H('#9fb4bc'));
    for (const s of [-1, 1]) m.cyl(-2.15 + s * 0.3, 0, 0.15, 0.13, 0.13, H('#33424e'), 11);
    // Timbangan digital besar di kanan-depan (display angka di fg).
    contact(m, 1.95, -1.6, 0.62, 0.55, 0.28);
    m.box(1.95, 0, -1.6, 0.95, 0.13, 0.85, H('#33424e'));
    m.box(1.95, 0.13, -1.6, 0.86, 0.045, 0.76, H('#eef4f1'));
    m.box(1.72, 0.18, -1.78, 0.3, 0.03, 0.3, H('#c9ddd6')).box(2.18, 0.18, -1.78, 0.3, 0.03, 0.3, H('#c9ddd6'));
    m.box(1.72, 0.18, -1.42, 0.3, 0.03, 0.3, H('#c9ddd6')).box(2.18, 0.18, -1.42, 0.3, 0.03, 0.3, H('#c9ddd6'));
    m.box(1.95, 0.1, -1.14, 0.62, 0.2, 0.1, H('#22303e'));       // modul display miring
    m.box(1.95, 0.16, -1.08, 0.52, 0.13, 0.03, H('#173a3a'), 0, 0.35);
    return m;
  },
  actors: (_t, u, id) => [{character: 'Adam', point: id === 'perut-scale' ? [1.95, 0.18, -1.6] : [-0.1, 0, -0.75], heightM: 1.7,
    expression: id === 'perut-scale' ? 'surprised' : 'worried', action: id === 'perut-scale' ? 'scale' : 'reveal',
    belly: id === 'perut-scale' ? 0.52 - 0.14 * ease(u) : 0.82 - 0.3 * ease(u)}],
  // Kawanan di perut (y~0,78) — tepi atasnya di bawah dagu, wajah bebas.
  // Cincin renggang di sekeliling perut (pusat digeser kiri-depan, attract
  // rendah, radius besar): individu terbaca, tangan/wajah/badan tak tertutup.
  swarm: (_t, u, id) => ({center: id === 'perut-scale' ? [1.35, 0.72, -0.95] : [-0.1, 0.82, -0.25],
    count: 22, radius: (id === 'perut-scale' ? 0.72 : 0.82) - 0.08 * ease(u),
    lenM: 0.125, belly: id === 'perut-scale' ? 0.85 : 0.35 + 0.5 * ease(u), attract: 0.3}),
  fg: (ctx, cam, _t, u, id) => {
    glow(ctx, cam, [2.0, 2.5, -4.0], 2.3, 'rgba(255,223,158,0.36)');
    glow(ctx, cam, [3.15, 1.78, -3.1], 1.5, 'rgba(255,192,106,0.3)');
    fgEdges(ctx, 'rgba(255,223,158,0.15)', 17);
    clockFace(ctx, cam, [1.0, 3.3, -4.14], 0.28, 7, 5);
    signPanel(ctx, cam, [0.15, 2.92, -4.14], ['DIET!'], {wM: 0.72, hM: 0.95, bg: '#fdf6e3', col: '#c94a3a', size: 44, motif: 'target'});
    // Angka timbangan terbaca: turun selama shot perut-scale.
    const kg = id === 'perut-scale' ? mix(69.2, 67.9, ease(u)) : mix(72.4, 69.2, ease(u));
    const [x, y, d] = project(cam, [1.95, 0.24, -1.04]);
    if (d > 0.2 && x > 130 && x < 950 && y > TEXT_TOP && y < TEXT_BOT) {
      const w = id === 'perut-scale' ? 300 : 210, h = w * 0.42;
      ctx.save(); ctx.textAlign = 'center';
      ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 18);
      ctx.fillStyle = 'rgba(16,42,44,0.94)'; ctx.fill();
      ctx.strokeStyle = '#5aa79b'; ctx.lineWidth = 4; ctx.stroke();
      ctx.font = `800 ${h * 0.52}px DejaVuSans, sans-serif`; ctx.fillStyle = '#aef2d8';
      ctx.fillText(`${kg.toFixed(1)} kg`, x, y + h * 0.19);
      ctx.restore();
    }
  },
};

// ---------------- 5 WAJAH ASIMETRIS PAGI ----------------
// Cermin x=-0,7..1,5 (pusat 0,4), Adam di x=-0,3: bayangannya jatuh di
// kanan cermin. Refleksi = siluet semi-transparan terbalik (pipi bengkak di
// sisi berlawanan) digambar di fg, ter-clip ke cermin dan ter-clip keluar
// dari kotak layar Adam agar tidak pernah menimpa aktor asli. (drawActor
// async dari characters.ts tidak bisa dipanggil sinkron dari fg.)
const MIRROR = {cx: 0.25, z: -3.24, x0: -0.85, x1: 1.35, y0: 0.88, y1: 3.86};
const mirror: SceneDef = {
  sky: [[0, '#ffe9c4'], [1, '#f7d9ae']],
  light: {dir: [0.7, 0.8, 0.55], amb: 0.62, fog: H('#f7e3c0'), fogNear: 12, fogFar: 34},
  build: (t) => {
    const m = new Mesh();
    tileFloor(m, -0.4, 14, 12, ['#d9e6e2', '#a9c8c0'], 0.5);
    // Dinding keramik: ubin bergantian shade + lis aksen horizontal.
    for (let i = 0; i < 13; i++) for (let j = 0; j < 7; j++)
      m.box(-4.8 + i * 0.8, 0.06 + j * 0.82, -3.42, 0.78, 0.8, 0.04,
        shade(H((i + j) % 2 ? '#cfe4de' : '#bcd8d2'), 0.96 + rnd(i * 7 + j) * 0.08));
    m.box(0, 2.52, -3.38, 11, 0.12, 0.06, H('#5aa79b'), 0, 0.18); // lis aksen
    m.box(0, 0, -3.38, 11, 0.16, 0.07, H('#8fb8a8'));             // skirting
    // Cermin besar: bingkai kayu, bevel dalam, permukaan, lampu bohlam atas.
    m.box(MIRROR.cx, MIRROR.y0 - 0.1, -3.32, 2.42, 2.92, 0.09, H('#8a6a42'));
    m.box(MIRROR.cx, MIRROR.y0 - 0.03, -3.28, 2.28, 2.78, 0.06, H('#c9a86a'), 0, 0.2);
    m.box(MIRROR.cx, MIRROR.y0, MIRROR.z, 2.2, 2.72, 0.05, H('#cfe8f2'), 0, 0.38);
    // Gradien permukaan cermin: pita terang diagonal statis (kilau bergerak di fg).
    m.quad([-0.7, 3.8, -3.2], [0.2, 3.8, -3.2], [-0.5, 1.2, -3.2], [-0.83, 1.2, -3.2], H('#ffffff'), 0.25, 0.16);
    m.quad([0.6, 3.8, -3.2], [1.0, 3.8, -3.2], [0.3, 1.2, -3.2], [-0.07, 1.2, -3.2], H('#ffffff'), 0.25, 0.1);
    for (let i = 0; i < 5; i++) {
      gem(m, MIRROR.cx - 0.88 + i * 0.44, 4.06, -3.22, 0.085, H('#ffd98a'), 0.95);
      m.cyl(MIRROR.cx - 0.88 + i * 0.44, 3.94, -3.28, 0.035, 0.09, H('#8a6a42'), 6);
    }
    lightPool(m, MIRROR.cx, -2.35, 1.5, 0.95, '#ffe9bd', 0.18);
    // Wastafel ganda-look: kabinet, laci, baskom, keran, botol, sikat gigi, sabun.
    contact(m, MIRROR.cx, -2.78, 1.35, 0.62, 0.28);
    m.box(MIRROR.cx, 0, -2.82, 2.35, 0.8, 0.85, H('#eef4f1'));
    m.box(MIRROR.cx - 0.58, 0.14, -2.38, 1.05, 0.52, 0.04, H('#d9e6e2'));
    m.box(MIRROR.cx + 0.58, 0.14, -2.38, 1.05, 0.52, 0.04, H('#d9e6e2'));
    m.cyl(MIRROR.cx - 0.58, 0.52, -2.35, 0.025, 0.3, H('#9fb4bc'), 6, 0, undefined);
    m.box(MIRROR.cx, 0.8, -2.82, 2.45, 0.07, 0.95, H('#fdfaf0'));
    m.cyl(MIRROR.cx, 0.87, -2.78, 0.44, 0.17, H('#ffffff'), 15, 0, 0.5);
    m.cyl(MIRROR.cx, 0.98, -2.78, 0.34, 0.05, H('#bfe2ee'), 13, 0.3); // air di baskom
    m.cyl(MIRROR.cx, 0.87, -3.12, 0.045, 0.36, H('#9fb4bc'), 8);
    m.box(MIRROR.cx, 1.2, -2.96, 0.09, 0.07, 0.36, H('#9fb4bc'));
    m.cyl(MIRROR.cx, 1.12, -2.8, 0.04, 0.1, H('#7d939e'), 7);
    const bottleCols = ['#e86a5a', '#4f7fa8', '#6d9c5f', '#e8a34c'];
    for (let i = 0; i < 4; i++) {
      const bx = MIRROR.cx - 0.95 + i * 0.17;
      m.cyl(bx, 0.87, -3.12, 0.055, 0.26 + (i % 2) * 0.09, H(bottleCols[i]), 8);
      m.cyl(bx, 1.13 + (i % 2) * 0.09, -3.12, 0.03, 0.07, H('#33424e'), 6);
    }
    m.cyl(MIRROR.cx + 0.92, 0.87, -3.08, 0.09, 0.18, H('#f2c14e'), 10); // gelas sikat gigi
    m.box(MIRROR.cx + 0.88, 1.02, -3.08, 0.035, 0.24, 0.035, H('#e86a5a'), 0.25);
    m.box(MIRROR.cx + 0.98, 1.02, -3.1, 0.035, 0.22, 0.035, H('#4f7fa8'), -0.2);
    m.box(MIRROR.cx + 0.78, 0.87, -2.72, 0.3, 0.05, 0.18, H('#cfe4de')); // tatakan sabun
    m.box(MIRROR.cx + 0.78, 0.92, -2.72, 0.22, 0.07, 0.12, H('#e8a8c8'));
    plant(m, MIRROR.cx - 1.02, -2.62, 0.3, t, 5, '#7d9b76');
    // Rel handuk + handuk bergaris kiri, jendela pagi kanan + tirai tipis.
    m.box(-1.85, 2.3, -3.3, 0.95, 0.05, 0.05, H('#9fb4bc'));
    m.box(-2.05, 1.42, -3.28, 0.42, 0.92, 0.07, H('#f2c14e'));
    m.box(-2.05, 1.42, -3.24, 0.42, 0.14, 0.03, H('#e86a5a'));
    m.box(-1.62, 1.56, -3.28, 0.38, 0.78, 0.07, H('#7fc4e8'));
    m.box(-1.62, 1.56, -3.24, 0.38, 0.12, 0.03, H('#ffffff'));
    m.wall(2.3, 1.5, -3.4, 1.25, 2.1, H('#ffe3ae'), 0.6);
    m.sphere(2.62, 3.2, -3.34, 0.26, H('#ffd98a'), 0.9);
    m.box(1.64, 1.45, -3.34, 0.12, 2.2, 0.14, H('#d8c9a8')).box(2.96, 1.45, -3.34, 0.12, 2.2, 0.14, H('#d8c9a8'));
    m.box(2.3, 3.62, -3.34, 1.44, 0.12, 0.14, H('#d8c9a8')).box(2.3, 1.42, -3.32, 1.48, 0.11, 0.22, H('#c9b48d'));
    m.box(2.3, 1.5, -3.36, 0.07, 2.1, 0.09, H('#d8c9a8')).box(2.3, 2.55, -3.36, 1.25, 0.07, 0.09, H('#d8c9a8'));
    for (let i = 0; i < 4; i++)
      m.box(1.78 + i * 0.09, 1.35, -3.22 + Math.sin(t * 1.2 + i) * 0.025, 0.12, 2.35 - i * 0.08, 0.06, H(i % 2 ? '#f7e3c0' : '#f0d3a8'));
    m.quad([1.75, 0.022, -3.2], [2.9, 0.022, -3.2], [2.35, 0.022, -0.9], [1.05, 0.022, -0.9], H('#ffdf9e'), 0, 0.07);
    // Keset, keranjang laundry + pakaian, timbangan kecil, tanaman, bangku.
    rugPattern(m, 0.35, -1.45, 2.5, 1.7, '#e8a8c8', '#f2c4da', '#ffffff');
    lightPool(m, 0.4, 0.55, 1.9, 1.6, '#ffe9bd', 0.15);
    contact(m, -1.85, -1.55, 0.55, 0.55, 0.24);
    m.cyl(-1.85, 0, -1.55, 0.42, 0.72, H('#7d9b76'), 12, 0, 0.5);
    m.sphere(-1.95, 0.78, -1.58, 0.3, H('#dfe9f2'), 0, 0.72);
    m.sphere(-1.7, 0.74, -1.45, 0.26, H('#e8a8c8'), 0, 0.72);
    m.sphere(-1.85, 0.86, -1.5, 0.22, H('#f2c14e'), 0, 0.7);
    m.box(2.15, 0, -1.7, 0.62, 0.1, 0.55, H('#33424e'));
    m.box(2.15, 0.1, -1.7, 0.54, 0.04, 0.47, H('#eef4f1'));
    plant(m, -2.75, -2.6, 1.0, t, 5);
    contact(m, 2.8, -2.55, 0.5, 0.5, 0.22);
    m.box(2.8, 0.42, -2.55, 0.85, 0.09, 0.5, H('#8a5a38'));
    for (const sx of [-1, 1]) m.box(2.8 + sx * 0.34, 0, -2.55, 0.08, 0.42, 0.44, H('#6d4630'));
    m.box(2.72, 0.51, -2.55, 0.55, 0.14, 0.42, H('#dfe9f2')); // handuk lipat di bangku
    return m;
  },
  actors: (_t, u, id) => [{character: 'Adam', point: [-0.4, 0, -1.15], heightM: 1.7, expression: 'confused',
    action: 'touchCheek', cheekSwell: id === 'wajah-close' ? 0.70 + 0.30 * ease(u) : 0.25 + 0.45 * ease(u)}],
  heroes: (t) => [{pos: [-0.85 + Math.sin(t * 2.1) * 0.05, 1.48 + Math.cos(t * 2.7) * 0.04, -0.7],
    lenM: 0.15, heading: 2.6, belly: 0.85, proboscis: 0.2, legSpread: 0.3, seed: 9}],
  fg: async (ctx, cam, t, u, shotId) => {
    glow(ctx, cam, [2.3, 2.6, -3.25], 2.4, 'rgba(255,214,150,0.4)');
    glow(ctx, cam, [MIRROR.cx, 4.06, -3.2], 1.9, 'rgba(255,217,138,0.28)');
    fgEdges(ctx, 'rgba(255,233,189,0.15)', 21);
    // --- Refleksi cermin v5: RIG MASTER YANG SAMA dengan aktor ---
    // Defect Adam: bust gambar tangan membuat muka refleksi "agak lain".
    // Perbaikan di akar: refleksi digambar drawActor() yang sama persis
    // (wajah/rambut belah tengah/proporsi/jas/badge master), dibalik
    // horizontal (flip) sehingga pipi bengkak + tangan menyentuh pipi
    // berpindah ke sisi berlawanan seperti cermin sungguhan. Posisi =
    // bayangan virtual Adam terhadap bidang cermin, skala dari kamera
    // pada kedalaman virtual (bukan speaker-scale), alpha cermin 0,85,
    // ter-clip permukaan cermin dan tidak menimpa aktor asli.
    const [mx0, my1] = project(cam, [MIRROR.x0, MIRROR.y1, MIRROR.z]);
    const [mx1, my0] = project(cam, [MIRROR.x1, MIRROR.y0, MIRROR.z]);
    const rx0 = Math.min(mx0, mx1), rx1 = Math.max(mx0, mx1);
    const ry0 = Math.min(my0, my1), ry1 = Math.max(my0, my1);
    const reflX = 2 * MIRROR.cx - (-0.4), reflZ = MIRROR.z - 1.45; // bayangan virtual, skala kamera
    const [ax, ay, ad] = project(cam, [-0.4, 0, -1.15]); // kotak layar Adam asli
    const ah = (cam.focal * 1.7) / ad, aw = ah * (410 / 810);
    ctx.save();
    const clip = new Path2D();
    clip.rect(rx0, ry0, rx1 - rx0, ry1 - ry0);
    clip.rect(ax - aw * 0.62, ay - ah * 1.02, aw * 1.24, ah * 1.04); // lubang aktor
    ctx.clip(clip, 'evenodd');
    ctx.globalAlpha = 0.85;
    await drawActor(ctx, cam, {character: 'Adam', point: [reflX, 0, reflZ], heightM: 1.7,
      expression: 'confused', action: 'touchCheek', cheekSwell: shotId === 'wajah-close' ? 0.70 + 0.30 * ease(u) : 0.25 + 0.45 * ease(u), flip: true},
      t, u, Math.round(t * 30), 9, {noShadow: true});
    ctx.globalAlpha = 1;
    // Kilau diagonal bergerak di atas refleksi.
    ctx.translate((rx0 + rx1) / 2, (ry0 + ry1) / 2); ctx.rotate(0.5);
    const g = ctx.createLinearGradient(-300, 0, 300, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, `rgba(255,255,255,${0.045 + 0.015 * Math.sin(t * 0.9)})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-300, -1000, 600, 2000);
    ctx.restore();
  },
};

// ---------------- 6 GYM DIET vs BULKING ----------------
const gym: SceneDef = {
  sky: [[0, '#39465e'], [1, '#5a6b88']],
  // Ronde 2: ambient dinaikkan (0,6->0,72) + palet lantai/dinding lebih
  // terang agar gym tidak gelap; alat tetap gelap = kontras lantai-alat naik.
  light: {dir: [0.5, 0.9, 0.5], amb: 0.72, fog: H('#465670'), fogNear: 13, fogFar: 36},
  build: (t) => {
    const m = new Mesh();
    // Lantai karet gym: petak matras dua arah + zona angkat berwarna +
    // garis lapangan + streak refleksi lampu (lantai terbaca material).
    m.plane(0, -0.01, -0.6, 17, 14, H('#333f54'));
    for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++)
      m.plane(-5.6 + i * 1.4, 0.004, -4.3 + j * 1.42, 1.34, 1.36,
        shade(H((i + j) % 2 ? '#4c5a72' : '#42506a'), 0.94 + rnd(i * 7 + j) * 0.11));
    m.plane(0.45, 0.01, -0.85, 2.5, 2.1, H('#5a4a5e'));       // platform angkat
    m.plane(0.45, 0.016, -0.85, 2.26, 1.86, H('#6b5870'));
    m.plane(-2.3, 0.01, 0.75, 2.2, 1.5, H('#3f5a66'));        // zona kardio
    m.plane(0, 0.02, -0.35, 7.6, 0.09, H('#e8b34b'), 0.4);
    m.plane(0, 0.02, -2.6, 7.6, 0.07, H('#7fd4e8'), 0.35);
    for (let i = 0; i < 5; i++)
      m.quad([-2.5 + i * 1.25, 0.022, -3.1], [-2.18 + i * 1.25, 0.022, -3.1],
        [-1.8 + i * 1.25, 0.022, 1.6], [-2.35 + i * 1.25, 0.022, 1.6], H('#cfe4f7'), 0, 0.1);
    for (const x of [-2.2, 0, 2.2]) lightPool(m, x, -1.9, 1.5, 1.35, '#cfe4f7', 0.21);
    wallPanels(m, -4.65, 16, 7.2, '#5d6f8f', '#e86a5a', 0.9);
    // Jendela tinggi menyala + banner strip di atas papan nama.
    for (let i = 0; i < 5; i++) {
      m.box(-3.2 + i * 1.6, 3.62, -4.6, 1.3, 1.05, 0.06, H(i % 2 ? '#cfeaf8' : '#ffe9bd'), 0, 0.85);
      m.box(-3.2 + i * 1.6, 3.62, -4.56, 0.06, 1.05, 0.05, H('#33424e'));
    }
    // Papan nama: panel tegak layar di fg (v5, anti-miring).
    // Dinding cermin gym: 4 panel reflektif + bingkai + kilau diagonal.
    for (let i = 0; i < 4; i++) {
      const x = -1.95 + i * 1.3;
      m.box(x, 0.98, -4.58, 1.24, 1.36, 0.06, H('#33424e'));
      m.box(x, 1.03, -4.54, 1.14, 1.26, 0.04, H('#bcd6e2'), 0, 0.48);
      m.quad([x - 0.5, 2.26, -4.5], [x - 0.12, 2.26, -4.5], [x - 0.42, 1.06, -4.5], [x - 0.56, 1.06, -4.5], H('#ffffff'), 0.3, 0.18);
    }
    m.box(0, 0.9, -4.52, 5.3, 0.08, 0.1, H('#9fb4bc')); // palang barre depan cermin
    // Poster motivasi kiri/kanan (motif barbel, teks kecil fg).
    // Poster NO PAIN/NO GAIN: panel tegak layar di fg (v5).
    discZ(m, -2.35, 2.72, -4.6, 0.3, H('#eef4f1')); // jam gym kiri papan
    // Lampu plafon 3 + glow di fg.
    for (const x of [-2.2, 0, 2.2]) {
      m.cyl(x, 4.35, -2.0, 0.025, 0.8, H('#222b3a'), 6);
      m.cone(x, 3.95, -2.0, 0.44, 0.48, H('#33424e'), 12, 0.25);
      gem(m, x, 3.97, -2.0, 0.13, H('#eaf4ff'), 0.95);
    }
    // Rak dumbbell kiri-depan dinding: 2 tingkat, ukuran naik, label warna.
    contact(m, -2.15, -3.55, 1.15, 0.55, 0.28);
    m.box(-2.15, 0, -3.55, 2.0, 0.12, 0.62, H('#222b3a'));
    m.box(-2.15, 0.58, -3.55, 2.0, 0.12, 0.62, H('#222b3a'));
    for (const sx of [-1, 1]) m.box(-2.15 + sx * 0.94, 0, -3.55, 0.1, 0.7, 0.58, H('#2c3a50'));
    const dbCols = ['#e86a5a', '#f2a34c', '#f2c14e', '#6d9c5f', '#4f7fa8'];
    for (let i = 0; i < 5; i++) for (const y of [0.12, 0.7]) {
      const x = -2.92 + i * 0.39, r = 0.115 + (i % 3) * 0.03 + (y > 0.5 ? 0.015 : 0);
      discX(m, x - 0.15, y + r, -3.55, r, r * 0.85, H('#151c28'));
      discX(m, x + 0.15, y + r, -3.55, r, r * 0.85, H('#151c28'));
      m.box(x, y + r - 0.028, -3.55, 0.34, 0.055, 0.055, H('#9fb4bc'));
      gem(m, x, y + r * 1.75, -3.55, 0.035, H(dbCols[i]), 0.4);
    }
    // Treadmill kanan (dinaiki Raka): belt bergerak garis, konsol layar, pegangan.
    contact(m, 1.78, -3.35, 0.75, 1.35, 0.28);
    m.box(1.78, 0.1, -3.35, 0.95, 0.2, 2.35, H('#222b3a'));
    m.box(1.78, 0.3, -3.3, 0.72, 0.045, 1.78, H('#151c28'));
    for (let i = 0; i < 6; i++)
      m.plane(1.78, 0.35, -4.15 + i * 0.36 + ((t * 0.9) % 0.36), 0.66, 0.07, H('#3a465e'));
    m.box(1.78, 0.3, -4.42, 0.88, 1.12, 0.18, H('#2c3a50'));
    m.box(1.78, 1.06, -4.3, 0.72, 0.46, 0.06, H('#7fd4e8'), 0, 0.65);
    for (let i = 0; i < 3; i++) gem(m, 1.58 + i * 0.2, 1.0, -4.28, 0.035, H(dbCols[i]), 0.7);
    for (const sx of [-1, 1]) {
      m.cyl(1.78 + sx * 0.5, 0.3, -4.3, 0.04, 0.85, H('#9fb4bc'), 7);
      m.box(1.78 + sx * 0.5, 1.12, -3.85, 0.07, 0.07, 0.95, H('#33424e'));
    }
    // Bench press kiri-tengah: bangku, rak barbel, piringan.
    contact(m, -1.85, -1.95, 0.85, 1.1, 0.26);
    m.box(-1.85, 0.42, -1.85, 0.42, 0.12, 1.5, H('#8a3a3a'));
    m.box(-1.85, 0, -1.35, 0.5, 0.42, 0.12, H('#33424e')).box(-1.85, 0, -2.35, 0.5, 0.42, 0.12, H('#33424e'));
    for (const sx of [-1, 1]) m.box(-1.85 + sx * 0.55, 0, -2.5, 0.09, 1.25, 0.09, H('#33424e'));
    m.box(-1.85, 1.28, -2.5, 1.85, 0.07, 0.07, H('#9fb4bc'));
    for (const sx of [-1, 1]) {
      discX(m, -1.85 + sx * 0.78, 1.32, -2.5, 0.34, 0.13, H('#151c28'));
      discX(m, -1.85 + sx * 0.62, 1.32, -2.5, 0.27, 0.11, H('#1e2838'));
      gem(m, -1.85 + sx * 0.86, 1.32, -2.5, 0.05, H('#e86a5a'), 0.4);
    }
    // Squat rack + barbel lantai kanan-tengah, kettlebell row, bola gym, matras.
    contact(m, 1.55, -0.55, 1.0, 0.7, 0.24);
    m.box(1.55, 0.14, -0.55, 1.85, 0.07, 0.07, H('#9fb4bc'));
    for (const sx of [-1, 1]) {
      discX(m, 1.55 + sx * 0.8, 0.33, -0.55, 0.33, 0.14, H('#151c28'));
      discX(m, 1.55 + sx * 0.64, 0.33, -0.55, 0.26, 0.12, H('#1e2838'));
    }
    const kbCols = ['#e86a5a', '#f2a34c', '#6d9c5f', '#4f7fa8'];
    for (let i = 0; i < 4; i++) {
      const x = -0.55 + i * 0.42;
      contact(m, x, -3.85, 0.24, 0.24, 0.2);
      m.sphere(x, 0.2, -3.85, 0.2, H(kbCols[i]), 0, 0.95);
      m.box(x, 0.38, -3.85, 0.26, 0.07, 0.07, H('#33424e'));
      m.box(x - 0.12, 0.3, -3.85, 0.06, 0.16, 0.06, H('#33424e')).box(x + 0.12, 0.3, -3.85, 0.06, 0.16, 0.06, H('#33424e'));
    }
    contact(m, -2.85, -0.7, 0.55, 0.55, 0.26);
    m.sphere(-2.85, 0.44, -0.7, 0.44, H('#e86a5a'));
    m.sphere(-2.85, 0.44, -0.7, 0.445, H('#f2a34c'), 0, 0.32); // garis bola
    for (let i = 0; i < 3; i++) // tumpukan matras kanan-depan
      m.box(2.75, i * 0.13, -1.15, 0.95, 0.12, 0.62, H(['#5aa79b', '#4f7fa8', '#7d4a63'][i]), 0.08 * i);
    contact(m, 2.75, -1.15, 0.65, 0.5, 0.22);
    // Botol minum + handuk di bangku kecil, tanaman sudut.
    m.box(0.95, 0, -3.95, 0.7, 0.45, 0.4, H('#33424e'));
    m.cyl(0.82, 0.45, -3.95, 0.07, 0.34, H('#7fc4e8'), 9, 0.2);
    m.box(1.12, 0.45, -3.92, 0.34, 0.09, 0.28, H('#f2c14e'));
    plant(m, -3.35, -3.3, 0.95, t, 14);
    plant(m, 3.45, -3.5, 0.85, t, 17);
    // Mesin kabel kanan-dinding: rangka, tumpukan beban, kabel + pegangan.
    contact(m, 3.15, -2.35, 0.62, 0.62, 0.26);
    for (const sx of [-1, 1]) m.box(3.15 + sx * 0.42, 0, -2.55, 0.1, 2.5, 0.1, H('#222b3a'));
    m.box(3.15, 2.42, -2.55, 0.98, 0.14, 0.14, H('#2c3a50'));
    m.box(3.15, 2.18, -2.42, 0.3, 0.34, 0.3, H('#33424e'));
    for (let i = 0; i < 6; i++) m.box(3.15, 0.12 + i * 0.17, -2.62, 0.56, 0.14, 0.34, shade(H('#151c28'), 0.9 + i * 0.05));
    for (let i = 0; i < 7; i++)
      m.box(2.95 - i * 0.045, 2.3 - i * 0.16, -2.38 + i * 0.035, 0.03, 0.17, 0.03, H('#9fb4bc'));
    m.box(2.62, 1.12, -2.12, 0.3, 0.06, 0.06, H('#e86a5a'));
    // Battle ropes melengkung di lantai kiri-depan (segmen mengikuti kurva).
    for (const off of [-0.16, 0.16]) for (let i = 0; i < 16; i++) {
      const q = i / 15, rx = -3.1 + q * 2.1, rz = 1.15 + off + Math.sin(q * 9.4 + off * 8) * 0.17;
      m.sphere(rx, 0.075, rz, 0.075, H(i % 2 ? '#8a3a3a' : '#33424e'), 0, 0.8);
    }
    // Rowing machine foreground kanan: rel, kursi geser, flywheel.
    contact(m, 2.85, 1.05, 0.55, 1.15, 0.24);
    m.box(2.85, 0.16, 1.05, 0.34, 0.12, 2.1, H('#222b3a'));
    m.box(2.85, 0.3, 1.45, 0.44, 0.1, 0.42, H('#33424e'));
    discX(m, 2.85, 0.48, 0.12, 0.42, 0.3, H('#151c28'));
    gem(m, 2.85, 0.48, 0.12, 0.09, H('#e86a5a'), 0.5);
    m.box(2.85, 0.62, 0.62, 0.5, 0.06, 0.06, H('#9fb4bc'));
    // Tumpukan piringan + foam roller + skipping rope di lantai tengah-kiri.
    for (let i = 0; i < 4; i++) m.cyl(-1.35, i * 0.11, 1.35, 0.34 - i * 0.035, 0.1, H('#151c28'), 14);
    m.cyl(-0.55, 0, 1.55, 0.13, 0.72, H('#5aa79b'), 11);
    return m;
  },
  actors: (_t, u, id) => id === 'gym-diet'
    ? [{character: 'Nara', point: [mix(-1.85, 0.75, u * 0.78 + ease(u) * 0.22), 0, -0.95], heightM: 1.58, expression: 'excited', action: 'chase', racket: true, phase: 0.4},
       {character: 'Adam', point: [1.02, 0, -2.05], heightM: 1.7, expression: 'happy', action: 'explain', phase: 2.1},
       {character: 'Dimas', point: [-1.32, 0, -2.8], heightM: 1.78, expression: 'happy', action: 'flex', widthScale: 1.24, phase: 0.9},
       {character: 'Raka', point: [1.78, 0.35, -3.25], heightM: 1.72, expression: 'neutral', action: 'walk', view: 'side', phase: 0.2}]
    : [{character: 'Dimas', point: [0.45, 0, -1.0], heightM: 1.78, expression: u < 0.35 ? 'excited' : 'worried',
        action: u < 0.35 ? 'flex' : 'protect', widthScale: 1.24, belly: 0.34, phase: 1.1},
       {character: 'Nara', point: [-0.98, 0, -1.35], heightM: 1.58, expression: 'laugh', action: 'point', racket: true, phase: 0.4},
       {character: 'Raka', point: [1.78, 0.35, -3.25], heightM: 1.72, expression: 'neutral', action: 'walk', view: 'side', phase: 0.2}],
  // Kawanan menjauhi wajah: diet di depan-atas jalur Nara, bulking di perut Dimas.
  swarm: (_t, _u, id) => id === 'gym-diet'
    ? {center: [1.25, 2.15, -0.8], count: 11, radius: 0.62, lenM: 0.12, belly: 0.2, attract: 0.18}
    : {center: [1.18, 0.82, -0.42], count: 16, radius: 0.5, lenM: 0.115, belly: 0.45, attract: 0.3},
  fg: (ctx, cam) => {
    for (const x of [-2.2, 0, 2.2]) glow(ctx, cam, [x, 3.97, -2.0], 1.9, 'rgba(210,232,250,0.36)');
    signPanel(ctx, cam, [-0.25, 2.73, -4.5], ['AEYDAM GYM'], {wM: 2.55, hM: 0.62, bg: '#1c2739', trim: '#e86a5a', size: 66});
    signPanel(ctx, cam, [-2.9, 2.32, -4.54], ['NO PAIN'], {wM: 0.78, hM: 1.05, bg: '#fdf6e3', col: '#c94a3a', size: 44, motif: 'dumbbell'});
    signPanel(ctx, cam, [2.9, 2.32, -4.54], ['NO GAIN'], {wM: 0.78, hM: 1.05, bg: '#dfe9f2', col: '#3a6d96', size: 44, motif: 'dumbbell'});
    clockFace(ctx, cam, [-2.35, 2.72, -4.54], 0.27, 6, 30);
    fgEdges(ctx, 'rgba(207,228,247,0.13)', 27, false);
  },
};

// ---------------- 7 MIKROSKOPIS CROSS-SECTION ----------------
const micro: SceneDef = {
  sky: [[0, '#5a2e3a'], [0.5, '#7d3f4a'], [1, '#9c5a52']],
  light: {dir: [0.45, 0.85, 0.6], amb: 0.62, fog: H('#7d3f4a'), fogNear: 14, fogFar: 40},
  build: (t, u, shotId) => {
    const m = new Mesh();
    const W = 15;
    // Lapisan kulit (penampang): epidermis / dermis / lemak subkutan / otot,
    // tiap lapisan berstrip shade agar tidak flat satu warna.
    for (let i = 0; i < 10; i++) {
      const x = -6.75 + i * 1.5;
      m.box(x, 3.55, -1.6, 1.52, 0.5, 3.4, shade(H('#e8b088'), i % 2 ? 0.95 : 1.04));
      m.box(x, 2.15, -1.6, 1.52, 1.28, 3.4, shade(H('#e58a7d'), i % 2 ? 1.04 : 0.94));
      m.box(x, 0.55, -1.6, 1.52, 1.6, 3.4, shade(H('#f2c14e'), i % 2 ? 0.93 : 1.03));
      m.box(x, -0.7, -1.6, 1.52, 1.25, 3.4, shade(H('#b84a52'), i % 2 ? 1.05 : 0.93));
    }
    // Batas antar-lapisan BERGELOMBANG (rantai bola pipih), bukan pita datar:
    // permukaan kulit, membran basal, batas lemak-otot.
    const wavy = (yBase: number, amp: number, r: number, col: string, z = 0.14, e = 0) => {
      for (let i = 0; i <= 20; i++) {
        const x = -7 + i * 0.7;
        m.sphere(x, yBase + Math.sin(i * 1.25) * amp + Math.sin(i * 3.4) * amp * 0.4, z, r, H(col), e, 0.55);
      }
    };
    wavy(4.08, 0.05, 0.3, '#f6c79e', 0.1, 0.1);
    wavy(3.48, 0.09, 0.24, '#c97e5a');
    wavy(2.18, 0.11, 0.3, '#d97a6d');
    wavy(0.58, 0.1, 0.3, '#e0a83e');
    // Tekstur epidermis: sel-sel pipih berbaris; dermis: serat kolagen
    // melengkung (rantai bola kecil) menyilang dua arah.
    for (let i = 0; i < 26; i++) for (let j = 0; j < 2; j++)
      m.sphere(-6.5 + i * 0.52 + (j ? 0.24 : 0), 3.68 + j * 0.24, 0.16, 0.17,
        shade(H('#eeb088'), 0.92 + rnd(i * 7 + j) * 0.16), 0.06, 0.62);
    for (let k = 0; k < 6; k++) for (let i = 0; i < 14; i++) {
      const x = -6.4 + i * 0.95, dir = k % 2 ? 1 : -1;
      m.sphere(x, 2.42 + k * 0.14 + Math.sin(i * 1.1 + k * 2) * 0.07 + dir * (i % 3) * 0.03, 0.12,
        0.075, shade(H('#f2b8a0'), 0.9 + rnd(k * 13 + i) * 0.18), 0.08, 0.7);
    }
    for (let i = 0; i < 14; i++) // serat otot bergelombang
      for (let j = 0; j < 4; j++)
        m.sphere(-6.3 + i * 0.95 + Math.sin(j * 1.6 + i) * 0.09, -0.55 + j * 0.3, 0.16, 0.17,
          shade(H('#d46a72'), 0.88 + rnd(i * 7 + j) * 0.22), 0, 1.25);
    // Adiposit organik: kemasan rapat ukuran bervariasi (0,26-0,54), pipih
    // tak seragam, membran rim gelap, nukleus pipih di tepi, globula dalam,
    // kilau. Menyusut tak seragam saat disedot (dekat proboscis paling kempis).
    const suck = shotId === 'micro-fat' ? 0.45 + 0.55 * ease(u) : 0.45 * ease(u);
    const cells: {x: number; y: number; r: number}[] = [];
    for (let i = 0; i < 40; i++) {
      const back = i >= 30;
      const col = i % 10, row = Math.floor((i % 30) / 10);
      const x = -5.9 + col * 1.28 + (row % 2) * 0.55 + (rnd(i * 3) - 0.5) * 0.42;
      const y = back ? 1.86 + (rnd(i * 7) - 0.5) * 0.2 : 0.92 + row * 0.58 + (rnd(i * 7) - 0.5) * 0.26;
      const near = Math.max(0, 1 - Math.hypot(x - 0.9, y - 1.25) / 2.6);
      const r0 = 0.27 + rnd(i * 11) * 0.27;
      const r = r0 * (1 - 0.46 * suck * near) * (1 + 0.025 * Math.sin(t * 2 + i * 1.7)) * (back ? 0.78 : 1);
      const z = back ? -0.3 : 0.3 + (rnd(i * 5) - 0.5) * 0.22;
      const sy = 0.8 + rnd(i * 13) * 0.28;
      cells.push({x, y, r});
      m.sphere(x, y, z - 0.05, r * 1.05, H('#d99a35'), 0.05, sy);            // membran rim
      m.sphere(x, y, z, r, H(i % 3 ? '#f7cf6a' : '#f9dc8a'), 0.16, sy);     // droplet lemak utama
      m.sphere(x - r * 0.3, y + r * 0.32, z + r * 0.55, r * 0.42, H('#fce49a'), 0.3, 0.85); // globula dalam
      const na = rnd(i * 17) * Math.PI * 2;                                   // nukleus pipih di tepi sel
      m.sphere(x + Math.cos(na) * r * 0.78, y + Math.sin(na) * r * 0.72 * sy, z + r * 0.62,
        r * 0.2, H('#b86a4a'), 0.1, 0.55);
      m.sphere(x - r * 0.42, y + r * 0.55, z + r * 0.78, r * 0.15, H('#fff6da'), 0.75, 0.7); // kilau
    }
    // Jaringan ikat antar-sel: untaian tipis penghubung adiposit tetangga.
    for (let i = 0; i < 22; i++) {
      const a = cells[i], b = cells[i + 1];
      for (let j = 1; j < 4; j++)
        m.sphere(mix(a.x, b.x, j / 4), mix(a.y, b.y, j / 4) + Math.sin(j * 1.4 + i) * 0.05, 0.18,
          0.05, H('#e8b088'), 0.08, 0.7);
    }
    // Kapiler melengkung: tabung rantai bola merah & biru berkelok di dermis,
    // cabang turun menembus lemak, sel darah pipih mengalir di dalamnya.
    const capillary = (yBase: number, col: string, phase: number, r: number) => {
      for (let i = 0; i <= 34; i++) {
        const x = -6.6 + i * 0.39;
        m.sphere(x, yBase + Math.sin(i * 0.62 + phase) * 0.2 + Math.sin(i * 1.7 + phase) * 0.06,
          0.24, r * (0.85 + 0.3 * Math.sin(i * 2.1 + phase) ** 2), H(col), 0.2, 0.88);
      }
    };
    capillary(2.82, '#d64541', 0, 0.135);
    capillary(2.44, '#4f7fa8', 2.1, 0.115);
    for (const bx of [-4.4, -1.6, 1.9, 4.6]) for (let j = 0; j < 7; j++) // cabang ke lemak
      m.sphere(bx + Math.sin(j * 1.2 + bx) * 0.14, 2.55 - j * 0.19, 0.2, 0.075 - j * 0.006,
        H(j % 2 ? '#c94a52' : '#d64541'), 0.18, 0.9);
    for (let i = 0; i < 7; i++) { // sel darah mengalir mengikuti lekuk kapiler
      const q = ((t * 0.13 + i / 7) % 1), x = -6.6 + q * 13.2;
      m.sphere(x, 2.82 + Math.sin((x + 6.6) / 0.39 * 0.62) * 0.2, 0.42, 0.085, H('#ff8a7a'), 0.55, 0.55);
    }
    // Rambut melengkung + folikel + kelenjar keringat spiral + saraf.
    for (let j = 0; j < 9; j++)
      m.sphere(-3.4 + Math.sin(j * 0.5) * 0.16 + j * 0.05, 3.6 + j * 0.3, -0.25, 0.075 - j * 0.004, H('#3a2a20'), 0, 1.5);
    m.sphere(-3.4, 3.2, -0.05, 0.3, H('#8a5a42'), 0.05, 1.25);
    m.sphere(-3.4, 2.95, 0.05, 0.2, H('#a86a4e'), 0.08, 1.1);
    for (let i = 0; i < 9; i++) { const a = i * 0.85; m.sphere(-4.7 + Math.cos(a) * 0.3, 2.55 + Math.sin(a) * 0.3, 0.18, 0.125, H('#e8a8c8'), 0.18, 0.9); }
    for (let i = 0; i < 16; i++)
      m.sphere(-5.9 + i * 0.4, 3.14 + Math.sin(i * 1.15) * 0.1, 0.32, 0.052, H('#ffd968'), 0.5, 0.8);
    // Proboscis raksasa: tabung halus menaper + garis kilau, menembus lapisan.
    const tip: V3 = [0.9, 1.25, 0.55], head: V3 = [3.1, 5.6, 0.9];
    for (let i = 0; i <= 20; i++) {
      const q = i / 20, x = mix(tip[0], head[0], q), y = mix(tip[1], head[1], q), z = mix(tip[2], head[2], q);
      m.sphere(x, y, z, mix(0.045, 0.16, q ** 0.8), H('#4a3428'), 0.12, 1.15);
      m.sphere(x - 0.05, y + 0.04, z + 0.08, mix(0.02, 0.05, q), H('#8a6a4e'), 0.35, 1.2);
    }
    // Partikel lemak mengalir dari adiposit dekat menuju ujung proboscis
    // (jalur lengkung), lalu naik di dalam proboscis: sedotan terbaca.
    for (let i = 0; i < 16; i++) {
      const src = cells[12 + (i % 10)];
      const q = ((t * 0.32 + i / 16) % 1);
      const mx = mix(src.x, tip[0], q) + Math.sin(q * Math.PI) * (src.x < tip[0] ? -0.22 : 0.22);
      const my = mix(src.y, tip[1], q) + Math.sin(q * Math.PI) * 0.3;
      m.sphere(mx, my, 0.72, 0.045 + 0.05 * Math.sin(q * Math.PI), H('#ffd968'), 0.7, 0.9);
    }
    for (let i = 0; i < 5; i++) {
      const q = ((t * 0.45 + i * 0.2) % 1);
      m.sphere(mix(tip[0], head[0], q), mix(tip[1], head[1], q), mix(tip[2], head[2], q) + 0.1, 0.085, H('#ffd968'), 0.65, 0.95);
    }
    // Kepala nyamuk macro: mata majemuk besar + antena beruas.
    m.sphere(3.35, 5.85, 0.9, 0.52, H('#2c241e'));
    m.sphere(3.02, 5.98, 1.3, 0.31, H('#7a2e22'), 0.3, 1.1);
    m.sphere(3.62, 5.68, 1.28, 0.27, H('#8a3626'), 0.3, 1.1);
    m.sphere(2.94, 6.12, 1.52, 0.07, H('#ffd9c9'), 0.85);
    for (const sd of [-1, 1]) for (let i = 0; i < 6; i++)
      m.sphere(3.35 + sd * (0.3 + i * 0.19), 6.28 + i * 0.14, 1.0, 0.045, H('#4a3428'), 0, 0.85);
    return m;
  },
  actors: () => [],
  fg: (ctx, cam) => {
    glow(ctx, cam, [0.9, 1.3, 0.6], 1.6, 'rgba(255,217,104,0.22)');
    fgEdges(ctx, 'rgba(255,180,150,0.12)', 37, false);
    label(ctx, cam, [-1.45, 3.8, 0.2], 'EPIDERMIS', 130, -95);
    label(ctx, cam, [-1.55, 2.75, 0.2], 'DERMIS + KAPILER', 195, -105);
    label(ctx, cam, [-1.15, 1.35, 0.35], 'ADIPOSIT (LEMAK)', 140, 125, '#ffd968');
    label(ctx, cam, [1.85, 3.1, 0.7], 'PROBOSCIS', 70, -70);
    // OTOT di atas-kiri titik jangkar, utuh di lapisan otot di atas subtitle.
    label(ctx, cam, [1.95, 0.0, 0.2], 'OTOT', -70, -78);
  },
};

// ---------------- 8 KOTA / TAMAN + CLOSING ----------------
// Closing TANPA panel teks dunia: HUD "KAMU TIM MANA? / KOMENTAR + FOLLOW"
// dan subtitle yang bicara; warung/halte hanya papan kecil utuh/ter-clamp.
const park: SceneDef = {
  sky: [[0, '#7fb6d9'], [0.42, '#f7c98a'], [0.7, '#f2a56b'], [1, '#c97e63']],
  light: {dir: [0.65, 0.55, 0.45], amb: 0.54, fog: H('#e8b48a'), fogNear: 16, fogFar: 52},
  build: (t) => {
    const m = new Mesh();
    // Rumput belang potong dua warna + jalan taman batu + tepi jalan.
    m.plane(0, -0.02, -6, 64, 48, H('#4f8a52'));
    for (let i = 0; i < 12; i++)
      m.plane(-16.5 + i * 3, 0.0, -6, 2.96, 44, shade(H(i % 2 ? '#5d9c5f' : '#549257'), 0.95 + rnd(i * 3) * 0.1));
    m.plane(0, 0.018, -1.5, 3.3, 21, H('#d9c49a'));
    for (let i = 0; i < 11; i++) {
      m.plane(0, 0.03, 3.4 - i * 1.55, 3.24, 0.1, H('#c4ab7d'));
      m.plane(-0.85 + (i % 2) * 1.7, 0.032, 2.65 - i * 1.55, 1.35, 1.3, shade(H('#e2cda6'), 0.94 + rnd(i * 7) * 0.1));
    }
    m.plane(-1.78, 0.025, -1.5, 0.22, 21, H('#b89a6e')).plane(1.78, 0.025, -1.5, 0.22, 21, H('#b89a6e'));
    lightPool(m, 0.6, -0.8, 2.6, 3.4, '#ffb45e', 0.13); // cahaya senja di jalan
    // Skyline dua lapis: jauh lebih tinggi/berkabut, dekat lebih detail.
    const cols = ['#8fa8bc', '#b8a48e', '#7d94ac', '#c4b096', '#93a8a0', '#a89bb8'];
    for (let i = 0; i < 8; i++)
      building(m, -19 + i * 5.4, -26 - (i % 3) * 3, 4 + rnd(i * 3) * 1.6, 9 + rnd(i * 7) * 8, cols[(i + 3) % 6], i + 21, false);
    for (let i = 0; i < 9; i++)
      building(m, -16.5 + i * 4.15, -18.5 - (i % 3) * 2.6, 3.1 + rnd(i) * 1.3, 5.2 + rnd(i * 7) * 6.5, cols[i % 6], i + 2);
    // Matahari senja + awan pipih berlapis warna.
    m.sphere(6.8, 7.6, -24, 1.65, H('#ffd98a'), 0.95);
    m.sphere(6.8, 7.6, -23.8, 1.25, H('#fff0c0'), 0.98);
    const cloudCols = ['#f7c9a8', '#f2b48e', '#e89a7d'];
    for (let i = 0; i < 7; i++) {
      const cx = -14 + i * 4.6 + rnd(i * 3) * 2, cy = 8.6 + rnd(i * 7) * 3.2, cz = -27 - rnd(i) * 4;
      gem(m, cx, cy, cz, 1.9 + rnd(i * 5), H(cloudCols[i % 3]), 0.35, 0.32);
      gem(m, cx + 1.7, cy - 0.3, cz, 1.15, H(cloudCols[(i + 1) % 3]), 0.3, 0.32);
      gem(m, cx - 1.6, cy - 0.35, cz, 1.0, H(cloudCols[(i + 2) % 3]), 0.3, 0.32);
    }
    // Pohon berlapis + semak + bunga + rumput tuft.
    tree(m, -3.4, -3.6, 1.2, t, 1); tree(m, 3.7, -4.4, 1.35, t, 2);
    tree(m, -5.0, -7.5, 1.55, t, 3); tree(m, 5.4, -8.5, 1.65, t, 4);
    tree(m, -2.95, 1.9, 0.95, t, 5); tree(m, 3.15, 2.5, 1.0, t, 6);
    tree(m, -6.8, -11, 1.8, t, 7); tree(m, 7.2, -12, 1.9, t, 8);
    for (let i = 0; i < 10; i++) {
      const bx = -5.6 + rnd(i * 11) * 11.2, bz = 1.6 - rnd(i * 7) * 9;
      if (Math.abs(bx) < 2.1) continue;
      contact(m, bx, bz, 0.55, 0.45, 0.2);
      gem(m, bx, 0.44, bz, 0.52, H(i % 2 ? '#3e7d46' : '#4c8f52'), 0, 0.8);
      gem(m, bx + 0.38, 0.36, bz + 0.1, 0.38, H('#356e3e'));
    }
    for (let i = 0; i < 46; i++) {
      const fx = -6.4 + rnd(i * 3) * 12.8, fz = 3 - rnd(i * 7) * 10.5;
      if (Math.abs(fx) < 1.95) continue;
      m.cyl(fx, 0, fz, 0.02, 0.17, H('#3e7d46'), 5);
      gem(m, fx, 0.22, fz, 0.085, H(['#e86a8a', '#f2c14e', '#ffffff', '#c98ad9'][i % 4]), 0.3);
    }
    for (let i = 0; i < 36; i++) {
      const gx = -6 + rnd(i * 13) * 12, gz = 3.2 - rnd(i * 17) * 11;
      if (Math.abs(gx) < 1.9) continue;
      m.cone(gx, 0, gz, 0.14, 0.3 + rnd(i) * 0.18, H(i % 2 ? '#4c8f52' : '#5da862'), 6);
    }
    // Bangku taman dua sisi jalan.
    for (const [x, z, ry] of [[-2.45, -2.1, 0.25], [2.5, -3.0, -0.25], [-2.6, -6.2, 0.15]] as const) {
      contact(m, x, z, 1.0, 0.55, 0.24);
      for (let i = 0; i < 3; i++) m.box(x, 0.45, z - 0.2 + i * 0.2, 1.75, 0.09, 0.16, H(i % 2 ? '#9c6a42' : '#8a5a38'), ry);
      for (let i = 0; i < 2; i++) m.box(x, 0.78 + i * 0.3, z - 0.34, 1.75, 0.2, 0.08, H('#7a4e30'), ry);
      m.box(x - 0.72, 0, z, 0.1, 0.45, 0.55, H('#33424e')).box(x + 0.72, 0, z, 0.1, 0.45, 0.55, H('#33424e'));
    }
    // Lampu taman menyala + untaian lampu gantung melintasi jalan.
    const lampPts: [number, number][] = [[-2.05, 0.7], [2.15, -0.7], [-2.2, -4.6], [2.3, -5.6]];
    for (const [x, z] of lampPts) {
      contact(m, x, z, 0.4, 0.4, 0.2);
      m.cyl(x, 0, z, 0.17, 0.12, H('#2c3a44'), 9);
      m.cyl(x, 0.12, z, 0.05, 2.55, H('#2c3a44'), 7);
      m.cone(x, 2.92, z, 0.3, 0.3, H('#22303e'), 9);
      gem(m, x, 2.78, z, 0.17, H('#ffd98a'), 0.95);
      lightPool(m, x, z + 0.25, 1.05, 0.95, '#ffd98a', 0.2);
    }
    for (let i = 0; i <= 14; i++) { // string lights catenary kasar
      const q = i / 14, x = mix(-2.05, 2.15, q), z = mix(0.7, -0.7, q);
      const y = 2.72 - Math.sin(q * Math.PI) * 0.42;
      gem(m, x, y, z, 0.075, H(['#ffd98a', '#ffb45e', '#fff3d0'][i % 3]), 0.95);
      if (i < 14) {
        const q2 = (i + 1) / 14;
        m.box(mix(x, mix(-2.05, 2.15, q2), 0.5), y + 0.09, mix(z, mix(0.7, -0.7, q2), 0.5), 0.34, 0.025, 0.025, H('#2c3a44'), 0.32);
      }
    }
    // Warung kiri: gerobak, awning bergaris, etalase kaca, stoples, bangku, papan.
    {
      const x = -3.05, z = -5.6;
      contact(m, x, z, 1.55, 1.05, 0.3);
      m.box(x, 0.55, z, 2.3, 0.95, 1.25, H('#8a5a38'));                    // badan gerobak
      m.box(x, 0.32, z + 0.66, 2.34, 0.5, 0.06, H('#a87a4e'));             // panel depan
      for (const sx of [-1, 1]) {
        discX(m, x + sx * 0.82, 0.3, z + 0.45, 0.3, 0.09, H('#33424e')); // roda
        m.cyl(x + sx * 1.02, 0.55, z - 0.45, 0.045, 1.85, H('#6d4630'), 6); // tiang atap
        m.cyl(x + sx * 1.02, 0.55, z + 0.55, 0.045, 1.85, H('#6d4630'), 6);
      }
      for (let i = 0; i < 7; i++) // awning bergaris miring
        m.box(x - 1.32 + i * 0.44, 2.42, z + 0.08, 0.46, 0.07, 1.95, H(i % 2 ? '#e8e2d4' : '#c95a4a'));
      // Papan warung: panel tegak layar di fg (v5).
      m.box(x - 0.55, 1.52, z + 0.32, 1.15, 0.72, 0.62, H('#bfe2ee'), 0, 0.22); // etalase
      m.box(x - 0.55, 1.5, z + 0.66, 1.2, 0.06, 0.05, H('#6d4630'));
      for (let i = 0; i < 4; i++)
        gem(m, x - 0.92 + i * 0.26, 1.72 + (i % 2) * 0.24, z + 0.55, 0.09, H(['#f2c14e', '#e86a5a', '#a8d98a', '#e8a34c'][i]), 0.35);
      for (let i = 0; i < 3; i++) { // stoples + botol di meja
        m.cyl(x + 0.55 + i * 0.3, 1.5, z + 0.42, 0.11, 0.34, H(['#f2c14e', '#e86a8a', '#7fc4e8'][i]), 9, 0.25);
        m.cyl(x + 0.55 + i * 0.3, 1.84, z + 0.42, 0.12, 0.05, H('#c94a3a'), 9);
      }
      m.box(x + 0.72, 1.5, z - 0.3, 0.62, 0.5, 0.5, H('#33424e'));         // kompor/dandang
      m.cyl(x + 0.72, 2.0, z - 0.3, 0.3, 0.34, H('#9fb4bc'), 12);
      for (let i = 0; i < 3; i++) { // uap masakan naik
        const q = ((t * 0.35 + i / 3) % 1);
        gem(m, x + 0.72 + Math.sin(t * 2 + i * 2.1) * 0.09, 2.42 + q * 0.55, z - 0.3, 0.09 + q * 0.08, H('#ffffff'), 0.4);
      }
      for (const bx of [-0.75, 0.05, 0.85]) { // bangku pelanggan
        contact(m, x + bx, z + 1.35, 0.34, 0.34, 0.2);
        m.cyl(x + bx, 0.42, z + 1.35, 0.27, 0.08, H('#c95a4a'), 11);
        m.cyl(x + bx, 0, z + 1.35, 0.05, 0.42, H('#33424e'), 6);
      }
      for (let i = 0; i <= 6; i++) // lampu gantung warung
        gem(m, x - 1.05 + i * 0.35, 2.3 - Math.sin(i / 6 * Math.PI) * 0.14, z + 0.78, 0.06, H('#ffd98a'), 0.95);
      lightPool(m, x, z + 1.0, 1.7, 1.25, '#ffb45e', 0.2);
    }
    // Halte kanan: tiang, atap, panel iklan, bangku, papan nama.
    {
      const x = 3.15, z = -5.3;
      contact(m, x, z, 1.45, 0.9, 0.28);
      for (const sx of [-1, 1]) m.cyl(x + sx * 1.05, 0, z - 0.35, 0.06, 2.5, H('#33424e'), 8);
      m.box(x, 2.5, z - 0.05, 2.65, 0.12, 1.35, H('#1f7a6e'), 0, 0.18);
      // Papan halte: panel tegak layar di fg (v5).
      m.box(x - 0.72, 0.75, z - 0.42, 1.05, 1.55, 0.06, H('#fdf6e3'), 0, 0.22); // panel iklan
      m.sphere(x - 0.72, 1.95, z - 0.36, 0.3, H('#f2c14e'), 0.45);
      m.box(x - 0.72, 1.18, z - 0.36, 0.8, 0.1, 0.04, H('#e86a5a'));
      m.box(x - 0.72, 0.98, z - 0.36, 0.62, 0.1, 0.04, H('#4f7fa8'));
      m.box(x + 0.62, 0.75, z - 0.42, 1.15, 1.55, 0.05, H('#bfe2ee'), 0, 0.18); // kaca halte
      m.box(x + 0.15, 0.52, z - 0.1, 1.9, 0.09, 0.45, H('#8a5a38'));       // bangku halte
      for (const sx of [-1, 1]) m.box(x + 0.15 + sx * 0.8, 0, z - 0.1, 0.09, 0.52, 0.42, H('#33424e'));
      gem(m, x, 2.38, z + 0.1, 0.1, H('#fff3d0'), 0.95);
      lightPool(m, x, z + 0.45, 1.5, 1.05, '#fff3d0', 0.17);
    }
    // Pagar taman rendah + air mancur kecil jauh tengah.
    for (let i = 0; i < 9; i++) {
      if (Math.abs(-4.8 + i * 1.2) < 1.9) continue;
      m.box(-4.8 + i * 1.2, 0, -9.6, 0.09, 0.72, 0.09, H('#33424e'));
    }
    m.box(-3.55, 0.62, -9.6, 3.4, 0.07, 0.07, H('#33424e')).box(3.55, 0.62, -9.6, 3.4, 0.07, 0.07, H('#33424e'));
    contact(m, 0, -10.8, 1.7, 1.5, 0.24);
    m.cyl(0, 0, -10.8, 1.55, 0.55, H('#9fb4bc'), 16, 0, 1.7);
    m.cyl(0, 0.5, -10.8, 1.42, 0.1, H('#7fc4e8'), 16, 0.4);
    m.cyl(0, 0.55, -10.8, 0.22, 1.15, H('#8aa4ae'), 10);
    m.cyl(0, 1.62, -10.8, 0.62, 0.16, H('#9fb4bc'), 13, 0, 0.78);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, q = ((t * 0.8 + i / 10) % 1);
      gem(m, Math.cos(a) * (0.35 + q * 0.85), 1.85 + Math.sin(q * Math.PI) * 0.55 - q * 0.9,
        -10.8 + Math.sin(a) * (0.35 + q * 0.85), 0.06, H('#cfeefc'), 0.65);
    }
    return m;
  },
  actors: (_t, _u, id) => id === 'closing-cta'
    ? [{character: 'Adam', point: [0, 0, -0.6], heightM: 1.7, expression: 'excited', action: 'cta'},
       {character: 'Nara', point: [-1.42, 0, -1.7], heightM: 1.58, expression: 'happy', action: 'wave', phase: 1.4},
       {character: 'Dimas', point: [1.5, 0, -1.8], heightM: 1.78, expression: 'happy', action: 'flex', widthScale: 1.24, phase: 0.7}]
    : [{character: 'Adam', point: [0, 0, -1.4], heightM: 1.7, expression: 'surprised', action: 'point'},
       {character: 'Nara', point: [-2.35, 0, -3.1], heightM: 1.58, expression: 'worried', action: 'chase', racket: true, phase: 0.4},
       {character: 'Dimas', point: [2.45, 0, -3.3], heightM: 1.78, expression: 'worried', action: 'protect', widthScale: 1.24, belly: 0.5, phase: 1.1}],
  // Kawanan tinggi di atas kepala (tepi bawah >2,1 m), tidak menutupi wajah.
  // Kawanan jauh & renggang di atas skyline (bukan gumpalan di langit):
  // individu kecil terbaca, wajah/HUD bebas.
  swarm: (_t, _u, id) => ({center: id === 'closing-cta' ? [0, 4.5, -8.2] : [0.4, 4.7, -9.5],
    count: 34, radius: 3.1, lenM: 0.16, belly: 0.5, attract: 0.1}),
  fg: (ctx, cam, t) => {
    glow(ctx, cam, [6.8, 7.6, -24], 5.0, 'rgba(255,205,120,0.45)');
    for (const [x, z] of [[-2.05, 0.7], [2.15, -0.7], [-2.2, -4.6], [2.3, -5.6]] as const)
      glow(ctx, cam, [x, 2.78, z], 0.85, 'rgba(255,217,138,0.4)');
    glow(ctx, cam, [-3.05, 2.15, -4.85], 1.7, 'rgba(255,180,94,0.32)');
    glow(ctx, cam, [3.15, 2.38, -5.2], 1.4, 'rgba(255,243,208,0.3)');
    signPanel(ctx, cam, [-3.05, 2.79, -6.15], ['WARUNG'], {wM: 2.0, hM: 0.34, bg: '#14524e', trim: '#e8b34b', size: 48});
    signPanel(ctx, cam, [3.15, 2.77, -4.72], ['HALTE'], {wM: 1.9, hM: 0.32, bg: '#14524e', trim: '#e8b34b', size: 44});
    fgEdges(ctx, 'rgba(255,205,120,0.14)', 31);
    // Burung senja siluet melintas jauh.
    ctx.save(); ctx.strokeStyle = 'rgba(40,36,52,0.75)'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const bx = -12 + i * 2.3 + Math.sin(t * 0.22 + i) * 1.2, by = 9.4 + (i % 3) * 0.85;
      const [x, y, d] = project(cam, [bx, by, -26]);
      if (d < 0.2 || x < 0 || x > 1080 || y < 430) continue;
      const f = Math.sin(t * 7 + i * 1.9) * 7;
      ctx.beginPath();
      ctx.moveTo(x - 17, y + f); ctx.quadraticCurveTo(x - 6, y - 6, x, y);
      ctx.quadraticCurveTo(x + 6, y - 6, x + 17, y + f);
      ctx.stroke();
    }
    ctx.restore();
  },
};

export const SCENES: Record<string, SceneDef> = {hook, hookAdam: hook, bedroom, pov, clinic, belly, mirror, gym, micro, park};

// Kamera per shot (v4 sinematik): variasi shot size/angle nyata — macro
// hero lebih dekat, OTS kamar terasa (kepala belakang kiri-frame), tracking
// diagonal klinik, dutch perut dinamis, orbit gym rendah, dolly closing
// wide->medium. Tinggi karakter tetap dalam band (wide 18-24 / medium
// 28-38 / close-up hanya via kamera; OTS & POV foreground memang besar).
// Teks dunia dijaga signText/priceTag/clockFace (clamp/hide), tak keluar frame.
export const CAMERAS: Record<string, CamKey> = {
  // Macro hero: push-in diagonal mendekati nyamuk foreground, Adam medium kanan.
  'hook-macro':   {eye0: [0.35, 1.5, 6.4], eye1: [0.05, 1.35, 5.7], look0: [-0.05, 0.95, 0.2], look1: [-0.08, 0.9, 0.35], fov0: 47, fov1: 45},
  'hook-adam':    {eye0: [1.3, 1.45, 5.5], eye1: [0.6, 1.38, 5.05], look0: [0.05, 1.02, -0.2], look1: [0.02, 1.08, -0.2], fov0: 46, fov1: 45},
  // Orbit kamar rendah: lantai karpet jadi leading line, bukan bidang kosong.
  'kamar-wide':   {eye0: [-1.9, 1.5, 4.15], eye1: [1.15, 1.42, 4.3], look0: [-0.1, 1.18, -2.0], look1: [0.15, 1.16, -2.0], fov0: 48, fov1: 46},
  // OTS sejati: bahu/kepala belakang Adam besar di kiri, jendela jadi tujuan pandang.
  'kamar-window': {eye0: [2.7, 1.78, 5.3], eye1: [2.35, 1.68, 4.85], look0: [0.3, 1.75, -3.3], look1: [0.35, 1.8, -3.3], fov0: 50, fov1: 48},
  'mosquito-pov': {eye0: [0.7, 1.95, 3.4], eye1: [0.15, 1.62, 1.75], look0: [0, 1.28, -1.2], look1: [0.05, 1.34, -1.2], fov0: 56, fov1: 59, roll: 0.04},
  // Tracking diagonal menyusuri pod (kiri-depan -> kanan), bukan geser datar.
  'klinik-wide':  {eye0: [-1.35, 1.72, 6.0], eye1: [0.85, 1.58, 5.65], look0: [-0.05, 1.3, -2.2], look1: [0.35, 1.28, -2.2], fov0: 48, fov1: 47},
  'klinik-vip':   {eye0: [-0.35, 1.78, 5.9], eye1: [0.55, 1.6, 5.45], look0: [0.75, 1.28, -2.1], look1: [0.95, 1.28, -2.2], fov0: 47, fov1: 45},
  // Dutch dinamis: orbit turun + roll lebih terasa di tengah shot.
  'perut-swarm':  {eye0: [-1.95, 1.85, 5.0], eye1: [1.25, 1.25, 4.7], look0: [-0.05, 1.0, -0.7], look1: [0, 0.95, -0.7], fov0: 46, fov1: 45, roll: 0.11},
  'perut-scale':  {eye0: [0.7, 4.9, 2.9], eye1: [1.55, 4.15, 2.15], look0: [2.05, 0.5, -1.7], look1: [2.15, 0.45, -1.8], fov0: 50, fov1: 47, roll: -0.04},
  'wajah-mirror': {eye0: [-1.95, 1.62, 4.45], eye1: [0.75, 1.52, 4.25], look0: [0.15, 1.24, -1.4], look1: [0.2, 1.26, -1.4], fov0: 46, fov1: 45},
  'wajah-close':  {eye0: [0.75, 1.6, 3.35], eye1: [0.45, 1.54, 2.95], look0: [0.05, 1.34, -1.15], look1: [0.02, 1.36, -1.15], fov0: 45, fov1: 43, roll: 0.02},
  // Gym: tracking chase diagonal lalu orbit rendah hero ke Dimas.
  'gym-diet':     {eye0: [-1.9, 1.68, 5.7], eye1: [0.7, 1.5, 5.45], look0: [-0.55, 1.08, -1.1], look1: [0.3, 1.06, -1.2], fov0: 48, fov1: 46},
  'gym-bulking':  {eye0: [-2.05, 2.05, 5.0], eye1: [1.85, 1.3, 4.7], look0: [0.1, 1.1, -1.1], look1: [0.4, 1.08, -1.1], fov0: 47, fov1: 44, roll: 0.035},
  'micro-zoom':   {eye0: [-0.6, 3.4, 16.5], eye1: [0.5, 2.9, 11.0], look0: [0.3, 2.05, -0.6], look1: [0.6, 2.12, -0.4], fov0: 46, fov1: 45},
  'micro-fat':    {eye0: [1.7, 2.9, 10.6], eye1: [0.25, 2.55, 9.2], look0: [0.7, 2.0, -0.4], look1: [0.55, 1.98, -0.3], fov0: 45, fov1: 44},
  'kota-wide':    {eye0: [-1.7, 2.1, 8.0], eye1: [1.4, 3.8, 8.7], look0: [0, 1.5, -3], look1: [0, 1.75, -4.5], fov0: 50, fov1: 47},
  // Closing dolly reveal: wide kota -> medium Adam, arc dari kanan ke kiri.
  'closing-cta':  {eye0: [1.7, 2.7, 8.9], eye1: [-0.75, 1.5, 5.7], look0: [0, 1.25, -1.2], look1: [0, 1.1, -0.8], fov0: 50, fov1: 45},
};
