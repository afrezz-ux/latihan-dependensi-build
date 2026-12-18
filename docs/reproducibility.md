# Studi Kasus: Build Tidak Reproducible

## Diagnosis Lima Langkah

| Langkah | Pemeriksaan | Hasil di repository |
|---|---|---|
| 1. Lockfile | `git ls-files package-lock.json` | `package-lock.json` dilacak Git |
| 2. Install CI | Periksa `.github/workflows/ci.yml` | Keempat job memasang dependency dengan `npm ci` |
| 3. Versi Node | Bandingkan `.nvmrc` dan workflow | `.nvmrc` berisi `20.11.1`; `actions/setup-node` membaca `node-version-file: .nvmrc` |
| 4. Cache | Periksa setup-node | `cache: npm`; key cache diturunkan dari lockfile |
| 5. Environment | Periksa konfigurasi runtime | `PORT` memiliki default 3000; Docker menetapkan `NODE_ENV=production`; tidak ada secret untuk build lokal |

## Perbaikan

- Lockfile di-commit dan dipakai pada install lokal CI serta Docker.
- Install CI diganti dengan `npm ci`; perintah ini gagal jika manifest dan lockfile tidak cocok dan tidak menulis ulang keduanya.
- Node 20.11.1 dipatok dan digunakan oleh workflow.
- Cache npm mengikuti lockfile melalui `actions/setup-node`.

## Bukti Reproducible Install

Pada komputer pengujian (Windows, Node `v26.7.0`, npm `11.19.0`), manifest checksum SHA-256 yang berisi path dan hash setiap file `node_modules` dibandingkan:

| Instalasi | SHA-256 manifest |
|---|---|
| `npm ci` pertama | `2CAFD02A580ACB4277033F0E28D2C316DC9023B5D986242FF20557F14315EA16` |
| `npm ci` kedua | `2CAFD02A580ACB4277033F0E28D2C316DC9023B5D986242FF20557F14315EA16` |
| `npm install` dengan lockfile sama | `2CAFD02A580ACB4277033F0E28D2C316DC9023B5D986242FF20557F14315EA16` |

Hasil ketiga manifest identik. Ini menunjukkan lockfile mengunci hasil install pada percobaan ini. Tanpa lockfile atau setelah lockfile dibuat ulang, rentang versi pada manifest dapat memilih versi transitive baru.

## Batasan Pengujian Lokal

Komputer pengujian ini menggunakan Node 26, tidak memiliki nvm, dan tidak memiliki Docker CLI. Karena itu versi Node 20.11.1 dan build image divalidasi pada GitHub Actions yang membaca `.nvmrc`, bukan diklaim telah diuji secara lokal. GitHub Actions harus hijau sebelum pengumpulan.
