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

interface Edge {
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
      this.adj[a].push({ to: b, km, hours, cost, level });
      if (!oneway) this.adj[b].push({ to: a, km, hours, cost, level });
      parent[root(a)] = root(b);
    }

    const size = new Map<number, number>();
    this.points.forEach((_, i) => size.set(root(i), (size.get(root(i)) || 0) + 1));
    const biggest = [...size].sort((x, y) => y[1] - x[1])[0]?.[0];
    this.main = this.points.map((_, i) => i).filter((i) => root(i) === biggest);
  }

  /** Titik jalan terdekat, atau null kalau lokasinya di luar cakupan peta. */
  snap(at: LatLng, maxKm = MAX_SNAP_KM): number | null {
    let best: number | null = null;
    let bestKm = maxKm;
    for (const i of this.main) {
      const km = distanceKm(at, this.points[i]);
      if (km <= bestKm) [best, bestKm] = [i, km];
    }
    return best;
  }

  /** Dijkstra ke target yang paling murah (cepat dan aman). */
  route(start: number, targets: Set<number>) {
    const cost = new Map<number, number>([[start, 0]]);
    const prev = new Map<number, { from: number; edge: Edge }>();
    const heap: [number, number][] = [[0, start]];

    while (heap.length) {
      const [c, node] = pop(heap);
      if (c > cost.get(node)!) continue;
      if (targets.has(node)) return this.describe(start, node, prev);
      for (const edge of this.adj[node]) {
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
