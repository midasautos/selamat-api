import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { Repository } from 'typeorm';
import { distanceKm, LatLng } from '../common/geo';
import { Point } from '../points/entities/point.entity';
import { expired } from '../points/point.rules';
import { RouteQueryDto } from './dto/route-query.dto';
import { Edge, RoadGraph } from './road-graph';

@Injectable()
export class RouteService {
  private readonly graph: RoadGraph;

  constructor(
    @InjectRepository(Point) private readonly points: Repository<Point>,
  ) {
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
    const active = (await this.points.findBy({ status: 'aktif' })).filter((p) => p.lat !== null && !p.proposal && !expired(p));
    // Hambatan yang sudah diverifikasi operator menutup jalan.
    const blocked = this.graph.blockedEdges(
      active.filter((p) => p.type === 'hambatan').map((p) => ({ lat: p.lat!, lng: p.lng!, radiusKm: (p.radiusM ?? 0) / 1000 })),
    );
    const origin = parse(from);
    const start = this.snap(origin, 'Lokasi asal', blocked);
    const targets = new Map<number, { id: string; nama: string } | null>();
    if (to) {
      targets.set(this.snap(parse(to), 'Tujuan', blocked), null);
    } else {
      // shortcut: zona yang tidak diketahui dianggap di luar KRB; periksa ulang sebelum dipakai sungguhan.
      for (const p of active.filter((x) => x.type === 'posko' && !x.zonaKRB)) {
        const node = this.graph.snap({ lat: p.lat!, lng: p.lng! }, 1, blocked); // posko harus dekat jalan
        if (node !== null) targets.set(node, { id: p.id, nama: p.name });
      }
      if (!targets.size) throw new NotFoundException('Belum ada posko aman di area peta');
    }

    const found = this.graph.route(start, new Set(targets.keys()), blocked);
    if (!found) throw new NotFoundException('Tidak ada jalan yang menghubungkan asal dan tujuan');
    const { end, ...route } = found;
    // Jarak garis lurus dari lokasi asal ke awal rute (tidak termasuk di distance_km).
    const [lng, lat] = route.geometry.coordinates[0];
    const to_road_km = Math.round(distanceKm(origin, { lat, lng }) * 10) / 10;
    return { source: 'osm', ...route, to_road_km, shelter: targets.get(end) };
  }

  private snap(at: LatLng, label: string, blocked: Set<Edge>): number {
    const node = this.graph.snap(at, undefined, blocked);
    if (node === null) throw new NotFoundException(`${label} di luar area peta atau semua jalan di dekatnya terhalang`);
    return node;
  }
}

function parse(value: string): LatLng {
  const [lat, lng] = value.split(',').map(Number);
  return { lat, lng };
}
