# Langit Nusantara — Make the best flight game

[![make.fun](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![Rank](https://make.fun/badge/best-flight-game-20261126-0057/abdilahserkan-alt/langit-nusantara/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![Reward](https://make.fun/badge/best-flight-game-20261126-0057/abdilahserkan-alt/langit-nusantara/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)

Game penerbangan arcade original untuk bounty [make.fun “Make the best flight game”](https://make.fun/bounty/best-flight-game-20261126-0057) ($500, tutup Sabtu 28 Nov 2026 jam 07:57 WIB).

Terbangkan pesawat kecil di atas laut dan kepulauan Indonesia dalam empat
leg misi — Ring Run, Slalom Pulau, Badai & Rescue, dan Finale — lewati 16
ring emas, buru 2 ring bonus tersembunyi, hindari awan badai yang bergerak
dan hembusan angin yang makin kencang, hemat bahan bakar, selamatkan
nelayan dengan drop suplai terbang rendah di atas perahunya — lalu turun
dan mendarat di runway sebelum waktu habis (120 detik), sementara langit
berubah dari pagi ke senja, hujan turun di badai, dan pelangi muncul begitu
badai berlalu. Jatuh ke laut menghilangkan 1 dari 3 nyawa. Ring beruntun
membangun kombo skor hingga x3; setiap ring menambah waktu dan mengisi
bahan bakar; leg yang diselesaikan tanpa ring terlewat memberi bonus
sempurna; mendarat dengan 3 nyawa utuh memberi bonus pendaratan sempurna.

## Fitur

- **Misi 4 leg**: Ring Run (jalur tenang), Slalom Pulau (ring zig-zag
  lebar, jarak rapat, angin 1,25x), Badai & Rescue (badai lebih padat,
  angin 1,5x, misi drop suplai +300), Finale (turun tenang ke runway di
  bawah pelangi, angin kembali 1x) — lengkap dengan banner pergantian
  leg, bonus leg (+150) dan bonus leg sempurna (+200), bonus pendaratan
  sempurna (+150) dan bonus Pemburu Bonus (+250 untuk kedua ring bonus).
- **Rescue**: perahu nelayan kandas dengan asap SOS dan zona drop — terbang
  di bawah 380 m dan dalam 200 m untuk menjatuhkan suplai berparasut.
- **Visual**: langit yang berubah dari pagi ke senja (matahari bergerak
  dan memerah), hujan di dalam dan di dekat badai, pelangi setelah badai
  berlalu, laut beranimasi dengan kilau matahari, pulau detail (pantai,
  pohon palem, desa nelayan, gunung berapi berasap, pulau mercusuar
  dengan sorot lampu), awan bergerak, burung, speedboat, bayangan pesawat
  di laut, jejak asap (contrail), lampu runway, windsock, dan menara
  kontrol.
- **Gameplay**: 16 ring + 2 ring bonus, angin yang mendorong pesawat,
  awan badai yang bergerak mengikuti angin (turbulensi + melambat,
  peringatan badai dekat + guntur saat masuk badai), bahan bakar (boost
  menguras tangki, ring mengisi ulang, tangki kosong = melayang), kombo
  skor, bonus waktu, dan progress bar rute dengan penanda batas leg.
- **Audio**: suara mesin, angin, denting ring, fanfare leg, bunyi drop
  suplai, gemuruh badai dan guntur — semuanya disintesis WebAudio di
  dalam kode, tanpa file dan tanpa network.
- **Polish**: layar judul animasi, menu jeda, layar akhir dengan rincian
  skor (ring, bonus, leg, supply, pendaratan sempurna, pemburu bonus,
  kombo, bahan bakar dan waktu), panah penunjuk ring berikutnya dan
  perahu, peringatan bahan bakar, badai dekat dan turbulensi, getar layar
  dan kilat merah saat jatuh.

## Cara main

- `← →` / `A D` — belok (atau gerakkan mouse)
- `↑ ↓` / `W S` — naik / turun
- `Shift` — tambah gas (menguras bahan bakar lebih cepat)
- `P` / `Esc` — jeda
- `M` — suara hidup/mati
- `Space` / klik — mulai / main lagi

HUD menampilkan ALT (ketinggian, meter), SPD (kecepatan, knot),
HDG (heading, derajat), skor, ring yang dilewati, bahan bakar, angin,
dan waktu. Panel instrumen di bawah layar menampilkan artificial horizon,
altimeter, kecepatan, heading, throttle, bahan bakar, dan nyawa.

## Main lokal

```sh
node serve.ts
# buka http://localhost:8080
```

Tidak ada network request: semua file statis di `game/`, tanpa library.

## Screenshot

```sh
# buka di browser desktop, lalu tangkap layar 1280x720:
#   ?shot=start&seed=1   -> screenshots/1-start.jpg
#   ?shot=rescue&seed=3  -> screenshots/2-play.jpg
#   ?shot=end&seed=1     -> screenshots/3-end.jpg
#   ?shot=land&seed=1    -> screenshots/4-land.jpg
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
