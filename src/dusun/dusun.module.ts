import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DusunController } from './dusun.controller';
import { DusunService } from './dusun.service';
import { Bottleneck } from './entities/bottleneck.entity';
import { Dusun } from './entities/dusun.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Dusun, Bottleneck])],
  controllers: [DusunController],
  providers: [DusunService],
  exports: [DusunService],
})
export class DusunModule {}
