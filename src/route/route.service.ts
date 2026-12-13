import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { distanceKm, LatLng } from '../common/geo';
import { PoskoService } from '../posko/posko.service';
import { RouteQueryDto } from './dto/route-query.dto';
import { RoadGraph } from './road-graph';

@Injectable()
export class RouteService {
  private readonly graph: RoadGraph;

  constructor(private readonly poskoService: PoskoService) {
    const read = (file: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', file), 'utf8'));
    let krb = { step: 0.0025, levels: {} };
    try {
      krb = read('krb.json');
    } catch {
      new Logger(RouteService.name).warn('data/krb.json belum ada: rute belum bisa menghindari KRB');
    }
    this.graph = new RoadGraph(read('roads.json'), krb);
  }

  /** Tanpa `to`, tujuan dipilih otomatis: posko aman yang rutenya paling baik. */
  async getRoute({ from, to }: RouteQueryDto) {
    const origin = parse(from);
    const start = this.snap(origin, 'Lokasi asal');
    const targets = new Map<number, { id: string; nama: string } | null>();
    if (to) {
      targets.set(this.snap(parse(to), 'Tujuan'), null);
    } else {
      for (const p of await this.poskoService.findAll()) {
        const node = p.di_luar_krb === true ? this.graph.snap(p, 1) : null; // posko harus dekat jalan
        if (node !== null) targets.set(node, { id: p.id, nama: p.nama });
      }
      if (!targets.size) throw new NotFoundException('Belum ada posko aman di area peta');
    }

    const found = this.graph.route(start, new Set(targets.keys()));
    if (!found) throw new NotFoundException('Tidak ada jalan yang menghubungkan asal dan tujuan');
    const { end, ...route } = found;
    // Jarak garis lurus dari lokasi asal ke awal rute (tidak termasuk di distance_km).
    const [lng, lat] = route.geometry.coordinates[0];
    const to_road_km = Math.round(distanceKm(origin, { lat, lng }) * 10) / 10;
    return { source: 'osm', ...route, to_road_km, posko: targets.get(end) };
  }

  private snap(at: LatLng, label: string): number {
    const node = this.graph.snap(at);
    if (node === null) throw new NotFoundException(`${label} di luar area peta Semeru`);
    return node;
  }
}

function parse(value: string): LatLng {
  const [lat, lng] = value.split(',').map(Number);
  return { lat, lng };
}
