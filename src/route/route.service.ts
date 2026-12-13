import { Injectable } from '@nestjs/common';
import { distanceKm } from '../common/geo';
import { RouteQueryDto } from './dto/route-query.dto';

@Injectable()
export class RouteService {
  async getRoute({ from, to }: RouteQueryDto) {
    const [flat, flng] = from.split(',').map(Number);
    const [tlat, tlng] = to.split(',').map(Number);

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

    const d = distanceKm({ lat: flat, lng: flng }, { lat: tlat, lng: tlng }) * 1.3;
    return {
      source: 'fallback',
      distance_km: Math.round(d * 10) / 10,
      duration_min: Math.round((d / 30) * 60),
      geometry: null,
    };
  }
}
