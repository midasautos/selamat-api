<div align="center">

<a href="https://nestjs.com/"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Logo NestJS" /></a>

# PANDU API

**Pemetaan Arah & Navigasi Darurat Utama**

Backend NestJS untuk aplikasi mitigasi dan evakuasi erupsi gunung api · MAGMA API HACK 2026

**[Dokumentasi API (Apidog)](https://pandu.apidog.io/)**

</div>

---

## Daftar isi

- [Deskripsi](#deskripsi)
- [Status implementasi](#status-implementasi)
- [Struktur proyek](#struktur-proyek)
- [Cara menjalankan](#cara-menjalankan)
- [Panduan pengembangan](#panduan-pengembangan)
- [Package utama](#package-utama)
- [Data, atribusi, dan hak cipta](#data-atribusi-dan-hak-cipta)

## Deskripsi

PANDU adalah sistem pendukung mitigasi dan respons bencana gunung api berbasis data geospasial yang memanfaatkan API MAGMA Indonesia (PVMBG, Kementerian ESDM) sebagai sumber utama informasi aktivitas vulkanik dan potensi bahaya. Data diintegrasikan dengan informasi topografi, jaringan jalan, serta data fasilitas publik untuk menghasilkan pemetaan risiko yang lebih komprehensif.

Aplikasi menyediakan pemetaan wilayah prioritas berdasarkan estimasi potensi dampak terhadap masyarakat, fasilitas kesehatan, sekolah, permukiman, dan infrastruktur penting lainnya. Melalui analisis terrain, sistem memodelkan potensi arah aliran lava serta mengestimasi waktu kedatangannya (Estimated Time to Impact/ETI). Hasil estimasi digunakan untuk memprioritaskan area, merekomendasikan lokasi aman evakuasi dan pos pengungsian, serta menyusun rute bagi first responder.

Sebagai lapisan pengambilan keputusan, PANDU menambahkan prioritas berbasis waktu (margin keamanan), kapasitas posko, rute yang menghindari zona bahaya dan bottleneck, serta konfirmasi evakuasi. Fokus awal pengembangan adalah Gunung Semeru, sektor tenggara (Kecamatan Pronojiwo, Candipuro, dan Pasirian), dengan rancangan yang siap diperluas ke gunung api lain.

Frontend-nya (PWA SvelteKit) ada di repositori terpisah, `PANDU`.

## Status implementasi

Deskripsi di atas adalah rancangan produk. Ini yang **sudah berjalan** di versi sekarang:

| Fitur | Keadaan |
| --- | --- |
| Status gunung dan rekomendasi resmi dari MAGMA, dengan cadangan data terakhir | Berjalan |
| Rute jalan menghindari zona KRB dan hambatan terverifikasi | Berjalan |
| Posko, desa, area kritis, hambatan; laporan warga dan verifikasi operator | Berjalan |
| Konfirmasi evakuasi: hitungan orang dan status lokasi | Berjalan |
| Penugasan, instruksi, log aktivitas, akun petugas, pembaruan langsung | Berjalan |
| Estimasi waktu kedatangan (ETI) | Sederhana: jarak garis lurus dengan kecepatan lahar tetap |
| Analisis terrain dan pemodelan arah aliran lava | Belum ada |
| Pemetaan prioritas dari data penduduk, fasilitas, dan infrastruktur | Belum ada; urutan lokasi memakai zona KRB |
| Margin keamanan dan analisis bottleneck | Belum ada |
| Notifikasi push saat status berubah | Belum ada; hanya di mode simulasi frontend |

Data posko, desa, dan fasilitas bawaan adalah **data contoh**. Aplikasi ini bukan kanal peringatan resmi PVMBG.

## Struktur proyek

```
selamat-api/
├── src/
│   ├── main.ts            titik masuk: CORS, validasi global
│   ├── app.module.ts      daftar modul
│   ├── auth/              login cookie, role operator dan petugas
│   ├── points/            titik peta, verifikasi, laporan warga, posko, zona KRB
│   ├── field/             penugasan, instruksi, catatan lapangan, akun, pengaturan, SSE
│   ├── audit/             log aktivitas (siapa melakukan apa dan kapan)
│   ├── evacuation/        desa pendataan dan penghitung evakuasi
│   ├── facilities/        faskes, sekolah, titik kumpul
│   ├── status/            status gunung, estimasi dampak, templat pesan
│   ├── eruption/          pernyataan erupsi oleh operator
│   ├── route/             rute jalan (Dijkstra) menghindari KRB dan hambatan
│   ├── magma/             klien MAGMA: token, cache, cadangan DNS
│   ├── database/          koneksi MySQL atau sql.js
│   └── common/            jarak, batas wilayah, sinkron since/ETag
├── data/
│   ├── roads.json         jaringan jalan dari OpenStreetMap
│   └── krb.json           grid zona KRB dari MAGMA
├── scripts/               pembuat ulang data jalan dan KRB
├── test/                  tes kontrak API dan klien MAGMA
└── docs/                  kontrak API dan dokumen pendukung
```

## Cara menjalankan

### Kebutuhan

- Node.js 20 atau lebih baru
- MySQL (opsional; tanpa MySQL dipakai file `data/selamat.db`)
- `app_id` dan `secret_key` API MAGMA

### Langkah

1. Pasang dependensi.

   ```bash
   npm install
   cp .env.example .env
   ```

2. Isi `.env`.

   | Variabel | Keterangan |
   | --- | --- |
   | `MAGMA_APP_ID`, `MAGMA_SECRET_KEY` | kredensial MAGMA |
   | `MAGMA_BASE_URL` | bawaan `https://vsi.esdm.go.id/data` |
   | `PORT` | bawaan `3000` |
   | `OPERATOR_USERNAME`, `OPERATOR_PASSWORD` | akun operator pertama, password minimal 8 karakter |
   | `PETUGAS_USERNAME`, `PETUGAS_PASSWORD` | akun petugas pertama, password minimal 8 karakter |
   | `JWT_SECRET` | teks acak panjang; kalau kosong, sesi hangus tiap restart |
   | `MYSQL_HOST` | kosongkan untuk memakai file lokal |
   | `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE` | database harus sudah dibuat |

3. Jalankan.

   ```bash
   npm run start:dev                  # pengembangan, http://localhost:3000
   npm run build && npm run start:prod   # produksi
   ```

   Jalankan dari folder proyek, karena `data/` dan file token dibaca relatif terhadap folder itu.

4. Cek: buka `http://localhost:3000` untuk daftar endpoint, atau `http://localhost:3000/api/status`.

Akun `operator` dan `petugas` dibuat otomatis saat start kalau role itu belum punya akun. Mengubah password di `.env` tidak mengubah akun yang sudah ada.

### Menghubungkan frontend

Di folder `PANDU`, isi `.env`:

```
PUBLIC_USE_MOCK=false
PUBLIC_API_BASE=/api
```

Lalu `npm run dev`; permintaan `/api` diteruskan ke port 3000. Pakai `/api` apa adanya: alamat lengkap ke origin lain membuat cookie login diblokir browser.

## Panduan pengembangan

### Tes

```bash
npm run check   # tes kontrak API dan klien MAGMA
npm run build   # cek tipe
```

Tes memakai MAGMA palsu dan database sementara, jadi aman dijalankan tanpa kredensial.

### Aturan kode

- Nama folder, class, function, dan endpoint memakai bahasa Inggris. Pesan untuk pengguna memakai bahasa Indonesia.
- Satu fitur satu folder di `src/`: module, controller, service, entity, DTO.
- Semua input divalidasi lewat DTO (`class-validator`); input salah dijawab `422`.
- Endpoint yang butuh login memakai `@Auth()`; khusus role tertentu `@Auth('operator')`.
- Waktu disimpan sebagai teks ISO 8601.
- Bentuk request dan respons mengikuti `src/lib/api/types.ts` di frontend. Kalau kontrak berubah, ubah keduanya dan `docs/KONTRAK-API.md`.
- Daftar yang sering diminta memakai `since` dan ETag (`src/common/sync.ts`).
- Perubahan data penting dicatat lewat `AuditService.log()`.

### Aturan MAGMA

- Login maksimal **1 kali per jam**. Token disimpan di `.token` dan dipakai ulang; jangan hapus sembarangan.
- Jangan polling dengan jeda di bawah **3 detik**.
- Jangan commit `.env`, `.token`, atau `.login_at`.

### Memperbarui data peta

```bash
node scripts/fetch-roads.mjs   # jalan dari OpenStreetMap
node scripts/sample-krb.mjs    # zona KRB dari MAGMA, 1 permintaan per 3 detik (lama)
```

### Keterbatasan yang diketahui

- Endpoint `/api/magma/*` dan `/api/geohazard` terbuka tanpa login dan belum dibatasi jeda 3 detik secara global.
- Skema database diubah otomatis (`synchronize: true`); pakai migration sebelum ada data produksi.
- Batas percobaan login, batas laporan, dan SSE disimpan di memori satu server.

## Package utama

| Package | Versi | Dipakai untuk | Lisensi | Hak cipta |
| --- | --- | --- | --- | --- |
| [`@nestjs/common`, `core`, `platform-express`](https://nestjs.com/) | 10.4 | kerangka API, HTTP, SSE | MIT | © Kamil Myśliwiec |
| [`@nestjs/config`](https://github.com/nestjs/config) | 3.3 | membaca `.env` | MIT | © Kamil Myśliwiec |
| [`@nestjs/jwt`](https://github.com/nestjs/jwt) | 10.2 | sesi login | MIT | © Kamil Myśliwiec |
| [`@nestjs/typeorm`](https://github.com/nestjs/typeorm) | 10.0 | integrasi database | MIT | © Kamil Myśliwiec |
| [`typeorm`](https://typeorm.io/) | 0.3 | entity dan query | MIT | © kontributor TypeORM |
| [`mysql2`](https://github.com/sidorares/node-mysql2) | 3 | koneksi MySQL | MIT | © Andrey Sidorov dan kontributor |
| [`sql.js`](https://github.com/sql-js/sql.js) | 1.17 | database file tanpa server | MIT | © penulis sql.js |
| [`class-validator`](https://github.com/typestack/class-validator) | 0.15 | validasi input | MIT | © TypeStack |
| [`class-transformer`](https://github.com/typestack/class-transformer) | 0.5 | ubah input ke DTO | MIT | © TypeStack |
| [`express`](https://expressjs.com/) | 4 | server HTTP di bawah NestJS | MIT | © TJ Holowaychuk dan kontributor |
| [`rxjs`](https://rxjs.dev/) | 7 | aliran SSE | Apache-2.0 | © Google, Netflix, Microsoft, dan kontributor |
| [`reflect-metadata`](https://github.com/rbuckton/reflect-metadata) | 0.2 | metadata decorator | Apache-2.0 | © Microsoft |

Untuk pengembangan: `typescript` (Apache-2.0, © Microsoft), `ts-node` (MIT, © Blake Embrey), `@nestjs/cli` (MIT, © Kamil Myśliwiec).

## Data, atribusi, dan hak cipta

| Sumber | Dipakai untuk | Ketentuan |
| --- | --- | --- |
| [MAGMA Indonesia](https://magma.esdm.go.id/), PVMBG, Badan Geologi, Kementerian ESDM | status gunung, rekomendasi, zona KRB | mengikuti ketentuan MAGMA API HACK 2026; atribusi wajib |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | jaringan jalan (`data/roads.json`) | © kontributor OpenStreetMap, ODbL 1.0 |

Logo NestJS adalah milik proyek NestJS dan dipakai hanya untuk menyebut teknologi yang digunakan.
