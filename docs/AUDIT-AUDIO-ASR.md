# AUDIT AUDIO + SUBTITLE — AEYDAM WHAT IF EP05 (P07)

Tanggal audit: 2026-12-09 · Mode: read-only terhadap source (hanya laporan ini yang ditulis)
Objek: `public/audio/voice-original.wav`, `public/audio/master-P07.wav`,
`data/audio-cues-P07.json` (95 event, 7 section musik), `data/subtitles-P06.json` +
`data/EP05-editorial.srt` (34 cue), `audio/stems/*.flac`, `data/timeline.json` (28 shot, 2598 frame @30fps, 86,60 dtk).

## Metode

- **ASR lokal**: faster-whisper 1.2.1 (venv yang sudah ada di mesin), model `small`
  dari cache lokal (offline, tanpa unduhan/belanja), CPU int8, `language=id`,
  beam 5, word timestamps, dua pass: tanpa VAD dan dengan VAD
  (`min_silence_duration_ms=300`). VO didecode ke 16 kHz mono float32 via ffmpeg
  (decoder PyAV bawaan venv tidak kompatibel, jadi array diteruskan langsung).
- Kata ASR disejajarkan ke kata naskah subtitle (169 kata) dengan sequence alignment;
  deviasi cue = timestamp kata pertama/terakhir ASR − batas cue subtitle.
- **Triangulasi energi**: burst ucapan VO (RMS 20 ms, ambang −38 dB, gap <0,18 dtk
  digabung) + `silencedetect -38dB`. Ini penting: word-timestamp Whisper (DTW)
  terbukti *smear* melintasi jeda (kata sesudah jeda ditarik ke akhir kata sebelum
  jeda), jadi deviasi ASR mentah **tidak** langsung berarti subtitle salah.
  Rekomendasi geser hanya diberikan bila ASR (dua pass konsisten) **dan** energi
  sama-sama menunjukkan batas cue meleset.
- **Loudness**: ffmpeg `loudnorm` (input_i/input_tp/input_lra) untuk semua file +
  `ebur128=peak=true` untuk master; `astats` untuk peak/RMS sampel.
- **SFX**: peak dBFS stem SFX di jendela tiap cue, attack time, interval langkah,
  RMS per section musik/segmen ambience, jumlah stem vs master, korelasi envelope
  voice stem vs VO asli. Sinkron kejadian dinilai terhadap (a) batas shot timeline,
  (b) timestamp kata kunci narasi hasil ASR, (c) `sfxIntent` per shot.
  Audit ini tidak mendengar audio: timbre/realisme foley tidak dinilai.

## Ringkasan temuan

1. **Subtitle secara umum sudah sangat rapat** terhadap ucapan asli — jauh lebih baik
   dari label `editorial-estimate`-nya. Hampir semua batas cue yang berbatasan jeda
   cocok dengan onset/akhir burst ucapan dalam ±0,25 dtk (lead-in wajar).
   Yang benar-benar meleset adalah **4 titik split internal** di tengah kalimat
   tanpa jeda, tempat estimasi editorial membagi dua cue terlalu awal:
   **C03/C04, C06/C07, C22/C23, dan terutama C32/C33 (+1,45 dtk)**.
2. **ASR mengonfirmasi naskah VO sama dengan subtitle** (tidak ada kalimat
   hilang/tambahan). ±9 substitusi kata dari 169 (±5%) adalah kesalahan model
   small, kecuali 2 kata yang perlu dicek telinga: "Papa" terdengar "bapak" dan
   "pakai" terdengar "pake" di kedua pass.
3. **Master sehat**: −15,2 LUFS integrated, −1,7 dBTP, LRA 5,0 LU — persis klaim
   README-P07. Tidak ada clipping. Stem menjumlah ke master (error maks 2,4e-7),
   voice stem tidak bergeser dari VO asli (lag 0, korelasi envelope 0,98).
4. **SFX 95 event semuanya benar-benar ada di stem** pada frame cue-nya, semua di
   dalam shot-nya, tidak ada duplikat frame+type. Sinkron kata kunci umumnya bagus
   (baby_cry tepat di kata "tangisan"). Masalahnya di **hierarki level**: bunyi kain
   adalah SFX terkeras (−18 s/d −19 dBFS peak), mengalahkan baby_cry (−21),
   ball_bounce (−22), dan semua sting; gag/chair/stand paling pelan (−31 s/d −32).
   Ambience sangat pelan (−49,1 LUFS, ±34 dB di bawah master) — praktis tak
   terdengar di bawah VO, terutama di speaker HP.
