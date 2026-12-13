// Cek endpoint dari ujung ke ujung. MAGMA dipalsukan, database sementara di folder temp.
import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

async function main() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'api-'));
  fs.cpSync(path.resolve(__dirname, '../data/semeru.json'), path.join(dir, 'data/semeru.json'));
  // Peta mini: jalan pendek lewat sel KRB 3, jalan memutar lewat sel aman.
  const write = (file: string, data: object) => fs.writeFileSync(path.join(dir, 'data', file), JSON.stringify(data));
  write('roads.json', {
    nodes: [[-8.2, 112.99], [-8.2, 112.995], [-8.2, 113], [-8.205, 112.995]],
    edges: [[0, 1, 30, 0], [1, 2, 30, 0], [0, 3, 30, 0], [3, 2, 30, 0]],
  });
  const cell = (lat: number, lng: number) => `${Math.floor(lat / 0.0025)},${Math.floor(lng / 0.0025)}`;
  write('krb.json', {
    step: 0.0025,
    levels: {
      [cell(-8.2, 112.9925)]: 3, [cell(-8.2, 112.9975)]: 3,
      [cell(-8.2025, 112.9925)]: 0, [cell(-8.2025, 112.9975)]: 0,
    },
  });
  process.chdir(dir); // tanpa .env dan token asli
  process.env.OPERATOR_PASSWORD = 'password-operator';
  process.env.JWT_SECRET = 'kunci-tes';

  const http = globalThis.fetch;
  (globalThis as any).fetch = async (url: string) => ({
    ok: true,
    json: async () => ({ success: true, data: { volcano: /lat=-8\.17?&/.test(url) ? { indga: 3 } : null } }),
  });

  const { AppModule } = await import('../src/app.module');
  let base = '';
  const start = async () => {
    const app = await NestFactory.create(AppModule, { logger: false });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.listen(0);
    base = (await app.getUrl()).replace('[::1]', 'localhost');
    return app;
  };
  let token = ''; // default semua request sebagai operator
  const call = async (method: string, url: string, body?: object, auth = token) => {
    const r = await http(base + url, {
      method,
      headers: { 'content-type': 'application/json', authorization: auth && `Bearer ${auth}` },
      body: body && JSON.stringify(body),
    });
    return { status: r.status, body: await r.json() };
  };

  let app = await start();
  const login = (username: string, password: string) => call('POST', '/api/auth/login', { username, password }, '');
  assert.strictEqual((await login('operator', 'salah-password')).status, 401);
  token = (await login('operator', 'password-operator')).body.token;
  const officer = { username: 'budi', password: 'password-budi', nama: 'Budi', role: 'rescuer' };
  const created = (await call('POST', '/api/user', officer)).body;
  assert.ok(created.id && !('password_hash' in created));
  assert.strictEqual((await call('POST', '/api/user', officer)).status, 409);
  const rescuer = (await login('budi', 'password-budi')).body.token;
  assert.strictEqual((await call('GET', '/api/user', undefined, rescuer)).status, 403);
  assert.strictEqual((await call('GET', '/api/dashboard', undefined, '')).status, 401);
  assert.strictEqual((await call('GET', '/api/dashboard', undefined, 'palsu')).status, 401);
  assert.ok((await call('GET', '/api/user')).body.every((u: any) => !('password_hash' in u)));
  for (let i = 0; i < 5; i++) await login('korban', 'tebak-tebakan');
  assert.strictEqual((await login('korban', 'tebak-tebakan')).status, 429);
  assert.strictEqual((await call('GET', '/api/shelter')).body.length, 4);

  const pos = { nama: 'Pos 1', lat: -8.2, lng: 113 };
  assert.strictEqual((await call('POST', '/api/shelter', pos, '')).status, 401);
  assert.strictEqual((await call('POST', '/api/shelter', { nama: '', lat: 999 })).status, 400);
  const safe = (await call('POST', '/api/shelter', pos)).body;
  assert.strictEqual(safe.di_luar_krb, true);
  const danger = (await call('POST', '/api/shelter', { ...pos, lat: -8.1 })).body;
  assert.strictEqual(danger.di_luar_krb, false);

  const priority = (await call('GET', '/api/priority')).body;
  assert.strictEqual(priority.length, 6);
  assert.ok(priority.every((p: any) => p.posko_terdekat !== 'Balai Desa Sumberwuluh'));

  assert.strictEqual((await call('POST', '/api/confirm', { dusun: 'X' })).status, 400);
  const report = { dusun: 'Sumberwuluh', status: 'sudah evakuasi', jumlah: 7 };
  assert.strictEqual((await call('POST', '/api/confirm', report, '')).status, 401);
  assert.strictEqual((await call('POST', '/api/confirm', { ...report, dusun: 'X' }, rescuer)).status, 400);
  assert.strictEqual((await call('POST', '/api/confirm', { ...report, jumlah: -1 }, rescuer)).status, 400);
  assert.strictEqual((await call('POST', '/api/confirm', report, rescuer)).body.id, 1);
  const extra = (await call('POST', '/api/confirm', { ...report, jumlah: 3 }, rescuer)).body;
  assert.strictEqual((await call('GET', '/api/confirm/summary', undefined, rescuer)).body.total_diselamatkan, 10);
  assert.strictEqual((await call('DELETE', `/api/confirm/${extra.id}`, undefined, rescuer)).status, 403);
  assert.strictEqual((await call('DELETE', `/api/confirm/${extra.id}`)).status, 200);
  const dashboard = (await call('GET', '/api/dashboard')).body;
  assert.deepStrictEqual(dashboard.evacuation.per_pelapor, [{ pelapor: 'budi', diselamatkan: 7 }]);
  assert.strictEqual((await call('GET', '/api/route?from=a&to=b')).status, 400);
  const route = (await call('GET', '/api/route?from=-8.2,112.99&to=-8.2,113')).body;
  assert.strictEqual(route.geometry.coordinates[1][1], -8.205); // memutar, hindari KRB
  assert.strictEqual(route.krb.max_level, 0);
  const evac = (await call('GET', '/api/route?from=-8.2,112.99')).body;
  assert.strictEqual(evac.shelter.nama, 'Pos 1');
  assert.strictEqual((await call('GET', '/api/route?from=-7,110')).status, 404);
  assert.strictEqual((await call('GET', '/api/geohazard')).status, 400);
  assert.strictEqual((await call('DELETE', `/api/shelter/${danger.id}`)).status, 200);
  assert.strictEqual((await call('DELETE', '/api/shelter/tidak-ada')).status, 404);

  // Halangan di jalan memutar: rute pindah lewat KRB; dua-duanya terhalang: tidak ada rute.
  const from = '-8.2,112.99';
  const to = '-8.2,113';
  assert.strictEqual((await call('POST', '/api/roadblock', { lat: -8.3, lng: 113 })).status, 400);
  const first = (await call('POST', '/api/roadblock', { lat: -8.2025, lng: 112.9925, from, to }, '')).body;
  assert.strictEqual(first.route.krb.max_level, 3);
  const second = (await call('POST', '/api/roadblock', { lat: -8.2, lng: 112.9925, from, to })).body;
  assert.strictEqual(second.route, null);
  assert.strictEqual((await call('GET', `/api/route?from=${from}&to=${to}`)).status, 404);
  assert.strictEqual((await call('DELETE', `/api/roadblock/${second.roadblock.id}`, undefined, '')).status, 401);
  assert.strictEqual((await call('DELETE', `/api/roadblock/${second.roadblock.id}`)).status, 200);

  await app.close();
  app = await start(); // data harus tetap ada setelah restart
  assert.strictEqual((await call('GET', '/api/roadblock')).body.length, 1);
  assert.strictEqual((await call('GET', `/api/route?from=${from}&to=${to}`)).body.krb.max_level, 3);
  assert.strictEqual((await call('GET', '/api/shelter')).body.length, 5);
  assert.strictEqual((await call('GET', '/api/confirm')).body.length, 1);
  await app.close();
  console.log('OK');
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
