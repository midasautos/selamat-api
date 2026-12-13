import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('dusun')
export class Village {
  @PrimaryColumn({ length: 40 }) id: string;
  @Column({ length: 120 }) nama: string;
  @Column('double') lat: number;
  @Column('double') lng: number;
  @Column('int') kk: number;
  @Column('int', { default: 0 }) lansia: number;
  @Column('int', { default: 0 }) disabilitas: number;
  @Column('int', { default: 0 }) ibu_hamil: number;
  @Column('int', { default: 0 }) balita: number;
  @Column('int', { default: 1 }) krb: number;
}