5. Beberapa `sfxIntent` timeline tidak terwujud: tidak ada bunyi pintu (S04),
   jam (S06), matras senam (S19), kursi (S20); ambience S25 "birds" terwujud
   sebagai crickets teras-senja.

---

## 1. ASR vs subtitle

### 1.1 Transkrip ASR (pass tanpa VAD; pass VAD hampir identik)

```
0.00–5.20   Bagaimana jika bukan istri, tapi suami yang harus hamil selama 9 bulan.
6.12–12.02  Bayangkan setiap pagi bapak-bapak bangun bukan untuk ngopi, tapi langsung
            lari ke kamar mandi karena mewal.            [mual]
13.42–17.02 Tengah malam, bukannya tidur malam membangunkan istrinya.   [malah]
17.70–22.10 Mah, bapak pengen manggam muda, tapi yang jualannya di depan pasar.
                                                      [Papa? mangga]
24.14–33.46 Memasuki bulan ke tujuh, pake celana sendiri mulai susah, mau tidur
            salah posisi, mau berdiri pinggang sakit, bahkan sandal sendiri
            sudah tidak kelihatan.
34.54–36.28 Dunia pun ikut berubah.
37.04–39.92 Bankial Motor mulai menyediakan ruang istirahat untuk Bapak Hamil.
                                                      [Bengkel]
40.34–45.72 Grup WhatsApp sama Bapak yang biasanya membahas sepak bola, sekarang
            sibuk bertukar informasi tentang kontraksi. [bapak-bapak]
47.36–51.76 Tournamen futsal pun diganti menjadi lomba senam Hamil.
53.04–57.54 Namun, bagian paling menegangkan baru dimulai ketika waktunya
            melahirkan tiba.
59.10–65.54 Saat akhirnya mendengar tangisan sang bayi, semua rasa sakit dan
            perjuangan selama sembilan bulan berubah menjadi kebahagiaan.
66.92–74.00 Mungkin jika para suami bisa merasakan sendiri beratnya kehamilan,
            mereka akan semakin memahami dan menghargai perjuangan istrinya.
74.68–78.90 Karena menjadi seorang ibu ternyata bukan perkara muda.  [mudah]
80.26–86.26 Nah, menurut kalian, kalau suami yang harus hamil, kira-kira
            usahangkup bertahan sampai bulan keberapa?   [sanggup]
```

Substitusi ASR (kedua pass konsisten kecuali disebut): mual→"mewal" (prob 0,56),
malah→"malam" (0,70; bias konteks "tengah malam"), mangga→"manggam" (0,59; pass VAD
benar "mangga"), bengkel→"bankial" (0,47), bapak-bapak→"sama bapak" ("sama" prob
0,12–0,14, jelas tebakan model), turnamen→"tournamen/turnamin", mudah→"muda"
(pass VAD benar "mudah"), sanggup→"usahangkup" (0,55), memasuki→"pemasuki"
(hanya pass VAD), sembilan→"9" (normalisasi angka, bukan kesalahan).
Kata berprobabilitas rendah lain: "Mah" 0,09–0,11 (onset lembut), "sudah" 0,22–0,25,
"sampai" 0,44–0,50.

**Perlu cek telinga (tidak bisa diputuskan ASR):**
- C08 subtitle "Mah... **Papa** pengen mangga muda" — ASR dua pass mendengar
  "**bapak**" (prob 0,90 / 0,74). Bisa jadi VO memang mengucapkan "Bapak pengen
  mangga muda". Jika iya, subtitle yang harus diganti, bukan timing.
- C11 "pakai celana" — ASR dua pass "**pake** celana" (prob 0,76). Wajar untuk VO
  kasual; subtitle baku "pakai" masih dapat diterima, tapi catat sebagai beda
  kata potensial.

### 1.2 Deviasi per cue (ASR mentah, pass tanpa VAD)

Δstart/Δend = ASR − subtitle (detik). Negatif = ucapan mulai/berakhir sebelum cue.
Baris bertanda ⚠ adalah deviasi yang **terkonfirmasi nyata** oleh energi;
baris bertanda ◐ adalah artefak smear DTW melintasi jeda (subtitle benar, jangan
digeser — bukti burst di §1.3). C10/C11 dikoreksi manual dari tokenisasi
"ke tujuh / pake" (ASR mentah memetakan "ketujuh"→"ke" saja).

