import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { MagmaModule } from './magma/magma.module';
import { PriorityModule } from './priority/priority.module';
import { AuthModule } from './auth/auth.module';
import { ConfirmModule } from './confirm/confirm.module';
import { DatabaseModule } from './database/database.module';
import { RoadblockModule } from './roadblock/roadblock.module';
import { VillageModule } from './village/village.module';
import { ShelterModule } from './shelter/shelter.module';
import { RouteModule } from './route/route.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    AuthModule,
    MagmaModule,
    VillageModule,
    ShelterModule,
    PriorityModule,
    RouteModule,
    RoadblockModule,
    ConfirmModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
