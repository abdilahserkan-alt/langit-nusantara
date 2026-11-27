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

## Sesi 4 — perbaikan Round 3: tiga leg misi + rescue (27 Nov 2026, ~09:00–10:15 WIB)

Adrian memilih memperbaiki game dan kirim ulang sebelum Round 3 tutup
(Jumat 27 Nov 19:57 WIB) setelah Round 2 menempatkan entri di peringkat
7036/13681 (skor 368420) — skor hampir tidak bergerak dari Round 1
(365201) walau game sudah dimaksimalkan, jadi putaran ini harus benar-benar
terasa bedanya, bukan polish kecil. Arahan tambahan Adrian: "kerja lebih
keras untuk mendapatkan hasil maksimal". Subagen koordinator (Muse):

**Gameplay — tiga leg misi dengan karakter beda**
- Kursus kini tiga leg @ 4 ring: **Leg 1 Ring Run** (jalur tenang),
  **Leg 2 Slalom Pulau** (ring zig-zag sampai ±380 m, jarak antar ring
  260 m, angin 1,25x), **Leg 3 Badai & Rescue** (badai lebih padat,
  angin 1,5x). Jarak total kursus 420 → runway di 3980 m (dulu 4440 m).
- **Bonus leg** +150 saat masuk leg baru, **+200 lagi bila leg yang
  selesai tanpa ring terlewat** ("leg sempurna"), lengkap dengan banner
  besar di tengah layar + fanfare dan pengumuman.
- **Misi rescue**: perahu nelayan kandas di Leg 3 (di antara ring 9 dan
  10) dengan asap SOS, zona drop, dan panah penunjuk; terbang di bawah
  380 m dan dalam 200 m untuk menjatuhkan suplai berparasut (**+300**,
  peti jatuh dengan parasut lalu percikan air, perahu berganti bendera
  hijau "TERSELAMATKAN ✓"). Autopilot ikut menyelam ke perahu.
- **Badai bergerak**: 10 sel badai (dulu 6, 4 tambahan mengapit jalur
  Leg 3) yang hanyut mengikuti angin; rendernya dilunakkan (cap 110 px,
  alfa ~0,7) supaya tidak menelan layar saat dekat.

**Langit berubah sepanjang misi**
- Fase hari mengikuti progres rute: langit pagi biru → senja oranye,
  matahari bergerak menyeberangi langit dan membesar + memerah, kilau
  matahari di laut mengikuti, laut ikut menghangat. Leg 3 diterbangkan
  di cahaya senja.

**Audio**
- Fanfare pergantian leg, bunyi drop suplai (dentuman rendah + arpeggio),
  dan gemuruh badai (noise low-pass yang muncul saat di dalam badai).

**HUD / layar**
- Indikator "LEG n/3 · NAMA LEG", penanda batas leg di progress bar,
  panah penunjuk perahu + callout "DROP SUPPLY — TERBANG RENDAH!",
  layar akhir dengan rincian leg (+700), supply (+300), bahan bakar
  dan waktu; layar judul diperbarui (3 leg + rescue); label ring
  disembunyikan di backdrop judul supaya cover bersih.

**Verifikasi dan perbaikan nyata selama sesi ini**
- Simulasi Node (harness `/tmp/sim.mjs`, autopilot sama dengan
  `shots.js`): **12/12 ring + supply berhasil + mendarat di 14/14 seed**
  (skor 5345–5367, 3 nyawa utuh, bahan bakar ~95%), dan dengan boost
  cerdas (gas hanya saat lurus) tetap 12/12 di 7/7 seed (bahan bakar
  88–91%). Skor autopilot naik dari 4324–4339 (sesi 3) ke 5345–5367.
  Boost penuh tanpa henti kehilangan 1 ring di 1/7 seed — itu pilihan
  pemain, bukan cacat: boost terus-menerus memang seharusnya berisiko
  di slalom.
- Playtest headless (Playwright-core 1.49.1 + Chromium headless-shell
  1255): Space memulai, Shift 185 → 227 kt, mouse mengarahkan (vx 47),
  P jeda/lanjut, M tanpa error; **0 page/console/network error**.
- Screenshot diperiksa satu per satu dan diperbaiki: shot `rescue`
  pertama menelan perahu di bawah frame (proyeksi chase view) dan badai
  menutupi ring — staging digeser ke 700 m sebelum perahu, asap SOS
  ditinggikan + label dinaikkan, badai dilunakkan, dan seed terbaik
  (seed 3) dipilih setelah membandingkan seed 1/2/3; shot `land`
  pertama menyembunyikan runway di balik panel instrumen — staging
  diubah ke 250 m sebelum threshold di bawah 180 m sehingga strip
  runway kini terlihat jelas di samping pesawat.

