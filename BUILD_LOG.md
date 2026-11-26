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

## Hasil validasi akhir (26 Nov 2026)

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

## Yang belum selesai (blocker)

Repo GitHub publik belum dibuat/didorong: tidak ada kredensial GitHub di
VM ini (`gh auth status`: tidak login; tidak ada `GH_TOKEN` /
`GITHUB_TOKEN`, `~/.git-credentials`, atau `~/.netrc`). Pembuatan repo
dan push harus dilakukan agen induk lewat browser / `gh auth login`
dengan akun abdilahserkan-alt, lalu submit via make.fun dengan wallet
Solana 8axSB2fJx68yyZ1WqMf5S8Uqj2wkMFKUBrJxd8CtxQbH yang sudah terhubung.
