import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditEntry } from '../audit/audit';
import { User } from '../auth/entities/user.entity';
import { Point } from '../points/entities/point.entity';
import { FieldController } from './field.controller';
import { Assignment, EvacuationEvent, Instruction, LocationStatus, Setting } from './field.entity';
import { FieldService } from './field.service';
import { ChangeInterceptor, StreamController } from './stream';

@Module({
  imports: [
    TypeOrmModule.forFeature([EvacuationEvent, LocationStatus, Assignment, Instruction, Setting, AuditEntry, Point, User]),
  ],
  controllers: [FieldController, StreamController],
  providers: [FieldService, { provide: APP_INTERCEPTOR, useClass: ChangeInterceptor }],
})
export class FieldModule {}
