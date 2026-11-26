# Build log — Langit Nusantara (make.fun "Make the best flight game")

Entri ini dibangun dalam dua sesi agen, keduanya dimulai setelah kompetisi
dibuka (Kamis 26 Nov 2026, 07:57 WIB). Log ini adalah catatan yang bisa
dibaca manusia; **bukan** pengganti bundle transkrip yang direkam harness.
Bundle transkrip untuk submit dibuat dari file sesi Muse dengan:

```sh
node kit/cli/makefun.mjs bundle --repo <path-repo-ini> --out bundle.tar.gz --muse-usage <file-usage-muse>
```

## Sesi 1 — pembangunan game awal (26 Nov 2026, ~09:53–09:57 WIB)

Agen membangun game dari starter kit (yang aslinya "Block Dodger") menjadi
"Langit Nusantara": `game/src/*.js` (config, input, main, random, render,
shots, world), `main.ts`, `serve.ts` (salinan kit), `shots.json`, `README.md`,
dan `LICENSE` (MIT). File-file itu bertanggal 09:53–09:57 WIB. Sesi ini
tidak dijalankan oleh penulis log ini; transkrip aslinya ada di file sesi
Muse agen induk. Yang tertinggal dari sesi ini dan diperbaiki di sesi 2:
screenshot di `screenshots/` masih salinan byte-per-byte dari starter
(Block Dodger), bukan render game ini.

## Sesi 2 — verifikasi, perbaikan, screenshot, dossier (26 Nov 2026, ~17:07–17:20 WIB)

Subagen koordinator (Muse). Yang dilakukan, berurutan:

1. Membaca seluruh `entry/` dan kit; `vendor/makefun-game.ts` dan `serve.ts`
   identik dengan kit (diff kosong). Semua `.js` lolos `node --check`;
   tidak ada referensi `http(s)://` di `game/`.
2. Menjalankan `node serve.ts --port 8080`; `game/index.html` dan modul
   termuat (HTTP 200). Memasang Chromium headless-shell via Playwright
   (Muse Browser di VM menolak start langsung karena kebijakan domain).
3. Mengambil screenshot `?shot=start|play|end&seed=1` dan memeriksa isinya.
   Ditemukan: screenshot lama adalah Block Dodger (md5 sama dengan kit).
4. Mensimulasikan world di Node (seed 1) dan menemukan cacat nyata:
   ketinggian ring acak penuh (352 → 1135 → 575 …) sehingga pesawat tidak
   pernah bisa mengejar ring berikutnya dan ring target hampir selalu di
   luar layar; autopilot hanya lolos 5/8 ring dan tidak bisa mendarat.
   Perbaikan di `game/src/world.js`: ketinggian ring berjalan mulus
   (±150 m antar ring) dan menurun menuju runway.
5. Perbaikan lain: teks layar akhir yang salah ("Semua ring dilewati: 5/8")
   di `game/src/render.js`; panel judul menutupi pesawat di cover
   (panel digeser naik); `game/src/shots.js`: `PLAY_SECONDS` 24 → 8
   (ring terbingkai penuh pada t=8 dtk), shot baru `land` (final approach),
   dan layar akhir yang benar saat game berakhir karena kehabisan waktu /
   melewati runway. `shots.json` ditambah `4-land.jpg`.
6. Verifikasi ulang lewat simulasi: autopilot lolos 8/8 ring dan mendarat,
   skor 1050 (800 ring + 250 mendarat). Playtest interaktif headless:
   Space memulai game, Shift menambah gas (SPD 185 → 226 kt), P menjeda,
   mouse mengarahkan; tidak ada page error.
