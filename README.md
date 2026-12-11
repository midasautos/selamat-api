# SIAGA RESPON — Backend NestJS

Backend NestJS untuk SIAGA RESPON. Menjembatani frontend dengan **API MAGMA** dan **MySQL**.

## Struktur
```
src/
├── main.ts
├── app.module.ts
├── app.controller.ts
├── magma/       → login, token, cache, proxy MAGMA
├── priority/    → prioritas, posko, bottleneck, dashboard, route
└── confirm/     → konfirmasi evakuasi (MySQL/memori)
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
Opsional MySQL:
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
| GET | `/api/dusun` | data dusun |
| GET | `/api/posko` | data posko |
| GET | `/api/bottleneck` | titik rawan |
| GET | `/api/priority` | skor prioritas dusun |
| GET | `/api/dashboard` | gabungan untuk Command Center |
| GET | `/api/route?from=&to=` | rute + estimasi waktu |
| POST | `/api/confirm` | simpan konfirmasi |
| GET | `/api/confirm` | daftar konfirmasi |
| GET | `/api/magma/*` | proxy generik |

## Catatan
- Token MAGMA disimpan di `.token` (atau bisa dikembangkan ke MySQL).
- Cache respons 60 detik.
- Login maks 1×/jam.
- Secret hanya di `.env` server.
- Data contoh di `data/semeru.json` — ganti dengan data resmi.
