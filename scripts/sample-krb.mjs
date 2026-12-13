// Cek level KRB di sepanjang jalan lewat MAGMA geohazard/my-location, 1 request per 3 detik.
// Tahap 1: satu titik per blok 2x2 sel. Tahap 2: semua sel di blok yang ada di batas zona.
// Bisa dihentikan dan dijalankan lagi; titik yang sudah dicek tidak diulang.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const STEP = 0.0025; // derajat, sekitar 275 m
const OUT = 'data/krb.json';
const { nodes, edges } = JSON.parse(readFileSync('data/roads.json', 'utf8'));
const sampled = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')).sampled : {};

const blocks = new Map(); // blok -> Set sel yang dilalui jalan
for (const [a, b] of edges) {
  const i = Math.floor((nodes[a][0] + nodes[b][0]) / 2 / STEP);
  const j = Math.floor((nodes[a][1] + nodes[b][1]) / 2 / STEP);
  const block = `${i >> 1},${j >> 1}`;
  if (!blocks.has(block)) blocks.set(block, new Set());
  blocks.get(block).add(`${i},${j}`);
}
const distance = (block) => { // dari tengah desa demo
  const [i, j] = block.split(',').map((n) => (Number(n) * 2 + 1) * STEP);
  return Math.hypot(i + 8.16, j - 112.975);
};
const order = [...blocks.keys()].sort((x, y) => distance(x) - distance(y));
const first = (block) => [...blocks.get(block)].sort()[0];

function save() {
  const levels = {};
  for (const [block, cells] of blocks) {
    for (const cell of cells) {
      const level = sampled[cell] ?? sampled[first(block)];
      if (level !== undefined) levels[cell] = level;
    }
  }
  writeFileSync(OUT, JSON.stringify({ source: 'MAGMA Indonesia (PVMBG)', step: STEP, levels, sampled }));
}

async function check(cell) {
  if (sampled[cell] !== undefined) return;
  const [lat, lng] = cell.split(',').map((n) => ((Number(n) + 0.5) * STEP).toFixed(6));
  const url = `https://vsi.esdm.go.id/data/api/public/geohazard/my-location?lat=${lat}&lng=${lng}`;
  let r;
  for (let attempt = 1; !r; attempt++) {
    // Jeda 3 detik; gangguan jaringan ditunggu (maksimal tiap 2 menit). Error HTTP tetap berhenti.
    await new Promise((done) => setTimeout(done, attempt === 1 ? 3000 : Math.min(attempt * 15_000, 120_000)));
    try {
      r = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    } catch (e) {
      console.log(`jaringan gagal (${e.cause?.code || e.name}), coba lagi`);
    }
  }
  if (!r.ok) throw new Error(`MAGMA ${r.status}, berhenti`);
  const { success, data } = await r.json();
  if (!success) throw new Error('MAGMA menolak, berhenti');
  // advisory (pemodelan lahar) bukan KRB resmi, tapi tetap dihindari seperti KRB 1.
  sampled[cell] = data.volcano?.indga || (data.volcano_advisory ? 1 : 0);
  if (Object.keys(sampled).length % 20 === 0) save();
}

try {
  console.log(`tahap 1: ${order.length} titik`);
  for (const [n, block] of order.entries()) {
    await check(first(block));
    if (n % 100 === 99) console.log(`tahap 1: ${n + 1}/${order.length}`);
  }
  const edge = order.filter((block) => {
    const [i, j] = block.split(',').map(Number);
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([di, dj]) => {
      const other = `${i + di},${j + dj}`;
      return blocks.has(other) && sampled[first(other)] !== sampled[first(block)];
    });
  });
  const rest = edge.flatMap((block) => [...blocks.get(block)]);
  console.log(`tahap 2: ${rest.length} titik di batas zona`);
  for (const [n, cell] of rest.entries()) {
    await check(cell);
    if (n % 100 === 99) console.log(`tahap 2: ${n + 1}/${rest.length}`);
  }
  console.log('selesai');
} finally {
  save();
}
