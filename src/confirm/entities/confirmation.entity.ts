import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('confirmations')
export class Confirmation {
  @PrimaryGeneratedColumn() id: number;
  @Column({ length: 120 }) dusun: string;
  @Column({ length: 40 }) status: string;
  @Column('text', { nullable: true }) note: string | null;
  @CreateDateColumn() created_at: Date;
}
