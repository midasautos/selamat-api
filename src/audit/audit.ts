import { Global, Injectable, Module } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Column, Entity, PrimaryGeneratedColumn, Repository } from 'typeorm';
import { now } from '../common/area';

@Entity('audit_log')
export class AuditEntry {
  @PrimaryGeneratedColumn() id: number;
  @Column({ length: 60 }) actorId: string;
  @Column({ length: 40 }) action: string;
  @Column({ length: 20 }) targetType: string;
  @Column({ length: 80 }) targetId: string;
  @Column({ type: 'varchar', length: 30 }) at: string;
}

@Injectable()
export class AuditService {
  constructor(@InjectRepository(AuditEntry) private readonly entries: Repository<AuditEntry>) {}

  async log(actorId: string, action: string, targetType: string, targetId: string) {
    await this.entries.insert({ actorId, action, targetType, targetId, at: now() });
  }
}

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([AuditEntry])],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
