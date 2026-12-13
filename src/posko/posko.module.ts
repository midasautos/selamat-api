import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MagmaModule } from '../magma/magma.module';
import { Posko } from './entities/posko.entity';
import { PoskoController } from './posko.controller';
import { PoskoService } from './posko.service';

@Module({
  imports: [TypeOrmModule.forFeature([Posko]), MagmaModule],
  controllers: [PoskoController],
  providers: [PoskoService],
  exports: [PoskoService],
})
export class PoskoModule {}
