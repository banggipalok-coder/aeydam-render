import {makeCam, project, clamp, mix, ease, lerp3, rnd, mod} from './engine/math';
import {renderMesh, skyGradient} from './engine/mesh';
import {drawMosquito, swarmPos, headingOf, flipOf} from './engine/mosquito';
import {drawActor, DrawnActor} from './characters';
import {SCENES, CAMERAS} from './environments';
import {drawHud} from './hud';
import {shotAt, cueAt, FPS} from './timeline.mjs';

export interface FrameInfo {shotId: string; actors: {character: string; heightPct: number; depth: number}[]}

// Grade sinematik ringan per scene (split-tone warm/cool) + haze kedalaman
// + partikel debu ambient + grain sangat halus. Semua deterministik
// frame-pure (fungsi frame/t/indeks saja, tanpa state/RNG dinding), alpha
// rendah, dan digambar SEBELUM HUD agar tidak menutupi aksi/teks. Partikel
// diredam di zona judul (atas) dan subtitle (bawah).
interface Grade {tint: string; tintA: number; warm: string; cool: string; haze: string; hazeA: number; dust: string; dustN: number; vig: string}
const GRADES: Record<string, Grade> = {
  // Malam: biru dingin, haze biru, debu pucat jarang.
  hook:    {tint: '46,72,128',  tintA: 0.16, warm: '255,190,120', cool: '40,70,140',  haze: '90,120,190',  hazeA: 0.045, dust: '220,232,255', dustN: 46, vig: '6,10,26'},
  hookAdam:{tint: '46,72,128',  tintA: 0.16, warm: '255,190,120', cool: '40,70,140',  haze: '90,120,190',  hazeA: 0.045, dust: '220,232,255', dustN: 46, vig: '6,10,26'},
  bedroom: {tint: '42,66,122',  tintA: 0.15, warm: '255,196,130', cool: '36,64,132',  haze: '84,114,182',  hazeA: 0.050, dust: '214,228,255', dustN: 54, vig: '6,10,26'},
  pov:     {tint: '38,60,116',  tintA: 0.17, warm: '255,186,116', cool: '32,58,126',  haze: '78,108,176',  hazeA: 0.054, dust: '208,224,255', dustN: 60, vig: '5,9,24'},
  // Klinik: teal bersih terang, haze putih-teal tipis.
  clinic:  {tint: '70,150,142', tintA: 0.10, warm: '255,224,170', cool: '90,170,168', haze: '210,240,232', hazeA: 0.036, dust: '255,252,240', dustN: 40, vig: '18,42,44'},
  // Perut/mirror: hangat amber pagi.
  belly:   {tint: '196,128,62', tintA: 0.12, warm: '255,196,116', cool: '120,84,70',  haze: '255,220,168', hazeA: 0.041, dust: '255,238,205', dustN: 48, vig: '42,24,12'},
  mirror:  {tint: '204,142,72', tintA: 0.11, warm: '255,210,140', cool: '130,96,84',  haze: '255,228,182', hazeA: 0.041, dust: '255,242,214', dustN: 44, vig: '44,28,14'},
  // Gym: netral dingin tegas.
  gym:     {tint: '74,96,128',  tintA: 0.11, warm: '255,214,160', cool: '70,100,150', haze: '170,196,228', hazeA: 0.036, dust: '232,240,252', dustN: 42, vig: '14,22,38'},
  // Mikro: merah-magenta dalam, partikel organik melayang lebih banyak.
  micro:   {tint: '150,52,66',  tintA: 0.14, warm: '255,170,130', cool: '110,44,80',  haze: '230,140,140', hazeA: 0.045, dust: '255,214,190', dustN: 72, vig: '34,8,16'},
  // Kota/closing: golden hour hangat.
  park:    {tint: '206,132,66', tintA: 0.12, warm: '255,204,128', cool: '96,110,150', haze: '255,214,160', hazeA: 0.045, dust: '255,240,210', dustN: 56, vig: '40,24,16'},
};

