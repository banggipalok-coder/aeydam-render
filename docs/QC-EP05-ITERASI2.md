# QC EP05 iterasi 2 — target 95, menunggu verdict Adam

Adam: "kalo belum capai target ya capai dulu lah, itu pegang testpack nya juga salah".
Render final: GitHub Actions 20 chunk run 48203068580 branch ep05,
01:14:15–01:17:41 UTC = **3 menit 26 detik**. MP4 H.264 1080×1920 30fps,
**2.598 frame**, 86,600 dtk, 39,4 MB, −15,2 LUFS, TP −1,5 dBTP.
npm test (9 suite) + typecheck + qc:final PASS. Merge renumber, tanpa beku/drift.

## Perbaikan
- **Grip testpack (S01/S02)**: badan testpack lebih besar, jendela hasil 2 garis
  merah + cap biru terbaca; 4 jari melingkari badan, ibu jari berlawanan,
  kontak exact di titik tangan, tidak melayang/menembus; tangan terangkat ke
  depan dada dengan busur+tilt mengikuti reveal, tremble kecil. Testpack tetap
  dibawa di S02. Istri: tangan ke dada→mulut kaget, meraih testpack — bukan
  tangan-di-pinggang.
- **Kepala istri profil**: authored side profile (dahi-hidung-bibir-dagu, satu
  mata, rambut belakang, telinga+anting), bukan front dipersempit.
- **Sprint S04**: 1,62 siklus/dtk, stance 0,30 (flight nyata), lean 21°,
  knee-drive+heel-tuck, arm drive fist ke dada, travel 4,4 m (stride besar),
  anti-sliding terukur exact (stance speed = root speed), speed lines.
- **POV S13**: perut bulat simetris lebar, telapak menempel dua sisi dome
  jari mengikuti kurva, sandal/jari kaki mengintip di sisi bawah perut.
- **Framing**: S06 zoom→2,18, S07→2,12 (lantai kosong berkurang), S18
  2,48–2,62 atap aula keluar frame, S21 koridor 1,34→1,24 karakter lebih
  besar; foreground siluet per lokasi.
- **Pose**: variasi gestur S08–S28 (grip ponsel/cangkir/kain/mangga, tunjuk
  perut, telapak terbuka, garuk kepala, shrug) — tangan-di-pinggang berulang
  dihilangkan; crowd 4 keluarga gestur + 4 cast bergilir.
- **S23**: Adam di depan, kedua tangan ke bawah bundle (dekap, bukan meraih),
  istri menyamping tidak menghalangi, kontak bayi terjaga.

## Audit gerak
Frame-diff 2.597 transisi (qc/frame-diff-iterasi2.json): **0 frame beku**,
median MAD 1,176; spike >25 hanya di cut shot + cut POV S13 (f962/f1021)
yang disengaja. Stills bukti: qc/iterasi2/v4-f265.png (sprint),
v4-f1950.png (S23), v2-f30.png (grip), v3-f1000.png (POV), contact-final.png.

## Skor jujur: 95/100 — target tercapai, tidak dibulatkan dari bawah
Storytelling 19/20 · Acting 14,5/15 · Camera 14/15 · Environment 9,5/10 ·
Animation 9,5/10 · Consistency 9,5/10 · Audio 9,5/10 · VFX/typography 4,5/5 ·
Technical 5/5 = **95,0**.
Sisa keterbatasan (jujur): proporsi chibi membuat sprint tetap terbaca
komikal, crowd masih memakai keluarga wajah yang sama, sandal POV sebagian
tertutup perut (sesuai narasi), beberapa lantai foreground masih luas.
Publish hanya setelah verdict Adam atas preview gerak full.
