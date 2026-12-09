# QC EP05 iterasi gait + anti-kaku — jujur, menunggu verdict Adam

Adam: "perbaiki cara lari dan detail detail kaku lainnya, qc target 95".
Render: GitHub Actions 20 chunk run 48189535036 branch ep05,
trigger 23:44:18 UTC → selesai 23:47:57 UTC = **3 menit 39 detik**
(run pertama 48189122643: 20 chunk sukses, merge gagal karena
master-P07.wav belum ter-push; diperbaiki lalu render ulang penuh).
MP4: H.264 1080×1920 30fps, **2.598 frame**, 86,600 dtk, 38,7 MB,
−15,2 LUFS, TP −1,5 dBTP. npm test + typecheck + qc:final PASS.
Merge renumber timestamp, tanpa frame beku/drift.

## Perbaikan
- **Lari (S04 + walk S14/S21)**: gait baru — stance linear heel-strike→
  toe-off dengan kecepatan kaki = kecepatan root (anti sliding terukur),
  flight phase nyata (kedua kaki lepas tanah), swing knee-drive asimetris
  + retract sebelum kontak, ayun lengan berlawanan kaki se-sisi dengan
  siku menekuk (tangan ke dada/pinggul), bob 2×/siklus fase benar, lean
  16°, kepala stabil, pinggul tinggi (tidak jongkok-lari), stride besar.
  Kedua karakter profil menghadap arah lari, fase berbeda, istri tertinggal.
  Kepala profil pendukung dipersempit + mata jauh disembunyikan.
- **Tidur/bangun S06**: segmented (kepala/bahu → menopang lengan → torso
  → kaki turun bergantian), rotasi rigid-body −82° → −11°, kedua kepala
  sisi sama, mata tertutup saat tidur. **S11 gelisah**: twist bahu vs
  pinggul beda fase, lutut bergantian, tangan bantal↔perut, ada jeda.
- **S13 POV**: dissolve ghosting dihapus, cut tegas f962/f1021; sandal +
  jari kaki terlihat di sisi perut, tangan ber jari memeluk perut, gerak
  mencari kiri-kanan, subtitle POV dipindah ke atas (teks/timing sama).
- **Senam S18/S19**: 4 varian gerak, fase/tempo beda per peserta, kaki
  melangkah; overlay hard cut, tidak menimpa papan/HUD. Futsal crowd
  lebih dekat/rapat, bola lebih besar + terlihat, foreground penonton.
- **Baby reveal S23–S25**: petugas melangkah menyerahkan, Adam meraih→
  mendekap, istri mendekat menyentuh; kontak tangan-bayi error 0.
  Skala S22 ±48% → S23 ±42% tidak meloncat, lantai S23 ±20%.
- **Skala/foreground**: S04 karakter ±50%, S06 push-in, S07/S11 dekat,
  foreground siluet per lokasi (kusen, tirai/lampu, penonton, infus).
- **Anti siklus identik**: drift dua frekuensi tak sebanding di shot idle;
  genggaman S20/S22/S26 kontak tetap exact.

## Audit gerak 30 fps (seluruh episode)
Frame-diff 2.597 transisi (qc/frame-diff-iterasi.json): **0 frame beku**
(<0,05), median MAD 1,12. Spike besar terklasifikasi cut shot dan cut
POV S13 yang disengaja; tidak ada snap karakter acak terdeteksi.
Strip berurutan: qc/strip-s06-iterasi.png, strip-s13-iterasi.png,
strip-s23-iterasi.png, qc/iterasi-gait/polish2-strip.png.

## Skor jujur: 91/100 — naik dari 88, BELUM mencapai target 95
Storytelling 18,5/20 · Acting 14/15 · Camera 13,5/15 · Environment 8,5/10 ·
Animation 8,5/10 · Consistency 9/10 · Audio 9,5/10 · VFX/typography 4/5 ·
Technical 5/5 = 91.
Sisa defect: kepala istri profil belum sempurna (rig tanpa aset side),
lari terbaca jog hamil bukan sprint, perut POV masih lonjong + sandal
relatif kecil, lantai S06/S07 ±33%, atap aula S18 ±40%, koridor S21
karakter kecil, pose tangan-di-pinggang masih muncul di beberapa shot,
tangan jauh Adam S23 meraih bukan mendekap penuh.
Publish hanya setelah verdict Adam atas preview full.
