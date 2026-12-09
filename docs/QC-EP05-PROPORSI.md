# EP05 — Perbaikan proporsi & orientasi (2026-12-09)

Adam: "jadi serem gitu orang orangnya kayak kebalik gitu".

## Audit semua 28 shot
Kepala raksasa (~38% tinggi badan), segitiga siku akimbo lebar, jempol di sisi
luar pada tampak depan (terbaca terbalik), lutut duduk jongkok kodok, sepatu
menghadap keluar seperti kaki katak, istri tertutup Adam di S23, figur koridor
S21 terlalu kecil.

## Perbaikan kode rig/pose
- Skala kepala Adam 1,00→0,80, pemeran pendukung 0,96→0,77; kepala duduk
  18 unit lebih rendah di leher.
- Torso lebih ramping (half-width depan 77→70, 3/4 58→54, samping 33→32),
  pinggul depan 47→42; celana/lengan bawah lebih ramping; sepatu skala
  0,82–0,90 (tidak lagi sepatu katak menghadap keluar).
- Lutut duduk digeser ke depan/di bawah pinggul, betis nyaris vertikal,
  kaki duduk menyempit ±69→±56 (state IK/kontak tidak berubah).
- Siku visual ditarik 40% ke garis bahu–tangan (depan/3/4), 15% profil —
  segitiga akimbo hilang.
- Sisi jempol tangan depan/3/4 dibalik ke sisi medial/anatomis; profil tetap.
- S23 istri dipindah terpisah di kiri Adam; S21 zoom koridor 1,34–1,24→
  1,58–1,48; posisi x genggaman tangan dipersempit [370,710]→[384,696].

## Verifikasi
- Typecheck PASS; test-characters PASS (0 target tungkai tak terjangkau,
  error kontak tangan 0, error tumpuan bayi 0).
- Audit tangan 866 frame sampel: tepat 2 tangan per aktor, 0 pelanggaran.
- Still semua shot sebelum render: qc/proporsi/after/ + sheet-after.png;
  sheet dari MP4 final: qc/proporsi/sheet-final.png (28 shot, frame tengah),
  urutan S21: qc/proporsi/s21-sequence.png.
- Render GitHub Actions 20 chunk run 48224027136 branch ep05 commit 772904c:
  2 menit 58 detik (03:51:24–03:54:22 UTC), MP4 H.264 1080×1920 30fps,
  2.598 frame, 86,600 dtk, 39.204.074 byte, freezedetect bersih.
- Preview FULL 540×960: qc/preview-full-ep05.mp4 (2.598 frame, 86,613 dtk).

## Skor jujur: 92/100 (bukan 95)
Proporsi/orientasi jauh lebih wajar dan tidak ada bagian terbalik, tapi sisa
nyata: kepala masih chibi besar, sebagian pose tangan-di-perut/akimbo ringan,
S06 istri berbaring sebagian terpotong kasur, S12 tangan di belakang punggung,
wajah crowd S18/S19 mirip/identik, S21 figur koridor masih kecil dan
terpisah jauh (Adam/tenaga kesehatan di tepi frame pada frame tengah).
Di bawah gate EP03 (97). TIDAK publish — menunggu verdict Adam.
