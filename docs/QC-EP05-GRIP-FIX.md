# EP05 — Perbaikan grip testpack kebalik (2026-12-09)

Adam: "kebalik gitu tangannya".

Diagnosis: lengan (prop hand 1) masuk dari kanan/bawah, tetapi pangkal jari
dan massa telapak ada di kiri testpack, ujung jari + ibu jari di kanan —
pergelangan tersambung ke sisi ibu jari, tangan terbalik terhadap lengan.

Perbaikan (`src/characters/rig.mjs`, `testpackMarkup` + `TESTPACK`): grip
dimirror ke sisi pergelangan. Massa telapak/punggung tangan di kanan
menghadap kamera dan tersambung lengan, 4 jari melingkari badan testpack
kanan→kiri dengan ujung jari + kuku melengkung di tepi kiri, ibu jari
menekan depan-kiri di atas cap biru, berlawanan pangkal jari. Jendela hasil
2 garis merah tetap terbaca di atas jari. Aspek lain tidak diubah.

Verifikasi sebelum render: still f30/f55/f90/f120/f150 + strip berurutan
f84–f144 (`qc/grip-fix/`), typecheck PASS, test suite PASS kecuali
test-audio (venv soundfile tidak ada di sesi ini; audio tidak disentuh).

Render: GitHub Actions 20 chunk run 48215123128 branch `ep05`,
trigger→selesai 3 menit 29 detik (209 dtk). MP4 2.598 frame, 1080×1920
30fps, 86,600 dtk, 39,4 MB, −15,2 LUFS, TP −1,5 dBTP, freezedetect 0.
Close-up grip dari MP4 final: `qc/grip-fix/grip-closeup-final.png`.

QC tetap 95,0/100 (perbaikan anatomi, tidak ada aspek lain berubah).
Belum publish — menunggu verdict Adam.
