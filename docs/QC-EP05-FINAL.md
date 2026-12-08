# QC EP05 final — jujur, menunggu verdict Adam

Render: GitHub Actions 20 chunk run 48182812540 branch ep05, trigger 23:03:24 UTC,
20 chunk selesai; job merge gagal karena master-P07.wav tidak ikut ter-push
(gitignore audio), MP4 di-merge lokal dari 20 chunk GitHub yang sama dengan
perintah workflow sama (renumber timestamp, mux master, tanpa frame beku/drift).
Total trigger→merge selesai ±10 menit 16 detik (chunk paralel ±6 menit).
MP4: H.264 1080×1920 30fps, 2.598 frame, 86,600 dtk, 35,8 MB,
−15,2 LUFS, TP −1,6 dBTP. npm test + typecheck + qc:final PASS (technicalPass true).

Perbaikan yang diterapkan:
- HUD AEYDAM / WHAT IF EP 05 rata tengah konsisten EP03.
- Overlay TURNAMEN FUTSAL/SENAM HAMIL dipindah + backing, tidak menimpa papan.
- Kartu chat digeser/dikecilkan, papan WARUNG lebih terbaca.
- Fase senam peserta divariasikan (tidak sinkron identik).
- Tangan wastafel S05 diangkat ke bibir wastafel; ekspresi S10 bervariasi.
- Kamera S18 futsal dan S23 baby reveal lebih dekat.
- Subtitle 4 split internal dikoreksi ASR: C03/C04 f258, C06/C07 f468,
  C22/C23 f1681, C32 f2454/C33 f2460 (json+srt+cues sinkron).

Skor creative jujur: **88/100** — di bawah target 90 dan gate EP03 97.
Storytelling 18/20 · Acting 13/15 · Camera 13/15 · Environment 8,5/10 ·
Animation 8/10 · Consistency 9/10 · Audio 9,5/10 · VFX/typography 4/5 ·
Technical 5/5.
Audit gerak paket (docs/AUDIT-GERAK.md) menemukan defect yang belum semua
teratasi: S13 POV dissolve ghosting, S04 foot slip, tidur rigid-body,
S23 reveal statis, skala antar-shot meloncat, foreground kosong berulang.
Audio sehat (docs/AUDIT-AUDIO-ASR.md): baby_cry tepat kata tangisan,
kain SFX terkeras, ambience sangat pelan.
Publish hanya setelah verdict Adam atas preview full.