function drawGrade(ctx: CanvasRenderingContext2D, sceneKey: string, frame: number, t: number) {
  const g = GRADES[sceneKey] ?? GRADES.park;
  ctx.save();
  // Haze kedalaman: pita fog horizontal lembut di tengah frame + 3 gumpalan
  // radial yang bergeser sangat lambat (parallax ambient, bukan kabut tebal).
  const band = ctx.createLinearGradient(0, 520, 0, 1500);
  band.addColorStop(0, `rgba(${g.haze},0)`);
  band.addColorStop(0.5, `rgba(${g.haze},${g.hazeA})`);
  band.addColorStop(1, `rgba(${g.haze},0)`);
  ctx.fillStyle = band; ctx.fillRect(0, 520, 1080, 980);
  for (let i = 0; i < 3; i++) {
    const hx = 200 + rnd(i * 31.7 + 7) * 680 + Math.sin(t * 0.11 + i * 2.1) * 46;
    const hy = 640 + i * 260 + Math.cos(t * 0.09 + i * 1.7) * 34;
    const hr = 340 + rnd(i * 13.3) * 220;
    const hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, hr);
    hg.addColorStop(0, `rgba(${g.haze},${g.hazeA * 0.75})`);
    hg.addColorStop(1, `rgba(${g.haze},0)`);
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill();
  }
  // Split-tone: soft-light tint scene + gradien hangat atas / dingin bawah.
  ctx.globalCompositeOperation = 'soft-light';
  ctx.fillStyle = `rgba(${g.tint},${g.tintA * 1.1})`; ctx.fillRect(0, 0, 1080, 1920);
  ctx.globalCompositeOperation = 'source-over';
  const split = ctx.createLinearGradient(0, 0, 0, 1920);
  split.addColorStop(0, `rgba(${g.warm},0.055)`);
  split.addColorStop(0.55, 'rgba(0,0,0,0)');
  split.addColorStop(1, `rgba(${g.cool},0.07)`);
  ctx.fillStyle = split; ctx.fillRect(0, 0, 1080, 1920);
  // Partikel debu ambient: melayang lambat, berkelip halus, ukuran bervariasi;
  // 8 partikel foreground besar sangat transparan (rasa bokeh/DOF ringan).
  for (let i = 0; i < g.dustN + 8; i++) {
    const fgP = i >= g.dustN;
    const s1 = rnd(i * 17.31 + 3.7), s2 = rnd(i * 29.17 + 9.1), s3 = rnd(i * 41.53 + 5.3);
    const drift = fgP ? 26 : 11 + s3 * 15;
    const x = mod(s1 * 1160 + t * drift * (s2 > 0.5 ? 1 : -0.6), 1160) - 40;
    const y = mod(s2 * 1980 - t * (5 + s3 * 9) + Math.sin(t * 0.6 + i * 1.93) * 14, 1980) - 30;
    const r = fgP ? 11 + s3 * 17 : 0.9 + s3 * s3 * 2.6;
    const tw = 0.62 + 0.38 * Math.sin(t * (0.9 + s1 * 1.6) + i * 2.39);
    const zone = 0.32 + 0.68 * Math.min(1, Math.max(0, (Math.min(y - 340, 1500 - y)) / 160)); // redam halus zona judul/subtitle
    const a = (fgP ? 0.028 : 0.05 + s1 * 0.13) * tw * zone;
    if (fgP) {
      const pg = ctx.createRadialGradient(x, y, 0, x, y, r);
      pg.addColorStop(0, `rgba(${g.dust},${a})`); pg.addColorStop(1, `rgba(${g.dust},0)`);
      ctx.fillStyle = pg;
    } else ctx.fillStyle = `rgba(${g.dust},${a})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  // Vignette bertint scene (menggantikan vignette netral lama, kekuatan sama).
  const vg = ctx.createRadialGradient(540, 900, 620, 540, 960, 1420);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(${g.vig},0.30)`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, 1080, 1920);
  // Grain statis seed tetap: grain per-frame v1 = flicker/glitch di mata.
  for (let i = 0; i < 260; i++) {
    const x = rnd(i * 17.31 + 4.7) * 1080;
    const y = rnd(i * 29.17 + 9.3) * 1920;
    const a = 0.016 + rnd(i * 41.53) * 0.022;
    ctx.fillStyle = i % 2 ? `rgba(255,250,238,${a})` : `rgba(10,14,24,${a})`;
    ctx.fillRect(x, y, 1.4, 1.4);
  }
  ctx.restore();
}

