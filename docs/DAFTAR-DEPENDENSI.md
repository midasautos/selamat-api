# Daftar Komponen, Dependensi & Lisensi
### SIAGA RESPON — MAGMA API HACK 2026

> Versi dapat berubah; perbarui dengan `npm ls --depth=0` di folder backend/frontend.

---

## 1. Runtime & Bahasa

| Komponen | Versi | Sumber | Lisensi |
|---|---|---|---|
| Node.js | 18+ | nodejs.org | MIT |
| TypeScript | 5.x | typescriptlang.org | Apache-2.0 |

---

## 2. Backend (NestJS)

| Komponen | Versi | Sumber | Lisensi |
|---|---|---|---|
| @nestjs/common | 10.x |nestjs.com | MIT |
| @nestjs/core | 10.x |nestjs.com | MIT |
| @nestjs/platform-express | 10.x |nestjs.com | MIT |
| @nestjs/config | 3.x |nestjs.com | MIT |
| express | 4.x | expressjs.com | MIT |
| mysql2 | 3.x | github.com/sidorares/node-mysql2 | MIT |
| dotenv | 16.x | github.com/motdotla/dotenv | BSD-2-Clause |
| cors | 2.x | github.com/expressjs/cors | MIT |
| reflect-metadata | 0.2.x | github.com/rbuckton/reflect-metadata | Apache-2.0 |
| rxjs | 7.x | rxjs.dev | Apache-2.0 |

**Dev dependencies:**
| Komponen | Versi | Lisensi |
|---|---|---|
| @nestjs/cli | 10.x | MIT |
| @nestjs/schematics | 10.x | MIT |
| ts-node | 10.x | MIT |
| @types/node | 20.x | MIT |
| @types/express | 4.x | MIT |

---

## 3. Frontend

| Komponen | Versi | Sumber | Lisensi |
|---|---|---|---|
| SvelteKit | 2.x | kit.svelte.dev | MIT |
| Svelte | 4.x/5.x | svelte.dev | MIT |
| Vite | 5.x | vitejs.dev | MIT |
| Tailwind CSS | 3.x | tailwindcss.com | MIT |
| Leaflet | 1.9.x | leafletjs.com | BSD-2-Clause |
| Turf.js | 7.x | turfjs.org | MIT |
| Dexie | 4.x | dexie.org | Apache-2.0 |
| vite-plugin-pwa / Workbox | 0.20.x / 7.x | vite-pwa-org.netlify.app | MIT |

---

## 4. Data & API Eksternal

| Komponen | Sumber | Lisensi / Ketentuan |
|---|---|---|
| API MAGMA (status, KRB, VAR, VONA, geohazard) | PVMBG – Badan Geologi, Kementerian ESDM | Sesuai Ketentuan MAGMA API HACK 2026; atribusi wajib |
| Peta dasar OpenStreetMap | openstreetmap.org | ODbL 1.0 (atribusi) |
| DEM (DEMNAS/SRTM) | BIG / USGS | Sesuai ketentuan sumber |
| Data penduduk | BPS / Dukcapil | Data pemerintah; atribusi |
| Peta risiko (referensi) | InaRISK – BNPB | Atribusi |

---

## 5. Font & Ikon

| Komponen | Sumber | Lisensi |
|---|---|---|
| Inter | rsms.me/inter | SIL OFL 1.1 |
| Noto Sans | fonts.google.com | SIL OFL 1.1 |
| Lucide Icons | lucide.dev | ISC |
| Tabler Icons | tabler.io | MIT |

---

## 6. Cara Memperbarui Daftar

### Backend
```bash
cd magma-backend-nest
npm ls --depth=0
npx license-checker --summary
```

### Frontend
```bash
cd [folder-frontend]
npm ls --depth=0
npx license-checker --summary
```

> Simpan hasilnya sebagai lampiran jika panitia meminta detail lengkap.

---

## 7. Catatan

- Semua library di atas **open source**.
- Data MAGMA **bukan open license**; penggunaannya mengikuti ketentuan panitia dan atribusi ke PVMBG.
- Jangan menghapus atribusi OpenStreetMap dan sumber data lain.
