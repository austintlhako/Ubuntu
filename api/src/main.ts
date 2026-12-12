import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module.js';

function buildAllowedOrigins(): Array<string | RegExp> {
  const origins: Array<string | RegExp> = [
    'http://localhost:5173',
    'http://localhost:3000',
    /^https:\/\/.*\.vercel\.app$/,
  ];

  const frontendUrl = process.env.FRONTEND_URL?.trim().replace(/\/$/, '');
  if (frontendUrl) {
    origins.unshift(frontendUrl);
  }

  return origins;
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );
  app.enableCors({
    origin: buildAllowedOrigins(),
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
  app.enableShutdownHooks();

  await app.listen(process.env.PORT || 4000);
}
await bootstrap();
