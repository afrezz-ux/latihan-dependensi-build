# Studi Kasus: Dependency Hell

## Strategi

Service A memerlukan Express `4.22.3`, sedangkan Service B menggunakan Express `5.3.0`. Keduanya memiliki `package.json`, `package-lock.json`, `node_modules`, dan image Docker sendiri:

```text
Client
  ├── localhost:3001 -> Container A -> Express 4.22.3 + lockfile A
  └── localhost:3002 -> Container B -> Express 5.3.0 + lockfile B
```

Jalankan contoh dengan `docker compose -f compose.example.yaml up --build`; periksa `http://localhost:3001` dan `http://localhost:3002`. Masing-masing service menyatakan versi runtime-nya pada JSON response. Keduanya dibangun dari konteks terpisah dan memasang dependency melalui `npm ci`.

## Trade-off

Isolasi container menghindari konflik versi dalam satu `node_modules` dan memungkinkan upgrade service secara bertahap. Kekurangannya adalah penggunaan storage/memori tambahan, image dan patching terpisah, serta kebutuhan menjaga kontrak API antarservice. Workspaces cocok bila dependency dapat disejajarkan; overrides/resolutions sebaiknya menjadi pilihan terakhir karena dapat memaksa versi yang tidak kompatibel.

Root `Dockerfile` adalah contoh multi-stage untuk service aplikasi utama. Setiap service contoh memiliki Dockerfile dan lockfile tersendiri, sehingga versi major dapat dibangun dan diaudit secara independen.
