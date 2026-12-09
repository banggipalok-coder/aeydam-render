# EP05 — Perbaikan tangan double (2026-12-09)

Adam: "tangan sebelahnya double jadi serem", "yang bener lah kamu buat kode nya".

## Akar masalah
Tangan digambar DUA kali di titik yang sama:
1. `renderActor` selalu menggambar tangan rig di ujung lengan, DAN
2. overlay grip prop (testpack/cangkir/ponsel/mangga) menggambar telapak+jari
   kedua di atasnya; untuk bayi, `sharedMarkup` menggambar sepasang tangan
   terbuka di atas bundle sementara tangan rig aktor bayi juga tergambar.
Hasilnya tangan berlapis/double yang terlihat serem.

## Perbaikan kode
- `src/characters/rig.mjs`: lengan yang tangannya digambar overlay prop
  (test/cup/phone/mango) atau disembunyikan pemanggil (`hideHands`, kasus
  bayi) TIDAK lagi menggambar tangan rig. Satu tangan per lengan.
- Grip cangkir/ponsel/mangga kini punya massa telapak di sisi pergelangan
  agar tangan tunggalnya tersambung lengan; warna kulit overlay mengikuti
  aktor pemegang (sebelumnya selalu kulit Adam).
- `src/animation/world.mjs`: aktor bayi `hideHands:[0,1]`, tangan overlay
  di atas bundle adalah satu-satunya pasang tangannya.
- Lab spatial: elips tangan duplikat di atas bayi dihapus.
- Penanda `data-hand` pada setiap tangan untuk audit hitung.

## Verifikasi
- `tools/audit-hands.mjs`: 866 frame sampel (tiap 3 frame, seluruh episode,
  termasuk crowd) — tepat 2 tangan per aktor ter-render, 0 pelanggaran.
- Still semua shot kunci: qc/tangan-tunggal/ (f36 testpack, f650 mangga,
  f1850 bayi, sheet-semua-shot.png). Typecheck + test-characters PASS.
- Render GitHub Actions 20 chunk run 48222445651 branch ep05:
  3 menit 20 detik, MP4 2.598 frame, 1080×1920 30fps, 86,600 dtk, 40,9 MB,
  freezedetect bersih.

## Skor jujur
92/100 — tangan double hilang total (terbukti hitung + still), tapi sisa
audit sebelumnya tetap: duduk jongkok kodok, badan terpotong kasur, wajah
crowd identik, proporsi chibi. Belum publish, menunggu verdict Adam.
