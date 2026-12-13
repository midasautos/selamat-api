import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EvacuationEntry, EvacuationLocation } from './entities/evacuation.entity';
import { EvacuationController } from './evacuation.controller';
import { EvacuationService } from './evacuation.service';

@Module({
  imports: [TypeOrmModule.forFeature([EvacuationLocation, EvacuationEntry])],
  controllers: [EvacuationController],
  providers: [EvacuationService],
})
export class EvacuationModule {}