| Cue | Subtitle | ASR kata pertama–terakhir | Δstart | Δend | Teks |
|---|---|---|---|---|---|
| C01 | 0.00–2.20 | 0.00–2.12 | +0.00 | -0.08 | Bagaimana jika bukan istri... |
| C02 | 2.67–5.20 | 2.54–5.20 | -0.13 | +0.00 | tapi suami yang harus hamil selama sembilan bulan? |
| C03 ⚠ | 5.53–7.73 | 6.12–8.60 | +0.59 | +0.87 | Bayangkan, setiap pagi bapak-bapak bangun |
| C04 ⚠ | 7.73–9.60 | 8.60–9.58 | +0.87 | -0.02 | bukan untuk ngopi, |
| C05 | 10.07–12.87 | 9.94–12.02 | -0.13 | -0.85 | tapi langsung lari ke kamar mandi karena mual! |
| C06 ⚠ | 13.73–15.10 | 13.42–15.62 | -0.31 | +0.52 | Tengah malam, bukannya tidur, |
| C07 ⚠ | 15.10–17.10 | 15.62–17.02 | +0.52 | -0.08 | malah membangunkan istrinya... |
| C08 | 17.90–19.87 | 17.70–19.86 | -0.20 | -0.01 | Mah... Papa pengen mangga muda. |
| C09 | 20.30–23.30 | 20.20–22.10 | -0.10 | -1.20 | Tapi yang jualannya di depan pasar! |
| C10 ◐ | 24.23–25.73 | 24.14–25.78 | -0.09 | +0.05 | Memasuki bulan ketujuh, |
| C11 ◐ | 26.13–27.67 | 26.02–27.70 | -0.11 | +0.03 | pakai celana sendiri mulai susah. |
| C12 | 27.93–29.40 | 28.06–29.28 | +0.13 | -0.12 | Mau tidur salah posisi, |
| C13 ◐ | 29.83–31.00 | 29.28–31.06 | -0.55 | +0.06 | mau berdiri pinggang sakit, |
| C14 | 31.20–33.90 | 31.26–33.46 | +0.06 | -0.44 | bahkan sandal sendiri sudah tidak kelihatan! |
| C15 | 34.73–36.30 | 34.54–36.28 | -0.19 | -0.02 | Dunia pun ikut berubah. |
| C16 | 37.17–38.67 | 37.04–38.54 | -0.13 | -0.13 | Bengkel motor mulai menyediakan |
| C17 | 38.67–39.97 | 38.54–39.92 | -0.13 | -0.05 | ruang istirahat untuk bapak hamil. |
| C18 | 40.43–43.07 | 40.34–42.94 | -0.09 | -0.13 | Grup WhatsApp bapak-bapak yang biasanya membahas sepak bola, |
| C19 | 43.30–45.73 | 43.32–45.72 | +0.02 | -0.01 | sekarang sibuk bertukar informasi tentang kontraksi. |
| C20 | 47.50–49.63 | 47.36–49.50 | -0.14 | -0.13 | Turnamen futsal pun diganti menjadi... |
| C21 ◐ | 50.33–51.87 | 49.50–51.76 | -0.83 | -0.11 | lomba senam hamil! |
| C22 ⚠ | 53.00–55.47 | 53.04–56.06 | +0.04 | +0.59 | Namun... bagian paling menegangkan baru dimulai |
| C23 ⚠ | 55.47–57.63 | 56.06–57.54 | +0.59 | -0.09 | ketika waktunya melahirkan tiba. |
| C24 ◐ | 59.50–61.30 | 59.10–61.70 | -0.40 | +0.40 | Saat akhirnya mendengar tangisan sang bayi, |
| C25 | 61.80–64.27 | 61.70–64.20 | -0.10 | -0.07 | semua rasa sakit dan perjuangan selama sembilan bulan |
| C26 ◐ | 64.53–65.63 | 64.20–65.54 | -0.33 | -0.09 | berubah menjadi kebahagiaan. |
| C27 ◐ | 67.37–68.07 | 66.92–67.62 | -0.45 | -0.45 | Mungkin, |
| C28 ◐ | 68.07–70.67 | 67.62–70.52 | -0.45 | -0.15 | jika para suami bisa merasakan sendiri beratnya kehamilan, |
| C29 | 71.23–73.93 | 71.06–74.00 | -0.17 | +0.07 | mereka akan semakin memahami dan menghargai perjuangan istrinya. |
| C30 ◐ | 75.10–77.03 | 74.68–76.98 | -0.42 | -0.05 | Karena menjadi seorang ibu... |
| C31 ◐ | 77.67–78.87 | 76.98–78.90 | -0.69 | +0.03 | ternyata bukan perkara mudah. |
| C32 ⚠ | 80.03–80.73 | 80.26–81.66 | +0.23 | +0.93 | Nah, menurut kalian... |
| C33 ⚠ | 80.73–83.73 | 82.18–83.64 | +1.45 | -0.09 | kalau suami yang harus hamil, |
| C34 | 84.03–86.37 | 83.96–86.26 | -0.07 | -0.11 | kira-kira sanggup bertahan sampai bulan keberapa? |

