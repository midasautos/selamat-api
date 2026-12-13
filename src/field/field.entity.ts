import { Column, Entity, PrimaryColumn } from 'typeorm';

const time = { type: 'varchar' as const, length: 30 };

@Entity('evacuation_event')
export class EvacuationEvent {
  @PrimaryColumn({ length: 80 }) id: string;
  @Column({ length: 80 }) locationId: string;
  @Column('int') delta: number;
  @Column({ length: 60 }) byUserId: string;
  @Column(time) capturedAt: string;
  @Column(time) serverAt: string;
  @Column({ type: 'varchar', length: 200, nullable: true }) note: string | null;
}

@Entity('location_status')
export class LocationStatus {
  @PrimaryColumn({ length: 80 }) locationId: string;
  @Column({ type: 'varchar', length: 20 }) status: string;
  @Column({ length: 120 }) updatedBy: string;
  @Column(time) updatedAt: string;
  @Column(time) capturedAt: string;
  @Column({ default: false }) conflict: boolean;
}

export type ReceiptState = 'terkirim' | 'terbaca' | 'diterima';

@Entity('assignment')
export class Assignment {
  @PrimaryColumn({ length: 80 }) id: string;
  @Column({ length: 60 }) userId: string;
  @Column('simple-json') locationIds: string[];
  @Column({ type: 'varchar', length: 10 }) state: ReceiptState;
  @Column(time) sentAt: string;
  @Column({ ...time, nullable: true }) ackAt: string | null;
}

@Entity('instruction')
export class Instruction {
  @PrimaryColumn({ length: 80 }) id: string;
  @Column('simple-json') toUserIds: string[];
  @Column({ length: 500 }) text: string;
  @Column(time) sentAt: string;
  @Column(time) changedAt: string;
  @Column('simple-json') receipts: Record<string, ReceiptState>;
}

/** Satu baris saja (id 1). */
@Entity('setting')
export class Setting {
  @PrimaryColumn('int') id: number;
  @Column('int') staleMinutes: number;
  @Column('int') reportHours: number;
  @Column({ length: 60 }) area: string;
}

export const DEFAULT_SETTINGS = { staleMinutes: 60, reportHours: 24, area: 'Gunung Semeru' };