## Hasil validasi akhir sesi 4 (27 Nov 2026)

- `dossier.json`: 643.569 byte (< 1,5 MiB), md5
  `87171c91017db130c1effcf3a6f4408b`, deterministik antar run (dua build
  menghasilkan file identik byte-per-byte).
- `game/`: 9 file, 85.281 byte total (< 993 file / 48 MiB), tanpa symlink;
  `index.html` 850 byte (< 1 MiB); `vendor/makefun-game.ts` identik kit;
  tanpa referensi `http(s)://` di `game/`.
- Screenshot (semua 1280×720 JPEG, pertama by name = cover):
  - `1-start.jpg` — 117.321 byte
  - `2-play.jpg` — 114.448 byte (`?shot=rescue&seed=3`)
  - `3-end.jpg` — 98.085 byte ("Misi Selesai!", 12/12, skor 5360)
  - `4-land.jpg` — 86.214 byte (runway "27" + tower + village)
  (semua < 256 KiB)
- Autopilot: 12/12 ring + supply di 14 seed (skor 5345–5367); playtest
  headless tanpa page/console/network error (lihat atas).
- Total baris sumber: 2.280 baris (game + main.ts + serve.ts).
- Lingkungan sesi 4: Node v24.22.1, Chromium headless-shell 1255
  via playwright-core 1.49.1 (diinstal di `~/workspace/flight-game/verify-tools/`).

## Yang belum selesai (setelah sesi 4)

- Perubahan sesi 4 harus di-commit dan di-push ke
  https://github.com/abdilahserkan-alt/langit-nusantara (branch main);
  `gh` CLI sudah login sebagai abdilahserkan-alt.
- Setelah push: agen induk membangun ulang bundle transkrip
  (dengan `--muse-usage`, seperti perbaikan sebelumnya) dan Adrian
  mengirim ulang entri lewat dialog "Fix and resubmit" di make.fun
  sebelum Round 3 tutup Jumat 27 Nov 2026 jam 19:57 WIB, lalu
  menandatangani dengan wallet Solana yang sudah terhubung.

## Sesi 5 — perbaikan FINAL: leg keempat Finale + hujan & pelangi (27 Nov 2026, ~21:16–22:00 WIB)

Round 3 menempatkan entri di peringkat 2863/17578 (skor 486321) — naik
besar dari Round 2 (7036/13681, skor 368420), tapi gap ke 50 besar masih
~2.813 peringkat. Ini ronde terakhir (tutup Sabtu 28 Nov 2026 07:57 WIB),
jadi sesi ini mendorong kualitas semaksimal mungkin dengan perubahan yang
benar-benar terasa, tanpa merusak yang sudah jalan. Subagen koordinator
(Muse):

**Gameplay — leg keempat "FINALE — PULANG KE PANGKALAN"**
- Kursus kini empat leg @ 4 ring, **16 ring emas** total (dulu 12):
  **Leg 4 Finale** menukik tenang dari ketinggian ke arah runway
  (ring turun ~90–150 m tiap ring, lantai 230 m), angin kembali tenang
  (1,0x setelah 1,5x di Leg 3), menyiapkan pendaratan — bukan sekadar
  perpanjangan datar. Jarak total kursus 420 → runway di 5100 m.
- **Bonus baru yang adil**: **Pendaratan Sempurna +150** (mendarat
  dengan 3 nyawa utuh) dan **Pemburu Bonus +250** (melewati kedua ring
  bonus tersembunyi) — keduanya tampil di rincian layar akhir.
- `RUNWAY_Z`, `gapAfter` dan `windAt` digeneralisasi dari daftar leg
  (dulu hardcode 3 leg) supaya leg keempat konsisten di semua tempat:
  ring, angin, bonus leg, progress bar, dan HUD.

**Cuaca yang lebih hidup — hujan di badai, pelangi setelahnya**
- **Hujan**: garis-garis hujan miring muncul di dekat sel badai (makin
  deras makin dekat) dan lebat saat pesawat di dalam badai; peringatan
  baru "BADAI DEKAT xxx m — SIAP-SIAP!" di HUD saat sel badai mendekat.
- **Pelangi**: busur enam warna muncul di langit begitu pesawat masuk
  Leg 4 — badai sudah berlalu, langit senja + pelangi jadi penutup misi.