Statistik mentah: Δstart median −0,13 dtk (pass VAD −0,04), Δend median −0,07 dtk;
15/34 cue Δstart dalam ±0,15 dtk. Angka mentah ini **menyesatkan** karena smear
DTW: setelah triangulasi energi (§1.3), hanya 4 split internal yang benar-benar
meleset >0,4 dtk; sisanya lead-in/hold yang wajar.

### 1.3 Triangulasi energi — mana yang nyata, mana artefak

Burst ucapan (ambang −38 dB) yang relevan:

```
0.04–2.18   2.66–5.18   6.04–9.58*   10.06–12.08 (+ekor lembut 12.50–12.68)
13.94–14.64 14.92–15.68 15.92–17.10  17.90–18.20 18.64–19.86
20.30–21.18 21.42–22.34 (+ekor 22.60–22.82)
24.28–25.74 26.12–27.66 28.12–29.40  29.82–31.00 31.50–33.60
34.96–36.28 37.16–39.96 40.50–43.04  43.34–45.76
47.74–49.62 50.50–51.80 53.30–53.88  54.20–57.64
59.52–61.30 61.80–64.26 64.54–65.60  67.36–67.80 68.06–70.66
71.24–73.92 75.10–75.56 76.12–77.02  77.80–78.86
80.72–81.98 82.32–83.72 84.02–84.44  84.70–86.36   (+ "Nah" lembut ±80.03)
```
\* onset lembut "Bayangkan" sudah ada di 5,53 (−29 dB sesaat, lalu −38 s/d −43 dB
sampai vokal keras 6,04) — start C03 5,53 benar, ASR 6,12 yang telat.

**Artefak smear (jangan digeser)** — subtitle cocok dengan burst, ASR yang menarik
kata melintasi jeda: C10/C11 (burst 24,28–25,74 / 26,12–27,66 = cue persis),
C13 (burst 29,82–31,00 = cue persis; ASR plain menarik "mau" ke 29,28, pass VAD
benar 29,79), C20/C21 (burst 47,74–49,62 / 50,50–51,80; "lomba" ASR 49,50 adalah
smear melintasi jeda 49,92–50,33), C24 (burst 59,52–61,30 = cue persis),
C26 (burst 64,54–65,60), C27/C28 (burst 67,36–67,80 / 68,06–70,66 = cue persis;
jeda hening 65,63–67,37 sebelum "Mungkin" nyata), C30/C31 (burst 75,10–75,56 +
76,12–77,02 / 77,80–78,86 = cue persis). Pola yang sama menjelaskan Δstart
negatif kecil (−0,1 s/d −0,2) di banyak cue: onset frikatif/lembut terdeteksi
ASR sedikit sebelum cue, masih dalam toleransi lead-in subtitle.

**Meleset nyata (split internal tanpa jeda, dua pass ASR konsisten ±0,01 dtk):**

| Split | Sekarang | Kata sebenarnya | Usulan |
|---|---|---|---|
| C03→C04 | 7,73 (f232) | "bangun" 8,32–8,60, "bukan" mulai 8,60. Cue "bukan untuk ngopi," tampil ±0,87 dtk sebelum diucapkan, saat narasi masih "bapak-bapak bangun". | split ke **8,60 (f258)** |
| C06→C07 | 15,10 (f453) | "tidur" 15,18–15,62, "malah" mulai 15,62. Cue C07 tampil saat kata "tidur" baru mulai. | split ke **15,60 (f468)** |
| C22→C23 | 55,47 (f1664) | "dimulai" 55,64–56,06, "ketika" mulai 56,06. Cue C23 tampil 0,59 dtk awal. | split ke **56,03 (f1681)** |
| C32→C33 | 80,73 (f2422) | "Nah" lembut ±80,03, jeda, "menurut kalian" 80,88–81,68, jeda, "kalau" mulai 82,18. Cue C33 "kalau suami..." tampil **1,45 dtk** sebelum diucapkan; penonton membaca pertanyaan sebelum "menurut kalian" selesai. Ini juga cue tercepat: C32 hanya 0,70 dtk untuk 22 karakter (31 CPS). | C32 80,03–**81,80 (f2454)**, C33 mulai **82,00 (f2460)**–83,73 |

**Opsional (hold/lead, bukan kesalahan):**
- C05 berakhir 12,87 padahal ucapan berakhir 12,08 (+ekor lembut s/d 12,68);
  C09 berakhir 23,30 vs ucapan 22,34 (+ekor 22,82). Hold di keheningan ±0,5–0,9 dtk.
  Boleh dipangkas ke ±12,35 / ±22,90 bila ingin subtitle hilang lebih cepat;
  dipertahankan pun wajar sebagai jeda baca sebelum cue berikut (gap C05→C06
  sekarang 0,87 dtk, C09→C10 0,93 dtk).
