import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RouteModule } from '../route/route.module';
import { Roadblock } from './entities/roadblock.entity';
import { RoadblockController } from './roadblock.controller';
import { RoadblockService } from './roadblock.service';

@Module({
  imports: [TypeOrmModule.forFeature([Roadblock]), RouteModule],
  controllers: [RoadblockController],
  providers: [RoadblockService],
})
export class RoadblockModule {}
