# Laporan: Pengelolaan Dependensi dan Build

**Nama:** Afreiza Danda Alfalah

**NIM:** E41250276

## 1. Tujuan

Melatih pengelolaan manifest dan lockfile npm, reproducible install, pin versi, audit keamanan, Docker multi-stage, dan CI/CD. Studi kasus membahas konflik versi, diagnosis build yang tidak reproducible, serta perbaikan dependency rentan.

## 2. Environment

| Komponen | Hasil |
|---|---|
| OS | Windows |
| Git lokal | `git version 2.52.0.windows.1` |
| Node lokal | `v26.7.0` |
| npm lokal | `11.19.0` |
| nvm | Tidak tersedia di terminal ini |
| Docker CLI | Tidak tersedia di terminal ini |
| Node di GitHub Actions | `20.11.1`, dari `.nvmrc` |

Komputer lokal tidak memenuhi versi Node yang diminta dan tidak dapat menjalankan Docker. Karena itu validasi Node 20.11.1 dan build image dikerjakan pada runner GitHub Actions; saya tidak mengklaim sudah menjalankan perintah Docker lokal. `setup-node` membaca `.nvmrc`.

## 3. Langkah dan Hasil Latihan

### Latihan 1 — Manifest dan Lockfile

- `package.json` mendeklarasikan satu direct dependency aplikasi: Express dengan versi exact `4.22.3`.
- `package-lock.json` mencatat seluruh graph transitif; `npm ls --all --parseable` menampilkan 69 entri pada instalasi lokal ini, jauh lebih banyak daripada satu direct dependency.
- `package-lock.json` ikut dilacak Git.

**Refleksi**

1. Manifest saja belum mengunci versi semua dependency transitif. Rentang versi yang sama dapat menyelesaikan dependency berbeda pada waktu berbeda.
2. Jika lockfile dihapus, `npm install` menyusun ulang graph dari manifest dan registry. Versi transitif dapat berubah; perubahan itu dapat memengaruhi hasil build atau keamanan.

### Latihan 2 — `npm ci` vs `npm install`

Manifest checksum dibuat dari SHA-256 setiap file di `node_modules`, diurutkan berdasarkan path, lalu SHA-256 manifest dibandingkan:

| Perintah | SHA-256 manifest hasil |
|---|---|
| `npm ci` pertama | `2CAFD02A580ACB4277033F0E28D2C316DC9023B5D986242FF20557F14315EA16` |
| `npm ci` kedua | `2CAFD02A580ACB4277033F0E28D2C316DC9023B5D986242FF20557F14315EA16` |
| `npm install`, dengan lockfile yang sama | `2CAFD02A580ACB4277033F0E28D2C316DC9023B5D986242FF20557F14315EA16` |

Hasil hash ketiganya identik. `npm ci` digunakan CI dan Docker karena memerlukan lockfile yang cocok, menghapus `node_modules` yang ada, dan tidak mengubah manifest/lockfile. `npm install` tetap sesuai untuk menambah atau memperbarui dependency selama pengembangan; perubahan lockfile harus diperiksa dan di-commit.

### Latihan 3 — Pin Versi vs Range

Eksperimen pada folder sementara: `express@^4.18.2` memilih `4.22.3` pada saat instalasi; instalasi awal dengan exact `4.18.2` menghasilkan tepat `4.18.2`. Aplikasi akhir memakai exact `4.22.3`, sedangkan lockfile mengunci seluruh graph.

Range berguna untuk menyatakan kompatibilitas library dan menerima perbaikan yang sesuai SemVer. Untuk aplikasi, versi direct yang dipin beserta lockfile dan `npm ci` memberi kontrol yang lebih ketat. `"latest"` berisiko melompat ke versi major baru dan mengubah API. Range tidak otomatis membuat setiap instalasi berbeda bila lockfile tetap dipakai; perubahan lebih mungkin ketika lockfile dihapus atau diperbarui.

### Latihan 4 — Audit Keamanan

Audit awal pada Express exact `4.18.2` menemukan 7 advisori: 3 high, 1 moderate, 3 low, dan 0 critical. `npm audit fix` menyatakan bahwa perbaikan memerlukan perubahan di luar pin exact dan menyarankan `--force`. Saya tidak memakai `--force`: setelah meninjau update yang masih di major 4, dependency dipindah secara eksplisit ke exact `4.22.3`, lockfile diperbarui, lalu audit dijalankan kembali.

Hasil akhir: `npm audit --audit-level=low` — **0 vulnerabilities**. Kedua service contoh juga diaudit dan masing-masing bersih.

**Refleksi:** high dan critical menunjukkan dampak potensial besar dan perlu diprioritaskan; `--force` dapat mengubah major/API di luar permintaan manifest. Perbaikan harus dilakukan pada branch terpisah, dilanjutkan tes dan review changelog. Dependabot dijadwalkan bulanan.

### Latihan 5 — Docker Multi-Stage

`Dockerfile` memiliki stage dependency dan runtime. Manifest/lockfile disalin lebih dahulu agar layer `npm ci --omit=dev` bisa di-cache jika source berubah. Runtime hanya membawa dependency produksi dan source, berjalan sebagai user non-root, serta menjalankan aplikasi pada port 3000. `compose.example.yaml` menjalankan Service A dan B pada port lokal 3001 dan 3002 dengan dependency major yang terisolasi.

