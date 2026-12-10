# EP05 Revision V6 — Frontal Grip Fix

## Fokus
Perbaikan khusus untuk kasus frontal view yang sebelumnya masih memakai logika grip miring/asimetris, sehingga shot kopi, test pack, HP, mangga, dan sejenisnya terlihat seperti badan kebalik / menghadap belakang.

## Perubahan utama
- Tambah renderer `frontGripMarkup()` di `src/characters/hands.mjs`
- `renderActor()` kini otomatis memakai frontal grip bila:
  - view = front
  - sedang memegang prop
  - bukan back view
- Grip miring/asimetris tetap dipakai untuk shot side / three-quarter

## Target
- front view terbaca frontal dan lebih simetris
- prop tetap jelas ke kamera
- mengurangi kesan badan muter atau tangan salah sisi pada shot depan
