import { Setting } from '../field/field.entity';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MagmaModule } from '../magma/magma.module';
import { Point } from './entities/point.entity';
import { KrbService } from './krb.service';
import { PointsController } from './points.controller';
import { PointsService } from './points.service';

@Module({
  imports: [TypeOrmModule.forFeature([Setting, Point]), MagmaModule],
  controllers: [PointsController],
  providers: [PointsService, KrbService],
})
export class PointsModule {}
