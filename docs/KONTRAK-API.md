# Kontrak API — TITIK KRITIS
### Framework-agnostic (bisa Express / NestJS / SvelteKit)

Base URL dev: `http://localhost:3000`
Base URL prod: `https://<domain-backend>`
Semua response: **JSON**.

---

## GET /api/health
Cek server & database.

```json
{ "ok": true, "db": false }
```

---

## GET /api/status
Status semua gunung api (dari MAGMA).

```json
{
  "url": "https://vsi.esdm.go.id",
  "latest": [
    { "level": 3, "status": "Level III (Siaga)", "jumlah": 3,
      "daftar_gunungapi": ["Awu", "Merapi", "Semeru"] }
  ]
}
```

---

## GET /api/status-date
Status + tanggal berlaku.

---

## GET /api/volcano/:code/var
VAR per gunung. Contoh Semeru: `/api/volcano/SMR/var`.

---

## GET /api/ven/latest
Letusan terbaru.

---

## GET /api/vona/latest
VONA terbaru.

---

## GET /api/geohazard?lat=&lng=
Risiko lokasi (KRB, gerakan tanah, gempa, tsunami).

Contoh: `/api/geohazard?lat=-8.1&lng=113.0`

```json
{
  "success": true,
  "data": {
    "provinsi": "JAWA TIMUR",
    "kab_kota": "LUMAJANG",
    "volcano": { "namobj": "SEMERU" },
    "ground_movement": { "unsur": "Tinggi" },
    "earthquake": { "kelas": "..." },
    "tsunami": null
  }
}
```

---

## GET /api/priority
Skor prioritas per dusun (0–100) + level warna.

```json
[
  { "id": "swl", "nama": "Sumberwuluh", "kk": 420, "lansia": 65,
    "krb": 3, "skor": 92, "level": "merah",
    "posko_terdekat": "Balai Desa Sumberwuluh", "jarak_posko_km": 0.8 }
]
```

**Rumus:** `0.4 paparan + 0.3 kerentanan + 0.2 beban + 0.1 akses`
**Level:** `merah` ≥ 66, `kuning` ≥ 40, `hijau` < 40.

---

## GET /api/shelter
Daftar posko + kapasitas.

```json
[
  { "id": "p1", "nama": "Balai Desa Sumberwuluh",
    "lat": -8.17, "lng": 112.96, "kapasitas": 300, "di_luar_krb": true }
]
```

---

## POST /api/shelter
Tambah titik pengungsian. Wajib login.

Body (`kapasitas` opsional):
```json
{ "nama": "Pos 1", "lat": -8.183, "lng": 112.982, "kapasitas": 100 }
```
Response: data posko. `di_luar_krb` diisi otomatis dari MAGMA: `true` di luar KRB, `false` di dalam KRB, `null` gagal dicek. Hanya `true` yang direkomendasikan.

## DELETE /api/shelter/:id
Hapus posko. Wajib login. Response `{ "ok": true }`.

Input yang tidak valid (di semua endpoint) dijawab HTTP 400.

---

## GET /api/bottleneck
Titik rawan (jembatan, jalur lahar).

---

## GET /api/dashboard
Gabungan untuk Command Center.

```json
{
  "volcano": { "code": "SMR", "name": "Semeru" },
  "status": { "latest": [] },
  "priority": [],
  "posko": [],
  "bottleneck": [],
  "updated_at": "2026-12-11T..."
}
```

---

## GET /api/route?from=lat,lng&to=lat,lng
Rute jalan yang menghindari KRB. `to` boleh dikosongkan: tujuan dipilih otomatis dari posko yang di luar KRB dan berjarak maksimal 1 km dari jalan.

Contoh: `/api/route?from=-8.175,112.965`

```json
{
  "source": "osm",
  "distance_km": 3.1,
  "duration_min": 15,
  "krb": { "max_level": 3, "inside_km": 1.2, "unchecked_km": 0 },
  "geometry": { "type": "LineString", "coordinates": [[112.964, -8.174]] },
  "to_road_km": 0.5,
  "shelter": { "id": "p3", "nama": "Lapangan Pronojiwo" }
}
```

- `krb`: level KRB tertinggi yang dilewati, panjang rute di dalam KRB, dan panjang ruas yang belum dicek.
- `to_road_km`: jarak garis lurus dari `from` ke awal rute.
- `shelter`: hanya terisi kalau `to` dikosongkan.
- HTTP 404 kalau lokasi di luar area peta (lebih dari 3 km dari jalan) atau tidak ada jalan.