// Renderer frame-pure: draw(frame) deterministik, buffer mesh baru tiap frame,
// aktor SVG rig master, nyamuk vektor, HUD. Rack-focus = aproksimasi blur layer
// foreground (dinyatakan jujur, bukan DOF optik); whip-pan = streak transisi.
export async function drawFrame(ctx: CanvasRenderingContext2D, frame: number): Promise<FrameInfo> {
  const shot = shotAt(frame);
  const scene = SCENES[shot.scene];
  const ck = CAMERAS[shot.id];
  const u = clamp((frame - shot.start) / Math.max(1, shot.end - shot.start));
  const ue = 0.45 * u + 0.55 * ease(u); // kecepatan kamera tak nol di ujung shot
  const t = frame / FPS;
  // Handheld mikro halus (seeded, bukan acak dinding).
  const shake: [number, number, number] = [
    Math.sin(t * 0.9) * 0.008 + Math.sin(t * 1.7 + 1) * 0.003,
    Math.sin(t * 1.1 + 2) * 0.006,
    0,
  ];
  const eye = lerp3(ck.eye0, ck.eye1, ue * 0.62); // travel kamera diperkecil
  eye[0] += shake[0]; eye[1] += shake[1];
  const look = lerp3(ck.look0, ck.look1, ue);
  const cam = makeCam(eye, look, mix(ck.fov0, ck.fov1, ue), (ck.roll ?? 0) * Math.sin(Math.PI * u) ** 2);
  skyGradient(ctx, cam.w, cam.h, scene.sky);
  const mesh = scene.build(t, u, shot.id); // buffer segar per frame
  renderMesh(ctx, cam, mesh.polys, scene.light);
  // Aktor urut kedalaman jauh -> dekat.
  const actors = scene.actors(t, u, shot.id)
    .map((a) => ({a, d: project(cam, a.point)[2]}))
    .sort((p, q) => q.d - p.d);
  const drawn: {character: string; heightPct: number; depth: number}[] = [];
  const actorDepths = actors.map((x) => x.d);
  const drawActors = async () => {
    for (let i = 0; i < actors.length; i++) {
      const info: DrawnActor = await drawActor(ctx, cam, actors[i].a, t, u, frame, i);
      drawn.push({character: actors[i].a.character, heightPct: info.heightPct, depth: info.depth});
    }
  };
  // Kawanan nyamuk: variasi ukuran/fase/warna individu, bayangan dinamis di tanah.
  const swarm = scene.swarm?.(t, u, shot.id);
  if (swarm) {
    const items: {seed: number; pos: [number,number,number]; pos2: [number,number,number]; x: number; y: number; d: number}[] = [];
    for (let i = 0; i < swarm.count; i++) {
      const seed = (swarm.seedBase ?? 0) + i * 1.618;
      const pos = swarmPos(seed, t, swarm.center, swarm.radius, swarm.attract ?? 0.5);
      const pos2 = swarmPos(seed, t + 0.04, swarm.center, swarm.radius, swarm.attract ?? 0.5);
      const [x, y, d] = project(cam, pos);
      if (d < 0.35 || x < -160 || x > 1240 || y < -160 || y > 2080) continue;
      items.push({seed, pos, pos2, x, y, d});
    }
    items.sort((p, q) => q.d - p.d);
    const nearestActor = actorDepths.length ? Math.min(...actorDepths) : -1;
    const drawSwarm = (list: typeof items) => { for (const it of list) {
      const lenPx = (cam.focal * swarm.lenM * (0.85 + rnd(it.seed * 9) * 0.3)) / it.d;
      if (it.pos[1] > 0.25 && lenPx > 26) { // bayangan dinamis mengikuti posisi
        const [sx, sy, sd] = project(cam, [it.pos[0] + 0.22, 0.02, it.pos[2]]);
        if (sd > 0.3) {
          ctx.beginPath(); ctx.ellipse(sx, sy, lenPx * 0.32, lenPx * 0.1, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(10,14,22,0.20)'; ctx.fill();
        }
      }
      drawMosquito(ctx, it.x, it.y, lenPx, headingOf(it.pos, it.pos2) + (rnd(it.seed) - 0.5) * 0.4, t, it.seed,
        {belly: clamp(swarm.belly * (0.5 + rnd(it.seed * 4))), proboscis: 0.25 + 0.5 * rnd(it.seed * 6), legSpread: 0.35, flip: flipOf(it.pos, it.pos2)});
    } };
    // Nyamuk di belakang aktor digambar sebelum aktor (anti tembus wajah).
    drawSwarm(items.filter((it) => it.d > nearestActor));
    await drawActors();
    drawSwarm(items.filter((it) => it.d <= nearestActor));
  } else {
    await drawActors();
  }
  for (const h of scene.heroes?.(t, u, shot.id) ?? []) {
    const [x, y, d] = project(cam, h.pos);
    if (d < 0.2) continue;
    const lenPx = (cam.focal * h.lenM) / d;
    // Rack-focus aproksimasi: halo blur lembut di belakang hero macro.
    if (lenPx > 240) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, lenPx * 0.75);
      g.addColorStop(0, 'rgba(20,26,44,0.20)'); g.addColorStop(1, 'rgba(20,26,44,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, lenPx * 0.75, 0, Math.PI * 2); ctx.fill();
    }
    drawMosquito(ctx, x, y, lenPx, h.heading, t, h.seed,
      {belly: h.belly, proboscis: h.proboscis, legSpread: h.legSpread});
  }
  await scene.fg?.(ctx, cam, t, u, shot.id);
  // Grade per scene + haze + debu + grain (sebelum whip-pan & HUD).
  drawGrade(ctx, shot.scene, frame, t);
  // Whip-pan di 5 frame terakhir shot tertentu (transisi beralasan, bukan fade kosong).
  // Transisi akhir shot: fade halus 6 frame (streak acak v1 terbaca glitch).
  // Fade akhir shot v2 dihapus: dip-and-pop tiap cut terbaca glitch.
  drawHud(ctx, shot, frame, cueAt(frame));
  return {shotId: shot.id, actors: drawn};
}
