# AUDIT GERAK — AEYDAM What If EP05 (P08 Full Review)

Sumber (read-only, tidak diubah): `previews/P08/EP05_P08_Full_Review.mp4`
Bukti QC: `qc/audit-gerak/` (strip per shot, dense strip, pasangan spike, CSV/JSON frame-diff)
Tanggal audit: 2026-12-09

## Vonis

**BELUM LOLOS motion gate.** Bukan karena snap acak di mana-mana — frame-diff
justru bersih dari freeze dan spike liar — tapi karena gerak yang ada adalah
**satu pose/gestur yang di-loop / digeser kaku (rigid-body)** di hampir semua
shot rawan, skala karakter meloncat antar-shot bertetangga, dan beberapa
anatomi/kontak furnitur yang salah baca di layar HP. Ditambah: file review ini
**5 fps, 270×480**, jadi jitter/snap pada 30 fps asli **tidak bisa dibuktikan
maupun dibersihkan** dari file ini (lihat Batasan).

## Metode & batasan (penting)

- ffprobe: 270×480, **5 fps**, 433 frame, 86,6 dtk. Timeline proyek 30 fps /
  1080×1920 (`data/timeline.json`), jadi 1 frame preview = 6 frame asli.
- Strip diekstrak **tiap 3 frame preview = 0,6 dtk** (= 18 frame asli) untuk
  S04, S05, S06, S07, S10, S11, S13, S17, S18, S19, S22, S23
  (`qc/audit-gerak/strip-*.jpg`, label `f<idx> <detik>`), plus dense strip
  tiap frame preview untuk S04/S06/S19/S23.
- Frame-diff dihitung untuk **semua 432 transisi**: mean absolute difference
  (MAD, skala 0–255) full-frame, `core` (buang HUD atas 13% + bawah 20%), dan
  `upper` (13–60% tinggi, membuang pita subtitle ±60–82%). Data:
  `frame-diff.csv`, `frame-diff.json`, `frame-diff-upper.json`,
  `spikes-noncut.json`, visual `spike-pairs-noncut.jpg`.
- Spike non-cut = transisi ≥0,21 dtk dari batas shot, `core_mad ≥ 2` dan
  ≥3× median lokal (±5 frame, shot sama).
- **Batasan:** pada 5 fps, snap 1–2 frame di 30 fps, jitter halus, dan foot
  slip per-frame tidak teramati. Kesimpulan "tidak ada snap" hanya berlaku
  pada resolusi 0,2 dtk. Motion gate final wajib diulang pada render 30 fps.

## Frame-diff: hasil kuantitatif

- **Tidak ada frame beku**: 0 transisi dengan `core_mad < 0,05`.
- **Loop near-duplicate** (frame vs lag 0,8–3,0 dtk, shot sama,
  `core_mad < 0,35`): hanya **1 pasang** — S13 32,6 dtk ≈ 33,6 dtk (0,278),
  yaitu POV perut yang memang nyaris statis. Jadi gestur berulang di bawah
  bukan duplikasi piksel persis, melainkan pose sama yang digoyang/digeser
  kamera sehingga piksel tetap berubah.
- 18 spike non-cut pada metrik `core`; setelah pita subtitle dikeluarkan
  (`upper`), **hanya 6 yang tersisa** dan semuanya terjelaskan sebagai
  transisi/grafis terencana, bukan snap karakter:

| t (dtk) | Shot | core | upper | Klasifikasi visual (pasangan frame di spike-pairs) |
|---|---|---|---|---|
| 1,0 | S01 | 15,09 | 16,15 | Grafis test-pack "POSITIF!" + push-in terencana |
| 7,2 | S03 | 19,04* | 18,60 | Gerak kamera/karakter besar terencana (bukan di daftar core, muncul di upper) |
| 32,2 | S13 | 28,00 | 29,88 | **Dissolve masuk POV — ghosting**: badan Adam tembus pandang di dalam kubah perut |
| 32,4 | S13 | 19,88 | 21,23 | Dissolve selesai ke POV penuh |
| 33,8 | S13 | 20,91 | 22,40 | **Dissolve keluar POV — ghosting lagi** |
| 34,0 | S13 | 34,73 | 31,15 | Kembali ke full-body |

  *S03 7,2 tidak masuk daftar core karena rasio lokalnya <3× pada metrik core.

