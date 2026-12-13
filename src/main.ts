import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  app.getHttpAdapter().getInstance().set('trust proxy', 'loopback'); // IP asli di balik proxy Vite
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, errorHttpStatusCode: 422 }));
  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`Backend NestJS jalan di http://localhost:${port}`);
}
bootstrap();
