import {renderRig} from './engine/rig/rig.mjs';
import {gait} from './engine/rig/motion.mjs';
import {Cam, V3, project, clamp, ease, mod, pulse} from './engine/math';

export interface Actor {
  character: 'Adam' | 'Nara' | 'Dimas' | 'Raka';
  point: V3;            // anchor tanah (kaki)
  heightM: number;      // tinggi dunia terkunci per karakter
  expression: string;
  expression2?: string;      // ekspresi tujuan crossfade
  expressionBlend?: number;  // 0..1
  action: string;
  phase?: number;
  widthScale?: number;  // bulking: badan lebih lebar, anatomi tetap terhubung
  cheekSwell?: number;  // 0..1 bengkak pipi kanan karakter (kiri layar)
  belly?: number;       // 0..1 perut menonjol (di atas jas, terhubung badan)
  cap?: boolean;        // topi petugas klinik
  racket?: boolean;     // raket nyamuk elektrik di tangan kanan
  view?: 'front' | 'back' | 'side' | 'threequarter';
  flip?: boolean;
}

type Pose = Record<string, unknown>;
// Acting asimetris: satu lengan aktif, lengan lain turun/tekuk natural.
// Konvensi rig front: R = kiri layar (sudut + mengangkat keluar, lower +
// menekuk forearm ke atas-masuk), L = kanan layar (tanda terbalik).
// Posisi tangan target dihitung FK dari pivot master 410x810 supaya tangan
// tetap di dalam kanvas dan tidak menutupi wajah. Urutan gerak tiap aksi:
// mata memimpin (eye) -> anticipation squash (ant) -> lengan/badan (act)
// -> forearm/kepala menyusul (lag) -> osilasi settle (over).
// Urutan key-pose sepanjang shot: interpolasi smoothstep antar kunci.
// Pose terus BERKEMBANG mengikuti beat, tidak ada siklus sine identik
// yang berulang (akar keluhan glitch v1).
const seq = (u: number, keys: [number, number][]): number => {
  if (u <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (u <= keys[i][0]) {
      const [u0, v0] = keys[i - 1], [u1, v1] = keys[i];
      const x = clamp((u - u0) / Math.max(1e-6, u1 - u0)); return v0 + (v1 - v0) * (0.32 * x + 0.68 * ease(x));
    }
  }
  return keys[keys.length - 1][1];
};

