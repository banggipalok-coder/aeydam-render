# EP05 — Bapak jalanan menyamping + tangan Adam nonhuman (2026-12-10)
Adam: "masih agak menyamping apalagi bapak bapak dijalan,, tolong perbaiki
tangan si adam ya itu memegang nya masih kurang smooth keliatan nonhuman"

## Akar masalah
1. Jalanan: walk() dengan depthTravel (S14 jalan, S21 koridor) memakai gait
   PROFIL (kaki menyilang menyamping, lutut jongkok) di bawah torso 3/4 dan
   kepala depan — tiga orientasi bertabrakan. S25 family walk juga gait
   profil di view depan. Crowd latar S08/S14 arah hadap tetap padahal posisi
   berosilasi sin, jadi separuh siklus jalan mundur.
2. Tangan: jari lurus mengembang (starfish), ibu jari menonjol 57°, telapak
   datar persegi, cincin pergelangan keras, jari grip prop berupa pita lurus
   paralel, tangan kaku segaris lengan bawah.

## Perbaikan (rig/renderer bersama)
- src/animation/choreography.mjs: frontGaitFeet/frontArmSwing — jalan
  menuju/menjauhi kamera kini orientasi depan konsisten (kepala/torso/
  kaki/lengan), kaki di bawah pinggul masing-masing, lift bergantian,
  sepatu toe-to-camera. Dipakai S14, S21, S25. extraActor menerima direction.
- src/animation/world.mjs: crowd S08/S14 arah hadap mengikuti tanda kecepatan
  posisi (tidak jalan mundur).
- src/characters/rig.mjs: finger() dua segmen meruncing; handMarkup telapak
  meruncing + thenar mound, pergelangan menyatu tanpa cincin, jari lebih
  pendek melengkung ke telapak (open curl 20–30°, relaxed 37–47°), ibu jari
  diagonal rapat (40–46°), tekukan pergelangan konstan per gestur; grip prop
  (cup/phone/mango) jari melengkung membungkus tepi jauh prop, ujung jari
  menekuk turun, ibu jari diagonal + kuku. Satu tangan per lengan dijaga.

## Verifikasi
- Typecheck PASS; test-characters PASS (0 target tak terjangkau, kontak 0);
  test-animation PASS; audit tangan 866 frame, 0 pelanggaran.
- Render GitHub Actions 20 chunk run 48406724391 branch ep05:
  21:13:57–21:16:34 UTC (2m37d), 1080×1920 30fps, 2.598 frame, 86,6 dtk.
- Bukti: qc/tangan-jalan/sheet-final.png (28 shot MP4 final),
  strip-s14/s02/s09.png (frame berurutan), crop-after.png,
  audit-before.png vs audit-after-stills.png; preview qc/preview-full-ep05.mp4.

## Skor jujur: 94/100 (naik dari 93, belum 95)
Bapak jalanan S14 kini depan konsisten, tidak menyamping/terpelintir;
tangan Adam melengkung natural, grip membungkus prop. Sisa: kepala masih
chibi besar, telapak di perut masih gaya kartun palm-up, S06 istri terpotong
kasur, S12 tangan belakang punggung, wajah crowd S18/S19 mirip, S21 figur
koridor kecil/terpisah. TIDAK publish — menunggu verdict Adam.
