import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('eruption')
export class Eruption {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar', length: 30 }) started_at: string;
  @Column({ type: 'varchar', length: 30, nullable: true }) ended_at: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true }) note: string | null;
  @Column({ type: 'varchar', length: 60 }) created_by: string;
}
