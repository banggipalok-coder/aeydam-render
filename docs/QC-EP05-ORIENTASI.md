# EP05 — Perbaikan orientasi kebalik (2026-12-10)
Adam: "itu kebalik orang orangnya kebanyakan yuk perbaiki fokus bagian itu dulu"

## Akar masalah (rig bersama, bukan per shot)
1. Path torso di renderActor selalu asimetris profil: perut menonjol ke +x
   bahkan pada view front. Mayoritas aktor default front, jadi kepala
   menghadap kamera di atas badan terpelintir menyamping di kebanyakan shot.
2. Sepatu front digambar profil panjang menyamping keluar (kaki bebek),
   lutut front menekuk keluar (kaki O).
3. S13 POV: ibu jari tangan dan jempol kaki di sisi luar (mirrored),
   seharusnya medial.

## Perbaikan
- src/characters/rig.mjs: torso front simetris (perut melebar dua sisi),
  3/4 asimetri ringan ke arah hadap, profil tetap; sepatu front baru
  toe-to-camera foreshortened; lutut front ditarik ke garis pinggul-kaki.
- src/graphics/render.mjs: jempol tangan/kaki POV medial.
- Original Adam, VO, HUD, satu tangan per lengan, proporsi terakhir dijaga.

## Verifikasi
- Typecheck PASS; test-characters PASS (0 target tak terjangkau, kontak
  tangan/bayi 0); audit tangan 866 frame, 0 pelanggaran.
- Render GitHub Actions 20 chunk run 48400207206 branch ep05:
  20:39:38-20:42:22 UTC (2m44d), 1080x1920 30fps, 2598 frame, 86,6 dtk.
- Bukti: qc/orientasi/sheet-final.png (28 shot dari MP4),
  strip-s04/s14/s21.png (frame berurutan), crop-anatomi-s09.png,
  audit-before.png vs audit-after-stills.png; preview qc/preview-full-ep05.mp4.

## Skor jujur: 93/100 (naik dari 92, belum 95)
Orientasi kebanyakan shot sudah benar: badan depan simetris, sepatu
menghadap kamera, profil searah jalan/pandangan, jempol POV medial.
Sisa: kepala masih chibi besar, pose tangan-di-perut/akimbo ringan,
S06 istri terpotong kasur, S12 tangan belakang punggung, wajah crowd
S18/S19 mirip, S21 figur koridor kecil/terpisah, kaki jalan S14 masih
menyilang gaya kartun. TIDAK publish — menunggu verdict Adam.