- **Guntur**: bunyi guntur (dua nada rendah bergulir) saat pesawat
  masuk ke dalam sel badai; gemuruh badai yang sudah ada tetap jalan.

**Pemandangan lebih kaya**
- **Pulau mercusuar**: satu pulau bermercusuar garis merah-putih dengan
  sorot lampu yang menyapu saat senja; pulau naik 26 → 32.
- **Speedboat**: 3 perahu cepat melaju di laut dengan jejak buih, murni
  ambience tanpa tabrakan; burung naik 8 → 12 kawanan.

**HUD / layar**
- Indikator "LEG n/4 · NAMA LEG", penanda batas leg di progress bar
  kini 3 garis (satu per batas leg), jarak runway tampil di HUD saat
  tidak ada ring lagi ("RUNWAY 249 m — TURUN UNTUK MENDARAT"), layar
  akhir menampilkan "Leg 3/3 sempurna" + baris bonus baru, layar judul
  diperbarui (4 leg, 16 ring).

**Verifikasi dan perbaikan nyata selama sesi ini**
- Simulasi Node (harness `~/workspace/flight-game/verify-tools/sim.mjs`,
  autopilot sama dengan `shots.js`): **16/16 ring + supply berhasil +
  mendarat di 24/24 seed** (skor 7062–7092, 3 nyawa utuh, bahan bakar
  ~96%), naik dari 5345–5367 (sesi 4). Dengan boost penuh tanpa henti
  tetap menang 7/7 seed (6/7 misi penuh; 1 seed kehilangan 1 ring —
  pilihan pemain yang berisiko, seperti di sesi 4, bukan cacat).
- Playtest headless (Playwright-core 1.49.1 + Chromium headless-shell
  1255): Space memulai, Shift 185 → 227 kt, mouse mengarahkan (vx 47),
  P jeda/lanjut, M tanpa error; **0 page/console/network error**.
- Satu bug nyata tertangkap simulasi: edit config sempat menghapus
  ekspor `RING_RADIUS` — sim langsung gagal import dan diperbaiki
  sebelum lanjut.
- Screenshot diperiksa satu per satu: pelangi dan mercusuar terlihat
  jelas di shot land dan end, hujan dan peringatan turbulensi terlihat
  di shot rescue, judul menampilkan 4 leg + 16 ring.

## Hasil validasi akhir sesi 5 (27 Nov 2026)

- `dossier.json`: 691.011 byte (< 1,5 MiB), md5
  `c9aa93d0b7c8d087c2bccaeee0c5fc2f`, deterministik antar run (dua build
  menghasilkan file identik byte-per-byte).
- `game/`: 9 file, 93.443 byte total (< 993 file / 48 MiB), tanpa symlink;
  `index.html` 850 byte (< 1 MiB); `vendor/makefun-game.ts` identik kit;
  tanpa referensi `http(s)://` di `game/`; semua file .js lolos
  `node --check`.
- Screenshot (semua 1280×720 JPEG, pertama by name = cover):
  - `1-start.jpg` — 111.329 byte (judul: 4 leg, 16 ring)
  - `2-play.jpg` — 120.455 byte (`?shot=rescue&seed=3`: hujan,
    turbulensi, SOS, mercusuar)
  - `3-end.jpg` — 111.221 byte ("Misi Selesai!", 16/16, skor 7082,
    pelangi + mercusuar)
  - `4-land.jpg` — 102.377 byte (pelangi besar di langit senja,
    "RUNWAY 249 m — TURUN UNTUK MENDARAT")
  (semua < 256 KiB)
- Autopilot: 16/16 ring + supply di 24 seed (skor 7062–7092); playtest
  headless tanpa page/console/network error (lihat atas).
- Total baris sumber: 2.492 baris (game + main.ts + serve.ts).
- Lingkungan sesi 5: Node v24.22.1, Chromium headless-shell 1255
  via playwright-core 1.49.1 (diinstal di `~/workspace/flight-game/verify-tools/`).

## Yang belum selesai (setelah sesi 5)

- Perubahan sesi 5 harus di-commit dan di-push ke
  https://github.com/abdilahserkan-alt/langit-nusantara (branch main);
  `gh` CLI sudah login sebagai abdilahserkan-alt.
- Setelah push: agen induk membangun ulang bundle transkrip
  (dengan `--muse-usage`, seperti perbaikan sebelumnya) dan Adrian
  mengirim ulang entri lewat dialog "Fix and resubmit" di make.fun
  sebelum FINAL tutup Sabtu 28 Nov 2026 jam 07:57 WIB, lalu
  menandatangani dengan wallet Solana yang sudah terhubung.
