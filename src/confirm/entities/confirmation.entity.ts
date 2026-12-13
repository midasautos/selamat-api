import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('confirmations')
export class Confirmation {
  @PrimaryGeneratedColumn() id: number;
  @Column({ length: 120 }) dusun: string;
  @Column({ length: 40 }) status: string;
  @Column('int', { default: 0 }) jumlah: number;
  @Column('text', { nullable: true }) note: string | null;
  /** Username pelapor; null untuk data sebelum ada login. */
  @Column('varchar', { length: 60, nullable: true }) pelapor: string | null;
  @CreateDateColumn() created_at: Date;
}