7. Mengambil ulang 4 screenshot asli dari game ini (1280×720, JPEG q88)
   dan memeriksa isinya satu per satu: cover (judul + pesawat + pulau +
   ring), play (ring emas besar di depan + HUD ALT/SPD/HDG), end
   ("Misi Selesai!", 8/8, skor 1050), land ("RUNWAY AHEAD — DESCEND
   TO LAND" + strip runway di depan).
8. Membangun dossier dua kali: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out
   node main.ts` — kedua run menghasilkan `dossier.json` yang identik
   byte-per-byte (md5 527203e14663b9e93c4da27a4088b787).
9. `git init` dan commit sebagai abdilahserkan-alt.

## Sesi 3 — maksimalisasi game untuk Round 2 (26 Nov 2026, ~21:17–22:00 WIB)

Adrian memilih memperbaiki game dan kirim ulang sebelum Round 2 tutup
(Jumat 27 Nov 07:57 WIB) setelah Round 1 menempatkan entri di peringkat
5344/6258 (skor 365201). Arahan: "semaksimal mungkin biar jadi juara".
Subagen koordinator (Muse) merombak game secara besar-besaran:

**Gameplay lebih dalam**
- Ring utama 8 → **12**, plus **2 ring bonus tersembunyi** (lebih kecil,
  merah-emas, +250 poin) di luar jalur utama.
- **Bahan bakar**: tangki 100, terkuras saat terbang dan lebih cepat saat
  boost; setiap ring mengisi +8; tangki kosong = melayang (throttle
  dibatasi) — boost terus-menerus menghabiskan ~40% tangki dalam satu misi.
- **Angin**: hembusan lateral yang berubah sepanjang rute (hingga 16 m/s),
  mendorong pesawat dan tampil di HUD dengan arah + kecepatan.
- **Awan badai** (6 sel): terbang di dalamnya = turbulensi (getar +
  kecepatan −28%), tanpa pernah menjatuhkan pesawat.
- **Kombo**: ring beruntun melipatgandakan skor ring hingga x3; ring yang
  terlewat mereset kombo. Setiap ring menambah +4 detik; mendarat memberi
  bonus bahan bakar (+2/ unit tersisa) dan bonus waktu (+5/ detik tersisa).
- Batas waktu 150 → **120 detik**; respons pesawat ditingkatkan
  (lateral 85 → 100 m/s, climb 55 → 75 m/s) dan posisi ring kini
  berjalan mulus di x maupun ketinggian (dulu x meloncat ±160 m, ring
  pertama bisa 489 m di atas start — mustahil dikejar).

**Visual**
- Matahari dengan sinar berputar + kilau di laut, ombak beranimasi,
  pulau detail (pantai + buih, pohon palem, desa nelayan, gunung berapi
  berasap), awan bergerak, kawanan burung, bayangan pesawat di laut.
- Contrail di belakang pesawat, baling-baling berputar, api boost,
  speed lines saat gas penuh, partikel (ledakan ring, percikan jatuh,
  debu mendarat), getar layar + kilat merah saat jatuh.
- Runway detail: lampu approach, angka "27", zona touchdown, lampu PAPI
  (merah/putih sesuai ketinggian), windsock yang condong mengikuti angin,
  menara kontrol + hangar.
- HUD baru: bar bahan bakar, indikator angin, kombo, progress bar rute
  dengan penanda ring + bendera finish, panah penunjuk ring berikutnya
  dengan selisih ketinggian, peringatan bahan bakar menipis dan turbulensi.
- Layar akhir dengan rincian skor lengkap (ring, bonus, kombo maks,
  bonus mendarat/bahan bakar/waktu); layar judul dan jeda diperbarui.

**Audio (baru, `game/src/audio.js`)**
- Semua suara disintesis WebAudio di dalam kode — mesin (dua sawtooth
  yang nadanya mengikuti throttle), angin (noise terfilter mengikuti
  kecepatan), denting ring, fanfare bonus/mendarat, dentuman jatuh.
  Tanpa file audio, tanpa network. Tombol `M` mematikan suara.

**Verifikasi dan perbaikan nyata selama sesi ini**
- Simulasi Node menemukan autopilot hanya lolos 8–9/12 ring: ring
  pertama terlalu tinggi, x ring meloncat, dan autopilot mengejar ring
  bonus sampai kehilangan 2 ring utama. Setelah perbaikan, autopilot
  lolos **12/12 ring di 7 dari 7 seed** (skor 4324–4339, 3 nyawa utuh),
  dan dengan boost penuh pun tetap 12/12 dengan bahan bakar ~58%.
- Playtest headless (Playwright + Chrome headless-shell): Space memulai,
  Shift menaikkan SPD 185 → 227 kt, mouse mengarahkan (vx 0 → 65),
  P jeda/lanjut, M tanpa error; **tidak ada page/console/network error**.
- Screenshot diperiksa satu per satu dan diperbaiki: teks judul yang
  meluber dari panel, awan badai yang menelan layar (dibatasi + hanya
  sel terdekat yang dilabeli, tidak digambar di layar judul), dan shot
  `land` yang runway-nya tersembunyi di belakang pesawat (pendekatan
  akhir digeser 200 m + ditutup 350 m sebelum threshold sehingga strip
  runway terlihat di samping pesawat).

## Hasil validasi akhir sesi 2 (26 Nov 2026)

- `dossier.json`: 454.400 byte (< 1,5 MiB), deterministik antar run.
- `game/`: 8 file, 34.639 byte (< 993 file / 48 MiB), tanpa symlink;
  `index.html` 850 byte (< 1 MiB); `vendor/makefun-game.ts` identik kit.
- Screenshot (semua 1280×720 JPEG, pertama by name = cover):
  - `1-start.jpg` — 90.013 byte
  - `2-play.jpg` — 88.532 byte
  - `3-end.jpg` — 73.013 byte
  - `4-land.jpg` — 61.588 byte
  (semua < 256 KiB)
- Total baris sumber: 1.060 baris (game + main.ts + serve.ts).
- Lingkungan sesi 2: Node v24.22.1 (kit meminta Node 22.18+; `main.ts`
  hanya memakai stdlib sehingga kompatibel), Chromium headless-shell 1255.

## Hasil validasi akhir sesi 3 (26 Nov 2026)

- `dossier.json`: 634.275 byte (< 1,5 MiB), md5
  `45b2c722fc785ff58b93cf519df133ac`, deterministik antar run (dua build
  menghasilkan file identik byte-per-byte).
- `game/`: 9 file (bertambah `src/audio.js`), 69.374 byte total
  (< 993 file / 48 MiB), tanpa symlink;
  `index.html` 850 byte (< 1 MiB); `vendor/makefun-game.ts` identik kit;
  tanpa referensi `http(s)://` di `game/`.
- Screenshot (semua 1280×720 JPEG, pertama by name = cover):
  - `1-start.jpg` — 117.447 byte
  - `2-play.jpg` — 113.235 byte
  - `3-end.jpg` — 102.014 byte
  - `4-land.jpg` — 88.597 byte
  (semua < 256 KiB)
- Autopilot: 12/12 ring di 7 seed (skor 4324–4339); playtest headless
  tanpa page/console/network error (lihat atas).
- Total baris sumber: 1.924 baris (game + main.ts + serve.ts).
- Lingkungan sesi 3: Node v24.22.1, Chromium headless-shell 159
  (Google Chrome for Testing 159.0.8154.6) via playwright-core 1.65.1.

## Yang belum selesai (setelah sesi 3)

- Perubahan sesi 3 harus di-commit dan di-push ke
  https://github.com/abdilahserkan-alt/langit-nusantara (branch main);
  `gh` CLI sudah login sebagai abdilahserkan-alt.
- Setelah push: agen induk membangun ulang bundle transkrip
  (dengan `--muse-usage`, seperti perbaikan sebelumnya) dan Adrian
  mengirim ulang entri lewat dialog "Fix and resubmit" di make.fun
  sebelum Round 2 tutup Jumat 27 Nov 2026 jam 07:57 WIB, lalu
  menandatangani dengan wallet Solana yang sudah terhubung.
