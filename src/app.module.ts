import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AuditModule } from './audit/audit';
import { FieldModule } from './field/field.module';
import { MagmaModule } from './magma/magma.module';
import { AuthModule } from './auth/auth.module';
import { DatabaseModule } from './database/database.module';
import { RouteModule } from './route/route.module';
import { PointsModule } from './points/points.module';
import { EvacuationModule } from './evacuation/evacuation.module';
import { FacilitiesModule } from './facilities/facilities';
import { StatusModule } from './status/status.module';
import { EruptionModule } from './eruption/eruption.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    AuditModule,
    AuthModule,
    MagmaModule,
    RouteModule,
    EruptionModule,
    StatusModule,
    PointsModule,
    EvacuationModule,
    FacilitiesModule,
    FieldModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
