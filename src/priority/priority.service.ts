import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { MagmaService } from '../magma/magma.service';

@Injectable()
export class PriorityService {
  private readonly logger = new Logger(PriorityService.name);
  private data: any = { volcano: {}, dusun: [], posko: [], bottleneck: [] };

  constructor(private readonly magma: MagmaService) {
    try {
      const file = path.join(process.cwd(), 'data', 'semeru.json');
      this.data = JSON.parse(fs.readFileSync(file, 'utf8'));
      this.logger.log(
        `Data Semeru: ${this.data.dusun.length} dusun, ${this.data.posko.length} posko`,
      );
    } catch (e) {
      this.logger.warn('data/semeru.json tidak ditemukan: ' + (e as Error).message);
    }
  }

  private haversine(a: any, b: any): number {
    const R = 6371;
    const dLat = ((b.lat - a.lat) * Math.PI) / 180;
    const dLng = ((b.lng - a.lng) * Math.PI) / 180;
    const s =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((a.lat * Math.PI) / 180) *
        Math.cos((b.lat * Math.PI) / 180) *
        Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(s));
  }

  private nearestPosko(d: any) {
    let best: { posko: any; dist: number } | null = null;
    for (const p of this.data.posko) {
      const dist = this.haversine(d, p);
      if (!best || dist < best.dist) best = { posko: p, dist };
    }
    return best;
  }

  getDusun() {
    return this.data.dusun;
  }

  getPosko() {
    return this.data.posko;
  }

  getBottleneck() {
    return this.data.bottleneck;
  }

  computePriority() {
    const dusun = this.data.dusun || [];
    if (!dusun.length) return [];

    const maxKk = Math.max(...dusun.map((d: any) => d.kk || 1));
    const dists = dusun.map((d: any) => this.nearestPosko(d)?.dist || 0);
    const maxDist = Math.max(...dists, 1);

    return dusun
      .map((d: any, i: number) => {
        const exposure = Math.min(1, (d.krb || 1) / 3);
        const vulnRaw =
          ((d.lansia || 0) * 2 +
            (d.disabilitas || 0) * 3 +
            (d.ibu_hamil || 0) * 2 +
            (d.balita || 0) * 1.5) /
          Math.max(1, d.kk);
        const vuln = Math.min(1, vulnRaw / 0.5);
        const burden = (d.kk || 0) / maxKk;
        const access = 1 - Math.min(1, dists[i] / maxDist);
        const score =
          0.4 * exposure + 0.3 * vuln + 0.2 * burden + 0.1 * access;
        const level = score >= 0.66 ? 'merah' : score >= 0.4 ? 'kuning' : 'hijau';
        const np = this.nearestPosko(d);
        return {
          ...d,
          skor: Math.round(score * 100),
          level,
          posko_terdekat: np ? np.posko.nama : null,
          jarak_posko_km: np ? Math.round(np.dist * 10) / 10 : null,
        };
      })
      .sort((a: any, b: any) => b.skor - a.skor);
  }

  async getDashboard() {
    let status: any = null;
    try {
      status = await this.magma.get('/api/v2/volcano/list/status');
    } catch (e) {
      status = { error: (e as Error).message };
    }
    return {
      volcano: this.data.volcano,
      status,
      priority: this.computePriority(),
      posko: this.data.posko,
      bottleneck: this.data.bottleneck,
      updated_at: new Date().toISOString(),
    };
  }

  async getRoute(from: string, to: string) {
    const [flat, flng] = String(from).split(',').map(Number);
    const [tlat, tlng] = String(to).split(',').map(Number);
    if ([flat, flng, tlat, tlng].some((n) => Number.isNaN(n))) {
      return { error: 'format from/to: lat,lng' };
    }

    try {
      const url =
        `https://router.project-osrm.org/route/v1/driving/` +
        `${flng},${flat};${tlng},${tlat}?overview=full&geometries=geojson`;
      const f = (globalThis as any).fetch;
      const r = await f(url);
      const j = await r.json();
      if (j.code === 'Ok' && j.routes?.length) {
        const rt = j.routes[0];
        return {
          source: 'osrm',
          distance_km: Math.round(rt.distance / 100) / 10,
          duration_min: Math.round(rt.duration / 60),
          geometry: rt.geometry,
        };
      }
    } catch {}

    const d =
      this.haversine({ lat: flat, lng: flng }, { lat: tlat, lng: tlng }) * 1.3;
    return {
      source: 'fallback',
      distance_km: Math.round(d * 10) / 10,
      duration_min: Math.round((d / 30) * 60),
      geometry: null,
    };
  }
}
