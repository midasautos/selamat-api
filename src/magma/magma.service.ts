import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { dnsFallback } from './dns-fallback';

@Injectable()
export class MagmaService {
  private readonly logger = new Logger(MagmaService.name);
  private readonly base: string;
  private readonly appId: string;
  private readonly secret: string;

  private token: string | null = null;
  private tokenExp = 0;
  private loginPromise: Promise<string> | null = null;
  private lastLogin = 0;

  private readonly cache = new Map<string, { t: number; data: Promise<any> }>();
  private readonly ttl = 60_000;

  constructor(private readonly config: ConfigService) {
    this.base = this.config.get<string>('MAGMA_BASE_URL') || 'https://vsi.esdm.go.id/data';
    this.appId = this.config.get<string>('MAGMA_APP_ID') || '';
    this.secret = this.config.get<string>('MAGMA_SECRET_KEY') || '';

    if (!this.appId || !this.secret) {
      this.logger.error('MAGMA_APP_ID / MAGMA_SECRET_KEY belum diisi di .env');
    }
    this.loadToken();
    dnsFallback(this.base);
  }

  private loadToken() {
    try {
      this.lastLogin = Number(fs.readFileSync('.login_at', 'utf8')) || 0;
    } catch {}

    // Cari token di folder ini, lalu di folder Express (biar tidak login ulang)
    const candidates = [
      { token: '.token', exp: '.token_exp' },
      {
        token: path.join('..', 'magma-backend', '.token'),
        exp: path.join('..', 'magma-backend', '.token_exp'),
      },
    ];

    for (const c of candidates) {
      try {
        const t = fs.readFileSync(c.token, 'utf8').trim();
        const e = Number(fs.readFileSync(c.exp, 'utf8').trim());
        if (t && e && Date.now() < e) {
          this.token = t;
          this.tokenExp = e;
          this.logger.log(`Token MAGMA dipakai dari ${c.token}`);
          return;
        }
      } catch {}
    }
  }

  private saveToken(token: string, exp: number) {
    this.token = token;
    this.tokenExp = exp;
    try {
      fs.writeFileSync('.token', token);
      fs.writeFileSync('.token_exp', String(exp));
    } catch {}
  }

  async getToken(): Promise<string> {
    if (this.token && Date.now() < this.tokenExp) return this.token;
    if (this.loginPromise) return this.loginPromise;

    // Batas MAGMA: login 1x/jam. Dicatat sebelum request, jadi login gagal dan restart ikut terhitung.
    const wait = this.lastLogin + 3_600_000 - Date.now();
    if (wait > 0) {
      throw new Error(`Login MAGMA dibatasi 1x/jam, coba lagi ${Math.ceil(wait / 60_000)} menit lagi`);
    }
    this.lastLogin = Date.now();
    try {
      fs.writeFileSync('.login_at', String(this.lastLogin));
    } catch {}

    this.loginPromise = (async () => {
      const url =
        `${this.base}/api/login/stakeholder` +
        `?app_id=${encodeURIComponent(this.appId)}&secret_key=${encodeURIComponent(this.secret)}`;

      const f = (globalThis as any).fetch;
      const r = await f(url, { method: 'POST' });
      if (!r.ok) {
        const body = await r.text().catch(() => '');
        throw new Error(`Login gagal: ${r.status} ${body.slice(0, 200)}`);
      }

      const j = await r.json();
      if (!j.token) throw new Error('Token tidak ada di response login');

      // Token berlaku sampai akhir hari `expired_at` (00:00 UTC hari berikutnya).
      const day = Date.parse(String(j.expired_at).slice(0, 10));
      const exp = day ? day + 86_400_000 - 60_000 : Date.now() + 61 * 60 * 1000;

      this.saveToken(j.token, exp);
      return j.token as string;
    })().finally(() => (this.loginPromise = null));

    return this.loginPromise;
  }

  get(path: string): Promise<any> {
    const hit = this.cache.get(path);
    if (hit && Date.now() - hit.t < this.ttl) return hit.data;

    // Promise yang di-cache: request bersamaan cukup satu kali ke MAGMA.
    const entry = { t: Date.now(), data: this.request(path) };
    this.cache.set(path, entry);
    // Gagal ditahan 3 detik saja (batas polling), lalu boleh dicoba lagi.
    entry.data.catch(() => (entry.t = Date.now() - this.ttl + 3_000));
    return entry.data;
  }

  private async request(path: string): Promise<any> {
    // Endpoint /api/public/ tidak butuh token, jadi tetap jalan walau login sedang diblokir.
    const headers: Record<string, string> = path.startsWith('/api/public/')
      ? {}
      : { Authorization: `Bearer ${await this.getToken()}` };
    const f = (globalThis as any).fetch;
    const r = await f(this.base + path, { headers });
    if (!r.ok) {
      if (r.status === 401) this.tokenExp = 0;
      const body = await r.text().catch(() => '');
      throw new Error(`MAGMA error ${r.status}: ${body.slice(0, 200)}`);
    }
    return r.json();
  }
}