Jalan di KRB tidak diblokir, hanya diberi penalti, supaya orang di dalam zona tetap dapat jalan keluar.

---

## POST /api/roadblock
Tombol "jalan terhalang". Ruas dalam 30 m dari titik ditutup untuk semua rute sampai dihapus. Tanpa login.

Body (`note`, `from`, `to` opsional):
```json
{ "lat": -8.176, "lng": 112.968, "note": "pohon tumbang", "from": "-8.175,112.965" }
```
Response:
```json
{ "roadblock": { "id": 1, "lat": -8.176, "lng": 112.968, "note": "pohon tumbang", "created_at": "..." }, "route": {} }
```
- `route`: rute baru dari `from` (bentuknya sama dengan `GET /api/route`), atau `null` kalau `from` kosong.
- Kalau tidak ada rute lain, `route` = `null` dan ada `message`. Laporan tetap tersimpan.
- HTTP 400 kalau titik tidak berada di jalan.

## GET /api/roadblock
Daftar halangan aktif, terbaru dulu.

## DELETE /api/roadblock/:id
Cabut halangan. Wajib login.

---

## Login petugas

Endpoint bertanda "wajib login" butuh header `Authorization: Bearer <token>`. Token berlaku 12 jam.

| Akses | Endpoint |
|---|---|
| Tanpa login (warga) | health, data MAGMA, geohazard, shelter (GET), route, roadblock (GET, POST), bottleneck |
| Operator dan rescuer | village, priority, dashboard, confirm (GET, POST), confirm/summary, shelter (POST, DELETE), roadblock (DELETE) |
| Operator saja | user (GET, POST), confirm (DELETE) |

Tanpa token: 401. Role tidak sesuai: 403.

## POST /api/auth/login
```json
{ "username": "operator", "password": "..." }
```
Response:
```json
{ "token": "...", "user": { "id": 1, "username": "operator", "nama": "Operator", "role": "operator" } }
```
401 kalau salah, 429 setelah 5 kali gagal (tunggu 5 menit).

## GET /api/auth/me
User yang sedang login: `{ "id", "username", "role" }`.

## POST /api/user
Operator membuat akun. `role`: `operator` atau `rescuer`, password minimal 8 karakter.
```json
{ "username": "budi", "password": "password-budi", "nama": "Budi", "role": "rescuer" }
```

## GET /api/user
Daftar akun (tanpa password). Operator saja.

---

## POST /api/confirm
Laporan evakuasi dari petugas. `dusun` harus sama dengan nama di `/api/village`. `jumlah` = orang diselamatkan pada laporan ini.

```json
{ "dusun": "Sumberwuluh", "status": "sudah evakuasi", "jumlah": 7, "note": "-" }
```
Response: `{ "ok": true, "id": 1 }`

## GET /api/confirm
Daftar laporan terbaru dulu, termasuk `jumlah` dan `pelapor`.

## GET /api/confirm/summary
Penghitung orang diselamatkan. Juga ada di `/api/dashboard` pada key `evacuation`.
```json
{
  "total_diselamatkan": 7,
  "per_dusun": [{ "dusun": "Sumberwuluh", "kk": 420, "diselamatkan": 7 }],
  "per_pelapor": [{ "pelapor": "budi", "diselamatkan": 7 }]
}
```

## DELETE /api/confirm/:id
Operator menghapus laporan yang salah.

---

## GET /api/magma/*
Proxy generik ke MAGMA (untuk endpoint lain).

---

## Model data MySQL

```sql
CREATE TABLE confirmations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  dusun VARCHAR(120) NOT NULL,
  status VARCHAR(40) NOT NULL,
  note TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE magma_token (
  id INT PRIMARY KEY,
  token TEXT NOT NULL,
  expires_at BIGINT NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

---

## Catatan implementasi (NestJS)
- `MagmaModule` → login, token, cache, proxy.
- `VolcanoModule` → status, VAR, VEN, VONA.
- `PriorityModule` → skor prioritas.
- `ShelterModule` → posko, bottleneck.
- `ConfirmModule` → konfirmasi (MySQL).
- Gunakan `@nestjs/config` untuk env.
- Token MAGMA disimpan di MySQL (tabel `magma_token`), bukan memori.
- Cache respons 60 detik.
