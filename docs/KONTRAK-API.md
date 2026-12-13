# Kontrak API (frontend PANDU)

Sumber kebenaran bentuk data: `PANDU/src/lib/api/types.ts`. Base path `/api`.

**Sesi:** `POST /auth/login` memasang cookie HttpOnly `pandu_session` (12 jam). Untuk Apidog/curl, cookie
tersimpan otomatis; header `Authorization: Bearer <token>` juga diterima.

**Galat:** 401 belum login atau sesi habis, 403 peran salah, 404 tidak ada, 409 versi lama,
422 isian tidak sah, 429 terlalu sering.

## Tanpa login

| Endpoint | Isi |
| --- | --- |
| `GET /status` | status resmi Semeru dari MAGMA; saat MAGMA mati memakai data terakhir |
| `GET /impact-estimate?area=desa-1` | `{minMinutes,maxMinutes,scope,computedAt}` atau `null` |
| `GET /shelters` | posko aktif |
| `GET /message-templates` | templat pesan |
| `GET /points?view=warga&since=` | `{items,removedIds,serverTime}` + ETag, 304 bila tidak berubah |
| `POST /reports` | `{localId,hambatanKind,lat,lng,note?,capturedAt}`; idempoten |
| `POST /reports/status` | `{localIds}` |
| `POST /auth/login` | `{username,password}` -> `{role,username,displayName,expiresAt}` |

## Petugas dan operator

| Endpoint | Catatan |
| --- | --- |
| `POST /auth/logout`, `GET /auth/me` | |
| `GET /points?view=petugas\|operator` | `operator` hanya untuk operator |
| `POST /points` | operator saja: `aktif` (`source: sms` jadi `menunggu`) |
| `POST /points/proposals` | petugas saja: usul ubah atau hapus |
| `PATCH /points/:id` | `{patch,ifVersion}`; petugas hanya kapasitas/keterisian posko |
| `POST /points/:id/verify` | operator: `approve`, `reject` (+`reason`), `merge` (+`mergeIntoId`) |
| `POST /points/:id/archive` | operator |
| `GET/POST /evacuation/locations`, `PATCH /evacuation/locations/:id` | desa yang didata |
| `GET/POST /evacuation/entries` | `{id,locationId,delta,createdAt,kind?}`; koreksi pakai delta negatif |
| `GET /facilities`, `PATCH /facilities/:id` | `{status,changedAt}` |
| `GET /posts`, `PUT /posts/:id` | `{name?,capacity?,occupancy?,changedAt}` |

## Operator saja (belum ada layarnya di frontend)

| Endpoint | Catatan |
| --- | --- |
| `GET/POST /user` | `{username,password,nama,role}`; role `operator` atau `petugas` |
| `POST /eruption` | `{started_at?,note?}`; memunculkan estimasi dampak di aplikasi |
| `DELETE /eruption` | mengakhiri |

## Di luar kontrak frontend

`GET /route?from=lat,lng&to=lat,lng` (menghindari KRB dan hambatan aktif), serta penerusan MAGMA:
`/status-date`, `/volcano/:code/var`, `/ven/latest`, `/vona/latest`, `/geohazard`, `/magma/*`.

## Belum dibuat

Tahap 4-5 frontend: `/evacuation/events`, `/locations/*`, `/presence`, `/assignments`, `/instructions`, `/audit`.

## Data lapangan, akun, dan pembaruan langsung

| Method | Path | Akses | Catatan |
| --- | --- | --- | --- |
| POST / GET | `/api/evacuation/events` | petugas, operator | idempoten menurut `id`; petugas hanya melihat lokasi tugasnya |
| PUT | `/api/locations/:id/status` | petugas, operator | `{status, capturedAt}`; kiriman lebih lama diabaikan |
| GET | `/api/locations/status` | petugas, operator | |
| GET / POST | `/api/assignments` | GET: sesi; POST: operator | `{userId, locationIds}` |
| POST | `/api/assignments/:id/ack` | petugas | `{state: terbaca\|diterima}` |
| GET / POST | `/api/instructions` | GET: sesi; POST: operator | `{toUserIds, text}` |
| POST | `/api/instructions/:id/ack` | petugas | |
| GET / PATCH | `/api/accounts`, `/api/accounts/:userId` | operator | `{state: aktif\|nonaktif, area}`; akun nonaktif langsung kehilangan sesi |
| GET | `/api/presence` | operator | |
| POST | `/api/presence/heartbeat` | sesi | 204 |
| GET | `/api/audit?page=&q=` | operator | 20 per halaman |
| GET / PUT | `/api/settings` | operator | `{staleMinutes, reportHours, area}` |
| GET | `/api/stream` | sesi | SSE; `changed` setiap ada tulisan, `ping` tiap 25 detik |

Daftar `events`, `status`, `assignments`, `instructions` memakai `since` dan ETag seperti `/api/points`.

Kalau DNS `vsi.esdm.go.id` gagal, alamatnya dicari lewat `https://8.8.8.8/resolve` (`src/magma/dns-fallback.ts`).

`POST /api/points` khusus operator. Petugas hanya bisa mengusulkan perubahan (`/api/points/proposals`) dan mengubah angka posko.