- Lead-in agak panjang: C15 mulai 34,73, burst "Dunia" 34,96 (lead 0,23);
  C20 mulai 47,50, burst 47,74; C21 mulai 50,33, burst 50,50; C22 mulai 53,00,
  "Namun" lembut 53,30. Semua ≤0,3 dtk — standar, tidak wajib digeser.
- C27 "Mungkin," hanya 0,70 dtk tetapi persis burst-nya; pertahankan.
- CPS >20 di 15 cue (tertinggi C17 26,2; C26 25,5; C31 24,2; C24 23,9) —
  konsekuensi tempo VO, bukan timing; split usulan di atas memperbaiki C32
  (31,4 → ±12,4 CPS) dan tidak memperburuk yang lain.
- SRT dan JSON konsisten persis: 34 cue, teks sama, selisih waktu maks 0,0003 dtk
  (pembulatan ms). Tidak ada overlap; gap antar-cue 0–1,87 dtk.

## 2. SFX cue vs kejadian (95 event: 56 langkah + 39 lain)

Semua event terverifikasi ada di stem SFX pada frame cue (stem senyap digital di
antara event, jadi onset terukur bersih), semua di dalam shot-nya, frame = detik×30
persis, terurut, tanpa duplikat. Peak di bawah = peak stem SFX dalam jendela cue.

### 2.1 Cue kunci

