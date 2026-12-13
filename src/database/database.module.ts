import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        // shortcut: synchronize mengubah skema otomatis; pakai migration sebelum ada data produksi.
        const common = { autoLoadEntities: true, synchronize: true };
        const host = config.get<string>('MYSQL_HOST');
        if (!host) {
          return { ...common, type: 'sqljs' as const, location: 'data/selamat.db', autoSave: true };
        }
        return {
          ...common,
          type: 'mysql' as const,
          host,
          port: Number(config.get('MYSQL_PORT') || 3306),
          username: config.get<string>('MYSQL_USER'),
          password: config.get<string>('MYSQL_PASSWORD'),
          database: config.get<string>('MYSQL_DATABASE'),
        };
      },
    }),
  ],
})
export class DatabaseModule {}
