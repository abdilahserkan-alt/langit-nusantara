# Langit Nusantara — Make the best flight game

[![make.fun](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![Rank](https://make.fun/badge/best-flight-game-20261126-0057/abdilahserkan-alt/langit-nusantara/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![Reward](https://make.fun/badge/best-flight-game-20261126-0057/abdilahserkan-alt/langit-nusantara/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)

Game penerbangan arcade original untuk bounty [make.fun “Make the best flight game”](https://make.fun/bounty/best-flight-game-20261126-0057) ($500, tutup Sabtu 28 Nov 2026 jam 07:57 WIB).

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
Wallet Solana sudah terhubung ke akun make.fun, repo ini sudah
di-push, dan entri disubmit lewat dialog “Submit an entry” di
halaman bounty dengan commit terbaru dan bundle transkrip.
