import { UnprocessableEntityException } from '@nestjs/common';
import { inArea } from '../common/area';
import { Point } from './entities/point.entity';

export type Viewer = 'warga' | 'petugas' | 'operator';

export const invalid = (message: string) => new UnprocessableEntityException(message);

export function check(p: Partial<Point>) {
  const name = p.name?.trim() ?? '';
  if (name.length < 2 || name.length > 60) throw invalid('Nama harus 2-60 karakter.');
  const placed = p.lat !== null && p.lat !== undefined && p.lng !== null && p.lng !== undefined;
  if (placed && !inArea({ lat: p.lat!, lng: p.lng! })) throw invalid('Lokasi berada di luar wilayah Semeru.');
  if (p.type === 'hambatan') {
    if (!p.hambatanKind) throw invalid('Pilih jenis hambatan.');
    if (!p.radiusM) throw invalid('Radius harus 5-5000 meter.');
  }
}

export const expired = (p: Point, at = Date.now()) => !!p.expiresAt && Date.parse(p.expiresAt) <= at;

export function isVisible(p: Point, viewer: Viewer, userId?: string): boolean {
  if (viewer === 'operator') return true;
  if (p.proposal) return false;
  if (viewer === 'warga') return p.status === 'aktif' && p.type !== 'area_kritis' && !expired(p);
  if (p.status === 'aktif') return !expired(p);
  // Petugas juga melihat titik miliknya yang masih menunggu, agar tidak terasa hilang.
  return p.status === 'menunggu' && (p.type === 'hambatan' || p.createdBy === userId);
}

/** Warga tidak menerima identitas petugas maupun catatan bebas. */
export function forViewer(p: Point, viewer: Viewer): Partial<Point> {
  if (viewer !== 'warga') return p;
  const { createdBy, updatedBy, verifiedBy, rejectReason, note, ...open } = p;
  return open;
}
