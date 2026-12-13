import { distanceKm, LatLng } from '../common/geo';

export interface Roads {
  nodes: [number, number][];
  edges: [from: number, to: number, speed: number, oneway: number][];
}

export interface Krb {
  step: number;
  levels: Record<string, number>;
}

/** Pengali waktu tempuh per level KRB 0-3: makin bahaya makin dihindari, tapi tidak diblokir. */
const PENALTY = [1, 3, 10, 30];
/** Sel yang belum dicek diperlakukan seperti KRB 1, bukan dianggap aman. */
const UNKNOWN_PENALTY = PENALTY[1];
const MAX_SNAP_KM = 3;
/** Ruas sedekat ini dari titik halangan ikut ditutup. */
const BLOCK_KM = 0.03;
const MAX_SKIP_KM = 0.1;

export interface Edge {
  to: number;
  km: number;
  hours: number;
  cost: number;
  level: number | undefined;
}

export class RoadGraph {
  private readonly points: LatLng[];
  private readonly adj: Edge[][];
  private readonly main: number[]; // titik di jaringan jalan terbesar
  private readonly segments: { a: LatLng; b: LatLng; edges: Edge[] }[] = [];

  constructor(roads: Roads, krb: Krb) {
    this.points = roads.nodes.map(([lat, lng]) => ({ lat, lng }));
    this.adj = this.points.map(() => []);
    const parent = this.points.map((_, i) => i);
    const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i])));

    for (const [a, b, speed, oneway] of roads.edges) {
      const p = this.points[a];
      const q = this.points[b];
      const km = distanceKm(p, q);
      const level =
        krb.levels[`${Math.floor((p.lat + q.lat) / 2 / krb.step)},${Math.floor((p.lng + q.lng) / 2 / krb.step)}`];
      const hours = km / speed;
      const cost = hours * (level === undefined ? UNKNOWN_PENALTY : PENALTY[level]);
      const edges: Edge[] = [{ to: b, km, hours, cost, level }];
      this.adj[a].push(edges[0]);
      if (!oneway) {
        edges.push({ to: a, km, hours, cost, level });
        this.adj[b].push(edges[1]);
      }
      this.segments.push({ a: p, b: q, edges });
      parent[root(a)] = root(b);
    }

    const size = new Map<number, number>();
    this.points.forEach((_, i) => size.set(root(i), (size.get(root(i)) || 0) + 1));
    const biggest = [...size].sort((x, y) => y[1] - x[1])[0]?.[0];
    this.main = this.points.map((_, i) => i).filter((i) => root(i) === biggest);
  }

  /** Titik jalan terdekat, atau null kalau lokasinya di luar cakupan peta. */
  snap(at: LatLng, maxKm = MAX_SNAP_KM, blocked = new Set<Edge>()): number | null {
    let nearest = Infinity; // titik terdekat, tertutup atau tidak
    let best: number | null = null;
    let bestKm = maxKm;
    for (const i of this.main) {
      const km = distanceKm(at, this.points[i]);
      nearest = Math.min(nearest, km);
      // Titik yang semua jalannya tertutup dilewati, supaya pelapor di lokasi halangan tetap dapat rute.
      const closed = this.adj[i].length > 0 && this.adj[i].every((e) => blocked.has(e));
      if (km <= bestKm && !closed) [best, bestKm] = [i, km];
    }
    // Jangan sampai titik pengganti melompati halangan.
    return best !== null && bestKm - nearest <= MAX_SKIP_KM ? best : null;
  }

  /** Ruas yang tertutup oleh titik-titik halangan. */
  // shortcut: memeriksa semua ruas per titik; pakai indeks spasial kalau area atau jumlah laporan membesar.
  blockedEdges(points: (LatLng & { radiusKm?: number })[]): Set<Edge> {
    const blocked = new Set<Edge>();
    for (const at of points) {
      for (const s of this.segments) {
        if (segmentKm(at, s.a, s.b) <= Math.max(BLOCK_KM, at.radiusKm ?? 0)) s.edges.forEach((e) => blocked.add(e));
      }
    }
    return blocked;
  }

  /** Dijkstra ke target yang paling murah (cepat dan aman). */
  route(start: number, targets: Set<number>, blocked = new Set<Edge>()) {
    const cost = new Map<number, number>([[start, 0]]);
    const prev = new Map<number, { from: number; edge: Edge }>();
    const heap: [number, number][] = [[0, start]];

    while (heap.length) {
      const [c, node] = pop(heap);
      if (c > cost.get(node)!) continue;
      if (targets.has(node)) return this.describe(start, node, prev);
      for (const edge of this.adj[node]) {
        if (blocked.has(edge)) continue;
        const next = c + edge.cost;
        if (next < (cost.get(edge.to) ?? Infinity)) {
          cost.set(edge.to, next);
          prev.set(edge.to, { from: node, edge });
          push(heap, [next, edge.to]);
        }
      }
    }
    return null;
  }

  private describe(start: number, end: number, prev: Map<number, { from: number; edge: Edge }>) {
    const path = [end];
    let km = 0;
    let hours = 0;
    let inside = 0;
    let unknown = 0;
    let maxLevel = 0;
    for (let node = end; node !== start; ) {
      const { from, edge } = prev.get(node)!;
      km += edge.km;
      hours += edge.hours;
      if (edge.level === undefined) unknown += edge.km;
      else if (edge.level > 0) inside += edge.km;
      maxLevel = Math.max(maxLevel, edge.level || 0);
      path.push((node = from));
    }
    const round = (n: number) => Math.round(n * 10) / 10;
    return {
      end,
      distance_km: round(km),
      duration_min: Math.round(hours * 60),
      krb: { max_level: maxLevel, inside_km: round(inside), unchecked_km: round(unknown) },
      geometry: {
        type: 'LineString',
        coordinates: path.reverse().map((i) => [this.points[i].lng, this.points[i].lat]),
      },
    };
  }
}

/** Jarak titik ke ruas garis (km); proyeksi datar cukup akurat untuk jarak sependek ini. */
function segmentKm(at: LatLng, a: LatLng, b: LatLng): number {
  const kx = 111.32 * Math.cos((at.lat * Math.PI) / 180);
  const ax = (a.lng - at.lng) * kx;
  const ay = (a.lat - at.lat) * 110.57;
  const dx = (b.lng - a.lng) * kx;
  const dy = (b.lat - a.lat) * 110.57;
  const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(ax + t * dx, ay + t * dy);
}

// Binary heap kecil; Node tidak punya priority queue bawaan.
function push(heap: [number, number][], item: [number, number]) {
  let i = heap.push(item) - 1;
  while (i > 0) {
    const up = (i - 1) >> 1;
    if (heap[up][0] <= item[0]) break;
    heap[i] = heap[up];
    i = up;
  }
  heap[i] = item;
}

function pop(heap: [number, number][]): [number, number] {
  const top = heap[0];
  const last = heap.pop()!;
  if (heap.length) {
    let i = 0;
    for (;;) {
      let child = 2 * i + 1;
      if (child >= heap.length) break;
      if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
      if (heap[child][0] >= last[0]) break;
      heap[i] = heap[child];
      i = child;
    }
    heap[i] = last;
  }
  return top;
}
