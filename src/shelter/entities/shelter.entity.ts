import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('posko')
export class Shelter {
  @PrimaryColumn({ length: 40 }) id: string;
  @Column({ length: 120 }) nama: string;
  @Column('double') lat: number;
  @Column('double') lng: number;
  @Column('int', { default: 0 }) kapasitas: number;
  /** null = belum bisa dicek ke MAGMA; tidak direkomendasikan sampai jelas. */
  @Column('boolean', { nullable: true }) di_luar_krb: boolean | null;
}