- 12 spike `core` lainnya adalah **false positive subtitle/judul + langkah
  zoom kamera**, terverifikasi pasangan framenya: S15 37,2 / 38,6 / 38,8;
  S16 40,6; S20 53,0; S23 61,8 / 64,4 / 64,6; S25 71,4; S26 77,8 / 79,0;
  S28 84,2 / 86,4. Pada 5 fps zoom kontinu terbaca sebagai langkah skala;
  apakah di 30 fps ia mulus tidak dapat dipastikan dari file ini. Catatan:
  di S23 64,4–64,6 ketiga karakter menyusut serentak (zoom-out) sementara
  pose tidak berubah sama sekali — terbaca sebagai "melompat menjauh".
- Statistik per shot rawan (`core_mad`, di luar batas cut): S04 median 11,83
  (maks 15,42 @9,6) — tinggi karena pan latar, bukan karena kaki; S05 median
  11,55 (maks 21,63 @10,4, awal membungkuk); S06 median 4,11; S07 median
  2,76; S10 median 13,62; S11 median 6,54; S13 median **1,07** (POV statis,
  maks 34,73 dissolve); S18 median 3,27; S19 median 11,54 (goyang massal
  sinkron); S22 median 11,84 (n=4, zoom); S23 median **1,63** selama 6,1 dtk
  — shot kelahiran nyaris tidak bergerak.

## Temuan per shot (strip tiap 3 frame)

### S04 lari ke kamar mandi (8,1–10,0) — BERAT
- Istri **menghadap kamera** (frontal) sambil "berlari" menyamping; Adam
  profil. Dua arah hadap berbeda dalam satu gerak lari yang sama.
- Pose kaki hanya berganti dua posisi tekuk; kedua kaki tidak pernah
  terangkat jelas, tangan mengepal di pinggang statis, kepala bobbing.
  Latar pan + kaki di tempat = **foot slip / treadmill**: kaki meluncur
  terhadap ubin, tidak ada kontak-tanah yang meyakinkan.
- Karakter ±38% tinggi frame di aula kamar mandi kosong; foreground ubin
  ±45% frame. Terbaca miniatur, bukan lari mendesak.

### S05 wastafel (10,0–13,3) — BERAT
- Dari 10,6 dtk **kedua tangan hilang** di balik/di dalam pedestal wastafel;
  tidak ada tangan bertumpu di bibir wastafel. Torso menembus garis pedestal
  (clipping), kaki tertutup pedestal/subtitle.
- Leher memanjang tipis saat membungkuk, kepala sangat besar; pose
  membungkuk yang sama ditahan 10,6–13,2 dtk hanya dengan goyang kepala
  kecil — gestur identik berulang, mual tidak terbaca dari badan.

### S06 bangun tengah malam (13,3–17,6) — BERAT
- Tidur **kepala-ke-kaki**: kepala Adam di kiri, kepala istri di kanan, kaki
  bertemu di tengah. Tanpa bantal/selimut; mata istri terbuka menatap kamera
  saat "tidur" (13,4–15,2).
- Bangun = **rotasi rigid-body** mengelilingi pinggul; badan papan kaku,
  istri di 15,8 dtk miring melayang di atas kasur sebelum "duduk" di 16,4.
  Kaki terlipat di atas kasur, bukan turun ke lantai.
- Skala ±22% tinggi frame, lantai foreground ±40%: kamar terasa aula,
  karakter miniatur di atas bangku panjang (kasur tidak terbaca kasur).

### S07 dua karakter (17,6–20,1) — SEDANG
- Istri pose identik sepanjang shot (tangan di perut/pinggang, senyum sama);
  Adam hanya mengangkat lengan kecil berulang. Jarak antar-karakter lebar,
  tidak ada sentuhan/kontak visual yang menjual "membangunkan istri".