Docker tidak terpasang lokal, jadi build lokal belum dapat dilakukan. Job `docker-build` di workflow membangun image utama dan kedua service contoh pada runner Linux.

**Refleksi:** multi-stage tidak membawa tool dan file build stage ke runtime; pemisahan manifest sebelum source membuat cache dependency lebih efektif dan membantu mempercepat build.

### Latihan 6 — GitHub Actions

`.github/workflows/ci.yml` memiliki empat job: `build`, `test`, `security-audit`, dan `docker-build`. Setup Node membaca `.nvmrc`, cache npm menggunakan lockfile, dan install dilakukan dengan `npm ci`. Tiga job lanjutan bergantung pada `build`, sehingga syntax/build error menghentikan tahap berikutnya. Concurrency membatalkan run lama pada branch/PR yang sama agar resource tidak terbuang.

`main` dilindungi: perubahan harus melalui PR dan status keempat job diwajibkan; admin juga tunduk pada aturan. PR studi tugas akhir sengaja gagal pada build karena syntax error lalu diperbaiki pada branch yang sama:

- PR: [latihan CI gagal lalu diperbaiki](https://github.com/afrezz-ux/latihan-dependensi-build/pull/4)
- Run gagal: [GitHub Actions](https://github.com/afrezz-ux/latihan-dependensi-build/actions/runs/50205630793)
- Build gagal pada `node --check`; job `test`, `security-audit`, dan `docker-build` dilewati karena masing-masing menunggu `build`.
- Run hijau setelah perbaikan: [GitHub Actions](https://github.com/afrezz-ux/latihan-dependensi-build/actions/runs/50208102078)

**Refleksi:** `security-audit` menunggu build agar quality gate lanjutan berjalan hanya pada source yang lolos tahap dasar; trade-off-nya, audit juga tertunda saat build rusak. Concurrency menghemat runner dan memastikan perubahan terbaru yang diuji tidak tertukar dengan run lama.

## 4. Studi Kasus

### Studi Kasus 1 — Dependency Hell

Service A memakai Express `4.22.3`; Service B memakai Express `5.3.0`. Keduanya memiliki lockfile, `node_modules`, dan image terpisah. [Diagram dan keputusan isolasi](https://github.com/afrezz-ux/latihan-dependensi-build/blob/main/docs/dependencies.md) menjelaskan trade-off. `compose.example.yaml` dan Dockerfile per service menjadi bukti konfigurasi.

### Studi Kasus 2 — Build Tidak Reproducible

1. Lockfile ada dan dilacak Git.
2. CI dan Docker memakai `npm ci`.
3. `.nvmrc` menetapkan `20.11.1`; `actions/setup-node` membaca file tersebut.
4. Cache npm dihitung dari lockfile oleh `setup-node`.
5. Environment yang memengaruhi aplikasi terbatas pada `PORT` dan `NODE_ENV`, keduanya memiliki nilai/default terdokumentasi.

Perbaikan dan hasil checksum ada di [laporan reproducibility](https://github.com/afrezz-ux/latihan-dependensi-build/blob/main/docs/reproducibility.md). CI final hijau memvalidasi build pada versi Node yang dipin.

### Studi Kasus 3 — Dependensi Usang dan Rentan

Tabel severity awal, perubahan versi, alasan tidak memakai `--force`, dan hasil audit bersih tersedia di [laporan security audit](https://github.com/afrezz-ux/latihan-dependensi-build/blob/main/docs/security-audit.md). Perbaikan Express dilakukan pada versi patch/minor major yang sama, dites, dan disimpan dalam lockfile.

## 5. Refleksi dan Kesimpulan

Lockfile, versi Node yang dipin, clean install, dan cache berbasis lockfile membuat build lebih konsisten. Audit harus menghasilkan keputusan terukur: perbaiki dependency yang terdampak tanpa menjalankan upgrade paksa secara membabi buta. Docker mengisolasi graph dependency antarservice, sementara CI memberi quality gate yang sama untuk setiap PR.

Keterbatasan yang tersisa hanyalah lingkungan lokal tanpa Node 20/nvm dan Docker; validasi tersebut diarahkan ke GitHub Actions. Screenshot autentik PR, hasil CI, dan branch protection disertakan pada lampiran sebagai bukti visual tambahan.

## 6. Lampiran Bukti

Screenshot berikut merupakan tangkapan layar autentik dari repository dan GitHub Actions.

### 6.1 PR #4

![Ringkasan PR #4 yang sudah di-merge](bukti/01-pr4-overview-merged.png)

### 6.2 CI gagal lalu berhasil

![Riwayat Actions yang menunjukkan run gagal dan run berhasil](bukti/02-pr4-ci-gagal-berhasil.png)

### 6.3 Semua pemeriksaan CI berhasil

![Empat job CI berhasil pada PR #4](bukti/03-pr4-checks-lulus.png)

### 6.4 Branch protection

![Tampilan aturan branch protection untuk main](bukti/04-branch-protection-main.png)

![Detail aturan PR dan status checks yang diwajibkan](bukti/05-branch-protection-status-checks.png)
