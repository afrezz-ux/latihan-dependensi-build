# Latihan Dependensi dan Build

Starter project Express untuk belajar manifest dan lockfile npm, reproducible installs, audit dependensi, Docker multi-stage, dan CI/CD.

## Versi dan dependensi

- Node.js: **20.11.1**, dipin di `.nvmrc`.
- Aplikasi hanya memiliki satu direct dependency, Express.
- `package-lock.json` harus disimpan di Git; instalasi untuk CI dan Docker memakai `npm ci`.

## Menjalankan lokal

```bash
nvm install
nvm use
npm ci
npm test
npm start
```

Buka `http://localhost:3000` untuk menerima JSON status aplikasi. Windows tanpa nvm dapat memilih Node 20.11.1 melalui pengelola versi Node yang tersedia.

## Validasi dan keamanan

```bash
npm ls --all
npm audit --audit-level=low
npm run build
```

Jangan menambahkan paket rentan ke branch utama. Latihan audit dan perbaikan dependency dilakukan di branch terpisah; tinjau output audit sebelum memilih versi perbaikan.

## Docker

```bash
docker build -t latihan-app:1.0.0 .
docker run --rm -p 3000:3000 latihan-app:1.0.0
```

Dockerfile menggunakan dua stage dan `npm ci`; stage runtime hanya membawa dependency produksi dan source aplikasi. Build image utama dan kedua service dependency-conflict diverifikasi pada job `docker-build` di GitHub Actions.

## CI

`.github/workflows/ci.yml` menjalankan empat job: `build`, `test`, `security-audit`, dan `docker-build`. Tiga job lanjutan bergantung pada `build`, sehingga syntax/build error menghentikan pekerjaan lanjutan. Cache npm menggunakan lockfile melalui `actions/setup-node`.

Laporan latihan, eksperimen, studi kasus, dan refleksi ada di [`reports/LAPORAN.md`](reports/LAPORAN.md); studi kasus tercatat di [`docs/dependencies.md`](docs/dependencies.md), [`docs/reproducibility.md`](docs/reproducibility.md), dan [`docs/security-audit.md`](docs/security-audit.md).
