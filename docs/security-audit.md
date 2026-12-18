# Studi Kasus: Dependensi Usang dan Rentan

## Audit Awal dan Perbaikan

Audit awal memakai Express `4.18.2` yang dipin exact sesuai latihan. `npm audit` melaporkan 7 advisori: **3 high, 1 moderate, 3 low, 0 critical**. Advisory berada pada dependency tree Express, termasuk `body-parser`, `path-to-regexp`, `send`, `qs`, dan `cookie`.

Karena versi Express dipin exact, `npm audit fix` menyatakan bahwa perbaikan memerlukan `--force` untuk keluar dari pin. Saya tidak menjalankan `--force`. Setelah meninjau bahwa pembaruan `4.22.3` tetap pada major Express 4, versi direct dependency dipindah secara eksplisit ke exact `4.22.3`, lalu lockfile diperbarui dan test dijalankan.

| Kondisi | Direct dependency | Hasil audit |
|---|---|---|
| Sebelum | `express@4.18.2` | 7 advisori (3 high, 1 moderate, 3 low) |
| Sesudah | `express@4.22.3` exact | 0 vulnerability |

Job `security-audit` menjalankan `npm audit --omit=dev --audit-level=low` untuk aplikasi utama dan kedua service contoh. Audit fail pada low ke atas, sehingga tidak ada finding yang dibiarkan tanpa keputusan.

## Severity dan Strategi

- **Critical:** potensi dampak sangat serius; triase dan mitigasi segera, evaluasi exposure dan jalur penggunaan.
- **High:** dampak besar; prioritaskan perbaikan dan uji regresi sebelum rilis.
- **Moderate:** dampak terbatas atau memerlukan kondisi tertentu; jadwalkan perbaikan dan nilai risiko.
- **Low:** dampak lebih rendah; tetap perbarui dalam siklus pemeliharaan.

`npm audit fix --force` berisiko mengubah dependency melampaui rentang/major yang diminta manifest, menyebabkan API break atau regresi. Cara aman adalah membaca jalur dan advisory, memperbarui di branch terpisah, menguji, meninjau changelog, lalu merge melalui PR. Dependabot diaktifkan bulanan untuk npm dan GitHub Actions agar update tidak menumpuk.