| Cue | Waktu | Kata/kejadian narasi | Nilai |
|---|---|---|---|
| test_reveal_sting (S01) | 0,87 peak −24,5 | di tengah "jika/bukan" (0,66–1,74) | OK, sting reveal di hook; tidak terikat kata |
| belly_reveal (S02) | 3,40 peak −27,7 | "suami" 2,90–3,70 | **Bagus**, reveal perut jatuh di kata "suami" |
| cup_lift (S03) | 5,73 peak −21,3 | "Bayangkan" lembut; "ngopi" baru 9,22 | Visual-driven (shot meraih kopi 5,4–8,1); secara narasi 3,5 dtk sebelum kata kopi |
| nausea_recoil (S03) | 6,87 peak −31,2 | "setiap pagi"; "mual" 11,64 | Recoil visual jauh sebelum kata mual; paling pelan kedua |
| langkah tile S04 ×14 | 8,17–9,93 peak med −25,7 | "bapak-bapak bangun bukan untuk ngopi" | Langkah berlari selesai **sebelum** kata "lari" (10,66). Mengikuti shot S04 (8,1–10,0), bukan narasi — visual mendahului VO ±1–2,5 dtk |
| sink_contact (S05) | 10,67 peak −22,5 | tepat "lari" 10,66–10,86 | Sinkron kata, walau secara cerita kontak wastafel mendahului "kamar mandi" (10,98) |
| soft_gag (S05) | 10,80 peak −31,7 | 0,84 dtk sebelum "mual" | Antisipasi wajar, tapi sangat pelan |
| water_trickle (S05) | 11,23 peak −27,7, attack lambat (peak @+392 ms) | "mandi karena mual" | OK |
| bed_rustle_adam/wife (S06) | 13,67 / 14,93 peak −18,2 / −20,1 | sebelum "Tengah" keras 13,94 / di "bukannya" 14,84 | Timing bagus; **level tertinggi dari semua SFX** — kain kasur mengalahkan sting & baby cry |
| bed_shift (S07) | 18,00 peak −21,3 | "Mah" 17,90–18,20 | Bagus |
| mango_shimmer (S08) | 21,00 peak −28,0 | "mangga muda" sudah lewat (19,06–19,86); kini "jualannya di" | ±1,1 dtk telat dari kata mangga; cocoknya ke visual imajinasi pasar (S08 20,1–23,6) |
| calendar_flip + final_tick (S09) | 24,10 / 25,63 peak −25,7 / −28,1 | sebelum "Memasuki" 24,28 / di "tujuh" 25,28–25,78 | **Bagus**, tick final jatuh di kata "ketujuh" |
| fabric_pull ×2 (S10) | 26,20 / 27,03 peak −20,5 / −22,5 | "celana" 26,32–26,60 / "mulai susah" | **Bagus**; lagi-lagi kain termasuk terkeras |
| blanket_rustle + pillow_shift (S11) | 28,23 / 29,07 peak −20,7 / −18,9 | "tidur salah" / akhir "posisi" | Timing bagus, level kain lagi-lagi di puncak |
| chair_creak (S12) | 29,87 peak −31,0 | tepat "mau berdiri" 29,79–30,21 | Timing persis, tapi nyaris tak terdengar (peak −31) |
| stand_finish (S12) | 31,47 peak −31,9 | "bahkan sandal" | OK sebagai penutup gerak; paling pelan |
| pov_whoosh + comic_pov_pluck (S13) | 32,40 / 33,57 peak −26,1 / −26,6 | "sudah tidak" / tepat akhir "kelihatan" 33,46 | Pluck punchline bagus |
| scene_swish + langkah street S14 ×13 | 34,50–36,57 peak med −26,3 | "Dunia pun ikut berubah" 34,96–36,28 | Transisi bagus; langkah berlanjut 0,3 dtk sesudah kalimat |
| workshop_tool_clink (S15) | 37,23 peak −21,5 | onset "Bengkel motor" 37,16 | **Persis** |
| phone_notification (S16) | 41,13 peak −25,0 | di "bapak-bapak" (grup WhatsApp) | Bagus |
| chat_ping_1/2/3 (S17) | 43,83 / 44,80 / 45,80 peak ±−25 | "sekarang sibuk… kontraksi" 45,04–45,72 | Eskalasi bagus; ping ke-3 jatuh tepat sesudah kata "kontraksi" (punchline) |
| ball_bounce ×2 (S18) | 47,93 / 49,03 peak −22,0 | "Turnamen futsal pun diganti" | Bagus |
| whistle (S19) | 50,37 peak −27,4 | jeda sebelum "lomba" 50,50 | Bagus, peluit membuka senam |
| senam_reveal (S19) | 51,17 peak −27,8 | tepat "senam" 50,94–51,22 | **Persis** |
| tension_accent (S20) | 53,13 peak −24,9 | onset lembut "Namun" 53,30 | Bagus |
| langkah tile S21 ×29 | 55,27–58,50 peak med −27,6 | "dimulai ketika… melahirkan tiba" s/d 57,64 + hening koridor | Mengikuti shot koridor (55,2–58,53) persis; 1,9 dtk langkah berlanjut di keheningan sebelum "Saat…" — disengaja, membangun antisipasi |
| hand_hold_fabric + tension_heartbeat (S22) | 58,70 / 59,00 peak −23,9 | keheningan sebelum "Saat" 59,52 | Bagus; heartbeat hanya satu aksen 0,68 dtk, ekornya menyentuh onset "Saat" |
| **baby_cry (S23)** | **60,40** peak −21,0, dur 1,55 | **tepat kata "tangisan" 60,40–60,66** | **Sinkron terbaik di episode.** Attack −12 dB @54 ms, peak @+1.035 ms (61,44, di jeda sesudah "bayi"), ekor s/d 61,95 tumpang tindih 0,15 dtk dengan onset "semua" 61,80 — masih wajar (meluruh), tapi perhatikan masking kata pertama C25 |
| blanket_rustle (S24) | 66,90 peak −19,1 | keheningan panjang 65,63–67,37, shot peluk bayi | Visual-driven, OK; level kain lagi-lagi #2 terkeras |
| comedy_sting (S27) | 81,67 peak −28,1 | tepat akhir "kalian" 81,66 | Sinkron ke ucapan asli **bagus** — yang salah subtitle C33-nya (lihat §1.3) |
| cta_soft_pop (S28) | 84,40 peak −27,8 | di kata "sanggup" 84,38–84,98 | OK |
| outro_accent (S28) | 86,37 peak −26,6, dur 0,23 | tepat akhir ucapan 86,36 | Aksen hanya punya 0,23 dtk sebelum file habis (86,60) — akhir terasa terpotong, tidak ada ruang fade/ekor |

### 2.2 Langkah kaki (56 dari 95 event)

- S04 (tile, 14 langkah, 2 aktor): Adam interval 0,43–0,47 dtk (lari), istri
  0,67–0,70 (jalan) — beda tempo antar-aktor masuk akal untuk adegan bergegas.
- S14 (street, 13 langkah, 4 aktor) dan S21 (tile, 29 langkah, 6 aktor): semua
  aktor interval seragam 0,67–0,70 dtk (metronomis, ±86 langkah/menit per kaki).
  Fase antar-aktor membuat 2/12 gap (S14) dan **9/28 gap (S21) hanya 0,033–0,067
  dtk** (1–2 frame) — langkah nyaris serempak yang berpotensi terdengar seperti
  flam/gema, bukan 6 orang berjalan natural. S21 paling rapat: 29 langkah dalam
  3,23 dtk.
