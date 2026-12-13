import { Column, Entity, PrimaryColumn } from 'typeorm';

export const POINT_TYPES = ['posko', 'desa', 'area_kritis', 'hambatan'] as const;
export type PointType = (typeof POINT_TYPES)[number];
export type PointStatus = 'menunggu' | 'aktif' | 'ditolak' | 'arsip';
export type PointSource = 'warga' | 'petugas' | 'operator' | 'sms';
export const HAMBATAN = {
  jalan_putus: 'Jalan putus',
  jembatan_rusak: 'Jembatan rusak',
  lahar_melintas: 'Lahar melintas',
  jalan_tertutup: 'Jalan tertutup',
  lainnya: 'Lainnya',
};
export type HambatanKind = keyof typeof HAMBATAN;

export interface PointProposal {
  targetId: string;
  action: 'ubah' | 'hapus';
  changes?: object;
}

const text = (length = 120) => ({ type: 'varchar' as const, length, nullable: true });
const int = { type: 'int' as const, nullable: true };
const double = { type: 'double' as const, nullable: true };

/** Satu tabel untuk posko, desa, area kritis, hambatan, laporan warga, dan usulan. Waktu = teks ISO 8601. */
@Entity('point')
export class Point {
  @PrimaryColumn({ length: 80 }) id: string;
  @Column({ type: 'varchar', length: 20 }) type: PointType;
  @Column({ length: 120 }) name: string;
  // Kosong hanya untuk pos yang dibuat dari daftar pos (tanpa peta).
  @Column(double) lat: number | null;
  @Column(double) lng: number | null;
  @Column(int) radiusM: number | null;
  @Column(text(20)) hambatanKind: HambatanKind | null;
  @Column({ type: 'varchar', length: 10 }) status: PointStatus;
  @Column({ type: 'varchar', length: 10 }) source: PointSource;
  @Column('int') version: number;
  @Column(text(200)) note: string | null;
  @Column(int) capacity: number | null;
  @Column(int) occupancy: number | null;
  @Column(int) estimatedTotal: number | null;
  @Column(int) zonaKRB: number | null;
  @Column(text(60)) createdBy: string | null;
  @Column({ type: 'varchar', length: 30 }) createdAt: string;
  @Column(text(40)) capturedAt: string | null;
  @Column({ type: 'varchar', length: 30 }) updatedAt: string;
  @Column(text()) updatedBy: string | null;
  @Column(text()) verifiedBy: string | null;
  @Column(text(30)) verifiedAt: string | null;
  @Column(text(200)) rejectReason: string | null;
  @Column(int) reportCount: number | null;
  @Column(text(30)) expiresAt: string | null;
  @Column(text(80)) mergedInto: string | null;
  @Column({ type: 'simple-json', nullable: true }) proposal: PointProposal | null;
}