function poseFor(a: Actor, t: number, u: number, frame: number): Pose {
  const ph = a.phase ?? 0, tt = t + ph;
  // Kedip cosine halus, periode bervariasi per aktor (bukan segitiga 3,7 dtk sama semua).
  const blinkPeriod = 3.1 + ((Math.round(ph * 10) % 5) * 0.37);
  const blinkPhase = mod(tt + 1.3, blinkPeriod);
  const blink = blinkPhase < 0.24 ? Math.sin((blinkPhase / 0.24) * Math.PI) ** 2 * 0.92 : 0;
  const lp = (x: number, y: number, k: number) => x + (y - x) * k;
  const eye = pulse(u, 0.02, 0.16);
  const ant = ease(clamp(u / 0.09)) * (1 - ease(clamp((u - 0.09) / 0.16)));
  const act = pulse(u, 0.07, 0.38);
  const lag = pulse(u, 0.15, 0.52);
  const over = u > 0.38 ? Math.exp(-3.2 * (u - 0.38)) * Math.sin((u - 0.38) * 11) * (1 - Math.exp(-(u - 0.38) * 16)) : 0;
  const breath = (Math.sin(tt * 1.85) + 0.35 * Math.sin(tt * 3.07 + 1.1)) / 1.35; // napas tak-sepadan, bukan sine murni
  // Idle dasar asimetris: R lebih lurus, L lebih menekuk; sway tak sefase.
  const idle = {Ru: 7, Rl: -16, Lu: -11, Ll: 22};
  const angles: Record<string, number> = {
    'upper-body': 1.1 * breath,
    head: 1.5 * Math.sin(tt * 1.15 + 0.6) + 0.6 * Math.sin(tt * 2.3),
    'arm-R-upper': idle.Ru + 2.2 * breath,
    'arm-R-lower': idle.Rl + 2.2 * Math.sin(tt * 1.85 - 0.6) + 0.8 * Math.sin(tt * 2.9),
    'arm-L-upper': idle.Lu + 1.3 * Math.sin(tt * 1.85 + 0.9),
    'arm-L-lower': idle.Ll + 1.8 * Math.sin(tt * 1.7 + 0.3) + 0.7 * Math.sin(tt * 3.1 + 2),
  };
  const hands: Record<string, {pose: string; rotation?: number}> = {};
  let shift: [number, number] = [1.4 * Math.sin(tt * 0.9) + 0.5 * Math.sin(tt * 2.1), 1.6 + 0.9 * breath];
  const look: [number, number] = [Math.sin(tt * 0.55) * 1.4 + 0.5 * Math.sin(tt * 1.4), 0.35 * Math.sin(tt * 0.8)];
  // Lengan menuju target: upper arm ikut act, forearm menyusul lag.
  const arm = (s: 'R' | 'L', uT: number, lT: number, kU = act, kL = lag, dU = 0, dL = 0) => {
    angles[`arm-${s}-upper`] = lp(s === 'R' ? idle.Ru : idle.Lu, uT, kU) + dU;
    angles[`arm-${s}-lower`] = lp(s === 'R' ? idle.Rl : idle.Ll, lT, kL) + dL;
  };
  const body = (ub: number, head: number, lx: number, ly: number, sx: number, sy: number, kB = act, kH = lag) => {
    angles['upper-body'] = lp(1.1 * breath, ub, kB) + 0.7 * breath * kB;
    angles.head = lp(angles.head, head, kH) + (1.5 * Math.sin(tt * 1.15 + 0.6) + 0.6 * Math.sin(tt * 2.3)) * 0.35 * kH;
    look[0] = lp(look[0], lx, eye) + Math.sin(tt * 0.55) * 0.5 * eye; look[1] = lp(look[1], ly, eye) + 0.35 * Math.sin(tt * 0.8) * 0.5 * eye;
    shift = [lp(shift[0], sx, kB), lp(shift[1], sy, kB) + 4.5 * ant];
  };
  switch (a.action) {
    case 'reveal': { // kaget: R menjaga dekat pipi, L turun ke belakang, badan recoil menjauh
      const snap = pulse(u, 0.05, 0.26), snapLag = pulse(u, 0.11, 0.38);
      arm('R', 58, 42, snap, snapLag, 0, 7 * over); hands.R = {pose: 'open_palm', rotation: 18};
      arm('L', -3, 32, snap, snapLag, 1.5 * breath, 0);
      body(3.5, -4.5, -2.6, -0.6, 5, 2.2); angles.head += 2 * over; break; }
    case 'point': { // menunjuk diagonal atas-kiri, L di pinggang, badan condong ke target
      const jab = seq(u, [[0, 0], [0.42, 0], [0.55, 1], [0.68, 0.15], [0.82, 0.8], [1, 0.3]]);
      arm('R', 62, 48, act, lag, -10 * ant, -6 * jab * act); hands.R = {pose: 'point', rotation: 25};
      arm('L', -18, 38); hands.L = {pose: 'relaxed'};
      body(-4, -3.5, -2.8, -0.8, -5, 2.4); break; }
    case 'explain': { // ngobrol: R telapak ke atas di pinggang berdenyut, L turun ikut beat lawan fase
      const beat = seq(u, [[0, 0], [0.3, 0.9], [0.48, -0.5], [0.66, 0.75], [0.84, -0.25], [1, 0.45]]);
      arm('R', -12, -48, act, lag, 3 * seq(u, [[0,0],[0.36,1],[0.6,-0.6],[0.85,0.7],[1,0.2]]) * act, 9 * beat * act);
      hands.R = {pose: 'open_palm', rotation: -12};
      arm('L', -10, 26, act, lag, -4 * Math.max(0, -beat) * act, -5 * Math.max(0, beat) * act);
      body(2, seq(u, [[0,0],[0.35,2.5],[0.62,-1.8],[0.85,1.6],[1,0.6]]), -2.2, 0.3, -3 + seq(u, [[0,0],[0.4,1.5],[0.75,-1.2],[1,0.5]]), 2); break; }
    case 'wave': { // R melambai tinggi di samping kepala, L turun; kepala miring ke arah lambaian
      arm('R', 118, 18, act, lag, seq(u, [[0,0],[0.3,-4],[0.45,5],[0.6,-4],[0.75,4],[0.9,-2],[1,1]]) * act, seq(u, [[0,0],[0.28,13],[0.42,-11],[0.56,12],[0.7,-9],[0.84,7],[1,0]]) * act);
      hands.R = {pose: 'wave', rotation: 8};
      arm('L', -8, 20, act, lag, 1.5 * breath, 0);
      body(-2.5, -4, -1.6, -0.4, -2, 1.4 + seq(u, [[0,0],[0.35,1.2],[0.55,0.3],[0.78,1.0],[1,0.5]]) * act); break; }
    case 'window': { // front: mencari nyamuk, tangan menjauh dari kepala; back: membuka jendela
      const push = seq(u, [[0, 0.15], [0.3, 0.9], [0.48, 0.45], [0.68, 1], [0.86, 0.6], [1, 0.85]]);
      if (a.view === 'back') {
        // Kedua lengan meraih kusen dengan siku menekuk lebar, tangan terpisah
        // jauh dari kepala (siluet terbaca, tidak menempel rambut).
        arm('R', 96, 34, act, lag, 4 * push * act, -3 * push * act); hands.R = {pose: 'open_palm'};
        arm('L', -84, -34, act, lag, -4 * (1 - push) * act, 3 * (1 - push) * act); hands.L = {pose: 'open_palm'};
        const [ru, rl] = [angles['arm-R-upper'], angles['arm-R-lower']];
        angles['arm-R-upper'] = angles['arm-L-upper']; angles['arm-R-lower'] = angles['arm-L-lower'];
        angles['arm-L-upper'] = ru; angles['arm-L-lower'] = rl;
      } else {
        // Mencari nyamuk: R telapak terbuka setinggi bahu di luar siluet kepala,
        // menyapu dua beat; L turun menekuk di pinggang. Tidak ada tangan di pipi/kepala.
        arm('R', 84, 46, act, lag, 7 * push * act, -6 * push * act); hands.R = {pose: 'open_palm', rotation: 48};
        arm('L', -16, 34, act, lag, -2 * (1 - push) * act, 3 * (1 - push) * act); hands.L = {pose: 'relaxed'};
      }
      body(-4.5 - 1.5 * push * act, -6, -1.8, -1.9, -4.5, 1.1 + 1.6 * push * act);
      break; }
    case 'slap': { // menepuk: coil mundur -> ayun menyilang turun -> recoil; L counterbalance
      const k = pulse(u, 0.06, 0.34), f = pulse(u, 0.34, 0.58), rec = pulse(u, 0.58, 0.88);
      const Ru = lp(lp(lp(idle.Ru, 78, k), -6, f), -16, rec * 0.75);
      const Rl = lp(lp(lp(idle.Rl, 66, k), 72, f), 40, rec * 0.75);
      angles['arm-R-upper'] = Ru; angles['arm-R-lower'] = Rl + 2.5 * Math.sin(u * 40) * rec * (1 - rec) * (1 - rec);
      hands.R = {pose: 'open_palm', rotation: -8};
      arm('L', lp(-2, 8, f), lp(36, 44, f), Math.max(k, f), Math.max(k, f));
      angles['upper-body'] = 5 * k - 12 * f + 5 * rec + 0.7 * breath;
      angles.head = lp(angles.head, -5, k) + 3 * f;
      look[0] = lp(look[0], -2.8, eye); look[1] = lp(look[1], 0.6, eye);
      shift = [4 * k - 9 * f + 4 * rec, 1.6 + 4 * k - 1.5 * f + 1.5 * rec]; break; }
    case 'touchCheek': { // R ragu menyentuh sisi pipi bengkak (di luar tonjolan), L menggenggam pinggang
      arm('R', 58, 100, act, lag, 0, seq(u, [[0,0],[0.4,4.5],[0.62,1],[0.85,3.5],[1,2]]) * act + 4 * over);
      hands.R = {pose: 'open_palm', rotation: -16};
      arm('L', 16, 52); hands.L = {pose: 'relaxed'};
      body(-2.5, -6.5, -2.4, 1.1, -3.5, 3);
      angles.head += seq(u, [[0,0],[0.38,1.7],[0.66,-1.2],[0.88,1.0],[1,0.4]]) * act; break; }
    case 'protect': { // lengan menyilang menutupi perut, meremas berdenyut, badan condong waspada
      const squeeze = seq(u, [[0, 0.3], [0.35, 1], [0.55, 0.55], [0.78, 0.95], [1, 0.7]]);
      arm('R', -26, -66, lag, lag, 0, -6 * squeeze * lag); hands.R = {pose: 'fist'};
      arm('L', 30, 62, lag, lag, 0, 6 * squeeze * lag); hands.L = {pose: 'fist'};
      body(3.5, 5, 2.2, 1.4, 1.5, 3.2, lag, lag); break; } // lag: masuk dari flex di tengah shot tanpa pop
    case 'flex': { // double-bicep tak simetris: R lebih tinggi, pump bergantian lawan fase
      const pump = seq(u, [[0, 0], [0.3, 1], [0.48, -0.55], [0.68, 0.85], [0.86, -0.3], [1, 0.5]]);
      arm('R', 74, 58, act, lag, 2 * pump * act, 7 * pump * act); hands.R = {pose: 'fist'};
      arm('L', -66, -58, act, lag, 2 * pump * act, 7 * pump * act); hands.L = {pose: 'fist'};
      body(-3, -4, -2.6, -0.5, -3, 2.6 + 1.1 * Math.abs(pump) * act); break; }
    case 'flexProtect': { // Dimas: flex -> kaget -> protect, di-blend kontinu (v1 snap 1 frame)
      const k = ease(clamp((u - 0.30) / 0.20));
      const pump = seq(u, [[0, 0], [0.22, 1], [0.38, -0.4], [0.55, 0.3], [1, 0.55]]);
      const squeeze = seq(u, [[0, 0.3], [0.55, 1], [0.75, 0.6], [1, 0.85]]);
      const flexR: [number, number] = [74 + 2 * pump, 58 + 7 * pump];
      const flexL: [number, number] = [-66 + 2 * pump, -58 + 7 * pump];
      const protR: [number, number] = [-26, -66 - 6 * squeeze];
      const protL: [number, number] = [30, 62 + 6 * squeeze];
      const enter = Math.max(act, k); // pose masuk lalu blend, tanpa lompat
      angles['arm-R-upper'] = lp(idle.Ru, lp(flexR[0], protR[0], k), enter);
      angles['arm-R-lower'] = lp(idle.Rl, lp(flexR[1], protR[1], k), Math.max(lag, k));
      angles['arm-L-upper'] = lp(idle.Lu, lp(flexL[0], protL[0], k), enter);
      angles['arm-L-lower'] = lp(idle.Ll, lp(flexL[1], protL[1], k), Math.max(lag, k));
      hands.R = {pose: 'fist'}; hands.L = {pose: 'fist'};
      body(lp(-3, 3.5, k), lp(-4, 5, k), lp(-2.6, 2.2, k), lp(-0.5, 1.4, k), lp(-3, 1.5, k), lp(2.6, 3.2, k));
      break; }
    case 'chase': // lari mengejar (gait = view samping master, tanpa pack wajah/tangan)
      return {character: a.character, ...gait(frame + Math.round(ph * 30), true).pose, prefix: 'x'};
    case 'walk':
      return {character: a.character, ...gait(frame + Math.round(ph * 30)).pose, prefix: 'x'};
    case 'scale': { // di timbangan: menunduk, goyang menyeimbangkan, lengan tak simetris
      const wob = seq(u, [[0, 0], [0.28, 0.9], [0.5, -0.7], [0.72, 0.55], [0.9, -0.3], [1, 0.15]]) * act;
      arm('R', 16, -8, act, lag, 5 * wob, -3 * wob);
      arm('L', -6, 34, act, lag, 5 * wob, 3 * wob);
      body(4.5 + 2.2 * wob, 7.5, 0.6, 1.9, seq(u, [[0,0],[0.35,2.6],[0.65,-2.2],[1,0.8]]) * act, 3.4); break; }
    case 'present': { // petugas mempersilakan: R telapak terbuka menyapu, L memegang clipboard di pinggang
      arm('R', 58, 44, act, lag, seq(u, [[0,0],[0.38,3.6],[0.66,-2.8],[0.88,2.4],[1,0.8]]) * act, seq(u, [[0,0],[0.45,3.2],[0.74,-2.4],[1,1.2]]) * act);
      hands.R = {pose: 'open_palm', rotation: 33};
      arm('L', 10, 50); hands.L = {pose: 'hold_clipboard'};
      body(-2, 2, -1.8, 0.1, -1.5, 2); angles.head += 3 * ant; break; }
    case 'cta': { // menunjuk kamera berdenyut + jempol L terangkat, badan memantul ringan
      const thrust = seq(u, [[0, 0.2], [0.32, 1], [0.5, 0.35], [0.7, 0.95], [0.88, 0.5], [1, 0.75]]);
      arm('R', 64, 42, act, lag, 0, -10 * thrust * act); hands.R = {pose: 'point', rotation: 24};
      arm('L', -58, -42, act, lag, -3 * thrust * act, -4 * (1 - thrust) * act); hands.L = {pose: 'thumbs_up'};
      body(-2 + seq(u, [[0,0],[0.36,1.4],[0.62,-1.1],[0.86,0.9],[1,0.3]]) * act, -2.5, 0, 0,
        seq(u, [[0,0],[0.4,1.8],[0.72,-1.5],[1,0.6]]) * act, 1.2 + 2.0 * (1 - thrust) * act); break; }
    default: break; // idle bernapas + sway asimetris (sudut dasar di atas)
  }
  // IK kaki: shift y negatif / x besar tanpa squash = kaki tak terjangkau.
  // Semua pose front memakai pack tangan yang sama (skala 1,42 di renderer):
  // tangan tidak mengecil/membesar saat action berganti.
  if (!hands.R) hands.R = {pose: 'relaxed'};
  if (!hands.L) hands.L = {pose: 'relaxed'};
  const floorY = 0.8 + 1.2 * ease(clamp((Math.abs(shift[0]) - 3) / 3));
  shift = [shift[0], floorY + Math.log1p(Math.exp(Math.max(-20, Math.min(20, shift[1] - floorY))))];
  return {character: a.character, expression: a.expression, angles, hands, shift, blink, look,
    plantFeet: true, foreground: Object.keys(hands), prefix: 'x'};
}

