import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VillageModule } from '../village/village.module';
import { ConfirmController } from './confirm.controller';
import { ConfirmService } from './confirm.service';
import { Confirmation } from './entities/confirmation.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Confirmation]), VillageModule],
  exports: [ConfirmService],
  providers: [ConfirmService],
  controllers: [ConfirmController],
})
export class ConfirmModule {}
