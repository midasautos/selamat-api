import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type Role = 'operator' | 'rescuer';
export const ROLES: Role[] = ['operator', 'rescuer'];

@Entity('users')
export class User {
  @PrimaryGeneratedColumn() id: number;
  @Column({ length: 60, unique: true }) username: string;
  @Column({ length: 120 }) nama: string;
  @Column({ length: 20 }) role: Role;
  /** Tidak ikut terbaca kecuali diminta, supaya tidak bocor lewat response. */
  @Column({ length: 200, select: false }) password_hash: string;
  @CreateDateColumn() created_at: Date;
}
