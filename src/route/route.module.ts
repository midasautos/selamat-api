import { Module } from '@nestjs/common';
import { PoskoModule } from '../posko/posko.module';
import { RouteController } from './route.controller';
import { RouteService } from './route.service';

@Module({
  imports: [PoskoModule],
  controllers: [RouteController],
  providers: [RouteService],
})
export class RouteModule {}
