import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('evacuation_location')
export class EvacuationLocation {
  @PrimaryColumn({ length: 80 }) id: string;
  @Column({ length: 60 }) name: string;
  @Column('int') krb: number;
  @Column('int') estimatedTotal: number;
}

/** Log yang hanya bertambah: koreksi dicatat sebagai entri baru dengan delta negatif. */
@Entity('evacuation_entry')
export class EvacuationEntry {
  @PrimaryColumn({ length: 80 }) id: string;
  @Column({ length: 80 }) locationId: string;
  @Column('int') delta: number;
  @Column({ type: 'varchar', length: 20, nullable: true }) kind: 'tambahan-warga' | null;
  @Column({ length: 120 }) officer: string;
  @Column({ length: 40 }) createdAt: string;
}
