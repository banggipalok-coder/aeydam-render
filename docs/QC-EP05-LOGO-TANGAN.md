# EP05 — Logo A di belakang/muka + tangan smooth (2026-12-10)
Adam: "di baju adam sebenarnya A nya diblakang atau dimuka si, ada yang di
belakang ada yang di muka jadi aneh akhirnya keliatan kebalik badannya itu
perbaiki dulu kode untuk tangannya atau kirim ke saya kodenya saya suruh gpt"

## Jawaban + akar masalah
Logo A itu di DADA DEPAN. Akar masalah: logo digambar tanpa syarat di
koordinat lokal x=-34 (src/characters/rig.mjs). Di view profil/samping,
-x lokal adalah sisi PUNGGUNG (perut/depan menonjol +x), jadi logo muncul
di punggung (S04 lari, S05 wastafel, S12 berdiri). Facing=-1 juga
memirror logo ke dada sebelah. Itu yang bikin badan kelihatan kebalik.

## Aturan logo (satu, di rig bersama — bukan tambal per shot)
View/facing state menentukan logo:
- front: logo di dada, counter-mirror (translate facing*-34, scale facing)
  sehingga selalu tegak, tidak mirror, di dada sisi kiri penonton.
- threequarter: logo di dada depan (+x, arah hadap), foreshortened
  scale .62 + skew ringan mengikuti permukaan dada.
- side/profil/punggung: TIDAK ada logo (dada tidak terlihat).
- POV perut S13: tidak ada logo (sudah begitu).
Verifikasi programatis semua view x facing: front=A-front,
threequarter=A-threequarter, side=NONE, tangan tetap 2/aktor.

## Tangan (lanjut sempurnakan)
Telapak lebih lebar/membulat, jari lebih tebal-pendek-rapat (open/relaxed),
ibu jari lebih besar diagonal, kuku lebih kecil, lengan baju lebih panjang
(cuff .52->.66) agar pergelangan tidak terlihat lepas dari lengan.
Satu tangan per lengan, original Adam/VO/HUD/proporsi dijaga.

## Verifikasi
- Typecheck PASS; test-characters + test-animation PASS;
  audit tangan 866 frame 0 pelanggaran.
- Render GitHub Actions 20 chunk run 48408503580 branch ep05:
  21:23:09-21:26:12 UTC (3m03d), 1080x1920 30fps, 2.598 frame, 86,6 dtk.
- Bukti: qc/logo-tangan/sheet-final.png (28 shot MP4 final),
  strip-s02/s04/s09/s12.png, crop-logo-front/3q, crop-side-nologo,
  crop-hands-belly; preview qc/preview-full-ep05.mp4.
- ZIP source untuk GPT: workspace/your_files/
  AEYDAM-WHATIF-EP05-SOURCE-2026-12-10.zip (kode+docs+data, tanpa
  node_modules/out/qc/audio wav).

## Skor jujur: 94/100 (tetap, belum 95)
Logo kini konsisten dada depan, profil bersih tanpa logo di punggung;
tangan lebih manusiawi. Sisa: kepala masih chibi besar, telapak di perut
masih gaya kartun palm-up, S06 istri terpotong kasur, S12 tangan belakang
punggung, wajah crowd S18/S19 mirip, S21 figur koridor kecil/terpisah.
TIDAK publish — menunggu verdict Adam.
