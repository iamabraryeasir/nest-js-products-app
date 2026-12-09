import { VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    // Better Auth reads the raw body for its own routes; the auth module
    // re-adds JSON/urlencoded parsing for everything else.
    bodyParser: false,
  });

  // Everything lives under /api/v1: /api/v1/products, /api/v1/me,
  // /api/v1/auth/sign-in/email, ... Better Auth's base path already includes
  // the prefix and version, and the integration excludes it from the global
  // prefix so the two are not stacked.
  app.setGlobalPrefix('api');
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  const config = app.get(ConfigService);
  const baseURL =
    config.get<string>('BETTER_AUTH_URL') ??
    `http://localhost:${config.get<string>('PORT') ?? 3000}`;
  const trustedOrigins = (
    config.get<string>('BETTER_AUTH_TRUSTED_ORIGINS') ?? baseURL
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: trustedOrigins,
    credentials: true,
  });

  app.enableShutdownHooks();
  await app.listen(config.get<string>('PORT') ?? 3000);
}
await bootstrap();
