# SIAGA RESPON — Dokumentasi Aplikasi
### MAGMA API HACK 2026

> Ganti bagian dalam `[...]` sesuai data final tim.

---

## 1. Nama dan Deskripsi Aplikasi

**Nama:** SIAGA RESPON
**Deskripsi singkat:**
SIAGA RESPON adalah alat bantu keputusan (decision support) untuk **first responder** dalam tanggap darurat erupsi gunung api. Aplikasi mengubah data resmi MAGMA menjadi **urutan tindakan**: wilayah mana yang harus diamankan lebih dulu, estimasi waktu bahaya tiba, posko tujuan, rute aman, dan konfirmasi evakuasi.

Fokus awal: **Gunung Semeru, sektor tenggara** (Kec. Pronojiwo, Candipuro, Pasirian), dirancang agar dapat diperluas ke gunung api lain.

---

## 2. Permasalahan yang Ingin Diselesaikan

- Informasi bahaya sudah tersedia (MAGMA), tetapi **keputusan di lapangan masih lambat**.
- Aplikasi yang ada berfokus pada **informasi** (MAGMA), **warga** (SiPandu), atau **peta risiko** (inaRISK).
- Belum ada satu alur yang membantu first responder menjawab:
  1. Siapa/apa yang harus diamankan dulu?
  2. Kapan bahaya tiba?
  3. Ke posko mana?
  4. Lewat jalur mana?
  5. Sudah berapa yang evakuasi?

---

## 3. Fitur Utama dan Cara Kerja

### Fitur utama
1. **Integrasi status resmi MAGMA** — level aktivitas, rekomendasi, waktu pembaruan, zona KRB.
2. **Daftar wilayah prioritas** — urutan desa/dusun berdasarkan estimasi dampak (jiwa, kelompok rentan, sekolah, faskes, infrastruktur) dengan skor yang dapat dijelaskan.
3. **Margin waktu / ETI** — estimasi waktu material mencapai wilayah, dalam bentuk **rentang** beserta asumsi.
4. **Posko dan kapasitas** — daftar posko, kapasitas, keterisian, waktu pembaruan.
5. **Konfirmasi evakuasi** — dicatat per dusun/RT (agregat, bukan per nama).
6. **Rute aman** — rute ke wilayah terdampak/posko, menghindari zona bahaya dan bottleneck.
7. **Early warning** — notifikasi saat status MAGMA berubah.
8. **Peta offline** — area studi kasus dapat diakses tanpa jaringan.
9. **Panduan/SOP singkat** — checklist yang dapat dibaca offline.

### Cara kerja (alur)
```
Status MAGMA berubah
   → mode siaga aktif, KRB resmi dikunci
   → sistem menghitung prioritas + ETI
   → petugas membuka daftar prioritas
   → detail wilayah (skor, ETI, jiwa, fasilitas)
   → "Mulai tugas" → rute aman → posko
   → konfirmasi evakuasi per dusun/RT
   → progres tampil di dashboard koordinator
```

---

## 4. Pemanfaatan API MAGMA

Aplikasi memakai **MAGMA Open API v2** sebagai sumber data resmi:

| Data | Endpoint |
|---|---|
| Status gunung api | `/api/v2/volcano/list/status` |
| Status + tanggal | `/api/v2/volcano/list/status-date` |
| VAR (contoh Semeru `SMR`) | `/api/v2/volcano/var/SMR` |
| Letusan terbaru | `/api/v2/volcano/ven/latest` |
| VONA terbaru | `/api/v2/volcano/vona/latest` |
| Cek risiko lokasi | `/api/public/geohazard/my-location?lat=&lng=` |

**Prinsip integrasi:**
- Login dan seluruh permintaan dilakukan **di server (backend)**, bukan di browser.
- **Secret Key** hanya di environment variable.
- **Token** disimpan dan dipakai ulang; login maksimal 1×/jam.
- Respons di-cache (60 detik); tidak polling <3 detik.
- Status resmi **ditampilkan apa adanya**; estimasi aplikasi diberi label terpisah.

---

## 5. Teknologi yang Digunakan

| Bagian | Teknologi |
|---|---|
| Frontend | SvelteKit + TypeScript (atau React + Vite) |
| UI | Tailwind CSS |
| Peta | Leaflet |
| Offline | PWA (Workbox) + IndexedDB (Dexie) |
| Geospasial | Turf.js |
| Backend | NestJS (Node.js) |
| Database | MySQL (token & konfirmasi) |
| Deploy | Vercel / Railway |

---

## 6. Petunjuk Instalasi dan Penggunaan

### Backend
```bash
cd magma-backend-nest
npm install
cp .env.example .env
# isi MAGMA_APP_ID dan MAGMA_SECRET_KEY
npm run start:dev
```

### Frontend
```bash
cd [folder-frontend]
npm install
npm run dev
```

### Akses
- Frontend: `http://localhost:[port]`
- Backend: `http://localhost:3000/api/health`

### Penggunaan singkat
1. Login sebagai petugas.
2. Buka **Beranda/Peta Situasi** — cek status MAGMA.
3. Buka **Daftar Wilayah Prioritas**.
4. Pilih wilayah → lihat detail → **Mulai tugas**.
5. Ikuti **rute aman** → cek **posko**.
6. Isi **konfirmasi evakuasi**.
7. Pantau progres di **dashboard**.

---

## 7. Tautan Repository

- Repository: `[URL repository]`
- Demo: `[URL demo]`
- Video: `[URL video]`

---

## 8. Catatan Data dan Atribusi

- Data status dan zona KRB: **MAGMA Indonesia, PVMBG – Badan Geologi, Kementerian ESDM**.
- Aplikasi ini **bukan kanal peringatan resmi PVMBG**.
- Data estimasi (ETI, simulasi aliran, skor prioritas) diberi label **"Estimasi simulasi, bukan prakiraan resmi"**.
- Data peta: OpenStreetMap (ODbL), DEM (DEMNAS/BIG).
- Data penduduk/fasilitas: BPS/Dukcapil/BPBD (sesuai sumber).
