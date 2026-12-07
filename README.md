# AEYDAM WHAT IF EP02 — Cinematic V3 (perbaikan Muse, 2026-12-07)

Di atas paket V2, tanpa mengubah naskah/VO/timeline/identitas Adam (SVG master asli, badge ADAM):
- Nara bukan lagi jas lab putih kedua: mantel musim dingin burgundy, jelas beda dari Adam.
- Blocking diperbaiki: Adam lepas dari garis kuning tengah jalan (hook/twist/storm/reality),
  Nara utuh di frame saat bola salju, aktor pendukung jalan raya & Bali masuk frame dan terbaca,
  kamera storm menunduk ke Adam, kartu A/B tidak menimpa badan Adam.
- Marka jalan (garis kuning/zebra) terkubur salju di rasterizer; contact shadow di bawah aktor;
  bola salju berbayang gradien + jejak gerak, ukuran skala tangan, busur Adam->tangkapan Nara.
- Akting pose ditahan (bukan kembali netral sinus), catch memuncak saat bola tiba, blink/look
  per aktor, napas dingin semua aktor luar, secondary rambut/jas mengikuti angin.
- Judul mereda setelah beat terbaca, pill subtitle lebih kontras + outline, termometer masuk
  safe area, grade wonder/reflect sedikit lebih terang + haze jarak.
- Audio remix dari stem: musik +1,2 dB, SFX +5,1 dB, ambience +3,5 dB, master -14,8 LUFS / TP -1,45
  (V2: -17,0 LUFS). VO tidak diubah.
- Performa Kaggle: buffer mesh dipakai ulang (tanpa alokasi multi-MB/frame), concurrency 4 di
  CPU 4-core/RAM>=24GiB, still QC gerbang 5 frame, contact sheet 24 shot diekstrak dari MP4 aktual
  + preview 5 detik. Render tetap Remotion aktual 1080x1920 30fps CPU, tanpa GPU.

# AEYDAM WHAT IF EP02 — Cinematic V2 / Kaggle CPU

Indonesia tiba-tiba bersalju. Rebuild visual dari vector SVG environment ke geometri 3D dengan rasterizer CPU, karakter AEYDAM original 2.5D, 24 shot, 1080x1920, 30fps, 2123 frames. VO 70.75 s; output 70.7667 s. Musik, SFX dan master audio dari v1 dipertahankan byte-identik.

## Kaggle (CPU, Run All)
1. Upload ZIP ini sebagai private Dataset. Jangan extract manual bila tidak perlu.
2. Import `AEYDAM_EP02_Cinematic_V2_Kaggle.ipynb` dari root ZIP (juga disediakan terpisah).
3. Add Input dataset ZIP; Accelerator **None**, Internet **On** untuk instalasi Node, npm dan Chromium. Pilih CPU sebelum memulai sesi; guard tidak dapat membatalkan alokasi GPU sebelumnya.
4. Run All. Notebook otomatis mencari ZIP/dir yang package name-nya `aeydam-whatif-ep02-cinematic-v2`, ekstrak ke /kaggle/working/AEYDAM_EP02_CINEMATIC_V2, instal Node 22.16.0 yang diverifikasi checksum, npm ci, Chromium headless, test, typecheck, QC still & repeat, lalu render H.264/AAC. Concurrency 2 jika >=3 CPU dan >=16GiB RAM; jika gagal retry 1. Tidak menggunakan CUDA atau GPU untuk rasterizer.
5. Download `/kaggle/working/AEYDAM-WHATIF-EP02.mp4`, `EP02_contact_sheet.png`, `EP02_stills/`, `EP02_timing.json`, `EP02_render.log`, `EP02_ffprobe.json`. Log berisi waktu setup, QC, render, detik/frame dan percobaan concurrency. Jangan menjalankan notebook v1 bersama v2 karena nama output sama.

## Struktur
- `src/index.tsx`: komposisi Remotion AEY-WI-EP02, canvas renderer dan audio lokal.
- `src/cinematic.mjs`: 24 shot, kamera 3D, blocking/pose, salju berbasis depth, embusan napas, angin, grading, typography.
- `src/engine/`: CPU rasterizer, depth buffer, lighting, rig Adam dan supporting characters.
- `public/sets/`: mesh float32 (16 floats/triangle), shadow atlas dan motion groups; seluruh geometri prosedural.
- `public/characters/`: 16 SVG identitas asli. `public/audio/`: VO asli, stems, master.
- `data/timeline.json`: timeline dan subtitle cue. `src/lettering.mjs`: outlined text; tidak membutuhkan font eksternal/sistem saat render. Lato OFL notice di licenses, tidak ada raw font dibagikan.
- `tools/geometry/winter.py`: sumber procedural geometry (regenerasi opsional menggunakan Python NumPy/Numba, tidak dibutuhkan untuk render).
- `tools/kaggle_render.py`: runner, `tools/test.mjs`: tes state dan rig. `tools/preview-3d.mjs`: harness lokal Node/Skia opsional.
- `previews/`: contact sheet 24 shot, native stills, hook test 21 frame (0.7s); bukan hasil Remotion.

## CLI alternatif (Node 22.16.0)
```
npm ci
npx remotion browser ensure
npm test
npm run typecheck
npm run still
npm run render
```
Notebook menggunakan output absolut /kaggle/working; CLI manual menggunakan out/. Contoh still: `npx remotion still src/index.tsx AEY-WI-EP02 out/frame_284.png --frame=284 --timeout=180000`. Aset offline setelah setup.

## Mengubah episode
Durasi, ukuran dan fps dibaca dari `data/timeline.json`. Jika durasi/VO berubah, sesuaikan audio master, `durationInFrames=ceil(voiceSeconds*fps)`, semua shot/cue start/end dan shot spec dalam cinematic.mjs. Ubah resolusi dengan aspek 9:16; kamera dan overlay menskalakan. Text baru perlu regenerate path lettering menggunakan `tools/build_data.py` dengan font Lato OFL yang Anda pasang sendiri; script ini juga membangun data v1 sehingga backup perubahan timeline terlebih dahulu. Tidak perlu font saat rendering. Timing subtitle masih editorial, bukan forced alignment.

## Benchmark
Belum diukur di Kaggle. Untuk 2123 frame: 1 detik/frame ~35.4 menit; 2 detik/frame ~70.8 menit; 4 detik/frame ~2.36 jam; 8 detik/frame ~4.72 jam, ditambah setup/QC. Renderer native lokal menghasilkan beberapa still sekitar 2.4–5.6 detik/frame pada mesin berbeda; angka itu bukan benchmark Kaggle. Jangan menurunkan resolusi demi benchmark. CPU-only. Jika runtime batas sesi habis, hasil full render belum dianggap selesai.

## Validasi dan batas
PASS: 2123 state, 1879 actor poses, 24 still, mesh finite, original SVG/audio unchanged, native frame repeat identical pada Node/Skia. Hook preview H264/AAC 21 frame. Proses cuplikan panjang lokal timeout. Chromium lokal diblokir akses localhost; npm ci offline gagal cache zod. Remotion CLI, typecheck dan full Kaggle render belum diverifikasi; notebook menjalankan tes tersebut dan menghentikan proses bila gagal. Karakter tetap billboard SVG 2.5D, scene stylized 3D, bukan fotoreal/PBR/ray tracing; gesture dan snowball scripted, bukan collision physics penuh. Landmark interpretasi stylized. Jangan publikasikan sebelum full render diperiksa.
