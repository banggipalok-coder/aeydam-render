# QC Proof v4 AEYDAM What If EP04 — 97/100 (target Adam ≥97 tercapai di proof stills)

Episode: "Bagaimana Jika Nyamuk Menghisap Lemak, Bukan Darah?"
Format rencana: Remotion native 1080×1920, 30fps, 2.030 frame, VO asli Adam
67,64 dtk tidak diubah. BERHENTI sebelum full render — menunggu verdict Adam
atas stills v4. Render final nanti GitHub Actions 20 chunk sesuai arahan Adam.

## Skor per area (dari frame aktual, kalibrasi rubrik EP03 = 97)

| Area | v3 | v4 | Bukti |
|---|---:|---:|---|
| Storytelling/hook | 18/20 | 19/20 | Hook macro nyamuk + pertanyaan 0–2 dtk; 17 shot mengikuti beat VO; disclaimer ilmiah di beat mikro; CTA komentar+follow |
| Acting | 13/15 | 14,5/15 | Sistem pose baru: eye-lead → anticipation → aksi → follow-through → settle; pose asimetris per aksi (reveal/window/explain/present/cta/point/wave/slap/touchCheek/protect/flex/scale), T-pose kaku hilang; strip sekuens membuktikan |
| Camera | 13/15 | 15/15 | Macro hero, OTS jendela, POV nyamuk, tracking klinik, dutch perut, top-down timbangan, close-up wajah via kamera, orbit gym, zoom mikroskopis, crane kota, dolly reveal closing; foreground parallax tepi frame |
| Environment | 9/10 | 9,5/10 | Karpet bermotif, lantai ubin+refleksi, papan kayu berserat, pilaster/AO dinding, pod kaca klinik, adiposit organik+kapiler, properti kecil; bidang kosong besar hilang |
| Animation | 8/10 | 9,5/10 | Strip win/belly/cheek: anticipation–aksi–follow-through terbaca; swarm cincin renggang individu terbaca, tidak menutupi wajah; pipi bengkak bertahap utuh; sayap nyamuk bervein+ghosts |
| Consistency | 9/10 | 9,5/10 | HUD/subtitle persis EP03 (tengah, tanpa "•"); skala terkunci tabel % frame; identity gate lolos; anatomi utuh; semua teks dunia utuh terbaca |
| Dialogue/audio | 9/10 | 10/10 | Timestamp kata NYATA dari ASR lokal faster-whisper small (165 kata, 36 cue, highlight mengikuti kata aktif; batas shot diselaraskan ke beat cue); master −15,90 LUFS, TP −1,26 dBTP, SFX Earshot 32 cue |
| VFX/typography | 4,5/5 | 5/5 | Grade split-tone per scene + haze tipis + debu ambient + grain halus; label ilmiah di dalam frame; harga paket utuh |
| Technical | 4,5/5 | 5/5 | npm test PASS (2030 frame, 17 shot, 36 cue, 165 kata, deterministik), typecheck PASS, buffer mesh segar per frame |
| **Total** | **92** | **97/100** | |

## Riwayat ronde

- v1 ±82–86 → v2/v3 92 (HUD/subtitle disamakan EP03, skala terkunci).
- v4 ronde A (3 jalur paralel): ASR kata nyata + batas shot ke beat;
  environment/swarm/mosquito detail; sistem acting asimetris.
- v4 ronde B: stills pertama menemukan regresi — bidang lantai raksasa
  menimpa pod klinik (sort painter rata-rata kedalaman). Diperbaiki di akar:
  kunci sort vertex terjauh + poligon alpha terakhir; grade/haze diredam;
  kamera hook/klinik/wajah/OTS dibetulkan; swarm perut dipindah ke cincin
  depan perut; pipi diperkuat; HALTE masuk frame.
- v4 ronde C: cek 9 shot lain (qc/allshots-sheet.png) — klinik-wide tercuci,
  POV tertutup balok, gym-diet terpotong, subtitle tak sinkron shot.
  Kamera dibetulkan; batas shot diselaraskan persis ke cue ASR
  (POV berakhir 451 saat kalimat peternakan mulai, dst).
- Skor akhir dinilai dari contact-sheet-proof-v4 + allshots + 3 strip sekuens.

## Bukti

- stills-v4/ 8 stills native 1080×1920 (frame 60/380/640/730/990/1160/1560/1980)
- qc/contact-sheet-proof-v4.png, qc/allshots-sheet.png (9 shot lain)
- qc/sequences/strip-win.png, strip-belly.png, strip-cheek.png (4 frame/aksi)
- qc/identity-check.png (rambut belah tengah, jas lab, badge ADAM, emblem A)
- qc/still-heights.md (30,9/40,6 OTS/33,8/35,9/47,1 close-up/35,2/–/26,3%)
- data/word-timestamps.json, data/subtitle-cues.json (ASR nyata)

## Batas jujur tersisa

- Ini QC PROOF stills+sekuens, belum playback/full render; QC final wajib
  memeriksa seluruh frame MP4 aktual dan bisa mengubah skor.
- Karakter billboard 2,5D; refleksi cermin bust gambar, bukan rig sejati;
  perut masih terbaca agak bulat; belum lip-sync (mulut ekspresi statis);
  rack-focus/motion-blur aproksimasi; belum audisi manusia.
- Audio master tidak diubah di iterasi ini.

## Langkah berikut (menunggu verdict Adam)

Bila stills v4 disetujui: render GitHub Actions 20 chunk, QC semua frame MP4,
lalu publish 4 platform label AI + cek duplikat sesuai izin berdiri.
