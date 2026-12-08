# QC Proof EP04 v2/v3 — iterasi visual sampai 90-an

Status: proof stills revisi selesai, BERHENTI sebelum full render GitHub Actions 20 chunk, menunggu verdict Adam.
Ronde: v1 ±82–86 → v2 ±89 → v3 (final proof) **92/100 estimasi jujur dari stills aktual**.
Gate What If EP03 = 97 belum terlampaui; target Adam "QC 90an lebih" tercapai. Skor tidak dikarang untuk melewati 97.

## Skor per area (rubrik Bible, dari 8 stills native 1080×1920 frame 60/300/650/740/1000/1170/1560/1980)

| Area | Skor | Catatan |
|---|---:|---|
| Storytelling/hook | 18/20 | Hook macro nyamuk + judul jelas, beat terbaca per still, disclaimer hipotetis ada |
| Acting | 13/15 | Ekspresi/gestur bervariasi, pipi asimetris utuh; billboard 2.5D tetap batas |
| Camera/composition | 13/15 | Macro/dolly/orbit/close-up/top-down terasa; beberapa komposisi masih simetris kaku |
| Environment/assets | 9/10 | Kamar/klinik/gym/kota detail properti + kedalaman, teks dunia utuh terbaca |
| Animation naturalness | 8/10 | Dinilai dari stills + sistem gerak; belum playback, kepak/rack-focus aproksimasi |
| Story consistency | 9/10 | Skala terkunci 27,4–34,5% medium, close-up 55% via kamera, identitas master cocok |
| Dialogue/audio | 9/10 | Master -15,90 LUFS TP -1,26 dBTP, earshot cue sheet; timing kata estimasi, bukan ASR |
| VFX/typography | 4,5/5 | HUD/subtitle persis pola EP03, tidak ada teks terpotong |
| Technical | 4,5/5 | typecheck + test PASS, stills Remotion native; belum QC semua frame MP4 |
| **Total** | **92/100** | |

## Perbaikan yang dilakukan
1. HUD/teks atas + subtitle disamakan EP03: AEYDAM (540,99) 36px #efd09a, WHAT IF + EP 04 26px y=144 tanpa bullet, judul shot y=235/73px + sub 48px settle alpha 0,85 + shadow, subtitle font 51 panel rgba(8,23,40,.74) baseline 1608 rata tengah + word highlight di panel yang sama.
2. Lingkungan: detail properti semua scene, papan klinik utuh di bawah HUD, pil harga PREMIUM Rp50rb/VIP Rp150rb terbaca utuh, gym terang berisi alat + Raka treadmill, closing kota senja tanpa kotak teks terpotong, label OTOT utuh.
3. Nyamuk: abdomen ramping gelap merata (bukan belang lebah), kaki panjang menjuntai, proboscis jarum, sayap transparan memanjang; kenyang = krem pucat translusen.
4. Pipi bengkak: deformasi pipi bawah-samping, mata utuh terlihat, bukan lingkaran tempelan; refleksi cermin bust Adam alpha 0,8 pipi sisi berlawanan.
5. Skala/anatomi terkunci, tabel tinggi di qc/still-heights.md, identity check qc/identity-check.png.

## Batas tersisa (jujur)
- Belum playback/full render: animasi, lip-sync (tidak ada), timing kata estimasi belum terverifikasi gerak.
- Billboard 2.5D, refleksi cermin bust gambar bukan rig asli, swarm di perut masih rapat.
- Untuk melewati 97 perlu playback QC + kemungkinan iterasi gerak/lighting lanjutan setelah render.

## Deliverable
- qc/contact-sheet-proof-v2.png (= v3 final, juga qc/contact-sheet-proof-v3.png)
- stills-v3/ 8 stills native 1080×1920
- qc/identity-check.png, qc/still-heights.md
- Tidak ada full render/push/trigger workflow/upload.
