# 🍜 Noodle Stand Tycoon

[![make.fun · best-tycoon-game-20261203-0400](https://make.fun/badge/best-tycoon-game-20261203-0400.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![Rank](https://make.fun/badge/best-tycoon-game-20261203-0400/helloESA/noodle-stand-tycoon/rank.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400)
[![Reward](https://make.fun/badge/best-tycoon-game-20261203-0400/helloESA/noodle-stand-tycoon/reward.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400)
[![Score](https://make.fun/badge/best-tycoon-game-20261203-0400/helloESA/noodle-stand-tycoon/score.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400)

**Noodle Stand Tycoon — build a street-food empire.** Entry for the [Make the best tycoon game](https://make.fun/bounty/best-tycoon-game-20261203-0400) bounty on make.fun.

Bangun kerajaan warung mie dari satu gerobak: beli lahan, dirikan Warung Mie, Gerobak Minuman, Stan Camilan dan Area Meja, layani pelanggan yang antre, rekrut koki & pelayan, naikkan level bangunan, dan tutup tiap hari dengan laporan laba. Capai kekayaan **$5.000 dalam 14 hari** — atau bangkrut.

## Cara main

- **Klik petak kosong** di lahan → bangun salah satu dari 4 jenis bangunan (masing-masing ada biayanya).
- **Klik bangunan** → naikkan level (maks Lv 3, +50% pendapatan per level).
- **Panel staf** → rekrut Koki (masak 35% lebih cepat) dan Pelayan (+2 pelanggan dilayani bersamaan); upah dibayar tiap akhir hari.
- Pelanggan datang dari jalan raya, antre, makan, dan membayar — angka `+$` melayang tiap pembayaran. Pelanggan yang menunggu terlalu lama akan kabur dan merusak reputasi.
- Hari berjalan 08:00–21:00. **Spasi** = jeda, **1/2** = kecepatan, **Esc** = tutup panel.
- Akhir hari: layar laba menampilkan pendapatan, biaya bahan (30%), upah, sewa, laba bersih, dan grafik batang 7 hari.
- **Menang:** kekayaan menembus $5.000. **Kalah:** kas minus dua hari beruntun.

## Mainkan

Game statis tanpa build step dan tanpa request jaringan — semua digambar dari kode:

```sh
node serve.ts
# buka http://localhost:8080
```

atau buka langsung `game/index.html` dari server statis apa pun.

## Struktur

- `game/index.html` — halaman game (kanvas 1280×720)
- `game/src/data.js` — definisi bangunan, staf & angka ekonomi
- `game/src/state.js` — state & simulasi ekonomi (pelanggan, antrean, laba harian)
- `game/src/render.js` — gambar layar main (HUD, lahan, bangunan, pelanggan)
- `game/src/screens.js` — layar judul, laba, menang & kalah
- `game/src/ui.js` — input mouse + keyboard
- `game/src/audio.js` — efek suara WebAudio (tanpa file audio)
- `game/src/main.js` — boot, loop utama & staging screenshot (`?shot=`)
- `main.ts` — program penyerahan (menyalin `game/` + `screenshots/` ke `/output`, menulis `dossier.json`)
- `screenshots/` — 4 tangkapan asli game (judul, lahan ramai + menu bangun, panel staf, layar laba)

## Lisensi

MIT — lihat [LICENSE](LICENSE).
