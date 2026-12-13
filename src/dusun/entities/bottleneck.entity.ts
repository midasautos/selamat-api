import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('bottleneck')
export class Bottleneck {
  @PrimaryColumn({ length: 40 }) id: string;
  @Column({ length: 120 }) nama: string;
  @Column('double') lat: number;
  @Column('double') lng: number;
  @Column('text', { nullable: true }) catatan: string | null;
}
