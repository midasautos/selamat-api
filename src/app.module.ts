import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { MagmaModule } from './magma/magma.module';
import { PriorityModule } from './priority/priority.module';
import { ConfirmModule } from './confirm/confirm.module';
import { DatabaseModule } from './database/database.module';
import { DusunModule } from './dusun/dusun.module';
import { PoskoModule } from './posko/posko.module';
import { RouteModule } from './route/route.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    MagmaModule,
    DusunModule,
    PoskoModule,
    PriorityModule,
    RouteModule,
    ConfirmModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
