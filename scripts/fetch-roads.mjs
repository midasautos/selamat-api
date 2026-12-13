// Unduh jalan sekitar Semeru dari OpenStreetMap (ODbL) ke data/roads.json.
import { writeFileSync } from 'node:fs';

const BBOX = '-8.25,112.85,-8.05,113.10';
const SPEED = { // km/jam, perkiraan jalan desa
  motorway: 60, trunk: 50, primary: 45, secondary: 40, tertiary: 35,
  unclassified: 30, residential: 25, living_street: 15, service: 15, road: 20, track: 10,
};
const query = `[out:json][timeout:120];way["highway"~"^(${Object.keys(SPEED).join('|')})(_link)?$"]["access"!~"^(no|private)$"](${BBOX});(._;>;);out body qt;`;
const r = await fetch('https://overpass-api.de/api/interpreter', {
  method: 'POST',
  headers: { 'user-agent': 'semeru-evac-demo/1.0' },
  body: new URLSearchParams({ data: query }),
});
if (!r.ok) throw new Error(`Overpass ${r.status}`);
const { elements } = await r.json();

const index = new Map();
const nodes = [];
const coord = new Map(elements.filter((e) => e.type === 'node').map((e) => [e.id, [e.lat, e.lon]]));
const id = (osm) => {
  if (!index.has(osm)) index.set(osm, nodes.push(coord.get(osm)) - 1);
  return index.get(osm);
};
const edges = []; // [dari, ke, km/jam, satuArah]
for (const way of elements.filter((e) => e.type === 'way')) {
  const t = way.tags;
  const speed = SPEED[t.highway.replace('_link', '')];
  const oneway = t.oneway === 'yes' || t.oneway === '-1' || t.junction === 'roundabout' ? 1 : 0;
  const refs = t.oneway === '-1' ? [...way.nodes].reverse() : way.nodes;
  for (let i = 1; i < refs.length; i++) edges.push([id(refs[i - 1]), id(refs[i]), speed, oneway]);
}
writeFileSync('data/roads.json', JSON.stringify({ nodes, edges }));
console.log(`${nodes.length} titik, ${edges.length} ruas`);
