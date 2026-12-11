import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { MagmaModule } from './magma/magma.module';
import { PriorityModule } from './priority/priority.module';
import { ConfirmModule } from './confirm/confirm.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MagmaModule,
    PriorityModule,
    ConfirmModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
