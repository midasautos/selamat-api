// Sama dengan data contoh frontend (lib/data/desa.ts dan mock). BUKAN data resmi.
const posko = (id: string, name: string, lat: number, lng: number) => ({ id, type: 'posko' as const, name, lat, lng, occupancy: 0 });
const desa = (n: number, lat: number, lng: number) => ({ id: `desa-${n}`, type: 'desa' as const, name: `[Contoh] [Nama Desa ${n}]`, lat, lng });

export const SEED_POINTS = [
  posko('pos-a', '[Contoh] [Nama Posko A]', -8.222, 112.938),
  posko('pos-b', '[Contoh] [Nama Posko B]', -8.183, 113.055),
  posko('pos-c', '[Contoh] [Nama Posko C]', -8.231, 113.112),
  desa(1, -8.205, 112.935),
  desa(2, -8.225, 112.95),
  desa(3, -8.19, 113.03),
  desa(4, -8.21, 113.045),
  desa(5, -8.22, 113.1),
  desa(6, -8.245, 113.115),
];