- Pan langkah konsisten per aktor (Adam −0,25, istri +0,25 di S04) — bagus.

### 2.3 Intent timeline yang tidak terwujud / bergeser

- S04 `sfxIntent: footsteps, door` — tidak ada bunyi pintu.
- S06 `night ambience, clock` — tidak ada bunyi jam (ambience crickets ada).
- S19 `exercise mat, comedic accent` — tidak ada matras; senam_reveal menggantikan.
- S20 `music drop, chair` — tidak ada kursi; tension_accent + section Anticipation
  (pad, RMS terendah) mewujudkan "drop"-nya.
- S25 `birds, warm ambience` — ambience yang jalan crickets teras-senja
  (70,93–79,47), bukan birds. S24 masih vent ruang-bersalin s/d 70,93.
- 6 cue duplikat yang dibuang (removedDuplicateCues) masuk akal: sting S01,
  calendar start/end, phone S17, comedy_reaction, exercise_accent — tidak ada
  lubang kejadian yang jelas akibat pembuangan ini.

### 2.4 Musik (7 section) & ambience (17 segmen)

Batas section = batas shot, dan jatuhnya terhadap narasi sehat: Domestic comedy
mulai 5,40 (sebelum "Bayangkan"), Pregnancy montage 23,60 (jeda sebelum
"Memasuki"), World changes 34,40 (sebelum "Dunia"), Anticipation 52,67 (jeda),
Birth/empathy 59,80 (= awal shot S23; 0,28 dtk sesudah onset "Saat" 59,52),
Playful outro 79,47 (jeda sebelum CTA). Ducking terverifikasi kasar: envelope
musik saat ucapan −37,5 dB vs saat jeda −33,2 dB (±4,3 dB, konsisten klaim
maks 5 dB).

| Section | Rentang | BPM/instrumen | RMS stem |
|---|---|---|---|
| Curiosity / reveal | 0,00–5,40 | 108 bell | −37,3 dB |
| Domestic comedy | 5,40–23,60 | 120 pluck | −36,6 dB |
| Pregnancy montage | 23,60–34,40 | 116 keys | −33,4 dB |
| World changes / sport | 34,40–52,67 | 128 pluck | −36,2 dB |
| Anticipation | 52,67–59,80 | 82 pad | −38,8 dB |
| Birth / empathy | 59,80–79,47 | 76 keys | −34,0 dB |
| Playful outro | 79,47–86,60 | 112 bell | −36,5 dB |

Ambience per segmen RMS −49,6 s/d −56,0 dB, peak maks −34,4 dB (arena futsal).
Terkeras: bengkel-motor −49,6, jalan-kampung −50,4, teras-rumah −50,6,
pasar-subuh −50,7. Dengan integrated −49,1 LUFS (±34 dB di bawah master,
±19 dB di bawah musik), ambience praktis hanya terdengar di jeda hening dengan
headphone; di speaker HP akan hilang. Kalau tujuannya tekstur lokasi yang
terasa, ini perlu naik ±6–10 dB; kalau tujuannya subliminal, biarkan.

## 3. Loudness & integritas

| File | Format | Integrated | True peak | LRA | Peak sampel | RMS |
|---|---|---|---|---|---|---|
| voice-original.wav | PCM16 mono 24 kHz | −18,05 LUFS | −0,69 dBTP | 5,8 LU | −0,71 dBFS | −18,83 dB |
| **master-P07.wav** | PCM24 stereo 48 kHz | **−15,14 LUFS** (ebur128: −15,2) | **−1,68 dBTP** (ebur128: −1,7) | 4,5–5,0 LU | −1,72 dBFS | −18,72 dB |
| stems/voice.flac | FLAC stereo 48 kHz | −15,15 LUFS | −1,41 dBTP | 4,8 LU | −1,41 dBFS | −18,83 dB |
| stems/music.flac | FLAC | −33,14 LUFS | −18,58 dBTP | 5,2 LU | −18,58 dBFS | −35,5 dB |
| stems/sfx.flac | FLAC | −35,17 LUFS | −18,20 dBTP | 8,9 LU | −18,21 dBFS | −42,7 dB |
| stems/ambience.flac | FLAC | −49,05 LUFS | −34,43 dBTP | 5,1 LU | −34,44 dBFS | −53,0 dB |

- Semua file tepat 86,60 dtk; master 4.156.800 sampel/kanal. Klaim README-P07
  (−15,2 LUFS, −1,7 dBTP) **terkonfirmasi** dua metode.
