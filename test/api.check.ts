// Cek kontrak frontend PANDU dari ujung ke ujung. MAGMA dipalsukan, database sementara di folder temp.
import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

async function main() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'api-'));
  fs.mkdirSync(path.join(dir, 'data'));
  // Peta mini: jalan pendek lewat sel KRB 3, jalan memutar lewat sel aman.
  const write = (file: string, data: object) => fs.writeFileSync(path.join(dir, 'data', file), JSON.stringify(data));
  write('roads.json', {
    nodes: [[-8.22, 112.99], [-8.22, 112.995], [-8.22, 113], [-8.225, 112.995]],
    edges: [[0, 1, 30, 0], [1, 2, 30, 0], [0, 3, 30, 0], [3, 2, 30, 0]],
  });
  const cell = (lat: number, lng: number) => `${Math.floor(lat / 0.0025)},${Math.floor(lng / 0.0025)}`;
  write('krb.json', { step: 0.0025, levels: { [cell(-8.22, 112.9925)]: 3, [cell(-8.22, 112.9975)]: 3 } });
  process.chdir(dir); // tanpa .env dan token asli
  process.env.OPERATOR_PASSWORD = 'password-operator';
  process.env.PETUGAS_PASSWORD = 'password-petugas';
  process.env.JWT_SECRET = 'kunci-tes';
  fs.writeFileSync('.token', 'token-tes');
  fs.writeFileSync('.token_exp', String(Date.now() + 3_600_000));

  const http = globalThis.fetch;
  let magmaUp = true;
  (globalThis as any).fetch = async (url: string) => {
    if (!magmaUp) throw new Error('fetch failed');
    return {
      ok: true,
      json: async () =>
        url.includes('/volcano/var/')
          ? { data: [{ gunung_api: { status: 3 }, laporan_terakhir: { rekomendasi: 'Jauhi Besuk Kobokan.' } }] }
          : { success: true, data: { volcano: null } },
    };
  };

  const { AppModule } = await import('../src/app.module');
  let base = '';
  const start = async () => {
    const app = await NestFactory.create(AppModule, { logger: false });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, errorHttpStatusCode: 422 }));
    await app.listen(0);
    base = (await app.getUrl()).replace('[::1]', 'localhost');
    return app;
  };
  const call = async (method: string, url: string, body?: object, cookie = '', headers: Record<string, string> = {}) => {
    const r = await http(base + url, {
      method,
      headers: { 'content-type': 'application/json', cookie, ...headers },
      body: body && JSON.stringify(body),
    });
    const text = await r.text();
    return { status: r.status, headers: r.headers, body: text ? JSON.parse(text) : undefined };
  };
  const login = async (username: string, password: string) => {
    const r = await call('POST', '/api/auth/login', { username, password });
    return { ...r, cookie: String(r.headers.get('set-cookie') || '').split(';')[0] };
  };

  let app = await start();

  // Sesi: cookie HttpOnly, token tidak ada di badan respons.
  assert.strictEqual((await login('operator', 'salah-password')).status, 401);
  const op = await login('Operator', 'password-operator');
  assert.ok(String(op.headers.get('set-cookie')).includes('HttpOnly'));
  assert.deepStrictEqual(Object.keys(op.body).sort(), ['displayName', 'expiresAt', 'role', 'username']);
  const operator = op.cookie;
  const petugas = (await login('petugas', 'password-petugas')).cookie;
  await call('POST', '/api/user', { username: 'budi', password: 'password-budi', nama: 'Budi', role: 'petugas' }, operator);
  const budi = (await login('budi', 'password-budi')).cookie;
  assert.strictEqual((await call('GET', '/api/posts')).status, 401);
  assert.strictEqual((await call('GET', '/api/user', undefined, petugas)).status, 403);

  // Titik: hanya operator yang menambah; salinan SMS menunggu verifikasi dan tidak tampil ke warga.
  const capturedAt = new Date().toISOString();
  const posko = (id: string) => ({ id, type: 'posko', name: 'Posko Uji', lat: -8.3, lng: 113.2, capacity: 50, occupancy: 0, capturedAt });
  const points = async (view: string, cookie = '') => (await call('GET', `/api/points?view=${view}`, undefined, cookie)).body.items;
  assert.strictEqual((await call('POST', '/api/points', posko('p0'), petugas)).status, 403);
  assert.strictEqual((await call('POST', '/api/points', { ...posko('p1'), source: 'sms' }, operator)).body.status, 'menunggu');
  assert.ok(!(await points('warga')).some((p: any) => p.id === 'p1' || p.createdBy || p.updatedBy));
  assert.strictEqual((await call('GET', '/api/points?view=operator', undefined, petugas)).status, 403);
  assert.strictEqual((await call('GET', '/api/points?view=petugas')).status, 401);
  assert.strictEqual((await call('POST', '/api/points/p1/verify', { action: 'approve', ifVersion: 1 }, petugas)).status, 403);
  assert.strictEqual((await call('POST', '/api/points', { ...posko('p9'), lat: 0 }, operator)).status, 422);

  // Versi lama ditolak; daftar yang tidak berubah dijawab 304.
  assert.strictEqual((await call('POST', '/api/points', posko('p2'), operator)).body.status, 'aktif');
  const change = { patch: { occupancy: 10 }, ifVersion: 1 };
  const updated = await call('PATCH', '/api/points/p2', change, petugas);
  assert.deepStrictEqual([updated.body.version, updated.body.name, updated.body.occupancy], [2, 'Posko Uji', 10]);
  assert.strictEqual((await call('PATCH', '/api/points/p2', change, operator)).status, 409);
  assert.strictEqual((await call('PATCH', '/api/points/p2', { patch: { name: 'Lain' }, ifVersion: 2 }, petugas)).status, 403);
  const first = await call('GET', '/api/points?view=operator', undefined, operator);
  const etag = first.headers.get('etag')!;
  assert.strictEqual((await call('GET', '/api/points?view=operator', undefined, operator, { 'if-none-match': etag })).status, 304);

  // Usulan hapus: petugas mengusulkan, operator menyetujui, titik hilang dari warga lewat removedIds.
  const since = new Date().toISOString();
  await call('POST', '/api/points/proposals', { id: 'u1', targetId: 'p2', action: 'hapus', capturedAt }, petugas);
  await call('POST', '/api/points/u1/verify', { action: 'approve', ifVersion: 1 }, operator);
  assert.ok((await call('GET', `/api/points?view=warga&since=${since}`)).body.removedIds.includes('p2'));

  // Laporan warga: idempoten, diterima setelah disetujui.
  const report = { localId: 'r1', hambatanKind: 'lahar_melintas', lat: -8.2, lng: 113, capturedAt };
  assert.strictEqual((await call('POST', '/api/reports', report)).body.state, 'terkirim');
  assert.strictEqual((await call('POST', '/api/reports', report)).body.state, 'terkirim');
  await call('POST', '/api/points/r1/verify', { action: 'approve', ifVersion: 1 }, operator);
  const [receipt] = (await call('POST', '/api/reports/status', { localIds: ['r1', 'tidak-ada'] })).body;
  assert.ok(receipt.state === 'diterima' && receipt.expiresAt);

  // Evakuasi: idempoten, koreksi negatif, nama petugas dari sesi.
  const desa = { id: 'd1', name: 'Sumberwuluh', krb: 3, estimatedTotal: 100 };
  assert.strictEqual((await call('POST', '/api/evacuation/locations', desa, petugas)).status, 201);
  await call('POST', '/api/evacuation/locations', desa, budi);
  assert.strictEqual((await call('GET', '/api/evacuation/locations', undefined, petugas)).body.length, 1);
  assert.strictEqual((await call('PATCH', '/api/evacuation/locations/d1', { estimatedTotal: 120 }, petugas)).status, 204);
  const entry = { id: 'e1', locationId: 'd1', delta: 5, createdAt: capturedAt };
  await call('POST', '/api/evacuation/entries', entry, petugas);
  await call('POST', '/api/evacuation/entries', entry, petugas);
  await call('POST', '/api/evacuation/entries', { ...entry, id: 'e2', delta: -1 }, budi);
  assert.strictEqual((await call('POST', '/api/evacuation/entries', { ...entry, id: 'e3', delta: 0 }, budi)).status, 422);
  const entries = (await call('GET', '/api/evacuation/entries', undefined, petugas)).body;
  assert.deepStrictEqual(entries.map((e: any) => [e.delta, e.officer]), [[5, 'Petugas'], [-1, 'Budi']]);

  // Pos dan fasilitas.
  const save = { name: 'Balai Desa', capacity: 80, occupancy: 0, changedAt: capturedAt };
  assert.strictEqual((await call('PUT', '/api/posts/pos-baru', save, petugas)).status, 200);
  const edited = (await call('PUT', '/api/posts/pos-baru', { occupancy: 7, changedAt: capturedAt }, budi)).body;
  assert.deepStrictEqual([edited.name, edited.capacity, edited.occupancy, edited.updatedBy], ['Balai Desa', 80, 7, 'Budi']);
  assert.ok((await call('GET', '/api/posts', undefined, petugas)).body.some((p: any) => p.id === 'pos-baru'));
  const shelters = (await call('GET', '/api/shelters')).body;
  assert.ok(shelters.length >= 3 && shelters.every((s: any) => s.lat && !s.updatedBy));
  const facility = (await call('PATCH', '/api/facilities/fas-1', { status: 'butuh-bantuan', changedAt: capturedAt }, petugas)).body;
  assert.strictEqual(facility.status, 'butuh-bantuan');
  assert.strictEqual((await call('GET', '/api/message-templates')).body.length, 4);

  // Status resmi; saat MAGMA mati pakai data terakhir.
  const status = (await call('GET', '/api/status')).body;
  assert.deepStrictEqual([status.level, status.name, status.source], [3, 'Siaga', 'MAGMA Indonesia']);

  // Estimasi hanya ada kalau operator menyatakan erupsi.
  const estimate = () => call('GET', '/api/impact-estimate?area=desa-1');
  assert.strictEqual((await estimate()).body, null);
  assert.strictEqual((await call('POST', '/api/eruption', {}, petugas)).status, 403);
  await call('POST', '/api/eruption', {}, operator);
  const active = (await estimate()).body;
  assert.ok(active.scope === 'lava-lahar' && active.minMinutes > 0 && active.maxMinutes > active.minMinutes);
  assert.strictEqual((await call('DELETE', '/api/eruption', undefined, operator)).status, 200);

  // Rute memutar menghindari KRB; hambatan terverifikasi menutup jalan.
  const route = () => call('GET', '/api/route?from=-8.22,112.99&to=-8.22,113');
  assert.strictEqual((await route()).body.krb.max_level, 0);
  const block = { id: 'h1', type: 'hambatan', name: 'Jalan putus', hambatanKind: 'jalan_putus', radiusM: 50, lat: -8.2225, lng: 112.9925, capturedAt };
  await call('POST', '/api/points', block, operator);
  assert.strictEqual((await route()).body.krb.max_level, 3);

  // Penugasan: petugas hanya melihat lokasi yang ditugaskan kepadanya.
  const event = { id: 'ev1', locationId: 'd-lapangan', delta: 5, capturedAt };
  await call('POST', '/api/points', { id: 'd-lapangan', type: 'desa', name: 'Desa Uji', lat: -8.2, lng: 113, estimatedTotal: 40, capturedAt }, operator);
  assert.strictEqual((await call('POST', '/api/evacuation/events', event, petugas)).status, 201);
  assert.strictEqual((await call('POST', '/api/evacuation/events', event, petugas)).body.delta, 5);
  assert.strictEqual((await call('POST', '/api/evacuation/events', { ...event, id: 'ev2', delta: -6 }, petugas)).status, 422);
  const items = async (url: string, cookie: string) => (await call('GET', url, undefined, cookie)).body.items;
  assert.strictEqual((await items('/api/evacuation/events', petugas)).length, 0);
  assert.strictEqual((await items('/api/evacuation/events', operator)).length, 1);
  assert.strictEqual((await call('POST', '/api/assignments', { userId: 'petugas', locationIds: ['d-lapangan'] }, petugas)).status, 403);
  const task = (await call('POST', '/api/assignments', { userId: 'petugas', locationIds: ['d-lapangan'] }, operator)).body;
  assert.strictEqual((await items('/api/evacuation/events', petugas)).length, 1);
  assert.strictEqual((await call('POST', `/api/assignments/${task.id}/ack`, { state: 'diterima' }, budi)).status, 404);
  assert.strictEqual((await call('POST', `/api/assignments/${task.id}/ack`, { state: 'diterima' }, petugas)).body.state, 'diterima');

  // Status lokasi: kiriman lama tidak menimpa, dua petugas berbeda pendapat ditandai konflik.
  const setStatus = async (status: string, at: string, cookie: string) =>
    (await call('PUT', '/api/locations/d-lapangan/status', { status, capturedAt: at }, cookie)).body;
  await setStatus('butuh_bantuan', capturedAt, petugas);
  assert.strictEqual((await setStatus('sudah_kosong', '2020-01-01T00:00:00.000Z', budi)).status, 'butuh_bantuan');
  assert.strictEqual((await setStatus('sudah_kosong', new Date().toISOString(), budi)).conflict, true);
  assert.strictEqual((await items('/api/locations/status', petugas)).length, 1);

  // Instruksi: operator melihat penerima yang paling tertinggal.
  const note = (await call('POST', '/api/instructions', { toUserIds: ['petugas', 'budi'], text: 'Merapat' }, operator)).body;
  await call('POST', `/api/instructions/${note.id}/ack`, { state: 'diterima' }, petugas);
  assert.strictEqual((await items('/api/instructions', operator))[0].state, 'terkirim');
  assert.strictEqual((await items('/api/instructions', petugas))[0].state, 'diterima');

  // Kehadiran, pengaturan, log, dan aliran pemberitahuan.
  assert.strictEqual((await call('POST', '/api/presence/heartbeat', undefined, petugas)).status, 204);
  assert.ok((await call('GET', '/api/presence', undefined, operator)).body.some((p: any) => p.userId === 'petugas' && p.online));
  const settings = { staleMinutes: 30, reportHours: 12, area: 'Gunung Semeru' };
  await call('PUT', '/api/settings', settings, operator);
  assert.deepStrictEqual((await call('GET', '/api/settings', undefined, operator)).body, settings);
  const audit = (await call('GET', '/api/audit?page=1&q=desa%20uji', undefined, operator)).body;
  assert.ok(audit.total >= 2 && typeof audit.items[0].id === 'string');
  assert.strictEqual((await call('GET', '/api/stream')).status, 401);
  const listener = new AbortController();
  const stream = await http(`${base}/api/stream`, { headers: { cookie: operator }, signal: listener.signal });
  const reader = stream.body!.getReader();
  await call('PUT', '/api/settings', settings, operator);
  let received = '';
  while (!received.includes('data: changed')) received += Buffer.from((await reader.read()).value!).toString();
  listener.abort();

  // Akun dinonaktifkan: sesi yang sedang jalan dan login baru ditolak.
  assert.strictEqual((await call('PATCH', '/api/accounts/budi', { state: 'nonaktif' }, operator)).body.state, 'nonaktif');
  assert.strictEqual((await call('GET', '/api/posts', undefined, budi)).status, 401);
  assert.strictEqual((await login('budi', 'password-budi')).status, 403);
  assert.ok((await call('GET', '/api/accounts', undefined, operator)).body.some((a: any) => a.userId === 'budi' && a.state === 'nonaktif'));

  await call('POST', '/api/auth/logout', undefined, operator);
  await app.close();
  magmaUp = false;
  app = await start(); // data harus tetap ada setelah restart, tanpa data contoh ganda
  const after = (await login('operator', 'password-operator')).cookie;
  assert.strictEqual((await points('operator', after)).filter((p: any) => p.id === 'pos-a').length, 1);
  assert.strictEqual((await call('GET', '/api/evacuation/entries', undefined, after)).body.length, 2);
  assert.strictEqual((await call('GET', '/api/status')).body.level, 3);
  await app.close();
  console.log('OK');
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