- Kepala-tubuh tetap terhubung (sesuai storyboard), tapi skala kecil yang
  sama dengan S06 membuat ekspresi tidak terbaca di HP.

### S10 celana (25,9–27,9) — BERAT
- Bukan duduk menarik celana: Adam **jongkok di atas karpet** (tanpa kursi),
  celana sudah terpakai, tangan memegang potongan kain segitiga kecil di
  depan perut — bukan pinggang celana, kain tidak mengikuti tarikan tangan.
- Pose, mata terpejam, dan senyum identik 26,0–27,8; hanya tilt kepala
  loop. Kepala ±35% tinggi frame, skala meloncat jauh dari S06/S07.

### S11 posisi tidur (27,9–29,6) — BERAT
- Bukan top-down: tampak samping, badan papan kaku **berayun/berputar**
  di atas kasur, kepala menggantung melewati tepi kasur kiri dan menembus
  garis kasur, tanpa bantal penopang (storyboard meminta bantal).
- Mata terbuka + senyum, kepalan tangan di perut statis, kaki lurus
  melayang. "Salah posisi" terbaca sebagai papan miring, bukan gelisah.

### S13 POV sandal (31,8–34,4) — BERAT
- POV hanya kubah perut biru memenuhi separuh bawah frame; **sandal/kaki
  tidak pernah terlihat** (bahkan sebagai yang terhalang), lengan dua tongkat
  kulit berbentuk V tanpa tangan. Garis perspektif lantai mengumpul aneh di
  belakang kubah.
- Masuk/keluar POV memakai **dissolve dengan ghosting** (32,2 dan 33,8):
  badan Adam tembus pandang di dalam perut. Ini defect transisi terparah
  yang terukur (spike 23–38× median lokal).
- POV statis 32,4–33,6 (near-duplicate terkonfirmasi kuantitatif).

### S17 papan WARUNG (43,2–46,9) — SEDANG
- Papan tidak miring berarti, tapi **terpotong**: "WARUNG K…" di 43,2 lalu
  tertutup kartu chat dan tepi frame — yang terbaca hanya "ARUNG/VARUNG/
  WARUN" selama 43,8–46,6. Nama warung tidak pernah utuh di shot ini.
- Mulut "O" beku sepanjang shot; kacamata miring sebelah di 43,8; ponsel
  hilang di balik subtitle 43,8–45,6 lalu muncul lagi, dan saat terlihat
  ponsel melayang di perut — kepalan tangan tidak menggenggamnya.

### S18 futsal (46,9–50,1) — BERAT (skala/ruang)
- **Miniatur, bukan luas/ramai**: ±20 figur hanya ±4–5% tinggi frame,
  mengelompok kecil di tengah-kiri; foreground lapangan kosong ±50% frame,
  balok plafon mendominasi. Bola hanya titik putih nyaris tak terlihat,
  guliran bola (beat storyboard) tidak terbaca.
- Papan jauh "SENAM BERSAMA" tidak terbaca. Kerumunan statis, kamera pan
  pelan — jumlah orang banyak tapi energi ramai nol karena terlalu kecil.

### S19 senam hamil (50,1–52,7) — BERAT
- Lonjakan skala S18→S19: figur 5% → baris depan ±28% tinggi frame dalam
  ±0,4 dtk. Di dalam S19 semua peserta **gestur identik sinkron**: jongkok
  kaki berlian, siku keluar, tangan menggantung, goyang pinggul bersamaan;
  tidak ada variasi, instruktur tidak terbedakan, kaki terpaku (sway tanpa
  langkah). Dense strip tiap frame mengonfirmasi loop yang sama.
