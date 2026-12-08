# Audio Cue Sheet — EP04

| Waktu | Frame | SFX | Pemicu aksi | Vol dB | Pan |
|---|---|---|---|---|---|
| 0.15s | 4 | audio/sfx/mosquito_buzz.wav (trim 2.2s) | nyamuk mendekat hook macro | -16 | -0.3 |
| 1.30s | 39 | audio/sfx/pop_soft.wav (trim 0.28s) | pop gigitan di perut | -12 | 0.2 |
| 3.90s | 117 | audio/sfx/whoosh_fast.wav (trim 0.31s) | zoom mikroskopis kulit/adiposit | -14 | 0.0 |
| 5.83s | 175 | audio/sfx/fly_buzz.wav (trim 1.5s) | nyamuk fly-by dikejar | -18 | 0.5 |
| 8.20s | 246 | audio/sfx/step_floorboard.wav (trim 1.2s) | langkah Adam nyari nyamuk | -20 | 0.0 |
| 10.37s | 311 | audio/sfx/night_crickets.wav (trim 4.0s) | ambience malam kamar | -26 | 0.0 |
| 12.80s | 384 | audio/sfx/whoosh_fast.wav (trim 0.31s) | jendela dibuka, nyamuk masuk | -16 | -0.4 |
| 15.07s | 452 | audio/sfx/sting_reveal.wav (trim 0.91s) | reveal peternakan/klinik | -18 | 0.0 |
| 18.00s | 540 | audio/sfx/pop_soft.wav (trim 0.28s) | tier ekonomis pop | -16 | -0.4 |
| 19.00s | 570 | audio/sfx/pop_soft.wav (trim 0.28s) | tier premium pop | -15 | 0.0 |
| 20.40s | 612 | audio/sfx/jump_spring.wav (trim 0.71s) | tier VIP comedic sting | -16 | 0.4 |
| 22.75s | 682 | audio/sfx/vacuum_cleaner.wav (trim 2.5s) | suction pasukan nyamuk sedot lemak perut | -21 | 0.0 |
| 24.60s | 738 | audio/sfx/straw_bubbles.wav (trim 1.3s) | sedot lemak slurp lanjutan | -19 | 0.2 |
| 26.37s | 791 | audio/sfx/sting_reveal.wav (trim 0.91s) | peringatan salah posisi | -16 | 0.0 |
| 27.82s | 835 | audio/sfx/mosquito_buzz.wav (trim 3.0s) | dengungan di pipi kanan semalaman | -18 | 0.6 |
| 30.80s | 924 | audio/sfx/pop_soft.wav (trim 0.28s) | pop wajah asimetris terungkap | -13 | 0.4 |
| 31.60s | 948 | audio/sfx/rise_air.wav (trim 1.4s) | inflation/deflation pipi bengkak-kempis | -17 | 0.4 |
| 33.00s | 990 | audio/sfx/jump_spring.wav (trim 0.71s) | comedic sting wajah nggak simetris | -15 | 0.0 |
| 34.31s | 1029 | audio/sfx/step_floorboard.wav (trim 2.0s) | footsteps lari berburu (diet) | -18 | -0.3 |
| 35.60s | 1068 | audio/sfx/fly_buzz.wav (trim 1.5s) | nyamuk kabur dari jaring | -16 | 0.5 |
| 37.03s | 1111 | audio/sfx/whoosh_fast.wav (trim 0.31s) | whip ke gym bulking | -16 | 0.0 |
| 38.80s | 1164 | audio/sfx/hit_slap.wav (trim 0.24s) | tepuk pelindung tubuh bulking | -18 | 0.3 |
| 40.56s | 1217 | audio/sfx/mosquito_buzz.wav (trim 3.2s) | dengungan dekat telinga kiri | -14 | -0.7 |
| 44.20s | 1326 | audio/sfx/vacuum_cleaner.wav (trim 1.8s) | mesin pembakar lemak (suction jauh) | -23 | 0.0 |
| 46.50s | 1395 | audio/sfx/sting_reveal.wav (trim 0.91s) | sting dramatis disclaimer | -14 | 0.0 |
| 47.51s | 1425 | audio/sfx/whoosh_fast.wav (trim 0.31s) | kembali ke realita | -18 | 0.0 |
| 55.47s | 1664 | audio/sfx/mosquito_buzz.wav (trim 2.0s) | pertanyaan penutup, nyamuk kembali | -18 | 0.0 |
| 59.60s | 1788 | audio/sfx/hit_slap.wav (trim 0.24s) | slap menepuk (pilihan A) | -12 | 0.3 |
| 61.10s | 1833 | audio/sfx/fly_buzz.wav (trim 1.8s) | keluarga nyamuk masuk kamar (pilihan B) | -16 | -0.4 |
| 63.51s | 1905 | audio/sfx/pop_soft.wav (trim 0.28s) | CTA komentar pop | -14 | 0.0 |
| 65.00s | 1950 | audio/sfx/jump_spring.wav (trim 0.71s) | CTA follow sting | -16 | 0.0 |
| 66.80s | 2004 | audio/sfx/sting_reveal.wav (trim 0.91s) | end card sting | -18 | 0.0 |

Musik: sintesis prosedural orisinal (pluck/marimba-ish + bass + pad + perkusi ringan), dinamika penasaran→komedi→absurd→dramatis disclaimer (46,24–55,47, tempo & densitas turun)→CTA; ducking sidechain-envelope dari VO hingga ~-7 dB saat bicara.
## Pengukuran master (ffmpeg loudnorm/ebur128, terukur aktual)
- `audio/master.wav`: 67,64 dtk, 48 kHz stereo, **-15,90 LUFS-I**, **true peak -1,26 dBTP** (ebur128: -1,3 dBFS), LRA 3,0–3,4 LU. Tanpa clipping; gain linear -0,3 dB diterapkan sama ke master + ketiga stem agar jumlah stem tetap konsisten.
- VO asli dipakai apa adanya (resample 24→48 kHz + dual-mono saja; suara/kecepatan/narasi tidak diubah).
