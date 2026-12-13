import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type Role = 'operator' | 'petugas';
export const ROLES: Role[] = ['operator', 'petugas'];

@Entity('users')
export class User {
  @PrimaryGeneratedColumn() id: number;
  @Column({ length: 60, unique: true }) username: string;
  @Column({ length: 120 }) nama: string;
  @Column({ length: 20 }) role: Role;
  /** Tidak ikut terbaca kecuali diminta, supaya tidak bocor lewat response. */
  @Column({ length: 200, select: false }) password_hash: string;
  @CreateDateColumn() created_at: Date;
  @Column({ type: 'varchar', length: 10, default: 'aktif' }) state: 'menunggu' | 'aktif' | 'nonaktif';
  @Column({ type: 'varchar', length: 60, nullable: true }) area: string | null;
  @Column({ type: 'varchar', length: 30, nullable: true }) lastSyncAt: string | null;
}