const imgCache = new Map<string, Promise<HTMLImageElement>>();
function svgImage(svg: string): Promise<HTMLImageElement> {
  let h = 2166136261; for (let i = 0; i < svg.length; i++) { h ^= svg.charCodeAt(i); h = Math.imul(h, 16777619); }
  const key = svg.length + ':' + (h >>> 0); // hash seluruh SVG, anti tabrakan pose
  let p = imgCache.get(key);
  if (!p) {
    p = new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = rej;
      const big = svg.replace(/viewBox="0 0 410 810"/, 'viewBox="-95 -15 600 840"').replace(/width="410"/, 'width="1200"').replace(/height="810"/, 'height="1680"'); // padding: tangan terangkat tidak terpotong viewBox
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(big);
    });
    if (imgCache.size > 240) imgCache.clear(); // buffer segar, anti bocor antar-frame
    imgCache.set(key, p);
  }
  return p;
}

export interface DrawnActor {heightPx: number; heightPct: number; depth: number; headXY: [number, number]}
export async function drawActor(ctx: CanvasRenderingContext2D, cam: Cam, a: Actor, t: number, u: number, frame: number, idx: number, opts: {noShadow?: boolean} = {}): Promise<DrawnActor> {
  const pose = poseFor(a, t, u, frame);
  pose.prefix = 'a' + idx;
  if (a.view && a.view !== 'front') { pose.view = a.view; delete pose.expression; delete pose.hands; delete pose.plantFeet; delete pose.foreground; }
  const {svg, attachments} = renderRig(pose) as unknown as {svg: string; attachments: Record<string, [number, number]>};
  const img = await svgImage(svg);
  // Crossfade ekspresi (anti snap wajah 1 frame, mis. Dimas excited->worried).
  let img2: HTMLImageElement | null = null;
  const eBlend = a.expression2 ? clamp(a.expressionBlend ?? 0) : 0;
  if (a.expression2 && eBlend > 0.001 && eBlend < 0.999 && (!a.view || a.view === 'front')) {
    const pose2 = {...pose, expression: a.expression2};
    img2 = await svgImage((renderRig(pose2) as unknown as {svg: string}).svg);
  } else if (a.expression2 && eBlend >= 0.999 && (!a.view || a.view === 'front')) {
    img2 = await svgImage((renderRig({...pose, expression: a.expression2}) as unknown as {svg: string}).svg);
  }
  const [fx, fy, depth] = project(cam, a.point);
  const heightPx = (cam.focal * a.heightM) / depth; // skala dari kamera, bukan speaker-scale
  const unit = heightPx / 810;
  const wPx = 600 * unit * (a.widthScale ?? 1);
  const x0 = fx - 300 * unit * (a.widthScale ?? 1), y0 = fy - 825 * unit;
  ctx.save();
  if (a.flip) { ctx.translate(fx, 0); ctx.scale(-1, 1); ctx.translate(-fx, 0); }
  // Bayangan kontak wajib di anchor kaki (kecuali refleksi cermin).
  const rx = 410 * unit * 0.52;
  if (!opts.noShadow) {
  const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, rx);
  g.addColorStop(0, 'rgba(8,12,20,0.36)'); g.addColorStop(1, 'rgba(8,12,20,0)');
  ctx.save(); ctx.translate(fx, fy); ctx.scale(1, 0.26); ctx.translate(-fx, -fy);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fx, fy, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  if (img2 && eBlend >= 0.999) ctx.drawImage(img2, x0, y0, wPx, 840 * unit);
  else { ctx.drawImage(img, x0, y0, wPx, 840 * unit);
    if (img2) { ctx.save(); ctx.globalAlpha = eBlend; ctx.drawImage(img2, x0, y0, wPx, 840 * unit); ctx.restore(); } }
  const sx = unit * (a.widthScale ?? 1), sy = unit;
  // Perut menonjol terhubung badan (di atas jas, mengikuti anchor torso).
  if (a.belly) {
    const pShift = (pose.shift ?? [0, 0]) as [number, number];
    const bx = fx + pShift[0] * sx, by = fy - heightPx * 0.455 + pShift[1] * sy, br = 410 * sx * 0.235 * a.belly;
    const bg = ctx.createRadialGradient(bx - br * 0.3, by - br * 0.35, br * 0.1, bx, by, br);
    bg.addColorStop(0, '#f7e8d2'); bg.addColorStop(0.75, '#eccfa8'); bg.addColorStop(1, '#cfa87e');
    ctx.beginPath(); ctx.ellipse(bx, by, br, br * 0.88, 0, 0, Math.PI * 2); ctx.fillStyle = bg; ctx.fill();
    ctx.beginPath(); ctx.ellipse(bx, by, br, br * 0.88, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(160,120,80,0.45)'; ctx.lineWidth = Math.max(1.5, heightPx * 0.003); ctx.stroke();
    ctx.beginPath(); ctx.arc(bx, by + br * 0.12, br * 0.07, 0, Math.PI * 2); ctx.fillStyle = 'rgba(170,125,85,0.8)'; ctx.fill();
  }
  // Bengkak pipi kanan karakter (kiri layar): DEFORMASI kontur wajah, bukan
  // lingkaran tempelan. Digambar di koordinat master rig (410x810) mengikuti
  // rotasi upper-body + kepala dan shift pose, supaya menempel pada wajah.
  // Anatomi master (front): mata kanan pusat (169,217) r~19 -> tepi bawah
  // y~237; tepi wajah kiri x~101; mulut mulai x~190; dagu y~328.
  // Bentuk bengkak: hanya pipi BAWAH-SAMPING (atasnya y>=244, jauh di bawah
  // mata sehingga mata utuh terlihat), menonjol keluar melewati garis rahang
  // kiri sebanding cheekSwell, lalu menyatu kembali ke dagu. Sisi dalam
  // (ke arah hidung/mulut) memudar gradien ke transparan di atas kulit asli
  // berwarna sama (#ffceaa->#ffc49d), jadi tidak ada tepi lingkaran; hanya
  // siluet luar yang diberi garis kontur sangat lembut.
  if (a.cheekSwell && (!a.view || a.view === 'front')) {
    const s = clamp(a.cheekSwell);
    const g = Math.pow(s, 0.9); // pertumbuhan bertahap
    const out = 34 * g;         // tonjolan keluar melewati rahang (px master)
    const skin: Record<Actor['character'], [string, string]> = {
      Adam: ['255,206,170', '255,196,157'], Nara: ['250,208,173', '234,178,141'],
      Dimas: ['221,166,121', '195,137,97'], Raka: ['248,196,154', '234,176,134'],
    };
    const [skinHi, skinLo] = skin[a.character];
    const angles = (pose.angles ?? {}) as Record<string, number>;
    const shift = (pose.shift ?? [0, 0]) as [number, number];
    ctx.save();
    ctx.translate(x0 + 95 * sx, y0 + 15 * sy); ctx.scale(sx, sy);
    ctx.translate(shift[0], shift[1]);
    // Pivot front master: upper-body (212,552), head (212,320).
    ctx.translate(212, 552); ctx.rotate(((angles['upper-body'] ?? 0) * Math.PI) / 180); ctx.translate(-212, -552);
    ctx.translate(212, 320); ctx.rotate(((angles.head ?? 0) * Math.PI) / 180); ctx.translate(-212, -320);
    // Jalur pipi: mulai di bawah mata (dalam), turun mengikuti sisi wajah,
    // menonjol keluar di pipi bawah, kembali menyatu di rahang/dagu, lalu
    // naik di sisi dalam (berhenti sebelum sudut mulut x=190).
    const topY = 248 - 4 * g; // selalu >=244: di bawah mata, mata tak tertutup
    const cheekPath = () => {
      ctx.beginPath();
      ctx.moveTo(172, topY + 2);
      ctx.quadraticCurveTo(138, topY - 3, 116 - out * 0.45, topY + 8);        // bawah mata -> sisi wajah
      ctx.quadraticCurveTo(101 - out, 272 + 6 * g, 103 - out * 0.92, 292 + 5 * g); // tonjolan terluar pipi bawah
      ctx.quadraticCurveTo(108 - out * 0.45, 314, 140, 322);                  // menyatu ke rahang
      ctx.quadraticCurveTo(168, 326, 178, 302);                               // sisi dalam bawah
      ctx.quadraticCurveTo(184, 276, 172, topY + 2);                          // sisi dalam naik, sebelum mulut
      ctx.closePath();
    };
    cheekPath();
    // Gradien horizontal: opak di tonjolan luar (kulit baru di luar wajah),
    // memudar ke transparan di sisi dalam agar menyatu dengan kulit asli.
    const cg = ctx.createLinearGradient(96 - out, 0, 188, 0);
    cg.addColorStop(0, `rgba(${skinLo},1)`);
    cg.addColorStop(0.38, `rgba(${skinHi},0.96)`);
    cg.addColorStop(0.72, `rgba(${skinHi},${0.45 * g})`);
    cg.addColorStop(1, `rgba(${skinHi},0)`);
    ctx.fillStyle = cg; ctx.fill();
    // Shading lembut ter-clip bentuk pipi: kilau atas, bayangan bawah rahang,
    // kemerahan gigitan samar di pusat tonjolan (bukan bercak lingkaran keras).
    ctx.save(); cheekPath(); ctx.clip();
    let rg = ctx.createRadialGradient(122 - out * 0.5, 264, 4, 122 - out * 0.5, 264, 52);
    rg.addColorStop(0, `rgba(255,236,214,${0.34 * g})`); rg.addColorStop(1, 'rgba(255,236,214,0)');
    ctx.fillStyle = rg; ctx.fillRect(60, 236, 140, 100);
    rg = ctx.createRadialGradient(126 - out * 0.4, 316, 4, 126 - out * 0.4, 316, 58);
    rg.addColorStop(0, `rgba(196,118,78,${0.3 * g})`); rg.addColorStop(1, 'rgba(196,118,78,0)');
    ctx.fillStyle = rg; ctx.fillRect(60, 262, 140, 72);
    rg = ctx.createRadialGradient(118 - out * 0.55, 286, 2, 118 - out * 0.55, 286, 30 + 12 * g);
    rg.addColorStop(0, `rgba(233,116,96,${0.4 * g})`); rg.addColorStop(1, 'rgba(233,116,96,0)');
    ctx.fillStyle = rg; ctx.fillRect(60, 246, 130, 86);
    // Lipatan pipi samar mengikuti kontur (menegaskan deformasi, bukan tempelan).
    ctx.beginPath();
    ctx.moveTo(150 - out * 0.25, 258);
    ctx.quadraticCurveTo(140 - out * 0.4, 284, 150 - out * 0.2, 306);
    ctx.strokeStyle = `rgba(205,132,92,${0.2 * g})`; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.stroke();
    ctx.restore();
    // Garis siluet HANYA di tepi luar tonjolan, sangat lembut (2 lapis).
    for (const [wdt, al] of [[5, 0.1], [2, 0.26]] as const) {
      ctx.beginPath();
      ctx.moveTo(116 - out * 0.45, topY + 8);
      ctx.quadraticCurveTo(101 - out, 272 + 6 * g, 103 - out * 0.92, 292 + 5 * g);
      ctx.quadraticCurveTo(108 - out * 0.45, 314, 140, 322);
      ctx.strokeStyle = `rgba(198,124,84,${al * g})`; ctx.lineWidth = wdt; ctx.lineCap = 'round'; ctx.stroke();
    }
    ctx.restore();
  }
  if (a.cap) { // topi petugas: mengikuti posisi kepala master
    const cShift = (pose.shift ?? [0, 0]) as [number, number];
    const cx = fx + cShift[0] * sx, cy = fy - heightPx * 0.938 + cShift[1] * sy;
    ctx.beginPath(); ctx.ellipse(cx, cy, 410 * sx * 0.21, heightPx * 0.035, 0, Math.PI, Math.PI * 2);
    ctx.fillStyle = '#1f6f6b'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, cy, 410 * sx * 0.27, heightPx * 0.014, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#17524f'; ctx.fill();
    ctx.fillStyle = '#f4d398'; ctx.font = `700 ${heightPx * 0.02}px DejaVuSans, sans-serif`;
    ctx.textAlign = 'center'; ctx.fillText('A', cx, cy - heightPx * 0.008);
  }
  if (a.racket) { // raket di titik genggam FK asli; view samping = estimasi titik tangan near
    const att = attachments.R ?? [315, 445];
    const hx = x0 + (att[0] + 95) * sx, hy = y0 + (att[1] + 15) * sy;
    const ang = -0.7 + Math.sin(t * 2.3) * 0.34 + Math.sin(t * 3.9 + 1) * 0.12, L = heightPx * 0.34;
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang);
    ctx.strokeStyle = '#26313d'; ctx.lineWidth = heightPx * 0.012; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -L * 0.42); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -L * 0.72, L * 0.3, L * 0.34, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = heightPx * 0.01; ctx.stroke();
    ctx.strokeStyle = 'rgba(200,225,240,0.75)'; ctx.lineWidth = 1.4;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(i * L * 0.075, -L * 1.02); ctx.lineTo(i * L * 0.075, -L * 0.42); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-L * 0.28, -L * 0.72 + i * L * 0.08); ctx.lineTo(L * 0.28, -L * 0.72 + i * L * 0.08); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
  return {heightPx, heightPct: (heightPx / cam.h) * 100, depth, headXY: [fx, fy - heightPx * 0.87]};
}
