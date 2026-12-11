import { Module } from '@nestjs/common';
import { MagmaService } from './magma.service';
import { MagmaController } from './magma.controller';

@Module({
  providers: [MagmaService],
  controllers: [MagmaController],
  exports: [MagmaService],
})
export class MagmaModule {}
