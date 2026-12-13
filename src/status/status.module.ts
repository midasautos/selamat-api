import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EruptionModule } from '../eruption/eruption.module';
import { MagmaModule } from '../magma/magma.module';
import { Point } from '../points/entities/point.entity';
import { StatusController } from './status.controller';
import { StatusService } from './status.service';

@Module({
  imports: [TypeOrmModule.forFeature([Point]), MagmaModule, EruptionModule],
  controllers: [StatusController],
  providers: [StatusService],
})
export class StatusModule {}
