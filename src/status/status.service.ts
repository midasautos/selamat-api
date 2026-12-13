import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { Repository } from 'typeorm';
import { now, SUMMIT } from '../common/area';
import { distanceKm } from '../common/geo';
import { EruptionService } from '../eruption/eruption.service';
import { MagmaService } from '../magma/magma.service';
import { Point } from '../points/entities/point.entity';

const LEVELS = ['', 'Normal', 'Waspada', 'Siaga', 'Awas'];
// shortcut: kecepatan lahar tetap dan jarak garis lurus; ganti dengan pemodelan PVMBG sebelum dipakai sungguhan.
const LAHAR_KMH = { fast: 60, slow: 20 };

@Injectable()
export class StatusService {
  constructor(
    private readonly magma: MagmaService,
    private readonly eruption: EruptionService,
    @InjectRepository(Point) private readonly points: Repository<Point>,
  ) {}

  /** Status resmi Semeru dari laporan aktivitas MAGMA. Data terakhir disimpan untuk saat MAGMA mati. */
  async volcanoStatus() {
    const file = path.join(process.cwd(), 'data', 'status-cache.json');
    let timer: NodeJS.Timeout | undefined;
    try {
      const r: any = await Promise.race([
        this.magma.get('/api/v2/volcano/var/SMR'),
        new Promise((_, reject) => (timer = setTimeout(() => reject(new Error('timeout')), 5000))),
      ]);
      const report: any = [].concat(r.data)[0];
      const level = Number(report.gunung_api.status);
      if (!LEVELS[level]) throw new Error('level tidak dikenal');
      const status = {
        level,
        name: LEVELS[level],
        recommendation: String(report.laporan_terakhir?.rekomendasi ?? '').trim(),
        updatedAt: now(), // waktu terakhir berhasil dicek ke MAGMA
        source: 'MAGMA Indonesia',
      };
      try {
        fs.writeFileSync(file, JSON.stringify(status));
      } catch {}
      return status;
    } catch {
      // updatedAt lama membuat frontend menandainya kedaluwarsa.
      try {
        return JSON.parse(fs.readFileSync(file, 'utf8'));
      } catch {
        throw new ServiceUnavailableException('Status MAGMA belum bisa diambil');
      }
    } finally {
      clearTimeout(timer);
    }
  }

  /** null = tidak ada erupsi aktif yang dinyatakan operator, atau desa tidak dikenal. */
  async impactEstimate(areaId: string) {
    const eruption = await this.eruption.active();
    const area = eruption && areaId ? await this.points.findOneBy({ id: areaId, type: 'desa', status: 'aktif' }) : null;
    if (!eruption || !area || area.lat === null || area.lng === null) return null;
    const km = distanceKm(SUMMIT, { lat: area.lat, lng: area.lng });
    return {
      minMinutes: Math.floor((km / LAHAR_KMH.fast) * 60),
      maxMinutes: Math.ceil((km / LAHAR_KMH.slow) * 60),
      scope: 'lava-lahar',
      computedAt: eruption.started_at, // frontend menghitung mundur dari sini
    };
  }
}
