# SIAGA RESPON — Backend NestJS

Backend NestJS untuk SIAGA RESPON. Menjembatani frontend dengan **API MAGMA** dan **MySQL**.

## Struktur
```
src/
├── main.ts
├── app.module.ts
├── app.controller.ts
├── common/      → jarak
├── auth/        → login dan role operator / rescuer
├── database/    → koneksi TypeORM + data awal
├── magma/       → login, token, cache, proxy MAGMA
├── village/      → dusun dan titik rawan
├── shelter/     → titik pengungsian (bisa tambah sendiri)
├── priority/    → skor prioritas, dashboard
├── route/       → rute
├── roadblock/   → laporan jalan terhalang
└── confirm/     → konfirmasi evakuasi
Tiap modul berisi controller, service, dan bila perlu dto/ serta entities/.
data/
└── semeru.json  → data contoh (ganti dengan data asli)
```

## Cara pakai

### 1. Install
```bash
cd magma-backend-nest
npm install
```

### 2. Buat `.env`
```bash
cp .env.example .env
```
Isi:
```
MAGMA_SECRET_KEY=<secret dari panitia>
```
Opsional MySQL (kalau kosong, data disimpan di `data/selamat.db`):
```
MYSQL_HOST=...
MYSQL_PORT=3306
MYSQL_USER=...
MYSQL_PASSWORD=...
MYSQL_DATABASE=...
```

### 3. Jalankan
```bash
npm run start:dev
```
Buka: `http://localhost:3000/`

## Endpoint

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/health` | cek server |
| GET | `/api/status` | status semua gunung api |
| GET | `/api/status-date` | status + tanggal |
| GET | `/api/volcano/SMR/var` | VAR Semeru |
| GET | `/api/ven/latest` | letusan terbaru |
| GET | `/api/vona/latest` | VONA terbaru |
| GET | `/api/geohazard?lat=&lng=` | risiko lokasi |
| GET | `/api/village` | data dusun |
| GET | `/api/shelter` | data posko |
| POST | `/api/shelter` | tambah posko `{nama, lat, lng, kapasitas?}`, KRB dicek otomatis |
| DELETE | `/api/shelter/:id` | hapus posko |
| GET | `/api/bottleneck` | titik rawan |
| GET | `/api/priority` | skor prioritas dusun |
| GET | `/api/dashboard` | gabungan untuk Command Center |
| GET | `/api/route?from=&to=` | rute menghindari KRB; tanpa `to` menuju posko aman terbaik |
| POST | `/api/roadblock` | lapor jalan terhalang, sekaligus minta rute baru |
| GET | `/api/roadblock` | daftar halangan aktif |
| DELETE | `/api/roadblock/:id` | cabut halangan (petugas) |
| POST | `/api/auth/login` | login petugas |
| GET | `/api/auth/me` | user yang login |
| POST, GET | `/api/user` | kelola akun (operator) |
| GET | `/api/confirm/summary` | penghitung orang diselamatkan |
| DELETE | `/api/confirm/:id` | hapus laporan salah (operator) |
| POST | `/api/confirm` | simpan konfirmasi |
| GET | `/api/confirm` | daftar konfirmasi |
| GET | `/api/magma/*` | proxy generik |

## Data rute
```bash
node scripts/fetch-roads.mjs   # jalan sekitar Semeru dari OpenStreetMap
node scripts/sample-krb.mjs    # level KRB di sepanjang jalan dari MAGMA, 1 request per 3 detik
```
Hasilnya `data/roads.json` dan `data/krb.json`. Restart server setelah data berubah.
Atribusi wajib: © kontributor OpenStreetMap (ODbL) dan MAGMA Indonesia, PVMBG.

## Cek otomatis
```bash
npm run check
```

## Catatan
- `data/semeru.json` hanya dipakai untuk mengisi tabel yang masih kosong. Status KRB posko selalu diambil dari MAGMA, bukan dari file ini. Setelah mengubahnya, hapus `data/selamat.db` (posko buatan ikut terhapus).
- Isi `OPERATOR_PASSWORD` dan `JWT_SECRET` di `.env`. Akses per role ada di `docs/KONTRAK-API.md`.
- Token MAGMA disimpan di `.token` (atau bisa dikembangkan ke MySQL).
- Cache respons 60 detik.
- Login maks 1×/jam.
- Secret hanya di `.env` server.
- Data contoh di `data/semeru.json` — ganti dengan data resmi.
