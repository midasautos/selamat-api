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
  process.chdir(dir); // tanpa .env dan token asli
  process.env.OFFICER_KEY = 'rahasia';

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
  const call = async (method: string, url: string, body?: object, key = 'rahasia') => {
    const r = await http(base + url, {
      method,
      headers: { 'content-type': 'application/json', 'x-officer-key': key },
      body: body && JSON.stringify(body),
    });
    return { status: r.status, body: await r.json() };
  };

  let app = await start();
  assert.strictEqual((await call('GET', '/api/posko')).body.length, 4);

  const pos = { nama: 'Pos 1', lat: -8.2, lng: 113 };
  assert.strictEqual((await call('POST', '/api/posko', pos, 'salah')).status, 401);
  assert.strictEqual((await call('POST', '/api/posko', { nama: '', lat: 999 })).status, 400);
  const safe = (await call('POST', '/api/posko', pos)).body;
  assert.strictEqual(safe.di_luar_krb, true);
  const danger = (await call('POST', '/api/posko', { ...pos, lat: -8.1 })).body;
  assert.strictEqual(danger.di_luar_krb, false);

  const priority = (await call('GET', '/api/priority')).body;
  assert.strictEqual(priority.length, 6);
  assert.ok(priority.every((p: any) => p.posko_terdekat !== 'Balai Desa Sumberwuluh'));

  assert.strictEqual((await call('POST', '/api/confirm', { dusun: 'X' })).status, 400);
  assert.strictEqual((await call('POST', '/api/confirm', { dusun: 'X', status: 'ok' })).body.id, 1);
  assert.strictEqual((await call('GET', '/api/route?from=a&to=b')).status, 400);
  assert.strictEqual((await call('GET', '/api/geohazard')).status, 400);
  assert.strictEqual((await call('DELETE', `/api/posko/${danger.id}`)).status, 200);
  assert.strictEqual((await call('DELETE', '/api/posko/tidak-ada')).status, 404);

  await app.close();
  app = await start(); // data harus tetap ada setelah restart
  assert.strictEqual((await call('GET', '/api/posko')).body.length, 5);
  assert.strictEqual((await call('GET', '/api/confirm')).body.length, 1);
  await app.close();
  console.log('OK');
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
