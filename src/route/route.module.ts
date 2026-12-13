import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Roadblock } from '../roadblock/entities/roadblock.entity';
import { ShelterModule } from '../shelter/shelter.module';
import { RouteController } from './route.controller';
import { RouteService } from './route.service';

@Module({
  imports: [ShelterModule, TypeOrmModule.forFeature([Roadblock])],
  controllers: [RouteController],
  providers: [RouteService],
  exports: [RouteService],
})
export class RouteModule {}
