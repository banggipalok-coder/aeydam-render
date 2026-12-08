import {V3, clamp, mix, rnd, mod} from './math';

// Nyamuk stylized vektor v2 — siluet harus terbaca NYAMUK, bukan lebah, di
// ukuran kecil maupun macro hero:
// - abdomen ramping memanjang, taper ke ujung, segmen = garis transversal
//   tipis rendah-kontras di atas warna dasar gelap cokelat/abu MERATA
//   (tidak ada belang kuning-hitam sama sekali);
// - kenyang lemak (belly->1): abdomen membesar terutama di tengah-ujung dan
//   menjadi translusen krem pucat merata (seperti perut nyamuk penuh),
//   segmen tetap hanya garis samar, bukan belang;
// - toraks kecil membungkuk, kepala kecil bermata majemuk besar;
// - 6 kaki jauh lebih panjang dari tubuh, ramping, menjuntai ke bawah /
//   trailing ke belakang (ciri nyamuk paling khas saat terbang);
// - proboscis jarum panjang lurus ke depan, palp pendek di sampingnya;
// - SATU pasang sayap transparan sempit memanjang ke belakang di atas
//   abdomen (sayap jauh hanya bayangan samar di belakangnya).
// Lebar garis punya lantai piksel agar kaki/proboscis tetap terlihat saat
// nyamuk digambar kecil di kawanan.
export interface MosqOpts {
  belly?: number;      // 0 lapar .. 1 kenyang lemak (krem pucat translusen)
  proboscis?: number;  // 0 terangkat .. 1 menusuk ke bawah-depan
  legSpread?: number;  // 0 terbang menjuntai .. 1 menapak
  tint?: number;       // variasi individu 0..1
  alpha?: number;
  flip?: boolean;
}

type RGB = [number, number, number];
const lerpRgb = (a: RGB, b: RGB, k: number, alpha = 1) =>
  `rgba(${mix(a[0], b[0], k) | 0},${mix(a[1], b[1], k) | 0},${mix(a[2], b[2], k) | 0},${alpha})`;