- Teks: "TURNAMEN FUTSAL" dicoret + "SENAM HAMIL!" adalah **overlay melayang**
  (bukan papan di dinding), menimpa papan asli "SENAM BERSAMA" hingga hanya
  "…SAMA" yang terlihat (51,2–52,4); garis coret lebih panjang dari teks;
  fade-in 50,8 dan fade-out 52,4 membuat teks ganda/ghost. Tidak miring,
  tapi layering-nya salah baca sebagai papan.

### S22 bersalin (58,5–59,8) — SEDANG–BERAT
- Pose identik 58,6–59,6: Adam jongkok/duduk di tepi ranjang kaki mengangkang,
  istri berdiri, lengan penghubung lurus horizontal kaku, **tangan menyatu
  jadi satu gumpalan** tanpa jari/genggaman terbaca; tangan lain istri
  mengepal di pinggang. Air mata muncul 59,2, selain itu ekspresi beku.
- Ranjang di belakang menembus garis kaki Adam; ruang ubin kosong, konteks
  ruang bersalin lemah.

### S23 bayi (59,8–65,9) — BERAT
- 6,1 dtk nyaris tanpa gerak (median core 1,63): tiga figur berjajar jauh
  terpisah seperti antrean — Adam jongkok di ranjang mulut "O" beku, istri
  tangan di pinggang, petugas di kanan jauh memegang buntelan bayi. **Tidak
  ada reveal/serah-terima**, bayi terlalu kecil untuk terbaca wajahnya.
- Skala ±20% tinggi frame, meloncat turun dari S22 ±45%; lantai foreground
  ±45% frame. Momen emosional puncak terbaca paling jauh/miniatur.
- Langkah zoom-out 64,4–64,6 membuat ketiganya menyusut serentak.

## Pola lintas shot

1. **Gestur identik berulang** adalah defect dominan: satu pose dasar
   (tangan di pinggang/perut, kaki tekuk/jongkok) dipakai untuk lari, senam,
   duduk, bersalin, dan berdiri; yang berubah hanya goyang/tilt/zoom.
2. **Skala tidak terkunci**: ±5% (S18) → 28% (S19); 22% (S06/S07) → 65%
   (S10); 45% (S22) → 20% (S23). Foreground lantai kosong 40–50% frame
   berulang di S04/S06/S11/S18/S23 membuat ruangan terasa aula dan karakter
   miniatur.
3. **Anatomi/kontak**: tangan hilang (S05), tangan gumpalan (S22), lengan
   tongkat tanpa tangan (S13), ponsel tak digenggam (S17), leher memanjang
   (S05), kepala menggantung/menembus kasur (S11), badan melayang saat
   bangun (S06).
4. **Clipping furnitur**: pedestal wastafel (S05), tepi kasur (S06/S11),
   ranjang (S22), kartu chat menutup papan (S17), overlay menutup papan
   (S19).
5. Yang **bersih**: tidak ada freeze, tidak ada spike snap karakter acak di
   resolusi 0,2 dtk di luar dissolve S13; batas cut antar-shot tegas.

## Prioritas perbaikan (untuk keputusan produksi, bukan dilakukan di audit ini)

1. S13: ganti dissolve ghosting dengan cut tegas; tampilkan sandal/kaki yang
   terhalang + tangan asli, atau pendekkan POV statis.
2. S18/S23/S06: naikkan skala karakter (buang foreground lantai), kunci
   tinggi karakter antar-shot bertetangga; S18 perlu figur terbaca + bola
   terlihat agar futsal terasa ramai, bukan diorama.
3. S04/S19: bedakan arah hadap dan fase gerak antar-karakter; kaki harus
   kontak/lepas tanah bergantian (anti foot-slip), variasi gestur senam.
4. S05/S10/S11/S22: perbaiki kontak tangan–objek (wastafel, pinggang celana,
   bantal, genggaman) dan hentikan rotasi rigid-body saat bangun/tidur.
5. S17/S19: papan teks utuh dan tidak tertutup overlay/kartu; pisahkan
   grafis judul dari papan dinding.
6. Ulangi motion gate pada render **30 fps** sebelum klaim lolos — file 5 fps
   ini tidak cukup untuk membersihkan jitter/snap.
