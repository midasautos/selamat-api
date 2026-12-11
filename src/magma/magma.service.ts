import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class MagmaService {
  private readonly logger = new Logger(MagmaService.name);
  private readonly base: string;
  private readonly appId: string;
  private readonly secret: string;

  private token: string | null = null;
  private tokenExp = 0;
  private loginPromise: Promise<string> | null = null;

  private readonly cache = new Map<string, { t: number; data: any }>();
  private readonly ttl = 60_000;

  constructor(private readonly config: ConfigService) {
    this.base = this.config.get<string>('MAGMA_BASE_URL') || 'https://vsi.esdm.go.id/data';
    this.appId = this.config.get<string>('MAGMA_APP_ID') || '';
    this.secret = this.config.get<string>('MAGMA_SECRET_KEY') || '';

    if (!this.appId || !this.secret) {
      this.logger.error('MAGMA_APP_ID / MAGMA_SECRET_KEY belum diisi di .env');
    }
    this.loadToken();
  }

  private fetchJson(url: string, init?: any): Promise<any> {
    const f = (globalThis as any).fetch;
    return f(url, init).then((r: any) => r.json());
  }

  private loadToken() {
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

      const exp = j.expired_at
        ? new Date(String(j.expired_at).replace(' ', 'T')).getTime() - 60_000
        : Date.now() + 61 * 60 * 1000;

      this.saveToken(j.token, exp);
      return j.token as string;
    })().finally(() => (this.loginPromise = null));

    return this.loginPromise;
  }

  async get(path: string): Promise<any> {
    const hit = this.cache.get(path);
    if (hit && Date.now() - hit.t < this.ttl) return hit.data;

    const token = await this.getToken();
    const f = (globalThis as any).fetch;
    const r = await f(this.base + path, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!r.ok) {
      const body = await r.text().catch(() => '');
      throw new Error(`MAGMA error ${r.status}: ${body.slice(0, 200)}`);
    }
    const data = await r.json();
    this.cache.set(path, { t: Date.now(), data });
    return data;
  }
}