- −15,2 LUFS sedikit lebih keras dari target umum platform short-form
  (±−14 LUFS YouTube/TikTok akan menurunkannya ±1 dB; tidak masalah) dan TP
  −1,7 dBTP aman untuk encode AAC/Opus. Tidak ada sampel clipping (peak master
  −1,72 dBFS, flat factor 0, DC offset ~0).
- Voice stem −15,15 LUFS vs VO asli −18,05: bus VO dinaikkan ±2,9 LU (HPF 75 Hz +
  kompresi + gain), peak justru turun ke −1,41. Envelope voice stem vs VO asli:
  lag terbaik 0 (resolusi 10 ms), korelasi 0,98 — **tidak ada pergeseran timing**
  dan tidak ada time-stretch yang terdeteksi.
- Jumlah 4 stem = master, error maks 2,384e-7 (kuantisasi PCM24), RMS error
  −143,7 dB — klaim stem-sum terkonfirmasi. Remix dari stem aman.
- Relasi level: musik −18 LU dan SFX −20 LU di bawah voice stem; ambience
  −34 LU di bawahnya. VO dominan dan jelas secara angka; risiko masking bukan
  dari musik, melainkan ekor baby_cry ke kata "semua" (§2.1) dan kain yang
  terlalu keras relatif terhadap SFX naratif lain.
- Hierarki peak SFX terbalik dari kepentingan cerita: bed_rustle_adam −18,2 >
  pillow_shift −18,9 > blanket_rustle S24 −19,1 > fabric_pull −20,5 >
  blanket S11 −20,7 > baby_cry −21,0 > ball_bounce −22,0 > sting −24,5;
  terbawah soft_gag −31,7, stand_finish −31,9, chair_creak −31,0,
  nausea_recoil −31,2. Gain nominal cue tidak mencerminkan ini (kain gain 0,036
  tapi peak tertinggi — sintesis noise broadband), jadi penyesuaian harus per
  bunyi, bukan per gain. Usulan: kain −4 s/d −6 dB, gag/chair/stand/recoil
  +3 s/d +4 dB, baby_cry biarkan (peak-nya di jeda, sudah efektif).

## 4. Rekomendasi (urut prioritas, belum diterapkan — read-only)

1. **Geser 4 split subtitle**: C03/C04 → f258 (8,60), C06/C07 → f468 (15,60),
   C22/C23 → f1681 (56,03), C32 berakhir f2454 (81,80) & C33 mulai f2460
   (82,00). Terapkan ke `subtitles-P06.json` dan `EP05-editorial.srt` bersamaan
   agar tetap konsisten. Jangan geser cue ◐ di §1.2 berdasarkan ASR mentah.
2. **Cek telinga 2 kata**: "Papa" vs "bapak" (C08), "pakai" vs "pake" (C11).
3. **Seimbangkan hierarki SFX**: turunkan kain (bed/blanket/pillow/fabric)
   ±4–6 dB; naikkan gag/chair/stand/nausea_recoil ±3–4 dB. Pertimbangkan
   memendekkan ekor baby_cry agar bersih sebelum "semua" (61,80) dan memberi
   ekor outro >0,23 dtk (atau fade master) agar akhir tidak terpotong.
4. **Ambience**: naikkan ±6–10 dB bila ingin lokasi terasa di HP; atau terima
   sebagai tekstur headphone-only. Lengkapi intent yang hilang (pintu S04,
   jam S06, birds S25) hanya bila visualnya memang menunjukkannya.
5. **Langkah S21** (dan S14): acak fase/interval per aktor ±10–15% agar tidak
   metronomis dan tidak ada gap 1 frame antar-langkah; S04 sudah bagus.
6. Level master tidak perlu diubah untuk publikasi short-form.

## 5. Batasan audit

- Model ASR `small` (±5% substitusi kata di materi ini); word timestamp di dalam
  ucapan kontinu akurat ±0,05 dtk antar-pass, tetapi smear melintasi jeda —
  karena itu semua rekomendasi timing ditriangulasi energi. Kata lembut di onset
  ("Bayangkan", "Namun", "Nah") batasnya ±0,2 dtk.
- Sinkron SFX dinilai terhadap shot + kata narasi, bukan terhadap frame gerak
  visual aktual (render final belum ada di paket ini); cue yang "visual-driven"
  (cup_lift, langkah S04, mango_shimmer, blanket S24) bisa jadi tepat terhadap
  animasinya — perlu verifikasi playback P08.
- Timbre, realisme foley prosedural, dan rasa musik tidak dinilai (tidak ada
  pendengaran); angka level tidak membuktikan kualitas subjektif.
- Hash saat audit: voice-original `c453b4db…` (cocok timeline.json),
  master-P07 `146f2460…`, subtitles-P06 `0d4ce083…`, audio-cues-P07 `fe3be121…`.
