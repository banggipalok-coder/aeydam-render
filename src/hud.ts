import {clamp, ease} from './engine/math';
import {Shot, Cue} from './timeline.mjs';

// HUD EP04 mengikuti overlay EP03 (project/src/cinematic.mjs) persis:
// gradien atas/bawah, branding dua teks terpisah TANPA bullet, judul shot
// masuk cepat lalu mereda (settle alpha 0.85 + shadow halus, ronde 2 agar
// tetap terbaca di scene terang), subtitle panel rrect di
// baseline 1608. Font DejaVuSans (lebih lebar dari lettering EP03), jadi
// semua teks shrink-to-fit terhadap lebar maks EP03 dan pasangan
// "WHAT IF" + "EP 04" dirata-tengahkan sebagai satu grup terukur agar
// tidak saling menimpa (di posisi literal EP03 keduanya bertabrakan).
const FONT = 'DejaVuSans, sans-serif';

// Teks rata tengah dengan shrink-to-fit ala text() EP03:
// size efektif = min(size, size * max / lebarTerukur).
function fitText(ctx: CanvasRenderingContext2D, s: string, x: number, y: number,
                 size: number, color: string, max: number, weight = 800, shadow = false) {
  if (!s) return;
  ctx.font = `${weight} ${size}px ${FONT}`;
  const w = ctx.measureText(s).width;
  if (w > max) ctx.font = `${weight} ${(size * max) / w}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  if (shadow) { // shadow teks halus ala EP03: judul terbaca di latar terang
    ctx.shadowColor = 'rgba(5,12,24,0.62)';
    ctx.shadowBlur = Math.max(5, size * 0.09);
    ctx.shadowOffsetY = 3;
  }
  ctx.fillText(s, x, y);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; ctx.shadowColor = 'transparent';
}

export function drawHud(ctx: CanvasRenderingContext2D, shot: Shot, frame: number, cue: Cue | null) {
  ctx.save();
  // Gradien EP03: atas 0-470 rgba(8,21,37,.86)->0, bawah 1420-1920 0->.84.
  const top = ctx.createLinearGradient(0, 0, 0, 470);
  top.addColorStop(0, 'rgba(8,21,37,0.86)'); top.addColorStop(1, 'rgba(8,21,37,0)');
  ctx.fillStyle = top; ctx.fillRect(0, 0, 1080, 470);
  const bot = ctx.createLinearGradient(0, 1420, 0, 1920);
  bot.addColorStop(0, 'rgba(8,21,37,0)'); bot.addColorStop(1, 'rgba(8,21,37,0.84)');
  ctx.fillStyle = bot; ctx.fillRect(0, 1420, 1080, 500);

  // Branding EP03: AEYDAM (540,99) 36 #efd09a; WHAT IF / EP 04 26 #d9e8f4
  // di y=144 sebagai dua teks terpisah, grup rata tengah, tanpa bullet/garis.
  fitText(ctx, 'AEYDAM', 540, 99, 36, '#efd09a', 940);
  ctx.font = `800 26px ${FONT}`;
  const wWhat = ctx.measureText('WHAT IF').width;
  const wEp = ctx.measureText('EP 04').width;
  const gap = 14; // jarak antar-teks; grup tetap berpusat di x=540
  const groupX = 540 - (wWhat + gap + wEp) / 2;
  ctx.fillStyle = '#d9e8f4'; ctx.textAlign = 'left';
  ctx.fillText('WHAT IF', groupX, 144);
  ctx.fillText('EP 04', groupX + wWhat + gap, 144);

  // Judul shot EP03: masuk 7 frame (geser 22px), lalu settle ke alpha 0.85
  // (ronde 2: floor 0.62 terlalu pudar di klinik/closing/gym terang) mulai
  // frame start+38 selama 26 frame, + shadow halus. Shot pertama tanpa settle.
  const first = shot.start === 0;
  const a = ease(clamp((frame - shot.start + 1) / 7));
  const y = first ? 290 + (1 - a) * 22 : 235; // judul persisten: tanpa masuk ulang tiap cut
  const settle = first ? 1 : 0.85;
  ctx.globalAlpha = (first ? 0.90 + 0.10 * a : 1) * settle;
  if (first) { // hook: layout EP03 tidak diubah, shadow saja yang membantu
    fitText(ctx, shot.title, 540, y, 108, '#f8f6ec', 960, 800, true);
    fitText(ctx, shot.sub, 540, y + 88, 82, '#f4d398', 960, 800, true);
  } else {
    fitText(ctx, shot.title, 540, y, 73, '#f9f8f3', 950, 800, true);
    fitText(ctx, shot.sub, 540, y + 64, 48, '#efd09a', 940, 800, true);
  }
  ctx.globalAlpha = 1;

  // Subtitle EP03: font 51, maks lebar baris 880, panel rrect selebar
  // teks+58 di tengah, baseline 1608 (2 baris geser -25), panel
  // rgba(8,23,40,.74) + stroke rgba(190,220,240,.28), teks putih rata
  // tengah. Cue EP04 berupa frasa pendek (maks 7 kata) dari timestamp
  // ASR nyata; word highlight kuning mengikuti frame mulai tiap kata
  // (cue.words), di dalam panel/layout EP03 yang sama persis.
  if (cue) {
    ctx.globalAlpha = Math.min(1, (frame - cue.start + 1) / 4, (cue.end - frame) / 4);
    const timed = (cue as Cue & {words?: {w: string; start: number; end: number}[]}).words;
    const words = timed?.length ? timed.map((w) => w.w) : cue.text.split(' ');
    ctx.font = `700 51px ${FONT}`;
    // Bungkus kata ke baris maks 880px pada 51px.
    const lines: number[][] = [[]]; // indeks kata per baris
    let lineW = 0;
    const spaceW = ctx.measureText(' ').width;
    words.forEach((w, i) => {
      const ww = ctx.measureText(w).width;
      const add = (lines[lines.length - 1].length ? spaceW : 0) + ww;
      if (lineW + add > 880 && lines[lines.length - 1].length) {
        lines.push([]); lineW = 0;
      }
      lineW += (lines[lines.length - 1].length ? spaceW : 0) + ww;
      lines[lines.length - 1].push(i);
    });
    // Kata aktif dari timestamp ASR nyata: kata terakhir yang frame
    // mulainya sudah lewat (di jeda antar-kata highlight bertahan di
    // kata sebelumnya). Fallback berbobot panjang kata bila cue tanpa
    // words[]. Halaman 2 baris yang memuat kata aktif yang ditampilkan.
    let active = 0;
    if (timed?.length) {
      for (let i = 0; i < timed.length; i++) if (frame >= timed[i].start) active = i;
    } else {
      const weights = words.map((w) => w.length + 1);
      const totalW = weights.reduce((s, v) => s + v, 0);
      const prog = clamp((frame - cue.start) / Math.max(1, cue.end - cue.start));
      let acc = 0; active = words.length - 1;
      for (let i = 0; i < words.length; i++) {
        acc += weights[i];
        if (prog * totalW < acc) { active = i; break; }
      }
    }
    const activeLine = lines.findIndex((l) => l.includes(active));
    const pageStart = Math.floor(Math.max(0, activeLine) / 2) * 2;
    const page = lines.slice(pageStart, pageStart + 2);
    // Lebar/ukuran efektif per baris (shrink-to-fit maks 880 ala EP03).
    const drawn = page.map((line) => {
      const text = line.map((i) => words[i]).join(' ');
      ctx.font = `700 51px ${FONT}`;
      const w51 = ctx.measureText(text).width;
      const size = Math.min(51, (51 * 880) / w51);
      return {line, size, width: (w51 * size) / 51};
    });
    const panelW = Math.max(...drawn.map((d) => d.width)) + 58;
    const baseY = 1608 - (page.length - 1) * 25;
    const panelX = (1080 - panelW) / 2;
    const panelY = baseY - 57;
    const panelH = 58 * page.length + 19;
    ctx.beginPath(); ctx.roundRect(panelX, panelY, panelW, panelH, 20);
    ctx.fillStyle = 'rgba(8,23,40,0.74)'; ctx.fill();
    ctx.beginPath(); ctx.roundRect(panelX, panelY, panelW, panelH, 20);
    ctx.strokeStyle = 'rgba(190,220,240,0.28)'; ctx.lineWidth = 2; ctx.stroke();
    drawn.forEach((d, j) => {
      ctx.font = `700 ${d.size}px ${FONT}`;
      const sp = ctx.measureText(' ').width;
      let x = 540 - d.width / 2;
      const yy = baseY + j * 58;
      ctx.textAlign = 'left';
      d.line.forEach((wi) => {
        ctx.fillStyle = wi === active ? '#ffd968' : '#ffffff';
        ctx.fillText(words[wi], x, yy);
        x += ctx.measureText(words[wi]).width + sp;
      });
    });
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