export function drawMosquito(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, heading: number, t: number, seed = 0, o: MosqOpts = {}) {
  const belly = clamp(o.belly ?? 0), prob = o.proboscis ?? 0.3, spread = o.legSpread ?? 0.4, tint = o.tint ?? rnd(seed);
  const baseAlpha = o.alpha ?? 1;
  ctx.save();
  ctx.translate(x, y); if (o.flip) ctx.scale(-1, 1); ctx.rotate(heading); ctx.globalAlpha = baseAlpha;
  const u = len / 100; // satuan lokal: rentang tubuh (kepala-ujung abdomen) ~100
  const lw = (w: number, minPx: number) => Math.max(minPx, w * u); // lantai px utk ukuran kecil
  // Palet gelap cokelat/abu; krem pucat hanya muncul merata saat kenyang.
  const bodyDark: RGB = [46 + tint * 18, 38 + tint * 14, 32 + tint * 10];
  const bodyMid: RGB = [72 + tint * 22, 60 + tint * 18, 48 + tint * 14];
  const dark = lerpRgb(bodyDark, bodyDark, 0);
  const flap = Math.sin(t * Math.PI * 2 * 3.5 + seed * 7.3) * 0.7; // 3,5Hz: anti aliasing kepak

  // ---- Sayap jauh (pasangan yang sama, terlihat samar di belakang tubuh).
  const wing = (far: boolean, ghost: number) => {
    // Sayap sempit memanjang ke belakang, pangkal di toraks, ujung jauh
    // melewati tengah abdomen; kepak = rotasi kecil di pangkal.
    const lift = flap * (far ? 0.16 : 0.22) + ghost * 0.13 + (far ? 0.1 : 0);
    ctx.save();
    ctx.translate(8 * u, -9 * u); ctx.rotate(0.16 + lift); // ujung (-x) terangkat ke belakang-atas
    const L = 68 * u, W = (far ? 6.5 : 8.5) * u;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-L * 0.45, -W * 1.15, -L, -W * 0.18); // tepi depan
    ctx.quadraticCurveTo(-L * 0.55, W * 0.85, 0, W * 0.35);   // tepi belakang
    ctx.closePath();
    ctx.globalAlpha = baseAlpha * (ghost ? 0.045 : far ? 0.18 : 0.42);
    ctx.fillStyle = 'rgba(222,238,246,0.9)'; ctx.fill();
    ctx.strokeStyle = 'rgba(150,180,196,0.75)'; ctx.lineWidth = lw(1.1, 0.7); ctx.stroke();
    if (!ghost) { // venasi: costa tebal, urat memanjang bercabang, urat silang,
      // rumbai (fringe) di tepi belakang — detail hanya bila cukup besar.
      ctx.strokeStyle = 'rgba(110,140,158,0.85)'; ctx.lineWidth = lw(1.7, 0.8);
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-L * 0.45, -W * 1.15, -L, -W * 0.18); ctx.stroke(); // costa
      ctx.strokeStyle = 'rgba(138,168,184,0.62)'; ctx.lineWidth = lw(0.95, 0.6);
      for (const k of [0.3, 0.52, 0.74, 0.9]) {
        ctx.beginPath(); ctx.moveTo(-4 * u, 0);
        ctx.quadraticCurveTo(-L * 0.5, -W * (0.8 - k * 0.6), -L * k, -W * 0.1); ctx.stroke();
      }
      if (len > 70) {
        ctx.lineWidth = lw(0.7, 0.5); ctx.strokeStyle = 'rgba(150,180,196,0.5)';
        for (let i = 1; i <= 5; i++) { // urat silang antar-urat utama
          const q = i / 6;
          ctx.beginPath(); ctx.moveTo(-L * q, -W * (0.95 - q * 0.75));
          ctx.lineTo(-L * (q + 0.07), W * 0.42); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(170,196,210,0.55)';
        for (let i = 0; i < 16; i++) { // fringe tepi belakang
          const q = 0.18 + (i / 16) * 0.78;
          const px = -L * q, py = W * (0.78 - q * 0.75);
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 4.5 * u, py + 5.5 * u); ctx.stroke();
        }
        // Kilau iridesen lembut di membran sayap hero.
        ctx.beginPath(); ctx.ellipse(-L * 0.45, -W * 0.3, L * 0.3, W * 0.34, -0.08, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(190,225,245,0.16)'; ctx.fill();
      }
    }
    ctx.restore();
  };
  wing(true, 0);

  // ---- Kaki: 6 kaki sangat panjang & ramping. Femur naik menyudut dari
  // toraks, tibia panjang menjuntai turun, tarsus tipis di ujung.
  // Pasangan belakang paling panjang dan trailing ke belakang.
  const leg = (pair: number, side: number) => {
    const hipX = (13 - pair * 8) * u, hipY = 5 * u;
    const sway = (Math.sin(t * 2.6 + seed * 3 + pair * 1.9 + side * 1.3) + 0.4 * Math.sin(t * 4.1 + seed)) * 3.4 * u * (1 - spread * 0.55);
    // Lutut terangkat keluar (side = jauh/dekat dlm proyeksi samping).
    const kneeX = hipX + ((pair === 0 ? 20 : pair === 1 ? 2 : -24) + side * 9) * u;
    const kneeY = hipY + (-13 + spread * 16 + pair * 2) * u;
    // Tibia panjang menjuntai; saat menapak (spread->1) kaki membuka keluar.
    const footX = kneeX + ((pair === 0 ? 16 : pair === 1 ? -4 : -30) + side * (7 + spread * 20)) * u + sway;
    const footY = kneeY + (52 + pair * 11 + spread * 14) * u;
    const toeX = footX + (side * 5 - 4 - pair * 3) * u + sway * 0.5;
    const toeY = footY + 13 * u;
    ctx.strokeStyle = side < 0 ? lerpRgb(bodyDark, [90, 84, 78], 0.45, 0.75) : dark;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // Coxa pendek dari toraks, lalu femur menaper (dua ketebalan).
    const coxaX = hipX + (kneeX - hipX) * 0.22, coxaY = hipY + (kneeY - hipY) * 0.22 + 2.5 * u;
    ctx.lineWidth = lw(2.6, 1.1);
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(coxaX, coxaY); ctx.stroke();
    ctx.lineWidth = lw(2.3, 1);
    ctx.beginPath(); ctx.moveTo(coxaX, coxaY);
    ctx.lineTo(mix(coxaX, kneeX, 0.55), mix(coxaY, kneeY, 0.55)); ctx.stroke();
    ctx.lineWidth = lw(1.7, 0.9);
    ctx.beginPath(); ctx.moveTo(mix(coxaX, kneeX, 0.55), mix(coxaY, kneeY, 0.55));
    ctx.lineTo(kneeX, kneeY); ctx.stroke();
    ctx.lineWidth = lw(1.45, 0.9);
    ctx.beginPath(); ctx.moveTo(kneeX, kneeY); ctx.lineTo(footX, footY); ctx.stroke(); // tibia
    if (len > 70) { // pita ruas tibia + tarsus 3 ruas menipis + cakar kecil
      ctx.strokeStyle = 'rgba(214,202,182,0.65)'; ctx.lineWidth = lw(1.1, 0.7);
      for (const q of [0.34, 0.62, 0.86]) {
        const px = mix(kneeX, footX, q), py = mix(kneeY, footY, q);
        ctx.beginPath(); ctx.arc(px, py, lw(1.3, 0.8), 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(214,202,182,0.7)'; ctx.fill();
      }
      ctx.strokeStyle = side < 0 ? 'rgba(90,84,78,0.8)' : dark;
      let px = footX, py = footY;
      for (let segI = 0; segI < 3; segI++) {
        const nx = mix(footX, toeX, (segI + 1) / 3), ny = mix(footY, toeY, (segI + 1) / 3);
        ctx.lineWidth = lw(1.05 - segI * 0.28, 0.65);
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(nx, ny); ctx.stroke();
        px = nx; py = ny;
      }
      ctx.lineWidth = lw(0.8, 0.55);
      for (const cd of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(toeX, toeY);
        ctx.quadraticCurveTo(toeX + cd * 3 * u, toeY + 3.5 * u, toeX + cd * 4.5 * u, toeY + 6 * u); ctx.stroke();
      }
    } else {
      ctx.lineWidth = lw(1, 0.7);
      ctx.beginPath(); ctx.moveTo(footX, footY); ctx.lineTo(toeX, toeY); ctx.stroke();
    }
    // Sendi lutut pucat (ciri kaki nyamuk), bukan belang tubuh.
    ctx.beginPath(); ctx.arc(kneeX, kneeY, lw(1.9, 1), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(226,214,192,0.9)'; ctx.fill();
    ctx.beginPath(); ctx.arc(kneeX, kneeY, lw(0.9, 0.6), 0, Math.PI * 2);
    ctx.fillStyle = dark; ctx.fill();
  };
  for (let s = 0; s < 3; s++) leg(s, -1); // kaki jauh di belakang tubuh

  // ---- Abdomen: satu bentuk ramping taper, sedikit melengkung ke atas di
  // ujung. Profil jari-jari: lapar = sangat ramping; kenyang = membesar
  // membulat di tengah-ujung, warna beralih merata ke krem translusen.
  const abLen = (66 + belly * 5) * u;
  const abR = (3.55 + belly * 3.1) * u;
  const centerY = (s: number) => (-7 * s * s + belly * 3.5 * s) * u; // ujung naik, perut penuh turun sedikit
  const radiusAt = (s: number) => {
    const peak = mix(0.42, 0.6, belly); // titik tergemuk bergeser ke ujung saat kenyang
    const prof = s < peak
      ? mix(0.52, 1, Math.sin((s / peak) * Math.PI * 0.5))
      : Math.cos(((s - peak) / (1 - peak)) * Math.PI * 0.5) ** mix(0.75, 0.5, belly);
    return Math.max(0.7 * u, abR * prof);
  };
  const abPath = () => {
    const N = 26;
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const s = i / N, px = -2 * u - s * abLen, py = 1 * u + centerY(s) - radiusAt(s);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    for (let i = N; i >= 0; i--) {
      const s = i / N, px = -2 * u - s * abLen, py = 1 * u + centerY(s) + radiusAt(s);
      ctx.lineTo(px, py);
    }
    ctx.closePath();
  };
  abPath();
  const abGrad = ctx.createLinearGradient(0, -abR, 0, abR * 1.15);
  // Lapar: cokelat/abu gelap merata. Kenyang: krem pucat merata + translusen.
  // Kenyang pun tetap cokelat-krem gelap (bukan balon krem pucat): isi lemak
  // terbaca dari kilau + segmen, siluet tetap ramping heroik.
  abGrad.addColorStop(0, lerpRgb(bodyMid, [214, 188, 142], belly, mix(1, 0.96, belly)));
  abGrad.addColorStop(0.55, lerpRgb(bodyDark, [196, 166, 118], belly, mix(1, 0.94, belly)));
  abGrad.addColorStop(1, lerpRgb([30, 24, 20], [164, 134, 92], belly, mix(1, 0.95, belly)));
  ctx.fillStyle = abGrad; ctx.fill();
  ctx.strokeStyle = lerpRgb([26, 20, 16], [150, 128, 92], belly, 0.5);
  ctx.lineWidth = lw(1.1, 0.7); ctx.stroke();
  // Segmen tegas: pita gelap transversal + tepi pucat tipis di belakangnya,
  // mengikuti lengkung perut; makin kenyang makin kontras (kulit meregang).
  ctx.save(); abPath(); ctx.clip();
  for (let i = 1; i <= 7; i++) {
    const s = i / 8, px = -2 * u - s * abLen, py = 1 * u + centerY(s), r = radiusAt(s);
    ctx.strokeStyle = `rgba(24,17,12,${0.34 + belly * 0.3})`;
    ctx.lineWidth = lw(2.6, 1);
    ctx.beginPath();
    ctx.moveTo(px + r * 0.24, py - r);
    ctx.quadraticCurveTo(px - r * 0.32, py, px + r * 0.24, py + r);
    ctx.stroke();
    ctx.strokeStyle = `rgba(238,224,196,${0.28 + belly * 0.22})`;
    ctx.lineWidth = lw(1.1, 0.65);
    ctx.beginPath();
    ctx.moveTo(px + r * 0.24 - 2.2 * u, py - r);
    ctx.quadraticCurveTo(px - r * 0.32 - 2.2 * u, py, px + r * 0.24 - 2.2 * u, py + r);
    ctx.stroke();
    if (len > 70) { // bulu halus di tepi tiap segmen (hero macro)
      ctx.strokeStyle = 'rgba(40,30,22,0.55)'; ctx.lineWidth = lw(0.7, 0.5);
      for (let hb = 0; hb < 4; hb++) {
        const hy = py - r * 0.7 + hb * r * 0.45;
        ctx.beginPath(); ctx.moveTo(px - r * 0.18, hy);
        ctx.lineTo(px - r * 0.18 - 4 * u, hy - 3.5 * u); ctx.stroke();
      }
    }
  }
  // Garis dorsal gelap memanjang di punggung abdomen.
  ctx.strokeStyle = 'rgba(24,17,12,0.4)'; ctx.lineWidth = lw(1.6, 0.8);
  ctx.beginPath();
  for (let i = 0; i <= 12; i++) {
    const s = i / 12, px = -2 * u - s * abLen, py = 1 * u + centerY(s) - radiusAt(s) * 0.62;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  // Kilau dorsal lembut + cahaya isi lemak saat kenyang (merata, bukan belang).
  ctx.beginPath();
  ctx.ellipse(-2 * u - abLen * 0.48, 1 * u + centerY(0.48) - abR * 0.42, abLen * 0.4, abR * 0.34, -0.06, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255,250,235,${0.1 + belly * 0.22})`; ctx.fill();
  ctx.restore();
  // Cerci kecil di ujung abdomen.
  ctx.strokeStyle = dark; ctx.lineWidth = lw(1.2, 0.7); ctx.lineCap = 'round';
  const tipX = -2 * u - abLen, tipY = 1 * u + centerY(1);
  for (const dy of [-2.4, 2.4]) {
    ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.lineTo(tipX - 6 * u, tipY + dy * u); ctx.stroke();
  }

  for (let s = 0; s < 3; s++) leg(s, 1); // kaki dekat di depan pangkal abdomen

  // ---- Toraks kecil membungkuk (jauh lebih kecil dari abdomen).
  ctx.beginPath(); ctx.ellipse(9 * u, -3 * u, 10.5 * u, 7.8 * u, -0.38, 0, Math.PI * 2);
  ctx.fillStyle = lerpRgb(bodyMid, bodyDark, 0.35); ctx.fill();
  ctx.beginPath(); ctx.ellipse(5 * u, -8 * u, 6.8 * u, 3.6 * u, -0.42, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(232,220,198,0.3)'; ctx.fill(); // sisik pucat di punggung toraks
  if (len > 70) { // garis scutum + haltere (tongkat berknop, ciri Diptera)
    ctx.strokeStyle = 'rgba(232,220,198,0.5)'; ctx.lineWidth = lw(1.4, 0.7);
    ctx.beginPath(); ctx.moveTo(0, -11 * u);
    ctx.quadraticCurveTo(9 * u, -14 * u, 17 * u, -8 * u); ctx.stroke();
    ctx.strokeStyle = dark; ctx.lineWidth = lw(1.2, 0.7);
    ctx.beginPath(); ctx.moveTo(-1 * u, -4 * u);
    ctx.quadraticCurveTo(-7 * u, -9 * u, -11 * u, -8 * u); ctx.stroke();
    ctx.beginPath(); ctx.arc(-12 * u, -8 * u, lw(2.4, 1.1), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(238,226,200,0.95)'; ctx.fill();
  }
  ctx.strokeStyle = 'rgba(30,24,20,0.65)'; ctx.lineWidth = lw(0.9, 0.6);
  for (let i = 0; i < 5; i++) { // bulu toraks halus
    const bx = (2 + i * 3.4) * u, by = (-11 + Math.abs(i - 2) * 1.6) * u;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - 2.5 * u, by - 5 * u); ctx.stroke();
  }

  // ---- Kepala kecil, mata majemuk besar mendominasi (khas nyamuk).
  ctx.beginPath(); ctx.arc(24 * u, -6 * u, 6.2 * u, 0, Math.PI * 2); ctx.fillStyle = dark; ctx.fill();
  for (const dy of [-3.4, 2.6]) {
    const ex = 27 * u, ey = (-6 + dy * 0.8) * u, erx = 4.8 * u, ery = 4 * u;
    const eg = ctx.createRadialGradient(ex + erx * 0.35, ey - ery * 0.4, erx * 0.15, ex, ey, erx * 1.15);
    eg.addColorStop(0, '#9c4a34'); eg.addColorStop(0.55, '#5d2b20'); eg.addColorStop(1, '#33160f');
    ctx.beginPath(); ctx.ellipse(ex, ey, erx, ery, 0.35, 0, Math.PI * 2);
    ctx.fillStyle = eg; ctx.fill();
    if (len > 70) { // faset mata majemuk: titik-titik heksagonal kasar ter-clip
      ctx.save();
      ctx.beginPath(); ctx.ellipse(ex, ey, erx, ery, 0.35, 0, Math.PI * 2); ctx.clip();
      for (let fx = -3; fx <= 3; fx++) for (let fy = -3; fy <= 3; fy++) {
        const px = ex + fx * erx * 0.3 + (fy % 2) * erx * 0.15, py = ey + fy * ery * 0.3;
        ctx.beginPath(); ctx.arc(px, py, Math.max(0.8, erx * 0.085), 0, Math.PI * 2);
        ctx.fillStyle = (fx + fy) % 2 ? 'rgba(255,190,150,0.34)' : 'rgba(20,8,6,0.4)';
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.beginPath(); ctx.ellipse(ex, ey, erx, ery, 0.35, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(24,12,8,0.8)'; ctx.lineWidth = lw(1.1, 0.65); ctx.stroke();
    ctx.beginPath(); ctx.arc(30.8 * u, (-8.2 + dy) * u, 1.6 * u, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,232,212,0.95)'; ctx.fill();
    ctx.beginPath(); ctx.arc(27 * u, (-3.6 + dy) * u, 0.8 * u, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,210,180,0.55)'; ctx.fill();
  }

  // ---- Antena panjang berbulu halus, menyapu ke depan-atas.
  ctx.strokeStyle = dark; ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const ax = 30 * u, ay = (-12 + side * 2.5) * u, bx = 56 * u, by = (-30 + side * 8) * u;
    ctx.lineWidth = lw(1.5, 0.8);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(46 * u, (-27 + side * 4) * u, bx, by); ctx.stroke();
    ctx.lineWidth = lw(0.8, 0.55);
    ctx.strokeStyle = 'rgba(52,42,34,0.75)';
    for (let i = 1; i <= 6; i++) {
      const px = mix(ax, bx, i / 7), py = mix(ay, by, i / 7) - 3 * u;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 3.5 * u, py - 6.5 * u); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 3.5 * u, py - 6 * u); ctx.stroke();
    }
    ctx.strokeStyle = dark;
  }

  // ---- Proboscis: jarum panjang lurus (ciri penentu nyamuk), menaper ke
  // ujung; palp pendek di kedua sisinya. Sudut mengikuti prob.
  const pa = mix(-0.18, 0.92, prob);
  ctx.save(); ctx.translate(31 * u, -2 * u); ctx.rotate(pa);
  ctx.strokeStyle = 'rgba(52,40,30,0.9)'; ctx.lineWidth = lw(1.6, 0.8); ctx.lineCap = 'round';
  for (const side of [-1, 1]) { // palp pendek
    ctx.beginPath(); ctx.moveTo(0, side * 2.6 * u);
    ctx.quadraticCurveTo(10 * u, side * 5 * u, 17 * u, side * 6.5 * u); ctx.stroke();
  }
  const pLen = 42 * u, pHalf = Math.max(0.65, 1.85 * u);
  ctx.beginPath();
  ctx.moveTo(-2 * u, -pHalf); ctx.lineTo(pLen, 0); ctx.lineTo(-2 * u, pHalf); ctx.closePath();
  ctx.fillStyle = '#211812'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, -pHalf * 0.45); ctx.lineTo(pLen * 0.94, 0);
  ctx.strokeStyle = 'rgba(196,172,140,0.55)'; ctx.lineWidth = lw(0.8, 0.55); ctx.stroke();
  if (len > 70) { // stylet ganda + ruas selubung labium
    ctx.strokeStyle = 'rgba(220,196,160,0.7)'; ctx.lineWidth = lw(0.75, 0.5);
    ctx.beginPath(); ctx.moveTo(2 * u, pHalf * 0.4); ctx.lineTo(pLen * 0.9, pHalf * 0.12); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,96,70,0.6)';
    for (const q of [0.22, 0.45, 0.68]) {
      ctx.beginPath(); ctx.moveTo(pLen * q, -pHalf * (1 - q) * 0.9);
      ctx.lineTo(pLen * q, pHalf * (1 - q) * 0.9); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(1 * u, 0, lw(2.6, 1.1), 0, Math.PI * 2); // pangkal proboscis
    ctx.fillStyle = '#3a2a1e'; ctx.fill();
  }
  if (prob > 0.6) { // tetes lemak krem pucat naik di proboscis
    const q = mod(t * 1.4 + seed, 1);
    const fade = Math.sin(Math.PI * q);
    ctx.beginPath(); ctx.arc(mix(50, 5, q) * u, 0, Math.max(0.4, 3 * u * fade), 0, Math.PI * 2);
    ctx.fillStyle = `rgba(240,226,192,${0.95 * fade})`; ctx.fill();
  }
  ctx.restore();

  // ---- Sayap dekat + dua salinan blur kepak (atas & bawah) = gerak terbaca.
  wing(false, -0.7);
  wing(false, 0.7);
  wing(false, 0);
  ctx.restore();
}

// Lintasan terbang organik: orbit + noise sinus tak-sepadan + drift attractor.
// Bukan sinus murni; deterministik dari (seed,t).
export function swarmPos(seed: number, t: number, center: V3, radius: number, attract = 1): V3 {
  const a = t * (0.5 + rnd(seed * 3 + 1) * 0.62) + seed * 2.399; // golden angle sebaran
  // Cangkang berongga: radius minimum 0,66R — pusat (wajah/tangan/badan aktor
  // di tengah cincin) tidak pernah tertutup gumpalan; individu terpisah jelas.
  const shell = 0.66 + 0.44 * rnd(seed * 5 + 2);
  const r = radius * shell * (1 - 0.16 * attract * (0.5 + 0.5 * Math.sin(t * 0.37 + seed)));
  const wob = 0.13 * radius;
  // Lapisan ketinggian per individu (3 strata) agar tidak sebidang rapat.
  const strata = (Math.floor(rnd(seed * 7 + 3) * 3) - 1) * 0.22 * radius;
  return [
    center[0] + Math.cos(a) * r + Math.sin(t * 1.6 + seed * 1.3) * wob + Math.sin(t * 2.9 + seed * 4.1) * wob * 0.25,
    center[1] + strata + Math.sin(a * 1.31 + seed) * r * 0.3 + Math.sin(t * 2.2 + seed * 2.7) * wob * 0.6,
    center[2] + Math.sin(a) * r * 0.72 + Math.cos(t * 1.4 + seed * 0.9) * wob,
  ];
}
export const headingOf = (p0: V3, p1: V3) => Math.max(-0.55, Math.min(0.55, Math.atan2(-(p1[1] - p0[1]), Math.abs(p1[0] - p0[0]) + 0.02))); // pitch ter-clamp
export const flipOf = (p0: V3, p1: V3) => p1[0] < p0[0]; // badan menghadap arah gerak, anti terbang mundur
export const clamp01 = clamp;
