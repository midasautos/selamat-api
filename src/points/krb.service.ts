import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { LatLng } from '../common/geo';
import { MagmaService } from '../magma/magma.service';

@Injectable()
export class KrbService {
  constructor(private readonly magma: MagmaService) {}

  /** Level KRB dari grid lokal (hanya sel yang dilewati jalan). */
  fromGrid({ lat, lng }: LatLng): number | null {
    try {
      const grid = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'krb.json'), 'utf8'));
      return grid.levels[`${Math.floor(lat / grid.step)},${Math.floor(lng / grid.step)}`] || null;
    } catch {
      return null;
    }
  }

  /** Data resmi MAGMA; kalau tidak bisa dihubungi, pakai grid. */
  async zone(at: LatLng): Promise<number | null> {
    let timer: NodeJS.Timeout | undefined;
    try {
      const r: any = await Promise.race([
        this.magma.get(`/api/public/geohazard/my-location?lat=${at.lat}&lng=${at.lng}`),
        new Promise((_, reject) => (timer = setTimeout(() => reject(new Error('timeout')), 4000))),
      ]);
      if (r?.success) return r.data.volcano?.indga ?? null;
    } catch {
    } finally {
      clearTimeout(timer);
    }
    return this.fromGrid(at);
  }
}
