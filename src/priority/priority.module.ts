import { Module } from '@nestjs/common';
import { DusunModule } from '../dusun/dusun.module';
import { MagmaModule } from '../magma/magma.module';
import { PoskoModule } from '../posko/posko.module';
import { PriorityController } from './priority.controller';
import { PriorityService } from './priority.service';

@Module({
  imports: [DusunModule, PoskoModule, MagmaModule],
  providers: [PriorityService],
  controllers: [PriorityController],
})
export class PriorityModule {}
