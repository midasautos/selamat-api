import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Eruption } from './entities/eruption.entity';
import { EruptionController } from './eruption.controller';
import { EruptionService } from './eruption.service';

@Module({
  imports: [TypeOrmModule.forFeature([Eruption])],
  controllers: [EruptionController],
  providers: [EruptionService],
  exports: [EruptionService],
})
export class EruptionModule {}
