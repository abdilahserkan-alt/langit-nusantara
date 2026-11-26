# Langit Nusantara — Make the best flight game

Game penerbangan arcade original untuk bounty make.fun
“Make the best flight game” ($500, tutup Sabtu 28 Nov 2026 jam 07:57 WIB).

Terbangkan pesawat kecil di atas laut dan kepulauan Indonesia, lewati
8 ring emas, lalu turun dan mendarat di runway sebelum waktu habis
(150 detik). Jatuh ke laut menghilangkan 1 dari 3 nyawa.

## Cara main

- `← →` / `A D` — belok (atau gerakkan mouse)
- `↑ ↓` / `W S` — naik / turun
- `Shift` — tambah gas
- `P` / `Esc` — jeda
- `Space` / klik — mulai / main lagi

HUD menampilkan ALT (ketinggian, meter), SPD (kecepatan, knot),
HDG (heading, derajat), skor, ring yang dilewati, waktu, dan nyawa.
Panel instrumen di bawah layar menampilkan artificial horizon,
altimeter, kecepatan, heading, throttle, dan nyawa.

## Main lokal

```sh
node serve.ts
# buka http://localhost:8080
```

Tidak ada network request: semua file statis di `game/`, tanpa library.

## Screenshot

```sh
# buka di browser desktop, lalu tangkap layar 1280x720:
#   ?shot=start&seed=1  -> screenshots/1-start.jpg
#   ?shot=play&seed=1   -> screenshots/2-play.jpg
#   ?shot=end&seed=1    -> screenshots/3-end.jpg
#   ?shot=land&seed=1   -> screenshots/4-land.jpg
```

## Entri

`main.ts` di root menyalin `game/` dan `screenshots/` ke `/output`
dan menulis `dossier.json` (lihat kit make.fun). Uji:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Repo GitHub pemilik entri: `abdilahserkan-alt`
(make.fun sudah login sebagai @abdilahserkan-alt).
Yang masih harus dilakukan Adrian sebelum submit:

1. Hubungkan Solana wallet di profil make.fun (Phantom → Create a new
   wallet → simpan seed phrase sendiri, jangan dibagikan).
2. Buat repo publik baru di GitHub `abdilahserkan-alt`, push entri ini.
3. Ambil kit make.fun, jalankan submit via CLI sebelum Round 1
   (Kamis 26 Nov 19:57 WIB) — atau Round 2 (Jumat 27 Nov 07:57 WIB).
