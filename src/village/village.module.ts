import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VillageController } from './village.controller';
import { VillageService } from './village.service';
import { Bottleneck } from './entities/bottleneck.entity';
import { Village } from './entities/village.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Village, Bottleneck])],
  controllers: [VillageController],
  providers: [VillageService],
  exports: [VillageService],
})
export class VillageModule {}
