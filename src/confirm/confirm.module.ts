import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfirmController } from './confirm.controller';
import { ConfirmService } from './confirm.service';
import { Confirmation } from './entities/confirmation.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Confirmation])],
  providers: [ConfirmService],
  controllers: [ConfirmController],
})
export class ConfirmModule {}
