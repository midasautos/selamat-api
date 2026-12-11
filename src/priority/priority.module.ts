import { Module } from '@nestjs/common';
import { MagmaModule } from '../magma/magma.module';
import { PriorityService } from './priority.service';
import { PriorityController } from './priority.controller';

@Module({
  imports: [MagmaModule],
  providers: [PriorityService],
  controllers: [PriorityController],
})
export class PriorityModule {}
