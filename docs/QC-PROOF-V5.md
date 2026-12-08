# QC PROOF V5 — AEYDAM What If EP04 "Nyamuk Sedot Lemak"

Perbaikan dua defect yang ditunjuk Adam dari contact sheet proof v4
(2026-12-08 20:44 WITA): teks papan miring + muka refleksi cermin berbeda.
Berhenti sebelum full render — menunggu verdict Adam. Audio tidak diubah,
tidak ada push/trigger/upload.

## Akar masalah & perbaikan

### 1. Teks papan miring
- Akar: papan adalah box mesh di dinding belakang; kamera orbit/tracking
  membuat quad papan jadi trapesium miring, sementara teks canvas digambar
  tegak layar. Teks dan tepi papan tidak sejajar → terbaca "miring"
  (AEYDAM GYM, SEDOT LEMAK NYAMUK, DIET!, WARUNG/HALTE, poster).
- Perbaikan di akar (`signPanel` baru di `src/environments.ts`): papan +
  teks digambar bersama sebagai panel persegi tegak lurus horizon frame,
  berjangkar titik dunia (posisi/skala mengikuti kamera), tanpa rotasi/
  skew perspektif. Papan mesh lama dihapus agar tepi miringnya tidak
  mengintip. Panel selalu utuh di frame (digeser masuk, tidak terpotong,
  tidak menabrak HUD; jangkar jauh di luar frame = tidak digambar).
- Berlaku untuk: SEDOT LEMAK NYAMUK, DIET! (motif target), AEYDAM GYM,
  NO PAIN, NO GAIN (motif dumbbell), WARUNG, HALTE. Pil harga
  EKONOMIS/PREMIUM/VIP, label mikro, angka timbangan, dan jam 23:47 sudah
  tegak layar sejak v4 dan tetap tegak.

### 2. Muka refleksi cermin berbeda
- Akar: refleksi v4 adalah bust gambar tangan di canvas, bukan rig master.
- Perbaikan di akar: refleksi digambar `drawActor()` yang sama persis
  dengan aktor (wajah, rambut belah tengah, proporsi, jas, badge master),
  dibalik horizontal (`flip`) sehingga pipi bengkak + tangan menyentuh
  pipi berpindah ke sisi berlawanan seperti cermin sungguhan (badge ikut
  terbaca terbalik). Posisi bayangan virtual terhadap bidang cermin,
  skala dari kamera pada kedalaman virtual, alpha cermin 0,85, ter-clip
  permukaan cermin, tidak menimpa aktor asli, tanpa bayangan kontak.
  `fg` scene kini boleh async dan di-await renderer.

## Verifikasi visual (stills nyata Remotion 1080×1920)

- `stills-v5/` 8 stills kunci frame 60/380/640/730/990/1160/1560/1980.
- `qc/contact-sheet-proof-v5.png` (8 stills kunci).
- `qc/allshots-sheet-v5.png` — SEMUA 17 shot di frame tengahnya:
  hook-macro, hook-adam, kamar-wide, kamar-window, mosquito-pov,
  klinik-wide, klinik-vip, perut-swarm, perut-scale, wajah-mirror,
  wajah-close, gym-diet, gym-bulking, micro-zoom, micro-fat, kota-wide,
  closing-cta. Semua teks papan tegak terbaca, tidak terpotong, tidak
  menabrak HUD di ke-17 shot.
- `qc/crop-papan-gym-v5.png` — crop diperbesar AEYDAM GYM + NO GAIN tegak.
- `qc/crop-cermin-v5.png` — crop diperbesar refleksi: wajah Adam yang
  sama, pipi bengkak sisi berlawanan, tangan di pipi bengkak.
- HUD/subtitle persis EP03 (tidak diubah). Skala terkunci: tinggi stills
  sama seperti v4 (30,9 / 40,6 OTS / 33,8 / 35,9 / 47,1 close-up / 35,2 /
  – / 26,3%), identity gate tetap lolos.
- `npm test` PASS (2.030 frame, 17 shot, 36 cue, 165 kata, deterministik),
  `npm run typecheck` PASS.

## Skor proof jujur: 97/100 (lantai EP03, tidak turun)

| Area | Skor | Catatan |
|---|---:|---|
| Storytelling/hook | 19/20 | sama v4 |
| Acting | 14,5/15 | sama v4; refleksi kini aktor yang sama |
| Kamera/komposisi | 15/15 | sama v4 |
| Environment | 9,5/10 | papan tegak; panel papan sedikit lebih "grafis" dari mesh |
| Animasi | 9,5/10 | sama v4 |
| Konsistensi | 9,5/10 | identitas refleksi = master, skala terkunci |
| Dialog/audio | 10/10 | audio tidak diubah |
| VFX/tipografi | 5/5 | semua teks papan tegak di 17 shot |
| Teknis | 5/5 | test + typecheck PASS |

Batas jujur: ini proof stills, bukan playback/full render; QC final tetap
wajib memeriksa semua frame MP4 setelah render GitHub Actions 20 chunk
dan skor bisa berubah. Karakter tetap billboard 2,5D, tanpa lip-sync.
Panel papan tegak layar adalah pilihan keterbacaan: panel mengikuti
jangkar dunia tetapi tidak ikut miring perspektif dinding.
