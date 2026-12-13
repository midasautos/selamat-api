import { Column, Entity, PrimaryColumn } from 'typeorm';

export const FACILITY_STATUS = ['belum-dicek', 'sedang-dievakuasi', 'sudah-kosong', 'butuh-bantuan'] as const;
export type FacilityStatus = (typeof FACILITY_STATUS)[number];

@Entity('facility')
export class Facility {
  @PrimaryColumn({ length: 80 }) id: string;
  @Column({ length: 120 }) name: string;
  @Column({ length: 20 }) type: string;
  @Column({ type: 'varchar', length: 20 }) status: FacilityStatus;
  @Column('double') lat: number;
  @Column('double') lng: number;
  @Column({ type: 'varchar', length: 40, nullable: true }) updatedAt: string | null;
  @Column({ type: 'varchar', length: 120, nullable: true }) updatedBy: string | null;
}
