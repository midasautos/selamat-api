import { Module } from '@nestjs/common';
import { VillageModule } from '../village/village.module';
import { ConfirmModule } from '../confirm/confirm.module';
import { MagmaModule } from '../magma/magma.module';
import { ShelterModule } from '../shelter/shelter.module';
import { PriorityController } from './priority.controller';
import { PriorityService } from './priority.service';

@Module({
  imports: [ConfirmModule, VillageModule, ShelterModule, MagmaModule],
  providers: [PriorityService],
  controllers: [PriorityController],
})
export class PriorityModule {}
