// Cek batas MAGMA: npx ts-node test/magma.check.ts (fetch dipalsukan, tanpa jaringan)
import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { MagmaService } from '../src/magma/magma.service';

async function main() {
  process.chdir(fs.mkdtempSync(path.join(os.tmpdir(), 'magma-'))); // jangan sentuh .token asli
  const config: any = { get: () => 'x' };
  let logins = 0;
  let calls = 0;
  let loginOk = false;
  (globalThis as any).fetch = async (url: string) => {
    if (url.includes('/login/')) {
      logins++;
      return { ok: loginOk, status: 403, text: async () => '', json: async () => ({ token: 't', expired_at: '2099-01-01' }) };
    }
    calls++;
    return { ok: true, json: async () => ({}) };
  };

  const a = new MagmaService(config);
  await assert.rejects(a.get('/api/v2/a'));
  await assert.rejects(a.get('/api/v2/b'), /1x\/jam/);
  await assert.rejects(new MagmaService(config).get('/api/v2/a'), /1x\/jam/); // restart
  assert.strictEqual(logins, 1);

  await a.get('/api/public/x'); // publik: tanpa login
  assert.strictEqual(logins, 1);

  fs.unlinkSync('.login_at');
  loginOk = true;
  calls = 0;
  const b = new MagmaService(config);
  await Promise.all([b.get('/api/v2/a'), b.get('/api/v2/a')]);
  await b.get('/api/v2/a');
  assert.deepStrictEqual([logins, calls], [2, 1]);
  await new MagmaService(config).get('/api/v2/a'); // token dari file
  assert.strictEqual(logins, 2);
  console.log('OK');
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
