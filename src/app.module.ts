import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthModule } from '@thallesp/nestjs-better-auth';
import { AuthController } from './auth/auth.controller.js';
import { createAuth } from './auth/auth.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { PrismaService } from './prisma/prisma.service.js';
import { ProductsModule } from './products/products.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    PrismaModule,
    // Registers Better Auth's handler under /api/v1/auth and, by default, a
    // global AuthGuard: every route needs a session unless it is marked
    // @AllowAnonymous() (or @OptionalAuth()).
    AuthModule.forRootAsync({
      imports: [PrismaModule],
      inject: [PrismaService, ConfigService],
      useFactory: (prisma: PrismaService, config: ConfigService) => {
        const baseURL =
          config.get<string>('BETTER_AUTH_URL') ??
          `http://localhost:${config.get<string>('PORT') ?? 3000}`;
        const trustedOrigins = (
          config.get<string>('BETTER_AUTH_TRUSTED_ORIGINS') ?? baseURL
        )
          .split(',')
          .map((origin) => origin.trim())
          .filter(Boolean);

        return {
          auth: createAuth(prisma, {
            secret: config.getOrThrow<string>('BETTER_AUTH_SECRET'),
            baseURL,
            trustedOrigins,
          }),
        };
      },
    }),
    ProductsModule,
  ],
  controllers: [AuthController],
})
export class AppModule {}
