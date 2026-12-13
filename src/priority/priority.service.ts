import { Injectable } from '@nestjs/common';
import { distanceKm, LatLng } from '../common/geo';
import { ConfirmService } from '../confirm/confirm.service';
import { readSeed } from '../database/seed';
import { VillageService } from '../village/village.service';
import { MagmaService } from '../magma/magma.service';
import { Shelter } from '../shelter/entities/shelter.entity';
import { ShelterService } from '../shelter/shelter.service';

@Injectable()
export class PriorityService {
  constructor(
    private readonly villageService: VillageService,
    private readonly shelterService: ShelterService,
    private readonly magma: MagmaService,
    private readonly confirmService: ConfirmService,
  ) {}

  /** Hanya posko yang sudah pasti di luar KRB. */
  private nearestSafeShelter(from: LatLng, shelters: Shelter[]) {
    let best: { shelter: Shelter; dist: number } | null = null;
    for (const p of shelters) {
      if (p.di_luar_krb !== true) continue;
      const dist = distanceKm(from, p);
      if (!best || dist < best.dist) best = { shelter: p, dist };
    }
    return best;
  }

  async computePriority() {
    const villages = await this.villageService.findVillages();
    if (!villages.length) return [];
    const shelters = await this.shelterService.findAll();

    const maxKk = Math.max(...villages.map((d) => d.kk || 1));
    const nearest = villages.map((d) => this.nearestSafeShelter(d, shelters));
    const maxDist = Math.max(...nearest.map((n) => n?.dist || 0), 1);

    return villages
      .map((d, i) => {
        const np = nearest[i];
        const exposure = Math.min(1, (d.krb || 1) / 3);
        const vulnRaw =
          (d.lansia * 2 + d.disabilitas * 3 + d.ibu_hamil * 2 + d.balita * 1.5) /
          Math.max(1, d.kk);
        const vuln = Math.min(1, vulnRaw / 0.5);
        const burden = (d.kk || 0) / maxKk;
        const access = np ? 1 - Math.min(1, np.dist / maxDist) : 0;
        const score = 0.4 * exposure + 0.3 * vuln + 0.2 * burden + 0.1 * access;
        const level = score >= 0.66 ? 'merah' : score >= 0.4 ? 'kuning' : 'hijau';
        return {
          ...d,
          skor: Math.round(score * 100),
          level,
          posko_terdekat: np ? np.shelter.nama : null,
          jarak_posko_km: np ? Math.round(np.dist * 10) / 10 : null,
        };
      })
      .sort((a, b) => b.skor - a.skor);
  }

  async getDashboard() {
    let status: any = null;
    try {
      status = await this.magma.get('/api/v2/volcano/list/status');
    } catch (e) {
      status = { error: (e as Error).message };
    }
    return {
      volcano: readSeed().volcano,
      status,
      priority: await this.computePriority(),
      posko: await this.shelterService.findAll(),
      bottleneck: await this.villageService.findBottlenecks(),
      evacuation: await this.confirmService.summary(),
      updated_at: new Date().toISOString(),
    };
  }
}
