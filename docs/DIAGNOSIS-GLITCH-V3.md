# Diagnosis glitch EP04 v2 → v3

Adam benar lagi: preview gerak v2 masih banyak glitch. Skor QC v2 97
tidak dipertahankan. Audit frame-by-frame 2.030 frame
(`qc/glitch-v3/REPORT.md`, `audit-numbers.md`, strip tiap 2 frame semua
17 scene di `qc/glitch-v3/strips/`) + inspeksi kode menemukan:

## Glitch nyata v2 (bukti angka)

- 24 snap terisolasi d_mid>6 di dalam scene, terburuk klinik-wide
  f478/f497/f553 (d_mid 23,3/23,1/23,5 — ±1/3–1/2 kekuatan cut),
  klinik-vip f606/f649/f653/f596 (16–21), wajah-mirror f867/874/881/886
  (dolly melangkah tiap ±7 frame), wajah-close f967 (15,5),
  closing f1912+f1914, kota f1864.
- Flash segitiga cahaya 2 frame kamar-window f364–365 & f393–394;
  mosquito-pov terkasar (mean d_mid 7,49, f447 d_mid 37,7 setara cut).
- Ramp akhir scene menyentak di 16/16 transisi.
- Bukan beku/steppy pose: nol duplikat, mod-2 steppy 0,50–0,54 (smooth).

## Akar kode

1. **Mesh tanpa near-plane clipping** (`mesh.ts`): poly dengan vertex
   z∈(0,05;0,15) diproyeksikan ke (-9999,-9999) = segitiga alpha raksasa
   menimpa scene (bukti visual f477→478 klinik); poly lain hilang utuh.
   Sort key vertex terjauh + alpha bercampur opaque = occlusion flicker
   kubah kaca/light-pool; seam hairline antar-facet merayap.
2. **Snap flex→protect masih ada**: blend `flexProtect` ditulis tapi
   tidak pernah dipasang; Dimas berganti action+ekspresi 1 frame di
   u=0,35 (lengan lompat −79°/−109°/+66°/+94°, f1147).
3. **priceTag teleport**: grid kandidat diskrit, pil harga lompat
   55–120px saat skor bersilangan (klinik).
4. **Layer tetap mesh→aktor→swarm→fg**: nyamuk di belakang aktor tetap
   melintas di depan wajah.
5. **Fade akhir shot + judul HUD masuk ulang** tiap cut = dip-and-pop;
   subtitle muncul/hilang utuh.
6. **Profil kecepatan pose berhenti di tiap key** (smoothstep turunan
   nol), kepala/tatapan membeku setelah act jenuh.
7. **Gait tak sinkron tanah** (kaki meluncur ~2×, chase kota di tempat,
   belt treadmill arah/kecepatan salah), heading nyamuk tumbling,
   kepak 9Hz strobo, detail nyamuk pop per ambang ukuran, tetes teleport.
8. **Refleksi cermin ter-clip kotak AABB**, bukan poligon cermin;
   overlay perut/topi tidak mengikuti pose; kamera ease penuh +
   travel orbit besar terbaca menyentak; alpha debu step 3× di batas zona.

## Perbaikan v3 (akar, bukan tambal)

- Mesh: clip Sutherland–Hodgman near-plane z≥0,22 sebelum proyeksi;
  pass opaque lalu alpha terurut centroid depth; stroke warna sama
  menutup seam.
- `flexProtect` dipasang + crossfade ekspresi excited→worried.
- priceTag posisi terkunci offset tetap dari jangkar dunia pod.
- Swarm dipisah belakang/depan aktor berdasarkan depth individu.
- Fade akhir shot dihapus; judul HUD persisten tanpa masuk ulang;
  subtitle fade 4 frame.
- seq/pulse blend linear+smoothstep (kecepatan tak-nol di key);
  idle kepala/tatapan aditif; SVG supersample 2×.
- Chase sinkron kecepatan root gait; chase kota bergerak maju;
  belt treadmill searah+sekecepatan gait walk.
- Heading nyamuk pitch ter-clamp; kepak 5,5Hz+ghost; detail tanpa
  ambang pop; tetes fade di ujung lintasan.
- Clip cermin poligon 4 sudut terproyeksi; perut/topi mengikuti shift
  pose; travel kamera ×0,62 + profil kecepatan tak-nol; zona debu
  smoothstep; kedip gait cosine halus.

## Verifikasi segmen lokal sebelum render final

- Klinik 451–676: spike non-cut hilang (v2: 17 transisi d_mid>6,
  max 23,5; v3: 0, p95 2,68).
- Kamar+POV 330–451: max non-cut d_mid 4,27 (v2 POV max 37,7).
- Mirror+gym 818–1213: snap mirror hilang; sisa spike gym orbit
  dikurangi travel kamera ×0,62 (diverifikasi ulang di MP4 final).
