import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

/** Titik jalan terhalang; berlaku untuk semua rute sampai dihapus petugas. */
@Entity('roadblock')
export class Roadblock {
  @PrimaryGeneratedColumn() id: number;
  @Column('double') lat: number;
  @Column('double') lng: number;
  @Column('text', { nullable: true }) note: string | null;
  @CreateDateColumn() created_at: Date;
}
