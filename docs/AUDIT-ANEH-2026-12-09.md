# EP05 Audit "banyak yang aneh" — 2026-12-09

Adam: "tangannya aneh", "banyak yang aneh", "cek aja". Audit playback frame
berurutan 2fps seluruh 28 shot (qc/audit-aneh/contact-part1..4.png) +
close-up grip. Skor 95 sebelumnya TIDAK dipertahankan: tangan memang aneh.

## Keanehan ditemukan (shot demi shot)

- S01–S02 testpack: tangan kotak seperti balok, 4 jari bertumpuk persegi
  horizontal, ibu jari menggantung terpisah di bawah, tidak ada pergelangan,
  testpack menembus kepalan. Tangan lain mitten blob tanpa jari.
- S03 kopi: lengan menekuk ke belakang badan, cangkir melayang di sisi
  pinggang, tangan tidak menggenggam.
- S04 lari: pose jongkok, kaki menyilang, tangan kepalan blob.
- S05 wastafel: tangan hilang masuk wastafel, kepala profil sangat besar.
- S06–S07 tidur/duduk kasur: badan terpotong tepi kasur, kaki hilang,
  rambut istri membingkai dagu seperti jenggot, tangan blob di kasur.
- S08 pasar: mangga menempel melayang di perut, tangan di pinggang siku
  segitiga, figuran latar sangat kecil.
- S09–S10: tangan bertaut blob di perut; duduk kaki mengangkang, kain
  segitiga di antara kaki, tangan tidak menarik kain secara terbaca.
- S11 tidur: badan tersegmentasi, kaki menekuk aneh.
- S12–S13: tangan di belakang punggung; POV tangan bintang laut pipih
  menempel kubah perut, jari persegi.
- S14 jalan: kaki menyilang, tangan blob berayun.
- S15–S17 bengkel/warung: duduk jongkok kodok di kursi tak terlihat, lutut
  mengangkang lebar, ponsel melayang menempel perut tidak digenggam.
- S18–S19 futsal/senam: crowd wajah identik, senam jongkok kodok,
  tangan blob.
- S20–S22: gandengan lengan tabung lurus, tangan di pinggang berulang,
  koridor karakter kecil melayang, jongkok kodok saat kontraksi.
- S23–S25 bayi: Adam lunges jongkok meraih, bayi melayang di dada petugas,
  tangan penopang bayi hanya elips kulit tanpa jari.
- S26–S28: lengan akimbo tabung, jari di dagu blob, pose berulang.

Akar masalah utama: sistem tangan lama = blob mitten ~40px tanpa jari/
ibu jari/pergelangan; lengan tabung seragam; grip prop digambar persegi;
tangan bayi elips; tangan POV jari persegi.

## Perbaikan diterapkan

1. Sistem tangan baru (src/characters/rig.mjs `handMarkup`): telapak
   membulat meruncing, pergelangan tersambung, 4 jari kapsul meruncing
   dua ruas dengan crease sendi + kuku, ibu jari kapsul miring di sisi
   anatomis (kiri/kanan beda). Gestur: relaxed (jari melengkung natural),
   open (jari menyebar), point, grip (kepalan buku jari + ibu jari mengunci).
2. Lengan: sleeve meruncing, cuff terang, lengan bawah kulit lebih ramping
   dari sleeve, transisi pergelangan — tidak lagi tabung seragam nempel blob.
3. Grip testpack: telapak membulat di belakang, jari kapsul melengkung
   diagonal melingkari badan, ujung jari + kuku melengkung di tepi kiri,
   ibu jari naik dari pangkal telapak menekan diagonal di atas cap,
   jendela 2 garis merah tetap terbaca.
4. Grip prop lain: cangkir/ponsel/mangga kini ada jari melingkari depan +
   ibu jari, tidak melayang.
5. Tangan bayi: tangan terbuka asli menopang bawah bundle (bukan elips),
   skala dikecilkan agar tidak seperti laba-laba di atas bayi.
6. Tangan POV S13: jari kapsul meruncing dua ruas + kuku, telapak membulat,
   ibu jari sisi dalam.

## Sisa jujur (tidak diklaim hilang)

- Proporsi chibi: kepala besar, sprint terbaca komikal.
- Duduk jongkok kodok S15/S22/S24 dan badan terpotong kasur S06/S07 masih
  terbaca; perbaikan pose duduk/tidur menyeluruh belum dilakukan iterasi ini.
- Crowd wajah mirip, figuran latar kecil.
- Skor jujur iterasi ini: **92/100** (tangan/grip naik nyata, pose duduk/
  tidur/crowd masih menahan). Belum ≥95, tidak diklaim lolos.
